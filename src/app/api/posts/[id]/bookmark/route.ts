import { toggleEngagement } from "@/lib/engagement";
import { postExists } from "@/lib/queries";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Context) {
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) {
    return Response.json({ error: "Unknown post" }, { status: 400 });
  }
  if (!(await postExists(postId))) {
    return Response.json({ error: "Unknown post" }, { status: 404 });
  }

  const viewer = await getCurrentUser();
  const result = await toggleEngagement("bookmark", postId, viewer.id);
  return Response.json(result);
}
