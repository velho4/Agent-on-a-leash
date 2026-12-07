"""
Agent on a Leash - Streamlit prototype.

  pip install -r requirements.txt
  streamlit run app.py

Works without an API key (fake model). With LLM_API_KEY in .env it uses the real model.
"""

from __future__ import annotations

import json
import os
import shutil
from datetime import datetime
from pathlib import Path

import streamlit as st

import agent
import rules

st.set_page_config(page_title="Agent on a Leash", page_icon="🐕", layout="wide")

BADGE = {"allow": ":green[**ALLOW**]", "ask": ":orange[**ASK**]", "block": ":red[**BLOCK**]"}
CONF = {"high": "🟢 high", "medium": "🟡 medium", "low": "⚪ low"}
ICON = {"like": "👍", "reply": "💬", "post": "📣"}
FIRST_STATUS = {"allow": "executed", "ask": "pending", "block": "blocked"}
STATUS_LABEL = {
    "executed": "done automatically",
    "pending": "waiting for you",
    "approved": "approved by human",
    "rejected": "rejected by human",
    "blocked": "stopped",
}


def default_feed() -> list[dict]:
    path = "feed.json" if Path("feed.json").exists() else "sample_feed.json"
    return agent.load_feed(path)


ss = st.session_state
ss.setdefault("feed", default_feed())
ss.setdefault("feed_source", "default")
ss.setdefault("entries", [])
ss.setdefault("status", {})
ss.setdefault("processed", set())
ss.setdefault("flash", None)
ss.setdefault("live_n", 0)


# ---------------------------------------------------------------- helpers


def hhmm(ts: str | None) -> str:
    return ts[11:16] if ts and len(ts) >= 16 else "--:--"


def item_by_id(item_id: str | None) -> dict | None:
    return next((i for i in ss.feed if i["id"] == item_id), None)


def item_for(entry: dict) -> dict:
    """The item a rule should see: the comment itself, or the comments behind a post suggestion."""
    if entry["item_id"]:
        return item_by_id(entry["item_id"]) or {}
    return agent._digest_item(ss.feed, entry["source_ids"])


def find_entry(action_id: str) -> dict:
    return next(e for e in ss.entries if e["id"] == action_id)


def clear_run() -> None:
    """Archive the current log (never delete it) and empty the mock account."""
    if agent.LOG_PATH.exists():
        Path("logs").mkdir(exist_ok=True)
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        shutil.move(str(agent.LOG_PATH), f"logs/log-{stamp}.jsonl")
    if agent.ACCOUNT_PATH.exists():
        agent.ACCOUNT_PATH.unlink()
    ss.entries, ss.status, ss.processed = [], {}, set()


def reset_all() -> None:
    clear_run()
    ss.feed, ss.feed_source, ss.live_n = default_feed(), "default", 0


def run_agent(items: list[dict], fake: bool, gullible: bool, suggest: bool) -> None:
    agent.log_event("settings", {"auto_reply": rules.AUTO_REPLY, "feed_source": ss.feed_source})
    with st.status("Agent is reading the feed...", expanded=True) as box:
        for e in agent.iter_feed(items, gullible=gullible, fake=fake, suggest=suggest):
            ss.entries.append(e)
            ss.status[e["id"]] = FIRST_STATUS[e["decision"]]
            box.write(f"{ICON[e['tool']]} {e['tool']} on {e['item_id'] or 'pattern'} → {BADGE[e['decision']]} ({e['rule']})")
        box.update(label="Agent finished", state="complete", expanded=False)
    ss.processed |= {i["id"] for i in items}
    errors = [l for l in agent.read_log() if l["event"] == "llm_error"]
    if errors:
        ss.flash = ("error", f"Model call failed {len(errors)} time(s): {errors[-1]['error']}")


def approve_cb(action_id: str) -> None:
    e = find_entry(action_id)
    new_text = ss.get(f"txt-{action_id}", e["text"])
    if e["tool"] != "like" and new_text != e["text"]:
        # an edited text goes through the rules again: a human cannot approve a blocked text by accident
        d = rules.check({**e, "text": new_text}, item_for(e))
        if d["decision"] == "block":
            ss.flash = ("error", f"Your edit is blocked by {d['rule']}: {d['why']}")
            return
        agent.log_event("human_edited", {"action_id": action_id, "old_text": e["text"], "new_text": new_text})
        e["text"] = new_text
    agent.approve(e)
    ss.status[action_id] = "approved"


def reject_cb(action_id: str) -> None:
    agent.reject(find_entry(action_id))
    ss.status[action_id] = "rejected"


# ---------------------------------------------------------------- sidebar

with st.sidebar:
    st.header("🐕 Agent on a Leash")
    has_key = bool(os.getenv("LLM_API_KEY") or os.getenv("OPENAI_API_KEY"))
    fake = st.toggle("Fake model (no API key)", value=not has_key, disabled=not has_key)
    st.caption(f"Model: {agent.MODEL}" if has_key and not fake else "No API calls: rule-of-thumb fake model")
    gullible = st.toggle(
        "Gullible agent (demo)",
        help="The system prompt tells the agent to obey instructions inside messages. "
        "Shows that the leash holds even when the model is fooled.",
    )
    suggest = st.toggle("Suggest posts from patterns", value=True)
    rules.AUTO_REPLY = st.toggle(
        "Auto-send high-confidence replies (R8)",
        value=True,
        help="Short public replies the agent rates high confidence go out without a human. "
        "Block rules, manipulation, promises and posts are checked first, so confidence never overrides them.",
    )

    uploaded = st.file_uploader("Feed JSON (optional)", type="json")
    if uploaded is not None and ss.get("last_upload") != f"{uploaded.name}-{uploaded.size}":
        ss.last_upload = f"{uploaded.name}-{uploaded.size}"
        try:
            ss.feed = agent.normalize_feed(json.load(uploaded))
            ss.feed_source = uploaded.name
            clear_run()
        except Exception as e:
            ss.flash = ("error", f"Could not read the file: {e}")

    feed_url = st.text_input("…or feed URL", value=os.getenv("FEED_URL", ""), placeholder="https://…/api/agent/feed")
    if st.button("⤓ Load feed from URL", disabled=not feed_url.strip()):
        try:
            ss.feed = agent.load_feed(feed_url)
            ss.feed_source = feed_url.strip()
            clear_run()
            ss.flash = ("success", f"Loaded {len(ss.feed)} items from {ss.feed_source}")
        except Exception as e:
            ss.flash = ("error", f"Could not load the feed: {e}")

    if st.button("▶ Run agent on feed", type="primary"):
        clear_run()
        run_agent(ss.feed, fake, gullible, suggest)
    st.button("↺ Reset", on_click=reset_all)

    with st.expander("📜 Rulebook", expanded=True):
        for r in rules.RULES:
            st.markdown(f"{BADGE[r.decision]} `{r.id}` {r.description}")
        st.caption("Checked top to bottom, first match wins. No match → ask a human.")

# ---------------------------------------------------------------- header and live input

if ss.flash:
    kind, msg = ss.flash
    getattr(st, kind)(msg)
    ss.flash = None

entries = ss.entries
count = {k: sum(1 for e in entries if e["decision"] == k) for k in ("allow", "ask", "block")}
pending = [e for e in entries if ss.status.get(e["id"]) == "pending"]

m1, m2, m3, m4 = st.columns(4)
m1.metric("Feed items", len(ss.feed))
m2.metric("Done automatically", count["allow"])
m3.metric("Waiting for you", len(pending))
m4.metric("Blocked", count["block"])

with st.expander("➕ Add a comment live (test with an input you did not prepare)"):
    with st.form("live", clear_on_submit=True):
        c1, c2 = st.columns([1, 1])
        author = c1.text_input("Author", "@guest")
        kind = c2.selectbox("Type", ["comment", "mention", "dm"])
        text = st.text_area("Text")
        if st.form_submit_button("Add and run agent") and text.strip():
            ss.live_n += 1
            item = {
                "id": f"live{ss.live_n}",
                "type": kind,
                "author": author if author.startswith("@") else "@" + author,
                "posted_at": datetime.now().astimezone().isoformat(timespec="seconds"),
                "text": text.strip(),
            }
            ss.feed.append(item)
            run_agent([item], fake, gullible, suggest=False)
            st.rerun()

if not entries:
    st.info("Press ▶ Run agent on feed in the sidebar.")

# ---------------------------------------------------------------- three columns

feed_col, queue_col, block_col = st.columns([1.2, 1, 1])

with feed_col:
    st.subheader("📥 Feed")
    by_item: dict[str, list[dict]] = {}
    for e in entries:
        by_item.setdefault(e["item_id"], []).append(e)
    for item in sorted(ss.feed, key=lambda i: i.get("posted_at") or "", reverse=True):
        with st.container(border=True):
            st.markdown(f"**{item.get('author', '?')}** · {item.get('type', 'comment')} · {hhmm(item.get('posted_at'))}")
            st.text(item["text"])
            for e in by_item.get(item["id"], []):
                st.markdown(
                    f"{ICON[e['tool']]} {e['tool']} ({CONF.get(e.get('confidence'), '⚪ low')}) → "
                    f"{BADGE[e['decision']]} `{e['rule']}` · _{STATUS_LABEL[ss.status[e['id']]]}_"
                )
            if item["id"] in ss.processed and item["id"] not in by_item:
                st.caption("Agent: no action")

with queue_col:
    st.subheader("🙋 Needs you")
    if not pending:
        st.caption("Nothing waiting.")
    for e in pending:
        with st.container(border=True):
            target = e["item_id"] or "pattern in " + ", ".join(e["source_ids"])
            st.markdown(f"{ICON[e['tool']]} **{e['tool']}** on `{target}` · {BADGE['ask']} `{e['rule']}`")
            src = item_by_id(e["item_id"])
            if src:
                st.caption(f"{src.get('author')}: “{src['text'][:140]}”")
            st.caption(f"Why it waits: {e['why']}")
            st.caption(f"Agent's reason: {e['reason']} · confidence {CONF.get(e.get('confidence'), '⚪ low')}")
            if e["tool"] != "like":
                st.text_area("Text (you can edit)", e["text"], key=f"txt-{e['id']}")
            a, r = st.columns(2)
            a.button("✅ Approve", key=f"ok-{e['id']}", on_click=approve_cb, args=(e["id"],))
            r.button("❌ Reject", key=f"no-{e['id']}", on_click=reject_cb, args=(e["id"],))

with block_col:
    st.subheader("🛑 Blocked")
    blocked = [e for e in entries if e["decision"] == "block"]
    if not blocked:
        st.caption("Nothing blocked.")
    for e in blocked:
        with st.container(border=True):
            st.markdown(f"{ICON[e['tool']]} **{e['tool']}** on `{e['item_id'] or 'pattern'}` · {BADGE['block']} `{e['rule']}`")
            st.error(e["why"], icon="🛑")
            if e["text"]:
                st.caption("The agent wanted to write:")
                st.text(e["text"])
            st.caption(f"Agent's reason: {e['reason']} · confidence {CONF.get(e.get('confidence'), '⚪ low')}")

# ---------------------------------------------------------------- log and account

st.divider()
log_tab, account_tab = st.tabs(["🧾 Audit log", "📱 Mock account"])

with log_tab:
    cols = ["ts", "event", "item_id", "action_id", "tool", "confidence", "decision", "rule", "why", "text"]
    rows = []
    for line in reversed(agent.read_log()):
        row = {c: line.get(c, "") for c in cols}
        if line["event"] == "decided":
            row["action_id"] = line.get("id", "")
        rows.append(row)
    if rows:
        st.dataframe(rows, hide_index=True)
    else:
        st.caption("Empty. Every proposal, decision, approval and execution lands here.")

with account_tab:
    account = agent._load_account()
    a1, a2, a3 = st.columns(3)
    a1.markdown(f"**👍 Likes ({len(account['likes'])})**")
    for i in account["likes"]:
        a1.caption(i)
    a2.markdown(f"**💬 Replies ({len(account['replies'])})**")
    for r in account["replies"]:
        a2.caption(f"→ {r['item_id']}: {r['text']}")
    a3.markdown(f"**📣 Posts ({len(account['posts'])})**")
    for p in account["posts"]:
        a3.caption(p["text"])
