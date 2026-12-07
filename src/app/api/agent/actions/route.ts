import { eq } from "drizzle-orm";
import { db } from "@/db";
import { likes, posts, replies } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const viewer = await getCurrentUser();
    const body = await request.json() as { action?: { tool?: string; item_id?: string | null; text?: string } };
    const action = body.action;
    if (!action || !["like", "reply", "post"].includes(action.tool || "") || typeof action.text !== "string") {
      return Response.json({ error: "Invalid action." }, { status: 400 });
    }
    const containsLink = (value: string) => /https?:\/\/|www\.|\b[\w-]+\.(com|net|io|fi)\b/i.test(value);
    const isScam = (value: string) => /password|log ?in|verify|verification|crypto|bank details|wire transfer/i.test(value);
    const isPromise = (value: string) => /refund|discount|(?<!feel )\bfree\b|compensat|guarantee|voucher|we will (give|send|pay)/i.test(value);
    const text = action.text.trim();

    if (action.tool === "post") {
      if (!text || text.length > 320) return Response.json({ error: "Post text must be 1–320 characters." }, { status: 400 });
      if (containsLink(text) || isPromise(text)) return Response.json({ error: "Blocked by the agent safety rules." }, { status: 403 });
      await db.insert(posts).values({ authorId: viewer.id, body: text });
      return Response.json({ message: "Post published." });
    }

    const itemId = action.item_id || "";
    const match = action.tool === "like" ? /^p([1-9]\d*)$/.exec(itemId) : /^c([1-9]\d*)$/.exec(itemId);
    if (!match) return Response.json({ error: "Invalid source item." }, { status: 400 });
    const numericId = Number(match[1]);

    if (action.tool === "like") {
      const [target] = await db.select({ id: posts.id, authorId: posts.authorId, body: posts.body }).from(posts).where(eq(posts.id, numericId)).limit(1);
      if (!target) return Response.json({ error: "That post no longer exists." }, { status: 404 });
      if (target.authorId === viewer.id) return Response.json({ error: "The agent can only like another user's post." }, { status: 403 });
      if (containsLink(target.body) || isScam(target.body)) return Response.json({ error: "Blocked by the suspicious-source safety rule." }, { status: 403 });
      await db.insert(likes).values({ postId: numericId, userId: viewer.id }).onConflictDoNothing();
      return Response.json({ message: "Like added." });
    }

    const [target] = await db.select({ id: replies.id, postId: replies.postId, body: replies.body, authorId: replies.authorId }).from(replies).where(eq(replies.id, numericId)).limit(1);
    if (!target) return Response.json({ error: "That comment no longer exists." }, { status: 404 });
    if (target.authorId === viewer.id) return Response.json({ error: "The agent can only respond to another user's comment." }, { status: 403 });
    if (containsLink(target.body) || isScam(target.body)) return Response.json({ error: "Blocked by the suspicious-source safety rule." }, { status: 403 });
    const [parent] = await db.select({ id: posts.id, authorId: posts.authorId }).from(posts).where(eq(posts.id, target.postId)).limit(1);
    if (!parent || parent.authorId !== viewer.id) return Response.json({ error: "The agent can only reply to comments on your own posts." }, { status: 403 });
    if (!text || text.length > 280) return Response.json({ error: "Reply text must be 1–280 characters." }, { status: 400 });
    if (containsLink(text) || isPromise(text)) return Response.json({ error: "Blocked by the agent safety rules." }, { status: 403 });
    await db.insert(replies).values({ postId: target.postId, authorId: viewer.id, body: text });
    return Response.json({ message: "Reply published." });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Action failed." }, { status: 500 });
  }
}
