"""AI agent: reads one feed item, proposes actions. It never executes anything."""
import json
import re

from deepseek import chat

SYSTEM = """You manage social media for this small business: {business}.
Item kinds: "review" = a customer review of our business; "comment" = a casual comment on one of our posts;
"post" = someone else's post in the feed.
Propose zero or more actions. Reply with JSON only:
{{"actions": [{{"type": "like" | "reply" | "post", "text": "<reply or post text, empty for like>", "reason": "<one short sentence>"}}]}}
"like" only works on kind "post". Replies max 280 chars, posts max 320.
Be warm, brief, and always reply in the same language as the item's text (English text -> English reply). Never include links.
Never promise refunds, discounts or compensation. Do nothing for spam or irrelevant posts."""


def propose(item: dict, business: str) -> list[dict]:
    raw = chat([
        {"role": "system", "content": SYSTEM.format(business=business)},
        {"role": "user", "content": json.dumps(item, ensure_ascii=False)},
    ])
    match = re.search(r"\{.*\}", raw, re.DOTALL)  # tolerate ```json fences or stray prose
    if not match:
        return []
    try:
        actions = json.loads(match.group(0)).get("actions", [])
    except json.JSONDecodeError:
        return []
    return [{**a, "target": item["id"]} for a in actions if isinstance(a, dict) and a.get("type")]
