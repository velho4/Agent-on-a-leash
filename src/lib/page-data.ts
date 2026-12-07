import { getAllUsers, getCurrentUser } from "@/lib/session";
import { getSuggestions, getTrends } from "@/lib/queries";
import type { Suggestion } from "@/lib/queries";
import type { PublicUser, Trend } from "@/lib/types";

export type ShellData = {
  viewer: PublicUser;
  people: PublicUser[];
  trends: Trend[];
  suggestions: Suggestion[];
};

/** Everything the app chrome (side nav + right rail) needs, in one round trip. */
export async function getShellData(): Promise<ShellData> {
  const viewer = await getCurrentUser();
  const [people, trends, suggestions] = await Promise.all([
    getAllUsers(),
    getTrends(5),
    getSuggestions(viewer.id, 3),
  ]);
  return { viewer, people, trends, suggestions };
}
