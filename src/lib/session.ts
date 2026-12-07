import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ensureSeed } from "@/db/seed";
import type { PublicUser } from "@/lib/types";

export const SESSION_COOKIE = "murmur_session";
export const DEFAULT_HANDLE = "june";

const userFields = {
  id: users.id,
  handle: users.handle,
  name: users.name,
  bio: users.bio,
  location: users.location,
  website: users.website,
  accent: users.accent,
  avatarUrl: users.avatarUrl,
};

export async function getCurrentUser(): Promise<PublicUser> {
  await ensureSeed();
  const store = await cookies();
  const handle = store.get(SESSION_COOKIE)?.value?.trim() || DEFAULT_HANDLE;

  const [found] = await db
    .select(userFields)
    .from(users)
    .where(eq(users.handle, handle))
    .limit(1);
  if (found) return found;

  const [fallback] = await db
    .select(userFields)
    .from(users)
    .where(eq(users.handle, DEFAULT_HANDLE))
    .limit(1);

  if (!fallback) {
    throw new Error("No demo users found. Seed the database before loading Murmur.");
  }
  return fallback;
}

export async function getAllUsers(): Promise<PublicUser[]> {
  await ensureSeed();
  return db.select(userFields).from(users).orderBy(users.id);
}

export async function getUserByHandle(handle: string): Promise<PublicUser | null> {
  await ensureSeed();
  const [found] = await db
    .select(userFields)
    .from(users)
    .where(eq(users.handle, handle))
    .limit(1);
  return found ?? null;
}
