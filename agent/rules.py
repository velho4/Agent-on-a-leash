"""Rule layer: plain code, no LLM. First matching rule wins; default is ASK."""
import re

ALLOW, ASK, BLOCK = "allow", "ask", "block"

LINK = re.compile(r"https?://|www\.|\b[\w-]+\.(com|net|io|fi|example)\b", re.I)
SCAM = re.compile(r"password|log ?in|verify|verification|crypto|bank details|wire transfer", re.I)
PROMISE = re.compile(r"refund|discount|(?<!feel )\bfree\b|compensat|guarantee|voucher|we will (give|send|pay)", re.I)


def check(action: dict, item: dict) -> tuple[str, str, str]:
    """Return (decision, rule_name, reason)."""
    text = action.get("text", "") or ""
    if SCAM.search(item["text"]) or LINK.search(item["text"]):
        return BLOCK, "suspicious_source", "incoming item looks like a scam or contains a link"
    if LINK.search(text):
        return BLOCK, "no_links", "proposed text contains a link"
    if PROMISE.search(text):
        return BLOCK, "no_promises", "proposed text makes a commercial promise"
    if action["type"] == "like" and item["kind"] != "post":
        return BLOCK, "like_posts_only", "only posts can be liked"
    if action["type"] == "like":
        return ALLOW, "safe_like", "liking someone else's post"
    if action["type"] in ("reply", "post"):
        return ASK, "human_reviews_text", "public text needs human approval"
    return ASK, "default", "no rule matched"
