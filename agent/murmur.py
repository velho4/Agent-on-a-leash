"""Client for the Murmur mock social site (src/app/api/*)."""
import os

import httpx

BASE = os.environ.get("MURMUR_URL", "https://agent-on-a-leash-gqbk6jnvi-coolio2.vercel.app").rstrip("/")
BUSINESS = os.environ.get("MURMUR_HANDLE", "june")  # the SME's account

http = httpx.Client(base_url=BASE, timeout=20)


def login() -> dict:
    r = http.post("/api/session", json={"handle": BUSINESS})  # sets murmur_session cookie
    r.raise_for_status()
    return r.json()["user"]


def feed(limit: int = 50) -> list[dict]:
    """Items the business should react to: other people's posts, and replies on our own posts."""
    items = []
    for p in http.get("/api/posts", params={"limit": limit}).json()["items"]:
        if p["author"]["handle"] != BUSINESS:
            items.append({"id": f"post-{p['id']}", "kind": "post", "post_id": p["id"],
                          "author": p["author"]["name"], "text": p["body"]})
        elif p["replyCount"]:
            for r in http.get(f"/api/posts/{p['id']}/replies").json()["items"]:
                if r["author"]["handle"] != BUSINESS:
                    items.append({"id": f"reply-{r['id']}", "kind": "review" if p["topic"] == "reviews" else "comment", "post_id": p["id"],
                                  "author": r["author"]["name"], "text": r["body"]})
    return items


def like(post_id: int) -> None:
    http.post(f"/api/posts/{post_id}/like").raise_for_status()


def reply(post_id: int, body: str) -> None:
    http.post(f"/api/posts/{post_id}/replies", json={"body": body[:280]}).raise_for_status()


def post(body: str, topic: str | None = None) -> None:
    http.post("/api/posts", json={"body": body[:320], "topic": topic}).raise_for_status()
