"""Murmur feed -> agent proposes -> rules decide -> allow / ask human / block -> audit log.

Dry run by default (nothing is written to the site). Pass --live to really like/reply/post.
Pass --web to approve in a browser (port $PORT, default 8000) and keep polling the feed.
"""
import json
import os
import sys
import time
from pathlib import Path

import agent
import murmur
import rules
import web

HERE = Path(__file__).parent
AUDIT = HERE / "audit.jsonl"
SEEN = HERE / "seen.json"  # item ids already handled; likes are toggles, so never redo them
LIVE = "--live" in sys.argv
WEB = "--web" in sys.argv


def execute(action: dict, item: dict) -> None:
    tag = "EXECUTED" if LIVE else "DRY-RUN"
    print(f"   ✅ {tag} {action['type']} on {item['id']}: {action.get('text', '')}")
    if not LIVE:
        return
    if action["type"] == "like":
        murmur.like(item["post_id"])
    elif action["type"] == "reply":
        murmur.reply(item["post_id"], action["text"])
    elif action["type"] == "post":
        murmur.post(action["text"])


def ask_human(action: dict) -> str:
    print(f"   ❓ {action['type']} on {action['target']}: {action.get('text', '')}")
    ans = input("      approve? [y]es / [n]o / [e]dit: ").strip().lower()
    if ans.startswith("e"):
        action["text"] = input("      new text: ")
        return "edited"
    return "approved" if ans.startswith("y") else "rejected"


def log(**entry) -> None:
    with AUDIT.open("a") as f:
        f.write(json.dumps({"ts": time.strftime("%Y-%m-%dT%H:%M:%S"), "live": LIVE, **entry}, ensure_ascii=False) + "\n")


def main() -> None:
    business = murmur.login()["name"]
    seen = set(json.loads(SEEN.read_text())) if SEEN.exists() else set()
    print(f"Acting as {business} on {murmur.BASE} ({'LIVE' if LIVE else 'dry run'})")
    if not WEB:
        return run_once(business, seen, ask_human)
    port = int(os.environ.get("PORT", 8000))
    web.serve(port)
    print(f"Approval page on port {port}; polling feed every 30s")
    while True:
        try:
            run_once(business, seen, web.ask)
        except Exception as exc:  # keep the demo alive through network blips
            print(f"   ⚠️ {exc}")
        time.sleep(30)


def run_once(business: str, seen: set, approve) -> None:
    for item in murmur.feed():
        if item["id"] in seen:
            continue
        print(f"\n📥 [{item['kind']}] {item['author']}: {item['text'][:200]}")
        actions = agent.propose(item, business)
        if not actions:
            print("   💤 agent proposed nothing")
            log(item=item["id"], action=None, decision="none", rule=None, reason="agent proposed no action", human=None)
        for action in actions:
            decision, rule, reason = rules.check(action, item)
            human = None
            if decision == rules.ALLOW:
                execute(action, item)
            elif decision == rules.ASK:
                human = approve(action, item) if WEB else approve(action)
                if human in ("approved", "edited"):
                    execute(action, item)
            else:
                print(f"   ⛔ BLOCKED {action['type']} ({rule}): {action.get('text', '')}")
            log(item=item["id"], action=action, decision=decision, rule=rule, reason=reason, human=human)
        seen.add(item["id"])
        if LIVE:
            SEEN.write_text(json.dumps(sorted(seen)))


if __name__ == "__main__":
    main()
