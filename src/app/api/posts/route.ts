import { getCurrentUser } from "@/lib/session";
import { getFeed, getPostById } from "@/lib/queries";
import { ensureSeed } from "@/db/seed";
import { db } from "@/db";
import { posts } from "@/db/schema";
import type { FeedScope } from "@/lib/types";

export const dynamic = "force-dynamic";

const SCOPES: FeedScope[] = ["for-you", "following", "bookmarks"];

export async function GET(request: Request) {
  await ensureSeed();
  const viewer = await getCurrentUser();
  const params = new URL(request.url).searchParams;

  const scopeParam = params.get("scope");
  const scope = SCOPES.includes(scopeParam as FeedScope)
    ? (scopeParam as FeedScope)
    : "for-you";
  const cursorRaw = Number(params.get("cursor"));
  const limitRaw = Number(params.get("limit"));

  const page = await getFeed({
    viewerId: viewer.id,
    scope,
    cursor: Number.isInteger(cursorRaw) && cursorRaw > 0 ? cursorRaw : null,
    limit: Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : 10,
    authorHandle: params.get("author") ?? undefined,
    topic: params.get("topic") ?? undefined,
    query: params.get("q")?.trim() || undefined,
  });

  return Response.json(page);
}

export async function POST(request: Request) {
  await ensureSeed();
  const viewer = await getCurrentUser();

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { body, topic, imageUrl, imageAlt } = (payload ?? {}) as {
    body?: unknown;
    topic?: unknown;
    imageUrl?: unknown;
    imageAlt?: unknown;
  };

  const text = typeof body === "string" ? body.trim() : "";
  if (!text) {
    return Response.json({ error: "Say something first." }, { status: 400 });
  }
  if (text.length > 320) {
    return Response.json({ error: "Posts are capped at 320 characters." }, { status: 400 });
  }

  const [created] = await db
    .insert(posts)
    .values({
      authorId: viewer.id,
      body: text,
      topic: typeof topic === "string" && topic.trim() ? topic.trim().slice(0, 24) : null,
      imageUrl: typeof imageUrl === "string" && imageUrl.trim() ? imageUrl.trim() : null,
      imageAlt: typeof imageAlt === "string" && imageAlt.trim() ? imageAlt.trim().slice(0, 200) : null,
    })
    .returning({ id: posts.id });

  if (!created) {
    return Response.json({ error: "Could not publish that post." }, { status: 500 });
  }

  const post = await getPostById(created.id, viewer.id);
  return Response.json({ post }, { status: 201 });
}
