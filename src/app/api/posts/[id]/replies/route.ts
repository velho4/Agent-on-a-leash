import { db } from "@/db";
import { replies } from "@/db/schema";
import { getRepliesForPost, postExists } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

async function resolvePostId(context: Context) {
  const { id } = await context.params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) return null;
  if (!(await postExists(postId))) return null;
  return postId;
}

export async function GET(_request: Request, context: Context) {
  const postId = await resolvePostId(context);
  if (!postId) return Response.json({ error: "Unknown post" }, { status: 404 });

  const items = await getRepliesForPost(postId);
  return Response.json({ items });
}

export async function POST(request: Request, context: Context) {
  const postId = await resolvePostId(context);
  if (!postId) return Response.json({ error: "Unknown post" }, { status: 404 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const body = typeof (payload as { body?: unknown })?.body === "string"
    ? ((payload as { body: string }).body ?? "").trim()
    : "";

  if (!body) return Response.json({ error: "Write a reply first." }, { status: 400 });
  if (body.length > 280) {
    return Response.json({ error: "Replies are capped at 280 characters." }, { status: 400 });
  }

  const viewer = await getCurrentUser();
  const [created] = await db
    .insert(replies)
    .values({ postId, authorId: viewer.id, body })
    .returning({ id: replies.id, createdAt: replies.createdAt });

  if (!created) return Response.json({ error: "Could not save that reply." }, { status: 500 });

  return Response.json(
    {
      reply: {
        id: created.id,
        postId,
        body,
        createdAt: created.createdAt.toISOString(),
        author: {
          id: viewer.id,
          handle: viewer.handle,
          name: viewer.name,
          accent: viewer.accent,
          avatarUrl: viewer.avatarUrl,
        },
      },
    },
    { status: 201 },
  );
}
