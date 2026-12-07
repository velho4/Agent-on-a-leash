export type Accent =
  | "moss"
  | "clay"
  | "ochre"
  | "indigo"
  | "plum"
  | "teal"
  | "olive"
  | "rose";

export type PublicUser = {
  id: number;
  handle: string;
  name: string;
  bio: string;
  location: string | null;
  website: string | null;
  accent: string;
  avatarUrl: string | null;
  followerCount?: number;
  followingCount?: number;
  postCount?: number;
  isFollowing?: boolean;
};

export type FeedPost = {
  id: number;
  body: string;
  imageUrl: string | null;
  imageAlt: string | null;
  topic: string | null;
  createdAt: string;
  author: {
    id: number;
    handle: string;
    name: string;
    accent: string;
    avatarUrl: string | null;
  };
  replyCount: number;
  likeCount: number;
  repostCount: number;
  bookmarkCount: number;
  liked: boolean;
  reposted: boolean;
  bookmarked: boolean;
};

export type FeedPage = {
  items: FeedPost[];
  nextCursor: number | null;
};

export type FeedPostPatch = Partial<
  Pick<
    FeedPost,
    | "liked"
    | "likeCount"
    | "reposted"
    | "repostCount"
    | "bookmarked"
    | "bookmarkCount"
    | "replyCount"
  >
>;

export type Reply = {
  id: number;
  postId: number;
  body: string;
  createdAt: string;
  author: {
    id: number;
    handle: string;
    name: string;
    accent: string;
    avatarUrl: string | null;
  };
};

export type Trend = {
  topic: string;
  count: number;
};

export type FeedScope = "for-you" | "following" | "bookmarks";

export const FEED_TABS: { id: FeedScope; label: string; blurb: string }[] = [
  { id: "for-you", label: "For you", blurb: "Everyone you follow and everyone worth finding." },
  { id: "following", label: "Following", blurb: "Just the people you chose." },
  { id: "bookmarks", label: "Saved", blurb: "Posts you kept for later." },
];

export const TOPICS = [
  "studio",
  "fieldnotes",
  "reading",
  "city",
  "food",
  "work",
  "type",
  "design",
] as const;

export type Topic = (typeof TOPICS)[number];
