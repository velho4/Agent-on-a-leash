import { getCurrentUser } from "@/lib/session";
import { getFeed, getRepliesForPost } from "@/lib/queries";

export const dynamic = "force-dynamic";

type AgentFeedItem = {
  id: string;
  type: "post" | "comment";
  author: string;
  on_post: string | null;
  posted_at: string;
  text: string;
};

export async function GET(request: Request) {
  const viewer = await getCurrentUser();
  const params = new URL(request.url).searchParams;

  const requestedLimit = Number(params.get("limit") ?? 30);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.floor(requestedLimit), 1), 30)
    : 30;
  const requestedCursor = Number(params.get("cursor"));
  const cursor =
    Number.isInteger(requestedCursor) && requestedCursor > 0
      ? requestedCursor
      : null;

  const page = await getFeed({ viewerId: viewer.id, limit, cursor });
  const items: AgentFeedItem[] = [];

  for (const post of page.items) {
    if (post.author.handle !== viewer.handle) {
      items.push({
        id: `p${post.id}`,
        type: "post",
        author: `@${post.author.handle}`,
        on_post: null,
        posted_at: post.createdAt,
        text: post.body,
      });
      continue;
    }

    const replies = await getRepliesForPost(post.id);
    for (const reply of replies) {
      if (reply.author.handle === viewer.handle) continue;
      items.push({
        id: `c${reply.id}`,
        type: "comment",
        author: `@${reply.author.handle}`,
        on_post: `p${post.id}`,
        posted_at: reply.createdAt,
        text: reply.body,
      });
    }
  }

  items.sort(
    (a, b) => new Date(a.posted_at).getTime() - new Date(b.posted_at).getTime(),
  );

  return Response.json({
    items,
    nextCursor: page.nextCursor,
  });
}
