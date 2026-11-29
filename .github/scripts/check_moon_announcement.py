
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from urllib.parse import urljoin
from datetime import datetime, timezone

SOURCE_URL = "https://www.mora.gov.pk/LatestNews"


class NewsParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.current_href = None
        self.current_text = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.current_href = dict(attrs).get("href")
            self.current_text = []

    def handle_data(self, data):
        if self.current_href is not None:
            self.current_text.append(data.strip())

    def handle_endtag(self, tag):
        if tag == "a" and self.current_href is not None:
            title = " ".join(x for x in self.current_text if x)
            if title:
                self.links.append((title, self.current_href))

            self.current_href = None
            self.current_text = []


def main():
    print("SUKOON Moon Announcement Monitor")
    print("Checked:", datetime.now(timezone.utc).isoformat())
    print("Source:", SOURCE_URL)

    request = Request(
        SOURCE_URL,
        headers={"User-Agent": "SUKOON-Moon-Monitor/1.0"}
    )

    with urlopen(request, timeout=30) as response:
        html = response.read().decode("utf-8", errors="replace")

    parser = NewsParser()
    parser.feed(html)

    candidates = []

    for title, href in parser.links:
        normalized = " ".join(title.lower().split())

        if (
            "moon sighting of" in normalized
            and "arrangement" not in normalized
        ):
            candidates.append((title, urljoin(SOURCE_URL, href)))

    if not candidates:
        print("RESULT: No final moon-sighting announcement found.")
        return

    print("RESULT: Possible official announcement title found.")

    for title, link in candidates:
        print("TITLE:", title)
        print("LINK:", link)

    print("IMPORTANT: This is a detection only.")
    print("No Firebase update or public notification was sent.")


if __name__ == "__main__":
    main()
