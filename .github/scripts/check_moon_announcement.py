import hashlib
import json
import os
import re
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
from io import BytesIO
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

import firebase_admin
import pytesseract
from firebase_admin import credentials, firestore
from PIL import Image

SOURCE_URL = "https://www.mora.gov.pk/LatestNews"
STATE_FILE = Path(".github/scripts/announcement_state.json")
PAKISTAN_TZ = ZoneInfo("Asia/Karachi")
MAX_AGE_DAYS = 7
USER_AGENT = "Mozilla/5.0 (compatible; SUKOON-MoonMonitor/3.0)"

MONTHS = {
    "muharram": (1, "محرم"), "muharam": (1, "محرم"),
    "safar": (2, "صفر"),
    "rabi ul awal": (3, "ربیع الاول"), "rabi al awal": (3, "ربیع الاول"),
    "rabi-ul-awwal": (3, "ربیع الاول"), "rabi ul awwal": (3, "ربیع الاول"),
    "rabi us sani": (4, "ربیع الثانی"), "rabi al thani": (4, "ربیع الثانی"),
    "rabi ul sani": (4, "ربیع الثانی"), "rabi-us-sani": (4, "ربیع الثانی"),
    "jumada al awal": (5, "جمادی الاول"), "jumada al awwal": (5, "جمادی الاول"),
    "jamada al awal": (5, "جمادی الاول"), "jamada al awwal": (5, "جمادی الاول"),
    "jumada al thani": (6, "جمادی الثانی"), "jumada al akhirah": (6, "جمادی الثانی"),
    "rajab": (7, "رجب"),
    "shaban": (8, "شعبان"), "sha'ban": (8, "شعبان"),
    "ramadan": (9, "رمضان"), "ramzan": (9, "رمضان"),
    "shawwal": (10, "شوال"),
    "dhul qadah": (11, "ذوالقعدہ"), "zul qadah": (11, "ذوالقعدہ"),
    "dhul hijjah": (12, "ذوالحجہ"), "zul hijjah": (12, "ذوالحجہ"),
}

MONTH_PATTERN = (
    r"January|February|March|April|May|June|July|August|September|"
    r"October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec"
)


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
            pass
    return None


class ListingParser(HTMLParser):
    """Collects news headings and their Details links from the listing page."""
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
        if tag.lower() in ("h2", "h3", "h4", "h5"):
            self.in_heading = True
            self.heading = []
        elif tag.lower() == "a":
            self.in_anchor = True
            self.anchor_href = attrs.get("href")
            self.anchor_text = []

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
        if tag in ("h2", "h3", "h4", "h5"):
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
    text = " ".join(title.lower().split())
    excluded = (
        "arrangement", "meeting", "committee meeting", "invitation",
        "tender", "procurement", "schedule",
    )
    if any(word in text for word in excluded):
        return False
    return (
        ("moon" in text and ("sighting" in text or "sighted" in text))
        or "crescent moon" in text
    )


def month_from_ocr(text):
    normalized = re.sub(r"[^a-z0-9' -]", " ", text.lower())
    normalized = " ".join(normalized.split())
    for name in sorted(MONTHS, key=len, reverse=True):
        if re.search(r"(?<![a-z])" + re.escape(name) + r"(?![a-z])", normalized):
            return MONTHS[name]
    return None


def extract_first_day_date(text):
    """Only accept a Gregorian date explicitly connected to the start of the month."""
    patterns = [
        r"(?:first\s+day|commencement|month\s+will\s+(?:commence|begin|start)|"
        r"will\s+(?:commence|begin|start|fall)\s+on|to\s+commence\s+on)"
        r"[^.]{0,140}?\b(\d{1,2})(?:st|nd|rd|th)?\s+(" + MONTH_PATTERN + r"),?\s+(20\d{2})\b",
        r"(?:first\s+day|commencement|month\s+will\s+(?:commence|begin|start)|"
        r"will\s+(?:commence|begin|start|fall)\s+on|to\s+commence\s+on)"
        r"[^.]{0,140}?\b(" + MONTH_PATTERN + r")\s+(\d{1,2}),?\s+(20\d{2})\b",
    ]
    for index, pattern in enumerate(patterns):
        match = re.search(pattern, text, re.I)
        if not match:
            continue
        try:
            if index == 0:
                day, month_name, year = match.groups()
                return datetime.strptime(f"{day} {month_name} {year}", "%d %B %Y").date()
            month_name, day, year = match.groups()
            try:
                return datetime.strptime(f"{month_name} {day} {year}", "%B %d %Y").date()
            except ValueError:
                return datetime.strptime(f"{month_name} {day} {year}", "%b %d %Y").date()
        except ValueError:
            continue
    return None


def parse_official_decision(ocr_text):
    text = " ".join(ocr_text.split())
    low = text.lower()

    month = month_from_ocr(text)
    hijri_year_match = re.search(r"\b(14\d{2})\s*(?:ah|a\.h\.)\b", low)
    first_day = extract_first_day_date(text)

    # Require an explicit decision statement, not merely the words "moon" and "sighted".
    not_sighted_patterns = (
        r"\bmoon\s+(?:has\s+not\s+been|was\s+not|is\s+not)\s+sighted\b",
        r"\bmoon\s+was\s+not\s+seen\b",
        r"\bmoon\s+could\s+not\s+be\s+sighted\b",
        r"\bno\s+(?:authenticated\s+)?sighting\s+of\s+the\s+moon\b",
    )
    sighted_patterns = (
        r"\bmoon\s+(?:has\s+been|was)\s+sighted\b",
        r"\bcrescent\s+(?:has\s+been|was)\s+sighted\b",
        r"\bmoon\s+has\s+been\s+seen\b",
    )
    not_sighted = any(re.search(p, low) for p in not_sighted_patterns)
    sighted = any(re.search(p, low) for p in sighted_patterns)

    # Conflicting, incomplete or ambiguous OCR must never publish.
    if not month or not hijri_year_match or not first_day:
        return None
    if sighted == not_sighted:
        return None

    return {
        "hijriMonth": month[0],
        "monthName": month[1],
        "hijriYear": int(hijri_year_match.group(1)),
        "firstDayGregorian": first_day.isoformat(),
        "moonSighted": sighted,
        "firstDay": first_day,
    }


def get_ocr_text(detail_url):
    html_bytes, _ = fetch(detail_url)
    parser = DetailImageParser()
    parser.feed(html_bytes.decode("utf-8", errors="replace"))
    seen = set()
    for image_url in parser.images:
        if image_url in seen:
            continue
        seen.add(image_url)
        try:
            image_bytes, content_type = fetch(image_url)
            if not content_type.startswith("image/"):
                continue
            image = Image.open(BytesIO(image_bytes)).convert("RGB")
            text = pytesseract.image_to_string(image, lang="eng", config="--psm 6")
            if text.strip():
                yield image_url, text
        except Exception as exc:
            print(f"OCR_IMAGE_SKIPPED: {image_url} ({exc})")


def firebase_db():
    raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()
    if not raw:
        raise RuntimeError("GitHub Secret FIREBASE_SERVICE_ACCOUNT_JSON is missing.")
    service_account = json.loads(raw)
    if not firebase_admin._apps:
        cred = credentials.Certificate(service_account)
        firebase_admin.initialize_app(cred, {"projectId": service_account.get("project_id")})
    db = firestore.client()
    # Force a real authenticated Firestore request so a bad secret/permission is not hidden.
    db.collection("announcements").limit(1).get()
    print("FIREBASE: Authenticated Firestore read succeeded.")
    return db


def load_state():
    if not STATE_FILE.exists():
        return {
            "last_seen_url": "", "last_seen_title": "", "last_checked": "",
            "status": "monitoring", "is_published": False,
        }
    return json.loads(STATE_FILE.read_text(encoding="utf-8"))


def save_state(state):
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(
        json.dumps(state, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def make_message(decision):
    month_name = decision["monthName"]
    if decision["moonSighted"]:
        return (
            f"مرکزی رویتِ ہلال کمیٹی پاکستان کے سرکاری اعلان کے مطابق "
            f"{month_name} کا چاند نظر آ گیا ہے۔ یکم {month_name} "
            f"{decision['hijriYear']} ہجری، {decision['firstDayGregorian']} کو ہوگی۔"
        )
    return (
        f"مرکزی رویتِ ہلال کمیٹی پاکستان کے سرکاری اعلان کے مطابق چاند نظر نہیں آیا۔ "
        f"{month_name} کا آغاز {decision['firstDayGregorian']} سے ہوگا۔"
    )


def publish_to_firestore(db, item, decision, image_url):
    identity = hashlib.sha256(item["url"].encode("utf-8")).hexdigest()[:24]
    doc_ref = db.collection("announcements").document(f"mora_{identity}")

    if doc_ref.get().exists:
        print("FIREBASE: Announcement document already exists; duplicate skipped.")
        return False, doc_ref.id

    title = f"یکم {decision['monthName']} {decision['hijriYear']} ہجری کا اعلان"
    data = {
        "title": title,
        "message": make_message(decision),
        "monthName": decision["monthName"],
        "hijriDay": 1,
        "hijriMonth": decision["hijriMonth"],
        "hijriYear": decision["hijriYear"],
        "firstDayGregorian": decision["firstDayGregorian"],
        "announcementDate": item["date"].isoformat(),
        "sourceName": "پاکستان کی وزارتِ مذہبی امور / مرکزی رویتِ ہلال کمیٹی",
        "sourceUrl": item["url"],
        "sourceImageUrl": image_url,
        "publishedAt": datetime.now(timezone.utc).isoformat(),
        "isPublished": True,
        "isTest": False,
    }
    doc_ref.create(data)
    print("FIREBASE: Official announcement document created:", doc_ref.id)
    return True, doc_ref.id


def main():
    print("SUKOON Moon Announcement Monitor v3")
    print("Checked UTC:", datetime.now(timezone.utc).isoformat())
    print("Source:", SOURCE_URL)

    # Verify Firebase on every run, even when no new announcement is listed.
    db = firebase_db()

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
    candidates.sort(key=lambda item: item["date"], reverse=True)

    state = load_state()
    state["last_checked"] = datetime.now(timezone.utc).isoformat()

    if not candidates:
        print("RESULT: No recent moon-sighting news candidate.")
        print("FIREBASE: Connection verified; no document was published.")
        state["status"] = "monitoring"
        save_state(state)
        return

    for item in candidates:
        print("CANDIDATE:", item["title"], item["date"], item["url"])

        if item["url"] == state.get("last_seen_url") and state.get("is_published") is True:
            print("STATE: This URL is already recorded as published; skipping.")
            continue

        found_decision = False
        for image_url, ocr_text in get_ocr_text(item["url"]):
            decision = parse_official_decision(ocr_text)
            if not decision:
                print("OCR: Image text did not contain a complete, unambiguous decision and start date.")
                continue

            # The date in the official decision must be plausible near the notice date.
            date_gap = abs((decision["firstDay"] - item["date"]).days)
            if date_gap > 5:
                print("SAFETY: Decision date is too far from the notice date; not publishing.")
                continue

            print("OCR: Explicit decision and month-start date detected.")
            published, document_id = publish_to_firestore(db, item, decision, image_url)
            state.update({
                "last_seen_url": item["url"],
                "last_seen_title": item["title"],
                "last_seen_date": item["date"].isoformat(),
                "status": "published" if published else "already_published",
                "is_published": True,
                "firestore_document_id": document_id,
            })
            save_state(state)
            found_decision = True
            break

        if not found_decision:
            print("OCR: No safe-to-publish final decision found; nothing was published.")
            state.update({
                "last_seen_url": item["url"],
                "last_seen_title": item["title"],
                "last_seen_date": item["date"].isoformat(),
                "status": "candidate_needs_review",
                "is_published": False,
            })
            save_state(state)

    print("RESULT: Monitor finished. See messages above for publication status.")


if __name__ == "__main__":
    try:
        main()
    except (HTTPError, URLError, TimeoutError) as exc:
        print("NETWORK_ERROR:", exc)
        raise
    except Exception as exc:
        print("MONITOR_ERROR:", repr(exc))
        raise
