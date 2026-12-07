import os

from openai import OpenAI
from openai.types.chat import ChatCompletionMessageParam

MODEL = "deepseek-4-1-flash-1017"

client = OpenAI(
    base_url=f"{os.environ['VERDA_INFERENCE_BASE_URL']}/v1",
    api_key=os.environ["VERDA_INFERENCE_API_KEY"],
)


def chat(messages: list[ChatCompletionMessageParam], max_tokens: int = 2048) -> str:
    resp = client.chat.completions.create(model=MODEL, messages=messages, max_tokens=max_tokens)
    msg = resp.choices[0].message
    return msg.content or getattr(msg, "reasoning_content", None) or ""


if __name__ == "__main__":
    print(chat([{"role": "user", "content": "What is the best viewpoint in Helsinki?"}]))
