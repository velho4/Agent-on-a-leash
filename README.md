# murmur.

A small, calm social feed to build on. Server-rendered with the Next.js App Router and
persisted in PostgreSQL through Drizzle ORM. Every interaction writes to the database, so
it behaves like a real product rather than a static mockup.

## What works

- **Feed** with three scopes: *For you*, *Following*, and *Saved* (`/?tab=…`)
- **Topic filters** (`/?topic=clay`-style links from any `#topic` chip)
- **Composer** with 320-char limit, topic picker, and demo image attachments
- **Engagement**: like, repost, bookmark (optimistic UI, server-confirmed counts)
- **Replies** loaded on demand per post, with inline reply composer
- **Profiles** at `/u/[handle]` with bio, stats, follow / unfollow, and per-author posts
- **Explore/search** at `/search?q=…` across people and post bodies
- **Cursor pagination** via `?cursor=` on `GET /api/posts`
- **Demo personas** — a signed cookie (`murmur_session`) picks which of the eight fictional
  people you are browsing as. Switch from the bottom of the left rail.

## Structure

```
src/app
  page.tsx                 home feed (server component, reads search params)
  u/[handle]/page.tsx      profile
  search/page.tsx          people + post search, topic browsing
  api/posts                create + list posts (GET / POST)
  api/posts/[id]/*         like · repost · bookmark · replies
  api/users/[handle]/follow
  api/session              switch demo persona (cookie)
src/components             client UI: shell, nav, composer, post card, replies, toasts
src/db
  schema.ts                users, posts, replies, likes, reposts, bookmarks, follows
  seed.ts                  idempotent demo content
src/lib
  queries.ts               all read queries (feed, profile, trends, suggestions)
  engagement.ts            toggle helpers for likes / reposts / bookmarks / follows
  session.ts               cookie-based persona resolution
```

## Local development

```bash
npx drizzle-kit push   # apply schema
npm run dev            # http://localhost:3000
```

Demo content is seeded lazily on the first request (`ensureSeed`), and only when the `users`
table is empty. To reset the demo: `TRUNCATE users, posts, replies, likes, reposts, bookmarks, follows RESTART IDENTITY CASCADE;`

## Roadmap ideas

1. Real auth (replace the persona cookie with a session provider)
2. Threaded replies + a permalink page per post (`/p/[id]`)
3. Notifications for likes, replies, and follows
4. File uploads (swap the image presets for object storage)
5. Full-text search with `tsvector` instead of `ILIKE`
6. Infinite-scroll the feed with an intersection observer
