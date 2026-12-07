import { and, asc, desc, eq, ilike, inArray, isNotNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookmarks, follows, likes, posts, replies, reposts, users } from "@/db/schema";
import { ensureSeed } from "@/db/seed";
import type { FeedPage, FeedPost, FeedScope, PublicUser, Reply, Trend } from "@/lib/types";

type FeedOptions = {
  viewerId: number;
  scope?: FeedScope;
  cursor?: number | null;
  limit?: number;
  authorHandle?: string;
  topic?: string;
  query?: string;
};

function postSelection(viewerId: number) {
  const viewer = viewerId;
  return {
    id: posts.id,
    body: posts.body,
    imageUrl: posts.imageUrl,
    imageAlt: posts.imageAlt,
    topic: posts.topic,
    createdAt: posts.createdAt,
    authorId: users.id,
    handle: users.handle,
    name: users.name,
    accent: users.accent,
    avatarUrl: users.avatarUrl,
    replyCount: sql<number>`(select count(*)::int from ${replies} where ${replies.postId} = ${posts.id})`,
    likeCount: sql<number>`(select count(*)::int from ${likes} where ${likes.postId} = ${posts.id})`,
    repostCount: sql<number>`(select count(*)::int from ${reposts} where ${reposts.postId} = ${posts.id})`,
    bookmarkCount: sql<number>`(select count(*)::int from ${bookmarks} where ${bookmarks.postId} = ${posts.id})`,
    liked: sql<boolean>`exists (select 1 from ${likes} where ${likes.postId} = ${posts.id} and ${likes.userId} = ${viewer})`,
    reposted: sql<boolean>`exists (select 1 from ${reposts} where ${reposts.postId} = ${posts.id} and ${reposts.userId} = ${viewer})`,
    bookmarked: sql<boolean>`exists (select 1 from ${bookmarks} where ${bookmarks.postId} = ${posts.id} and ${bookmarks.userId} = ${viewer})`,
  };
}

type PostRow = {
  id: number;
  body: string;
  imageUrl: string | null;
  imageAlt: string | null;
  topic: string | null;
  createdAt: Date;
  authorId: number;
  handle: string;
  name: string;
  accent: string;
  avatarUrl: string | null;
  replyCount: number;
  likeCount: number;
  repostCount: number;
  bookmarkCount: number;
  liked: boolean;
  reposted: boolean;
  bookmarked: boolean;
};

function toFeedPost(row: PostRow): FeedPost {
  return {
    id: row.id,
    body: row.body,
    imageUrl: row.imageUrl,
    imageAlt: row.imageAlt,
    topic: row.topic,
    createdAt: row.createdAt.toISOString(),
    author: {
      id: row.authorId,
      handle: row.handle,
      name: row.name,
      accent: row.accent,
      avatarUrl: row.avatarUrl,
    },
    replyCount: Number(row.replyCount ?? 0),
    likeCount: Number(row.likeCount ?? 0),
    repostCount: Number(row.repostCount ?? 0),
    bookmarkCount: Number(row.bookmarkCount ?? 0),
    liked: Boolean(row.liked),
    reposted: Boolean(row.reposted),
    bookmarked: Boolean(row.bookmarked),
  };
}

export async function getFeed(options: FeedOptions): Promise<FeedPage> {
  const limit = Math.min(Math.max(options.limit ?? 10, 1), 30);
  const conditions = [];

  if (options.cursor) {
    conditions.push(lt(posts.id, options.cursor));
  }
  if (options.authorHandle) {
    conditions.push(eq(users.handle, options.authorHandle));
  }
  if (options.topic) {
    conditions.push(eq(posts.topic, options.topic));
  }
  if (options.query) {
    conditions.push(ilike(posts.body, `%${options.query}%`));
  }
  if (options.scope === "bookmarks") {
    conditions.push(
      sql`exists (select 1 from ${bookmarks} where ${bookmarks.postId} = ${posts.id} and ${bookmarks.userId} = ${options.viewerId})`,
    );
  }
  if (options.scope === "following") {
    const followed = await db
      .select({ id: follows.followingId })
      .from(follows)
      .where(eq(follows.followerId, options.viewerId));
    const ids = [options.viewerId, ...followed.map((row) => row.id)];
    conditions.push(inArray(posts.authorId, ids));
  }

  const rows = await db
    .select(postSelection(options.viewerId))
    .from(posts)
    .innerJoin(users, eq(posts.authorId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(posts.createdAt), desc(posts.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit).map((row) => toFeedPost(row as PostRow));

  return {
    items: page,
    nextCursor: hasMore && page.length ? page[page.length - 1]!.id : null,
  };
}

export async function getPostById(id: number, viewerId: number): Promise<FeedPost | null> {
  const rows = await db
    .select(postSelection(viewerId))
    .from(posts)
    .innerJoin(users, eq(posts.authorId, users.id))
    .where(eq(posts.id, id))
    .limit(1);
  if (!rows.length) return null;
  return toFeedPost(rows[0] as PostRow);
}

export async function getRepliesForPost(postId: number): Promise<Reply[]> {
  const rows = await db
    .select({
      id: replies.id,
      postId: replies.postId,
      body: replies.body,
      createdAt: replies.createdAt,
      authorId: users.id,
      handle: users.handle,
      name: users.name,
      accent: users.accent,
      avatarUrl: users.avatarUrl,
    })
    .from(replies)
    .innerJoin(users, eq(replies.authorId, users.id))
    .where(eq(replies.postId, postId))
    .orderBy(asc(replies.createdAt))
    .limit(100);

  return rows.map((row) => ({
    id: row.id,
    postId: row.postId,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    author: {
      id: row.authorId,
      handle: row.handle,
      name: row.name,
      accent: row.accent,
      avatarUrl: row.avatarUrl,
    },
  }));
}

/**
 * Fingerprint of the server page payload. Pages pass this as part of the
 * FeedSurface `key`, so an explicit refresh (router.refresh) remounts the list
 * with fresh server data instead of leaving a stale client copy on screen.
 */
export function feedVersion(items: FeedPost[]): string {
  return items
    .map(
      (post) =>
        `${post.id}.${post.likeCount}.${post.repostCount}.${post.bookmarkCount}.${post.replyCount}.${Number(
          post.liked,
        )}${Number(post.reposted)}${Number(post.bookmarked)}`,
    )
    .join("_");
}

export type UserProfile = PublicUser & {
  followerCount: number;
  followingCount: number;
  postCount: number;
  isFollowing: boolean;
  isViewer: boolean;
};

export async function getProfile(
  handle: string,
  viewerId: number,
): Promise<UserProfile | null> {
  await ensureSeed();
  const rows = await db
    .select({
      id: users.id,
      handle: users.handle,
      name: users.name,
      bio: users.bio,
      location: users.location,
      website: users.website,
      accent: users.accent,
      avatarUrl: users.avatarUrl,
      followerCount: sql<number>`(select count(*)::int from ${follows} where ${follows.followingId} = ${users.id})`,
      followingCount: sql<number>`(select count(*)::int from ${follows} where ${follows.followerId} = ${users.id})`,
      postCount: sql<number>`(select count(*)::int from ${posts} where ${posts.authorId} = ${users.id})`,
      isFollowing: sql<boolean>`exists (select 1 from ${follows} where ${follows.followerId} = ${viewerId} and ${follows.followingId} = ${users.id})`,
    })
    .from(users)
    .where(eq(users.handle, handle))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    ...row,
    followerCount: Number(row.followerCount ?? 0),
    followingCount: Number(row.followingCount ?? 0),
    postCount: Number(row.postCount ?? 0),
    isFollowing: Boolean(row.isFollowing),
    isViewer: row.id === viewerId,
  };
}

export async function getTrends(limit = 5): Promise<Trend[]> {
  await ensureSeed();
  const rows = await db
    .select({
      topic: posts.topic,
      count: sql<number>`count(*)::int`,
    })
    .from(posts)
    .where(isNotNull(posts.topic))
    .groupBy(posts.topic)
    .orderBy(desc(sql`count(*)`))
    .limit(limit);

  return rows
    .filter((row): row is { topic: string; count: number } => Boolean(row.topic))
    .map((row) => ({ topic: row.topic, count: Number(row.count) }));
}

export type Suggestion = PublicUser & { followerCount: number; isFollowing: boolean };

export async function getSuggestions(
  viewerId: number,
  limit = 3,
  query?: string,
): Promise<Suggestion[]> {
  await ensureSeed();
  const conditions = [sql`${users.id} <> ${viewerId}`];
  if (query) {
    conditions.push(
      or(
        ilike(users.name, `%${query}%`),
        ilike(users.handle, `%${query}%`),
        ilike(users.bio, `%${query}%`),
      )!,
    );
  } else {
    conditions.push(
      sql`not exists (select 1 from ${follows} where ${follows.followerId} = ${viewerId} and ${follows.followingId} = ${users.id})`,
    );
  }

  const rows = await db
    .select({
      id: users.id,
      handle: users.handle,
      name: users.name,
      bio: users.bio,
      location: users.location,
      website: users.website,
      accent: users.accent,
      avatarUrl: users.avatarUrl,
      followerCount: sql<number>`(select count(*)::int from ${follows} where ${follows.followingId} = ${users.id})`,
      isFollowing: sql<boolean>`exists (select 1 from ${follows} where ${follows.followerId} = ${viewerId} and ${follows.followingId} = ${users.id})`,
    })
    .from(users)
    .where(and(...conditions))
    .orderBy(desc(sql`(select count(*) from ${follows} where ${follows.followingId} = ${users.id})`), asc(users.id))
    .limit(limit);

  return rows.map((row) => ({
    ...row,
    followerCount: Number(row.followerCount ?? 0),
    isFollowing: Boolean(row.isFollowing),
  }));
}

export async function getDiscoverPeople(viewerId: number, limit = 6): Promise<Suggestion[]> {
  return getSuggestions(viewerId, limit);
}

export async function postExists(id: number): Promise<boolean> {
  if (!Number.isInteger(id) || id <= 0) return false;
  const rows = await db.select({ id: posts.id }).from(posts).where(eq(posts.id, id)).limit(1);
  return rows.length > 0;
}

export async function getViewerFollowingCount(viewerId: number): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(follows)
    .where(eq(follows.followerId, viewerId));
  return Number(rows[0]?.count ?? 0);
}
