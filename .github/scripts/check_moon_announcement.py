import hashlib
import json
import os
import re
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

import firebase_admin
import pytesseract
from firebase_admin import credentials, firestore
from PIL import Image
from io import BytesIO

SOURCE_URL = "https://www.mora.gov.pk/LatestNews"
STATE_FILE = Path(".github/scripts/announcement_state.json")
PAKISTAN_TZ = ZoneInfo("Asia/Karachi")
MAX_AGE_DAYS = 7
USER_AGENT = "Mozilla/5.0 (compatible; SUKOON-MoonMonitor/2.0)"

MONTHS = {
    "muharram": (1, "محرم"),
    "muharam": (1, "محرم"),
    "safar": (2, "صفر"),
    "rabi ul awal": (3, "ربیع الاول"),
    "rabi al awal": (3, "ربیع الاول"),
    "rabi-ul-awwal": (3, "ربیع الاول"),
    "rabi us sani": (4, "ربیع الثانی"),
    "rabi al thani": (4, "ربیع الثانی"),
    "rabi ul sani": (4, "ربیع الثانی"),
    "jumada al awal": (5, "جمادی الاول"),
    "jumada al awwal": (5, "جمادی الاول"),
    "jamada al awal": (5, "جمادی الاول"),
    "jumada al thani": (6, "جمادی الثانی"),
    "jumada al akhirah": (6, "جمادی الثانی"),
    "rajab": (7, "رجب"),
    "shaban": (8, "شعبان"),
    "sha'ban": (8, "شعبان"),
    "ramadan": (9, "رمضان"),
    "ramzan": (9, "رمضان"),
    "shawwal": (10, "شوال"),
    "dhul qadah": (11, "ذوالقعدہ"),
    "zul qadah": (11, "ذوالقعدہ"),
    "dhul hijjah": (12, "ذوالحجہ"),
    "zul hijjah": (12, "ذوالحجہ"),
}


def fetch(url):
    request = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(request, timeout=40) as response:
        return response.read(), response.headers.get_content_type()


def parse_date(text):
    match = re.search(r"\b([A-Za-z]+\s+\d{1,2},\s+\d{4})\b", text or "")
    if not match:
        return None
    for fmt in ("%B %d, %Y", "%b %d, %Y"):
        try:
            return datetime.strptime(match.group(1), fmt).date()
        except ValueError:
            continue
    return None


class ListingParser(HTMLParser):
    """Reads each news card's date, heading and Details URL."""
    def __init__(self):
        super().__init__()
        self.items = []
        self.current_date = None
        self.in_heading = False
        self.heading = []
        self.in_anchor = False
        self.anchor_href = None
        self.anchor_text = []
        self.pending_title = None
        self.pending_date = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag.lower() in ("h4", "h3"):
            self.in_heading = True
            self.heading = []
        elif tag.lower() == "a":
            self.in_anchor = True
            self.anchor_href = attrs.get("href")
            self.anchor_text = []
        elif tag.lower() == "img":
            pass

    def handle_data(self, data):
        value = " ".join(data.split())
        if not value:
            return
        found_date = parse_date(value)
        if found_date:
            self.current_date = found_date
        if self.in_heading:
            self.heading.append(value)
        if self.in_anchor:
            self.anchor_text.append(value)

    def handle_endtag(self, tag):
        tag = tag.lower()
        if tag in ("h4", "h3"):
            title = " ".join(self.heading).strip()
            if title:
                self.pending_title = title
                self.pending_date = self.current_date
            self.in_heading = False
        elif tag == "a" and self.in_anchor:
            label = " ".join(self.anchor_text).lower()
            if self.pending_title and self.anchor_href and "detail" in label:
                self.items.append({
                    "title": self.pending_title,
                    "date": self.pending_date,
                    "url": urljoin(SOURCE_URL, self.anchor_href),
                })
                self.pending_title = None
                self.pending_date = None
            self.in_anchor = False
            self.anchor_href = None
            self.anchor_text = []


class DetailImageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.images = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "img":
            attrs = dict(attrs)
            for key in ("src", "data-src", "data-original", "data-lazy-src"):
                value = attrs.get(key)
                if value:
                    self.images.append(urljoin(SOURCE_URL, value))


def is_candidate_title(title):
    normalized = " ".join(title.lower().split())
    if "arrangement" in normalized or "arrangements" in normalized:
        return False
    return (
        "moon sighting" in normalized
        or "moon sighted" in normalized
        or "crescent moon" in normalized
    )


def month_from_ocr(text):
    normalized = re.sub(r"[^a-z0-9' -]", " ", text.lower())
    normalized = " ".join(normalized.split())
    # Longest names first to avoid partial matches.
    for name in sorted(MONTHS, key=len, reverse=True):
        if name in normalized:
            return MONTHS[name]
    return None


def parse_official_decision(ocr_text):
    text = " ".join(ocr_text.split())
    low = text.lower()
    month = month_from_ocr(text)
    year_match = re.search(r"\b(14\d{2})\s*ah\b", low)
    date_match = re.search(
        r"\b(?:on\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)?\s*,?\s*(?:the\s+)?"
        r"(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+),?\s+(20\d{2})\b", text, re.I
    )
    if not month or not year_match or not date_match:
        return None

    not_sighted = bool(re.search(
        r"(?:moon.{0,100}(?:has not been sighted|was not sighted|not sighted)|"
        r"not.{0,40}(?:sighted|seen).{0,60}moon)", low
    ))
    sighted = False if not_sighted else bool(
        re.search(r"moon.{0,100}(?:has been sighted|was sighted|sighted)", low)
    )
    if sighted == not_sighted:  # neither decision was clear
        return None

    day = int(date_match.group(1))
    month_name = date_match.group(2)
    year = int(date_match.group(3))
    try:
        first_day = datetime.strptime(f"{day} {month_name} {year}", "%d %B %Y").date()
    except ValueError:
        try:
            first_day = datetime.strptime(f"{day} {month_name} {year}", "%d %b %Y").date()
        except ValueError:
            return None

    hijri_month_number, hijri_month_urdu = month
    hijri_year = int(year_match.group(1))
    return {
        "hijriMonth": hijri_month_number,
        "monthName": hijri_month_urdu,
        "hijriYear": hijri_year,
        "firstDayGregorian": first_day.isoformat(),
        "moonSighted": sighted,
        "firstDay": first_day,
    }


def get_ocr_text(detail_url):
    html_bytes, _ = fetch(detail_url)
    parser = DetailImageParser()
    parser.feed(html_bytes.decode("utf-8", errors="replace"))
    seen = set()
    image_urls = []
    for url in parser.images:
        if url not in seen:
            seen.add(url)
            image_urls.append(url)

    for image_url in image_urls:
        try:
            image_bytes, content_type = fetch(image_url)
            if not content_type.startswith("image/"):
                continue
            image = Image.open(BytesIO(image_bytes)).convert("RGB")
            # OCR English because official notification samples are issued in English.
            text = pytesseract.image_to_string(image, lang="eng", config="--psm 6")
            if text.strip():
                yield image_url, text
        except Exception as exc:
            print(f"IMAGE OCR skipped: {image_url} ({exc})")


def firebase_db():
    raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()
    if not raw:
        raise RuntimeError("GitHub Secret FIREBASE_SERVICE_ACCOUNT_JSON is missing.")
    service_account = json.loads(raw)
    if not firebase_admin._apps:
        cred = credentials.Certificate(service_account)
        firebase_admin.initialize_app(cred)
    return firestore.client()


def load_state():
    if not STATE_FILE.exists():
        return {"last_seen_url": "", "last_seen_title": "", "last_checked": "", "status": "monitoring", "is_published": False}
    return json.loads(STATE_FILE.read_text(encoding="utf-8"))


def save_state(state):
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def make_message(decision):
    month_name = decision["monthName"]
    if decision["moonSighted"]:
        return f"مرکزی رویتِ ہلال کمیٹی پاکستان کے سرکاری اعلان کے مطابق {month_name} کا چاند نظر آ گیا ہے۔ یکم {month_name} {decision['hijriYear']} ہجری، {decision['firstDayGregorian']} کو ہوگی۔"
    return f"مرکزی رویتِ ہلال کمیٹی پاکستان کے سرکاری اعلان کے مطابق چاند نظر نہیں آیا۔ {month_name} کا آغاز {decision['firstDayGregorian']} سے ہوگا۔"


def publish_to_firestore(item, decision, image_url):
    db = firebase_db()
    identity = hashlib.sha256(item["url"].encode("utf-8")).hexdigest()[:24]
    doc_ref = db.collection("announcements").document(f"mora_{identity}")

    # Existing docs are never overwritten; this prevents duplicate or accidental edits.
    if doc_ref.get().exists:
        print("FIREBASE: This announcement document already exists; skipping.")
        return False

    title = f"یکم {decision['monthName']} {decision['hijriYear']} ہجری کا اعلان"
    data = {
        "title": title,
        "message": make_message(decision),
        "monthName": decision["monthName"],
        "hijriDay": 1,
        "hijriMonth": decision["hijriMonth"],
        "hijriYear": decision["hijriYear"],
        "firstDayGregorian": decision["firstDayGregorian"],
        # Do not invent monthDays: it is not confirmed by a new-month announcement.
        "announcementDate": item["date"].isoformat(),
        "sourceName": "پاکستان کی وزارتِ مذہبی امور / مرکزی رویتِ ہلال کمیٹی",
        "sourceUrl": item["url"],
        "sourceImageUrl": image_url,
        "publishedAt": datetime.now(timezone.utc).isoformat(),
        "isPublished": True,
        "isTest": False,
    }
    doc_ref.create(data)
    print("FIREBASE: Official announcement published:", doc_ref.id)
    return True


def main():
    print("SUKOON Moon Announcement Monitor")
    print("Checked:", datetime.now(timezone.utc).isoformat())
    print("Source:", SOURCE_URL)

    html_bytes, _ = fetch(SOURCE_URL)
    parser = ListingParser()
    parser.feed(html_bytes.decode("utf-8", errors="replace"))

    today = datetime.now(PAKISTAN_TZ).date()
    candidates = [
        item for item in parser.items
        if is_candidate_title(item["title"])
        and isinstance(item["date"], date)
        and 0 <= (today - item["date"]).days <= MAX_AGE_DAYS
    ]
    candidates.sort(key=lambda x: x["date"], reverse=True)
    state = load_state()
    state["last_checked"] = datetime.now(timezone.utc).isoformat()

    if not candidates:
        print("RESULT: No recent moon-sighting news candidate.")
        state["status"] = "monitoring"
        save_state(state)
        return

    for item in candidates:
        print("CANDIDATE:", item["title"], item["date"], item["url"])
        if item["url"] == state.get("last_seen_url") and state.get("is_published") is True:
            print("STATE: Already published; skipping.")
            continue

        for image_url, ocr_text in get_ocr_text(item["url"]):
            decision = parse_official_decision(ocr_text)
            if not decision:
                continue
            print("OCR: Explicit official decision and first Gregorian date detected.")
            published = publish_to_firestore(item, decision, image_url)
            state.update({
                "last_seen_url": item["url"],
                "last_seen_title": item["title"],
                "last_seen_date": item["date"].isoformat(),
                "status": "published" if published else "already_published",
                "is_published": True,
                "firestore_document_id": "mora_" + hashlib.sha256(item["url"].encode("utf-8")).hexdigest()[:24],
            })
            save_state(state)
            return

        print("OCR: No unambiguous final decision found; nothing was published.")
        state.update({
            "last_seen_url": item["url"],
            "last_seen_title": item["title"],
            "last_seen_date": item["date"].isoformat(),
            "status": "candidate_needs_review",
            "is_published": False,
        })
        save_state(state)

    print("RESULT: No verified announcement was published.")


if __name__ == "__main__":
    try:
        main()
    except (HTTPError, URLError, TimeoutError) as exc:
        print("NETWORK ERROR:", exc)
        raise
    except Exception as exc:
        print("MONITOR ERROR:", repr(exc))
        raise
