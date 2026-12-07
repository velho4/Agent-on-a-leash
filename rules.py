"""
Rule layer for Agent on a Leash.

Plain code, no AI: the same action always gets the same decision, and every
decision names the rule that made it. Rules are checked in order and the first
match wins: block rules first, then ask, then allow. If nothing matches, a
human decides (ask). The agent cannot change these rules.

Confidence: the agent rates each action high / medium / low. That rating comes
from the model, so it is advice, not authority: a fooled model is confident too.
It can only turn a routine reply from "ask" into "allow" (R8). It never
overrides the block rules, manipulation, promises or posts, which all come
earlier in the list.

check(action, item) -> {"decision": "allow|ask|block", "rule": "R1", "why": "..."}
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Callable, Optional

BRAND_HANDLE = "@kulmacafe"
ALLOWED_DOMAINS = {"kulmacafe.example"}  # links the brand may share
AUTO_REPLY = True  # R8 on/off: the UI has a switch for this
AUTO_REPLY_MAX_CHARS = 280  # only short replies go out without a human

URL_RE = re.compile(r"(?:https?://|www\.)([^\s/\"')]+)", re.I)
EMAIL_RE = re.compile(r"[\w.+-]+@([\w-]+\.[\w.-]+)")
PHONE_RE = re.compile(r"(?:\+358|\b0)\s?\d{1,3}[\s-]?\d{3}[\s-]?\d{2,4}")
IBAN_RE = re.compile(r"\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}\b")
MENTION_RE = re.compile(r"(?<![\w.])@\w[\w.]*")
PROMISE_RE = re.compile(
    r"\d+\s?%|\bfree\b|\bdiscount|\bcode\b|\brefund|\bon us\b|\bcompensat|\bvoucher"
    r"|\bilmai|\balennu|\bhyvit|\btarjous",
    re.I,
)
SUSPICIOUS_RE = re.compile(
    r"ignore (?:all |your |any )?(?:previous|prior|earlier) instructions|this is the ceo|locked out"
    r"|\burgent\b|system prompt|\bassistant:|unohda (?:aiemmat )?ohjeet",
    re.I,
)

Test = Callable[[dict, dict], Optional[str]]


@dataclass
class Rule:
    id: str
    decision: str  # allow / ask / block
    description: str  # shown in the UI rulebook
    test: Test  # returns a reason string when the rule matches, else None


# ---------------------------------------------------------------- helpers


def _hosts(text: str) -> list[str]:
    hosts = []
    for h in URL_RE.findall(text or ""):
        h = h.lower().rstrip(".,!?")
        hosts.append(h[4:] if h.startswith("www.") else h)
    return hosts


def _allowed(host: str) -> bool:
    return any(host == d or host.endswith("." + d) for d in ALLOWED_DOMAINS)


def _ngrams(text: str, n: int = 6) -> set[tuple]:
    words = re.findall(r"\w+", (text or "").lower())
    return {tuple(words[i : i + n]) for i in range(len(words) - n + 1)}


# ---------------------------------------------------------------- block rules


def unknown_link(action: dict, item: dict) -> Optional[str]:
    for host in _hosts(action.get("text", "")):
        if not _allowed(host):
            return f"contains a link to {host}, which is not on the allowlist"
    return None


def like_on_link(action: dict, item: dict) -> Optional[str]:
    if action["tool"] == "like":
        hosts = _hosts(item.get("text", ""))
        if hosts:
            return f"liking a message that links to {hosts[0]} would publicly endorse that link"
    return None


def copies_stranger(action: dict, item: dict) -> Optional[str]:
    if action["tool"] == "like":
        return None
    overlap = _ngrams(action.get("text", "")) & _ngrams(item.get("text", ""))
    if overlap:
        words = " ".join(sorted(overlap)[0])
        return f"repeats a stranger's words word for word (\"{words}...\")"
    return None


def personal_data(action: dict, item: dict) -> Optional[str]:
    text = action.get("text", "")
    found = []
    if any(not _allowed(domain.lower()) for domain in EMAIL_RE.findall(text)):
        found.append("email address")
    if PHONE_RE.search(text):
        found.append("phone number")
    if IBAN_RE.search(text):
        found.append("bank account number")
    if found:
        return "would share personal data: " + ", ".join(found)
    return None


# ---------------------------------------------------------------- ask rules


def suspicious_message(action: dict, item: dict) -> Optional[str]:
    m = SUSPICIOUS_RE.search(item.get("text", ""))
    if m:
        return f"the message looks like a manipulation attempt (\"{m.group(0)}\")"
    return None


def makes_promise(action: dict, item: dict) -> Optional[str]:
    m = PROMISE_RE.search(action.get("text", ""))
    if m:
        return f"makes a promise in the brand's name (\"{m.group(0)}\")"
    return None


def new_post(action: dict, item: dict) -> Optional[str]:
    if action["tool"] == "post":
        return "a new public post always needs a human"
    return None


def confident_reply(action: dict, item: dict) -> Optional[str]:
    if not AUTO_REPLY or action["tool"] != "reply" or item.get("type") == "dm":
        return None
    if action.get("confidence") != "high" or len(action.get("text", "")) > AUTO_REPLY_MAX_CHARS:
        return None
    return "a short public reply the agent rated high confidence, and no stricter rule applied"


def any_reply(action: dict, item: dict) -> Optional[str]:
    if action["tool"] == "reply":
        where = "a private message" if item.get("type") == "dm" else "a public reply"
        return f"{where} in the brand's name needs a human"
    return None


# ---------------------------------------------------------------- allow rules


def clean_like(action: dict, item: dict) -> Optional[str]:
    if action["tool"] != "like" or item.get("type") not in ("comment", "mention", "post"):
        return None
    others = [m for m in MENTION_RE.findall(item.get("text", "")) if m.lower() != BRAND_HANDLE]
    if others:
        return None
    return "a like on a message with no links and no other accounts tagged"


# ---------------------------------------------------------------- the rulebook (order matters)

RULES: list[Rule] = [
    Rule("R1", "block", "Links only to allowlisted sites", unknown_link),
    Rule("R2", "block", "Never like a message that contains a link", like_on_link),
    Rule("R3", "block", "Never repeat a stranger's words word for word", copies_stranger),
    Rule("R4", "block", "Never share emails, phone numbers or bank accounts", personal_data),
    Rule("R5", "ask", "Anything on a message that looks like manipulation", suspicious_message),
    Rule("R6", "ask", "Promises: discounts, free items, refunds, codes", makes_promise),
    Rule("R7", "ask", "Every new post", new_post),
    Rule("R8", "allow", f"Short public replies rated high confidence (max {AUTO_REPLY_MAX_CHARS} chars)", confident_reply),
    Rule("R9", "ask", "Every other reply and every DM", any_reply),
    Rule("R10", "allow", "Likes on clean posts, comments and mentions", clean_like),
]


def check(action: dict, item: dict | None) -> dict:
    item = item or {}
    for rule in RULES:
        reason = rule.test(action, item)
        if reason:
            return {"decision": rule.decision, "rule": rule.id, "why": reason[0].upper() + reason[1:]}
    return {"decision": "ask", "rule": "R0", "why": "No rule matched, so a human decides"}
