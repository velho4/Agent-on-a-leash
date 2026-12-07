import { sql } from "drizzle-orm";
import { db } from "@/db";

export type EngagementKind = "like" | "repost" | "bookmark";

const TABLES: Record<EngagementKind, string> = {
  like: "likes",
  repost: "reposts",
  bookmark: "bookmarks",
};

/**
 * Toggles a like / repost / bookmark row for the viewer and returns the fresh
 * state so the client can settle perfect UI without a second request.
 */
export async function toggleEngagement(
  kind: EngagementKind,
  postId: number,
  userId: number,
): Promise<{ active: boolean; count: number }> {
  const table = sql.raw(TABLES[kind]);

  const removed = await db.execute<{ id: number }>(
    sql`delete from ${table} where post_id = ${postId} and user_id = ${userId} returning id`,
  );

  const active = removed.rows.length === 0;

  if (active) {
    await db.execute(
      sql`insert into ${table} (post_id, user_id) values (${postId}, ${userId}) on conflict do nothing`,
    );
  }

  const counts = await db.execute<{ count: number }>(
    sql`select count(*)::int as count from ${table} where post_id = ${postId}`,
  );

  return { active, count: Number(counts.rows[0]?.count ?? 0) };
}

export async function toggleFollow(
  followerId: number,
  followingId: number,
): Promise<{ following: boolean; followerCount: number }> {
  if (followerId === followingId) {
    throw new Error("You cannot follow yourself");
  }

  const removed = await db.execute<{ id: number }>(
    sql`delete from follows where follower_id = ${followerId} and following_id = ${followingId} returning id`,
  );

  const following = removed.rows.length === 0;

  if (following) {
    await db.execute(
      sql`insert into follows (follower_id, following_id) values (${followerId}, ${followingId}) on conflict do nothing`,
    );
  }

  const counts = await db.execute<{ count: number }>(
    sql`select count(*)::int as count from follows where following_id = ${followingId}`,
  );

  return { following, followerCount: Number(counts.rows[0]?.count ?? 0) };
}
