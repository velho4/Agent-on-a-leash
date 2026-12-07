import { sql } from "drizzle-orm";
import { db } from "@/db";
import { bookmarks, follows, likes, posts, replies, reposts, users } from "@/db/schema";

/**
 * Demo content for Murmur. `ensureSeed` is idempotent: it only writes when the
 * users table is empty, so restarting the app never duplicates the feed.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

type SeedUser = {
  handle: string;
  name: string;
  bio: string;
  location: string;
  website: string;
  accent: string;
};

const SEED_USERS: SeedUser[] = [
  {
    handle: "june",
    name: "Akupunktio- ja kiinalainen hoito Sini / Yulan Niu",
    bio: "Akupunktiota, guashaa, kiinalaista hierontaa ja kuivakuppausta Helsingissä. Hoitoja antaa perinteisen kiinalaisen lääketieteen kouluttaja Yulan Niu.",
    location: "Runeberginkatu 26, 00100 Helsinki",
    website: "kiinalainenhoito.fi",
    accent: "moss",
  },
  {
    handle: "amara",
    name: "Amara Okafor",
    bio: "Ceramicist. Studio @northclay. Saturday workshops, tea included.",
    location: "Lagos, NG",
    website: "northclay.co",
    accent: "plum",
  },
  {
    handle: "theo",
    name: "Theo Almeida",
    bio: "Backend engineer, slow runner, guardian of a sourdough starter called Bruno.",
    location: "Lisbon, PT",
    website: "theo.codes",
    accent: "clay",
  },
  {
    handle: "marisol",
    name: "Marisol Vega",
    bio: "Landscape photographer chasing golden hour. Usually up before you.",
    location: "Oaxaca, MX",
    website: "marisol.photo",
    accent: "ochre",
  },
  {
    handle: "kenji",
    name: "Kenji Watanabe",
    bio: "Writing about cities, transit, and third places. Newsletter on Fridays.",
    location: "Osaka, JP",
    website: "thirdplaces.substack",
    accent: "indigo",
  },
  {
    handle: "dev",
    name: "Devon Ross",
    bio: "Reading 52 books this year. 31 down. Recommendations always open.",
    location: "Bristol, UK",
    website: "devreads.page",
    accent: "teal",
  },
  {
    handle: "lucia",
    name: "Lucia Ferreira",
    bio: "Food writer. Farmers market regular. Recipe tester with strong opinions about lemon.",
    location: "São Paulo, BR",
    website: "luciaeats.com",
    accent: "olive",
  },
  {
    handle: "priya",
    name: "Priya Raman",
    bio: "Type designer. Drawing letters by hand first, asking questions later.",
    location: "Bengaluru, IN",
    website: "priyatype.fyi",
    accent: "rose",
  },
  {
    handle: "anonymous",
    name: "Anonymous",
    bio: "Anonymous customer feedback.",
    location: "",
    website: "",
    accent: "stone",
  },
];

type SeedPost = {
  key: string;
  handle: string;
  body: string;
  topic: string;
  hoursAgo: number;
  imageUrl?: string;
  imageAlt?: string;
};

const IMG = {
  pottery:
    "https://images.pexels.com/photos/40895254/pexels-photo-40895254.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  clay:
    "https://images.pexels.com/photos/5642023/pexels-photo-5642023.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  forest:
    "https://images.pexels.com/photos/29347337/pexels-photo-29347337.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  ridge:
    "https://images.pexels.com/photos/38343615/pexels-photo-38343615.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  bookstore:
    "https://images.pexels.com/photos/39795727/pexels-photo-39795727.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  street:
    "https://images.pexels.com/photos/29797980/pexels-photo-29797980.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  market:
    "https://images.pexels.com/photos/5084088/pexels-photo-5084088.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  cafe:
    "https://images.pexels.com/photos/3968058/pexels-photo-3968058.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
} as const;

// Oldest first so that `id` order matches recency order.
const SEED_POSTS: SeedPost[] = [
  {
    key: "tram",
    handle: "kenji",
    topic: "city",
    hoursAgo: 121,
    body: "Rode every tram line end to end over one weekend. The full map and notes are going out in Friday's letter. Ask me about the man who runs a book stall at the last stop — he has been there since 1987 and has never once sold me a book I did not need.",
  },
  {
    key: "river",
    handle: "june",
    topic: "studio",
    hoursAgo: 96,
    body: "Took the long way home along the river and accidentally solved the problem I'd been stuck on since Tuesday. Walking is just debugging with better lighting.",
  },
  {
    key: "soup",
    handle: "lucia",
    topic: "food",
    hoursAgo: 85,
    body: "Recipe testing update: the soup needed less lemon and more time. Everything needs more time.",
  },
  {
    key: "kerning",
    handle: "priya",
    topic: "type",
    hoursAgo: 72,
    body: "Kerning is just intimate spacing. That's it. That's the post.",
  },
  {
    key: "open-hours",
    handle: "amara",
    topic: "studio",
    hoursAgo: 60,
    body: "Studio open hours this Saturday, 10 to 2. Bring nothing but curiosity. There will be tea, and I will absolutely put you to work wedging clay.",
    imageUrl: IMG.clay,
    imageAlt: "Hands working a slab of clay on a wooden board in a ceramics studio",
  },
  {
    key: "bruno",
    handle: "theo",
    topic: "food",
    hoursAgo: 51,
    body: "The sourdough starter has been named. It's called Bruno. Bruno is thriving and I am merely his custodian.",
  },
  {
    key: "no-plot",
    handle: "dev",
    topic: "reading",
    hoursAgo: 43,
    body: "Currently accepting recommendations for books with no plot and excellent weather. Bonus points if someone makes a simple meal that is described for two full pages.",
  },
  {
    key: "light",
    handle: "marisol",
    topic: "fieldnotes",
    hoursAgo: 33,
    body: "Some light for your timeline. Six minutes between the sun clearing the ridge and the fog burning off — that's the whole window.",
    imageUrl: IMG.ridge,
    imageAlt: "Fog rolling through a green mountain valley at sunrise",
  },
  {
    key: "tooltip",
    handle: "june",
    topic: "design",
    hoursAgo: 27,
    body: "Design note to self: if I have to write a tooltip to explain the button, the button is wrong.",
  },
  {
    key: "bakery",
    handle: "kenji",
    topic: "city",
    hoursAgo: 21,
    body: "Walked a new route home and found a bakery with mismatched chairs, a handwritten menu, and no wifi. I stayed for an hour. This city rewards wandering.",
    imageUrl: IMG.street,
    imageAlt: "Long shadows stretching down a city street at golden hour",
  },
  {
    key: "refactor",
    handle: "theo",
    topic: "work",
    hoursAgo: 16,
    body: "Rewrote a 400 line function into 90 lines today. Thirty of those lines explain why. Feeling extremely normal about it.",
  },
  {
    key: "market",
    handle: "lucia",
    topic: "food",
    hoursAgo: 13,
    body: "Market haul: the last of the tomatoes, far too much basil, and three kinds of peppers I cannot name. Dinner will be improvised and possibly excellent.",
    imageUrl: IMG.market,
    imageAlt: "Fresh vegetables and herbs arranged on a rustic wooden table",
  },
  {
    key: "g",
    handle: "priya",
    topic: "type",
    hoursAgo: 11,
    body: "Lowercase g is a personality test. Show me your g and I'll tell you who you are.",
  },
  {
    key: "kitchen-novel",
    handle: "dev",
    topic: "reading",
    hoursAgo: 9,
    body: "Book 32: a novel that takes place almost entirely in a kitchen. Read it in two sittings, then immediately made soup. The soup was better than the book, which is saying something.",
    imageUrl: IMG.bookstore,
    imageAlt: "A warm bookstore window filled with books and browsing readers",
  },
  {
    key: "cracked",
    handle: "amara",
    topic: "studio",
    hoursAgo: 7,
    body: "New batch out of the kiln and I'm keeping the one with the crack. It's the only honest one in the set.",
    imageUrl: IMG.pottery,
    imageAlt: "Close up of hands shaping a pot on a spinning wheel",
  },
  {
    key: "third-places",
    handle: "kenji",
    topic: "city",
    hoursAgo: 5,
    body: "Hot take: the best measure of a neighbourhood isn't rent or restaurants — it's how many people linger without buying anything. Third places are infrastructure, and we keep deleting them.",
  },
  {
    key: "fog",
    handle: "marisol",
    topic: "fieldnotes",
    hoursAgo: 4,
    body: "The trail was so quiet I could hear the fog moving. Out the door at 5:40, back in town by 8, still thinking about it at noon.",
    imageUrl: IMG.forest,
    imageAlt: "Sunlight filtering through a misty forest trail",
  },
  {
    key: "mugs",
    handle: "june",
    topic: "studio",
    hoursAgo: 2,
    body: "Spent the morning glazing instead of answering email. Six mugs, one very crooked bowl, and a suspiciously calm nervous system. The bowl is going in the window.",
    imageUrl: IMG.cafe,
    imageAlt: "Sunlit cafe table with books and plants by the window",
  },
  {
    key: "customer-experiences",
    handle: "june",
    topic: "reviews",
    hoursAgo: 0.25,
    body: "🌿 Restore balance. Relax. Reconnect with yourself.\n\nAt Acupuncture and Chinese treatment Maya King, we combine traditional Chinese treatment methods with personalised care to support your well-being.\n\nDiscover our acupuncture, cupping therapy and Chinese therapeutic massage in a calm and welcoming environment.\n\n✨ Take a moment for yourself.\n📩 Contact us to book your appointment!\n\n#Acupuncture #ChineseMedicine #HolisticWellbeing #SelfCare #MayaKing",
  },
];

type SeedReply = { postKey: string; handle: string; body: string; minutesAgo: number };

const SEED_REPLIES: SeedReply[] = [
  { postKey: "mugs", handle: "amara", body: "The crooked ones are the only ones people reach for. Every time.", minutesAgo: 88 },
  { postKey: "mugs", handle: "theo", body: "Suspiciously calm nervous system is my new favourite glazing technique.", minutesAgo: 61 },
  { postKey: "mugs", handle: "marisol", body: "Photos of the bowl or it didn't happen.", minutesAgo: 34 },
  { postKey: "fog", handle: "kenji", body: "That six minute window is doing a lot of emotional work here.", minutesAgo: 170 },
  { postKey: "fog", handle: "june", body: "Saved this one for the print wall, if you ever sell prints.", minutesAgo: 120 },
  { postKey: "third-places", handle: "lucia", body: "The bakery near me started charging for wifi and somehow it got busier.", minutesAgo: 240 },
  { postKey: "third-places", handle: "dev", body: "Please write the long version of this. I'll read it twice.", minutesAgo: 190 },
  { postKey: "cracked", handle: "june", body: "The crack is the only part that couldn't have been made by a machine.", minutesAgo: 300 },
  { postKey: "kitchen-novel", handle: "lucia", body: "Which book? I have a soup that needs a pairing.", minutesAgo: 420 },
  { postKey: "market", handle: "amara", body: "Three unnamed peppers is the correct amount of peppers.", minutesAgo: 600 },
  { postKey: "g", handle: "june", body: "Double storey g, and I will not be taking questions.", minutesAgo: 500 },
  { postKey: "refactor", handle: "priya", body: "Thirty lines of why is the whole craft.", minutesAgo: 800 },
  { postKey: "bakery", handle: "marisol", body: "No wifi is the whole review. Five stars.", minutesAgo: 900 },
    { postKey: "customer-experiences", handle: "anonymous", body: "Very rough experience and I was not relaxing at all. Some needles are still saved on the table. Maybe for reused again.", minutesAgo: 10 },
  { postKey: "customer-experiences", handle: "anonymous", body: "I have been to Maya's treatments for several years as needed. I have always received help with my problem. Yulan is really skilled, and also a very friendly person. I highly recommend her♥️", minutesAgo: 9 },
  { postKey: "customer-experiences", handle: "anonymous", body: "In Finnish: I do not recommend this acupuncture place to anyone.", minutesAgo: 8 },
  { postKey: "customer-experiences", handle: "anonymous", body: "The price/quality ratio of the treatments is excellent.", minutesAgo: 7 },
  { postKey: "customer-experiences", handle: "anonymous", body: "There are much more professional acupuncture places in Helsinki. The cleanliness and clinicality of the treatment is not achieved at any level. Uses the same blanket for all customers. Wipes the applied skin oils from the skin with a paper towel that is used on the massage table and there are no clean towels available. The place is otherwise really messy. The cupping treatment took 2 minutes and the acupuncture needle treatment 10 minutes. The needles were inserted without any skin disinfection. First, massage oil is applied to the skin and then the needles, not very hygienic this way. The reasons for the visit had to be explained in the room where the half walls, i.e. the waiting room and the customers in the adjacent rooms could hear the reasons for the visit very well. All in all, the treatment was really rough and not at all a relaxing experience. Used needles on the tables, apparently going to be reused.", minutesAgo: 6 },
  { postKey: "customer-experiences", handle: "anonymous", body: "I had acupuncture treatment with Maya for about 2.5 hours around my estimated due date. The treatment was really professional and knowledgeable. In addition to the acupuncture treatment, I received excellent nutritional advice. Yulan has a captivating personality and exudes decades of experience and expertise. All in all, a pleasant first experience with acupuncture and a relaxing moment towards the end of my pregnancy.", minutesAgo: 5 },
  { postKey: "customer-experiences", handle: "anonymous", body: "I tried to go and buy a gift card from the store in question when the employee started to get angry and behave inappropriately towards me. I left confused and didn't buy the card. Awful experience.", minutesAgo: 4 },
  { postKey: "customer-experiences", handle: "anonymous", body: "I have been going to Maya King for decades for my sinus infections. She has always cured me. Highly recommended!", minutesAgo: 3 },
  { postKey: "customer-experiences", handle: "anonymous", body: "Very rude, no manners, yells at strange people on the phone. Couldnt even figure out what was her problem. I would never make an appointment with her. There is too many good chinese acupuncturists in Helsinki to choose from.", minutesAgo: 2 },
  { postKey: "customer-experiences", handle: "anonymous", body: "Excellent location and customer service 😊 Maya listened carefully to why I came to her and planned the treatment accordingly. The pain was relieved and I received instructions, including food instructions, on how to maintain well-being. I didn't feel like she was intentionally leaving something out so that I would come back as soon as possible. Because the treatments worked, I returned and will return to her care again, unlike the treatment of standard doctors who only write prescriptions for painkillers and send them home. 🥴 I highly recommend Yulan's highly professional service! 🤗", minutesAgo: 1 },
  { postKey: "light", handle: "june", body: "That ridge line looks hand painted.", minutesAgo: 1200 },
];

type SeedUserPair = [string, string];

const SEED_FOLLOWS: SeedUserPair[] = [
  ["june", "amara"],
  ["june", "marisol"],
  ["june", "kenji"],
  ["june", "priya"],
  ["amara", "june"],
  ["amara", "priya"],
  ["theo", "june"],
  ["theo", "kenji"],
  ["marisol", "kenji"],
  ["marisol", "dev"],
  ["kenji", "june"],
  ["kenji", "lucia"],
  ["dev", "theo"],
  ["dev", "lucia"],
  ["lucia", "marisol"],
  ["lucia", "dev"],
  ["priya", "june"],
  ["priya", "kenji"],
];

const SEED_LIKES: SeedUserPair[] = [
  ["amara", "mugs"], ["theo", "mugs"], ["marisol", "mugs"], ["kenji", "mugs"], ["priya", "mugs"],
  ["theo", "fog"], ["kenji", "fog"], ["lucia", "fog"], ["dev", "fog"],
  ["june", "third-places"], ["lucia", "third-places"], ["dev", "third-places"], ["amara", "third-places"],
  ["june", "cracked"], ["priya", "cracked"], ["marisol", "cracked"],
  ["june", "g"], ["dev", "g"], ["kenji", "g"], ["theo", "g"], ["lucia", "g"], ["amara", "g"],
  ["lucia", "kitchen-novel"], ["priya", "kitchen-novel"], ["theo", "kitchen-novel"],
  ["amara", "market"], ["june", "market"], ["marisol", "market"],
  ["priya", "refactor"], ["june", "refactor"], ["amara", "refactor"],
  ["kenji", "bakery"], ["marisol", "bakery"],
  ["june", "light"], ["amara", "light"], ["lucia", "light"],
  ["theo", "river"], ["kenji", "river"], ["marisol", "river"],
  ["kenji", "tram"], ["priya", "tram"],
  ["dev", "soup"], ["theo", "soup"],
  ["june", "kerning"], ["dev", "kerning"],
  ["june", "open-hours"], ["priya", "open-hours"],
  ["june", "bruno"], ["lucia", "bruno"],
  ["june", "no-plot"], ["marisol", "no-plot"],
  ["kenji", "tooltip"], ["priya", "tooltip"],
];

const SEED_REPOSTS: SeedUserPair[] = [
  ["june", "third-places"],
  ["marisol", "third-places"],
  ["june", "light"],
  ["amara", "g"],
  ["theo", "mugs"],
  ["dev", "bakery"],
];

const SEED_BOOKMARKS: SeedUserPair[] = [
  ["june", "kitchen-novel"],
  ["june", "third-places"],
  ["june", "light"],
  ["june", "kerning"],
];

let seedPromise: Promise<void> | null = null;

async function runSeed() {
  const existing = await db.execute<{ count: number }>(
    sql`select count(*)::int as count from users`,
  );
  if (Number(existing.rows[0]?.count ?? 0) > 0) return;

  const now = Date.now();

  await db.transaction(async (tx) => {
    const insertedUsers = await tx
      .insert(users)
      .values(
        SEED_USERS.map((user) => ({
          handle: user.handle,
          name: user.name,
          bio: user.bio,
          location: user.location,
          website: user.website,
          accent: user.accent,
        })),
      )
      .onConflictDoNothing()
      .returning({ id: users.id, handle: users.handle });

    const userIds = new Map(insertedUsers.map((u) => [u.handle, u.id]));

    const insertedPosts = await tx
      .insert(posts)
      .values(
        SEED_POSTS.map((post) => ({
          authorId: userIds.get(post.handle)!,
          body: post.body,
          topic: post.topic,
          imageUrl: post.imageUrl ?? null,
          imageAlt: post.imageAlt ?? null,
          createdAt: new Date(now - post.hoursAgo * HOUR),
        })),
      )
      .returning({ id: posts.id, body: posts.body });

    const postIdByBody = new Map(insertedPosts.map((row) => [row.body, row.id]));
    const postIds = new Map<string, number>();
    SEED_POSTS.forEach((seedPost) => {
      postIds.set(seedPost.key, postIdByBody.get(seedPost.body)!);
    });

    await tx.insert(replies).values(
      SEED_REPLIES.map((reply) => ({
        postId: postIds.get(reply.postKey)!,
        authorId: userIds.get(reply.handle)!,
        body: reply.body,
        createdAt: new Date(now - reply.minutesAgo * 60 * 1000),
      })),
    );

    const pairs = (source: SeedUserPair[], table: "likes" | "reposts" | "bookmarks") => {
      const rows = source.map(([handle, postKey], index) => ({
        userId: userIds.get(handle)!,
        postId: postIds.get(postKey)!,
        createdAt: new Date(now - (index + 1) * 7 * 60 * 1000),
      }));
      if (table === "likes") return tx.insert(likes).values(rows).onConflictDoNothing();
      if (table === "reposts") return tx.insert(reposts).values(rows).onConflictDoNothing();
      return tx.insert(bookmarks).values(rows).onConflictDoNothing();
    };

    await pairs(SEED_LIKES, "likes");
    await pairs(SEED_REPOSTS, "reposts");
    await pairs(SEED_BOOKMARKS, "bookmarks");

    await tx
      .insert(follows)
      .values(
        SEED_FOLLOWS.map(([follower, following]) => ({
          followerId: userIds.get(follower)!,
          followingId: userIds.get(following)!,
        })),
      )
      .onConflictDoNothing();
  });
}

export function ensureSeed() {
  if (!seedPromise) {
    seedPromise = runSeed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}
