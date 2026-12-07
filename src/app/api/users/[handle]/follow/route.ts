import { toggleFollow } from "@/lib/engagement";
import { getViewerFollowingCount } from "@/lib/queries";
import { getCurrentUser, getUserByHandle } from "@/lib/session";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ handle: string }> };

export async function POST(_request: Request, { params }: Context) {
  const { handle } = await params;
  const target = await getUserByHandle(handle);
  if (!target) return Response.json({ error: "Unknown person" }, { status: 404 });

  const viewer = await getCurrentUser();
  if (viewer.id === target.id) {
    return Response.json({ error: "You already follow yourself." }, { status: 400 });
  }

  const result = await toggleFollow(viewer.id, target.id);
  const viewerFollowingCount = await getViewerFollowingCount(viewer.id);

  return Response.json({ ...result, viewerFollowingCount });
}
