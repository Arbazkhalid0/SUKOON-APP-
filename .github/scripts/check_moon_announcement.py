
import json
import re
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from urllib.parse import urljoin
from pathlib import Path
from datetime import datetime, timezone, date
from zoneinfo import ZoneInfo

SOURCE_URL = "https://www.mora.gov.pk/LatestNews"
STATE_FILE = Path(".github/scripts/announcement_state.json")
MAX_AGE_DAYS = 3


class NewsParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.latest_date = None
        self.heading_parts = []
        self.inside_heading = False
        self.pending_heading = None
        self.current_href = None
        self.current_anchor_text = []

    def handle_starttag(self, tag, attrs):
        tag = tag.lower()

        if tag == "h4":
            self.inside_heading = True
            self.heading_parts = []

        elif tag == "a":
            self.current_href = dict(attrs).get("href")
            self.current_anchor_text = []

    def handle_data(self, data):
        value = data.strip()
        if not value:
            return

        if self.inside_heading:
            self.heading_parts.append(value)

        date_match = re.search(
            r"\b([A-Za-z]+\s+\d{1,2},\s+\d{4})\b",
            value
        )

        if date_match:
            try:
                self.latest_date = datetime.strptime(
                    date_match.group(1), "%B %d, %Y"
                ).date()
            except ValueError:
                pass

        if self.current_href:
            self.current_anchor_text.append(value)

    def handle_endtag(self, tag):
        tag = tag.lower()

        if tag == "h4":
            title = " ".join(self.heading_parts).strip()
            if title:
                self.pending_heading = {
                    "title": title,
                    "date": self.latest_date
                }
            self.inside_heading = False

        elif tag == "a" and self.current_href:
            anchor_text = " ".join(
                self.current_anchor_text
            ).strip().lower()

            if (
                "detail" in anchor_text
                and self.pending_heading
            ):
                self.links.append({
                    "title": self.pending_heading["title"],
                    "date": self.pending_heading["date"],
                    "url": urljoin(SOURCE_URL, self.current_href)
                })
                self.pending_heading = None

            self.current_href = None
            self.current_anchor_text = []


def load_state():
    if not STATE_FILE.exists():
        return {
            "last_seen_url": "",
            "last_seen_title": "",
            "last_checked": "",
            "status": "monitoring",
            "is_published": False
        }

    return json.loads(STATE_FILE.read_text(encoding="utf-8"))


def save_state(state):
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(
        json.dumps(state, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8"
    )


def find_candidates(links):
    today = datetime.now(ZoneInfo("Asia/Karachi")).date()
    results = []

    for item in links:
        title = item["title"]
        normalized = " ".join(title.lower().split())
        news_date = item.get("date")

        is_moon_news = (
            "moon sighting of" in normalized
            or "moon sighted" in normalized
            or ("crescent" in normalized and "seen" in normalized)
        )

        is_arrangement = (
            "arrangement" in normalized
            or "arrangements" in normalized
        )

        if not is_moon_news or is_arrangement:
            continue

        if not isinstance(news_date, date):
            continue

        age_days = (today - news_date).days

        if 0 <= age_days <= MAX_AGE_DAYS:
            results.append(item)

    return sorted(
        results,
        key=lambda item: item["date"],
        reverse=True
    )


def main():
    print("SUKOON Moon Announcement Monitor")
    print("Checked:", datetime.now(timezone.utc).isoformat())
    print("Source:", SOURCE_URL)

    request = Request(
        SOURCE_URL,
        headers={"User-Agent": "Mozilla/5.0 SUKOON-Monitor/1.0"}
    )

    with urlopen(request, timeout=30) as response:
        html = response.read().decode("utf-8", errors="replace")

    parser = NewsParser()
    parser.feed(html)

    candidates = find_candidates(parser.links)
    state = load_state()

    if not candidates:
        print("RESULT: No recent final moon announcement found.")
        print("FILTER: Only announcements from the last 3 days are considered.")
        print("STATE: Existing record unchanged.")
        return

    latest = candidates[0]

    print("POSSIBLE ANNOUNCEMENT FOUND")
    print("TITLE:", latest["title"])
    print("DATE:", latest["date"].isoformat())
    print("LINK:", latest["url"])

    if (
        latest["url"] == state.get("last_seen_url")
        and latest["title"] == state.get("last_seen_title")
    ):
        print("STATE: Already recorded.")
        return

    state["last_seen_url"] = latest["url"]
    state["last_seen_title"] = latest["title"]
    state["last_seen_date"] = latest["date"].isoformat()
    state["last_checked"] = datetime.now(timezone.utc).isoformat()
    state["status"] = "candidate_detected"
    state["is_published"] = False

    save_state(state)

    print("STATE: Candidate record saved.")
    print("IMPORTANT: Not verified and not published.")
    print("No Firebase update or notification was sent.")


if __name__ == "__main__":
    main()
