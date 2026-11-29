
import json
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from urllib.parse import urljoin
from pathlib import Path

SOURCE_URL = "https://www.mora.gov.pk/LatestNews"
STATE_FILE = Path(".github/scripts/announcement_state.json")


class NewsParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.current_href = None
        self.current_text = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.current_href = href
                self.current_text = []

    def handle_data(self, data):
        if self.current_href is not None:
            value = data.strip()
            if value:
                self.current_text.append(value)

    def handle_endtag(self, tag):
        if tag == "a" and self.current_href is not None:
            title = " ".join(self.current_text)
            if title:
                self.links.append((title, self.current_href))

            self.current_href = None
            self.current_text = []


def load_state():
    if not STATE_FILE.exists():
        return {
            "last_seen_url": "",
            "last_seen_title": "",
            "last_checked": "",
            "status": "monitoring",
            "is_published": False
        }

    try:
        return json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        raise RuntimeError("Announcement state file is invalid or unreadable.")


def save_state(state):
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)

    STATE_FILE.write_text(
        json.dumps(state, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8"
    )


def find_candidates(links):
    candidates = []

    for title, href in links:
        normalized = " ".join(title.lower().split())

        # Only detect likely final moon-sighting headlines.
        if (
            "moon sighting of" in normalized
            and "arrangement" not in normalized
        ):
            candidates.append({
                "title": title.strip(),
                "url": urljoin(SOURCE_URL, href)
            })

    return candidates


def main():
    print("SUKOON Moon Announcement Monitor")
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
        print("RESULT: No possible final moon-sighting announcement found.")
        print("STATE: Existing announcement record unchanged.")
        return

    latest = candidates[0]

    print("RESULT: Possible announcement headline found.")
    print("TITLE:", latest["title"])
    print("LINK:", latest["url"])

    if (
        latest["url"] == state.get("last_seen_url")
        and latest["title"] == state.get("last_seen_title")
    ):
        print("STATE: This announcement was already recorded.")
        return

    state["last_seen_url"] = latest["url"]
    state["last_seen_title"] = latest["title"]
    state["status"] = "candidate_detected"
    state["is_published"] = False

    save_state(state)

    print("STATE: New candidate recorded.")
    print("IMPORTANT: This is NOT verified or published.")
    print("No Firebase update or notification was sent.")


if __name__ == "__main__":
    main()
