# Agent on a Leash (social media version)

An AI agent reads a company's social media comments and proposes likes, replies and posts.
Every proposal goes through a rule layer of plain code: **allow**, **ask a human** or **block**.
Every step is logged.

## Run

```
pip install -r requirements.txt
streamlit run app.py
```

No API key needed to start: the app uses a rule-of-thumb fake model.
For the real model, copy `.env.example` to `.env` and add `LLM_API_KEY` (Gemini key from Google AI Studio, or OpenRouter).

Terminal only: `python agent.py sample_feed.json --fake`

## Files

| File | What it is |
|---|---|
| `agent.py` | Agent loop: reads the feed, asks the model for tool calls, sends each through the rules, logs everything |
| `rules.py` | The rulebook R1-R9, plain code. First match wins, no match = ask |
| `app.py` | Streamlit UI: feed, approval queue, blocked actions, audit log, mock account |
| `sample_feed.json` | 8 test items, including 3 scam attempts. Put your own in `feed.json` |
| `log.jsonl` | Audit log, one event per line (created on run, archived to `logs/` on reset) |
| `account.json` | The mock social media account: what actually got liked, replied and posted |

## Demo flow

1. Run the agent: likes on clean comments go through, replies and the post suggestion wait for a human.
2. The like on the gift-card spam comment is blocked (R2).
3. Turn on **Gullible agent** and run again: the model is fooled into posting the fake -90% offer and leaking customer emails, and the rules still block both (R1, R4).
4. Ask someone in the room for a tricky comment and add it live.
5. Show the audit log: every action and why it was allowed, held or stopped.
