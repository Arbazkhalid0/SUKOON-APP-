
import json
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from urllib.parse import urljoin
from pathlib import Path
from datetime import datetime, timezone

SOURCE_URL = "https://www.mora.gov.pk/LatestNews"
STATE_FILE = Path(".github/scripts/announcement_state.json")


class NewsParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.heading_parts = []
        self.inside_heading = False
        self.latest_heading = ""

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "h4":
            self.inside_heading = True
            self.heading_parts = []

    def handle_data(self, data):
        if self.inside_heading:
            value = data.strip()
            if value:
                self.heading_parts.append(value)

    def handle_endtag(self, tag):
        if tag.lower() == "h4":
            self.latest_heading = " ".join(self.heading_parts)
            self.inside_heading = False

    def handle_startendtag(self, tag, attrs):
        pass

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "h4":
            self.inside_heading = True
            self.heading_parts = []

        if tag.lower() == "a":
            self.current_href = dict(attrs).get("href")
            self.current_anchor_text = []

    def handle_data(self, data):
        value = data.strip()

        if self.inside_heading and value:
            self.heading_parts.append(value)

        if getattr(self, "current_href", None) and value:
            self.current_anchor_text.append(value)

    def handle_endtag(self, tag):
        if tag.lower() == "h4":
            self.latest_heading = " ".join(self.heading_parts)
            self.inside_heading = False

        if tag.lower() == "a" and getattr(self, "current_href", None):
            anchor_text = " ".join(self.current_anchor_text).lower()

            if "detail" in anchor_text and self.latest_heading:
                self.links.append({
                    "title": self.latest_heading,
                    "url": urljoin(SOURCE_URL, self.current_href)
                })
                self.latest_heading = ""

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
    results = []

    for item in links:
        title = item["title"]
        normalized = " ".join(title.lower().split())

        is_moon_news = (
            "moon sighting of" in normalized
            or "moon sighted" in normalized
            or ("crescent" in normalized and "seen" in normalized)
        )

        is_arrangement = "arrangement" in normalized

        if is_moon_news and not is_arrangement:
            results.append(item)

    return results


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
        print("RESULT: No possible moon announcement found.")
        print("STATE: Existing record unchanged.")
        return

    latest = candidates[0]

    print("POSSIBLE ANNOUNCEMENT FOUND")
    print("TITLE:", latest["title"])
    print("LINK:", latest["url"])

    if (
        latest["url"] == state.get("last_seen_url")
        and latest["title"] == state.get("last_seen_title")
    ):
        print("STATE: Already recorded.")
        return

    state["last_seen_url"] = latest["url"]
    state["last_seen_title"] = latest["title"]
    state["last_checked"] = datetime.now(timezone.utc).isoformat()
    state["status"] = "candidate_detected"
    state["is_published"] = False

    save_state(state)

    print("STATE: Candidate record saved.")
    print("IMPORTANT: Not verified and not published.")
    print("No Firebase update or notification was sent.")


if __name__ == "__main__":
    main()
