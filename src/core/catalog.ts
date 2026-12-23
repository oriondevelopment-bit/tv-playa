export type AgeRating =
  | "TV-Y"
  | "TV-G"
  | "TV-PG"
  | "TV-14"
  | "TV-MA"
  | "G"
  | "PG"
  | "PG-13"
  | "R";

export type GenreId =
  | "action"
  | "comedy"
  | "drama"
  | "family"
  | "kids"
  | "documentary"
  | "faith"
  | "scifi"
  | "sports"
  | "news";

export type StreamingAppId =
  | "prime"
  | "netflix"
  | "hulu"
  | "appletv"
  | "angel"
  | "disney"
  | "max"
  | "paramount"
  | "youtube";

export interface Title {
  id: string;
  name: string;
  synopsis: string;
  genre: GenreId;
  rating: AgeRating;
  app: StreamingAppId;
  accent: string;
  year: number;
  minutes: number;
  contentId: string;
}

export interface Genre {
  id: GenreId;
  label: string;
  blurb: string;
}

export const GENRES: Genre[] = [
  { id: "action", label: "Action", blurb: "High stakes, no homework." },
  { id: "comedy", label: "Comedy", blurb: "Something the whole couch can survive." },
  { id: "drama", label: "Drama", blurb: "Slow burns and sharp dialogue." },
  { id: "family", label: "Family", blurb: "Safe enough for a Friday night." },
  { id: "kids", label: "Kids", blurb: "Bright, short, and snack-friendly." },
  { id: "documentary", label: "Documentary", blurb: "True stories, no filler." },
  { id: "faith", label: "Faith & Values", blurb: "Hope-forward storytelling." },
  { id: "scifi", label: "Sci-Fi", blurb: "Other worlds, this living room." },
  { id: "sports", label: "Sports", blurb: "Highlights and full events." },
  { id: "news", label: "News", blurb: "Catch up without the doomscroll." },
];

export const TITLES: Title[] = [
  {
    id: "reacher",
    name: "Reacher",
    synopsis: "A drifter walks into a town that picked the wrong fight.",
    genre: "action",
    rating: "TV-MA",
    app: "prime",
    accent: "#c45c2a",
    year: 2022,
    minutes: 48,
    contentId: "amzn1.dv.gti.reacher",
  },
  {
    id: "the-bear",
    name: "The Bear",
    synopsis: "A fine-dining chef inherits a Chicago sandwich shop and a family.",
    genre: "drama",
    rating: "TV-MA",
    app: "hulu",
    accent: "#b42318",
    year: 2022,
    minutes: 30,
    contentId: "hulu-the-bear",
  },
  {
    id: "slow-horses",
    name: "Slow Horses",
    synopsis: "Burned MI5 agents still get the jobs nobody else will touch.",
    genre: "drama",
    rating: "TV-MA",
    app: "appletv",
    accent: "#2f4a6e",
    year: 2022,
    minutes: 45,
    contentId: "umc.cmc.slowhorses",
  },
  {
    id: "stranger-things",
    name: "Stranger Things",
    synopsis: "Hawkins, Indiana. Bikes, walkie-talkies, and the Upside Down.",
    genre: "scifi",
    rating: "TV-14",
    app: "netflix",
    accent: "#8b1e2d",
    year: 2016,
    minutes: 50,
    contentId: "80057281",
  },
  {
    id: "the-chosen",
    name: "The Chosen",
    synopsis: "A multi-season telling of the life of Jesus and the people around him.",
    genre: "faith",
    rating: "TV-PG",
    app: "angel",
    accent: "#c9a227",
    year: 2019,
    minutes: 52,
    contentId: "angel-the-chosen",
  },
  {
    id: "bluey",
    name: "Bluey",
    synopsis: "A Blue Heeler pup turns backyard games into family folklore.",
    genre: "kids",
    rating: "TV-Y",
    app: "disney",
    accent: "#3d7ea6",
    year: 2018,
    minutes: 7,
    contentId: "bluey",
  },
  {
    id: "ted-lasso",
    name: "Ted Lasso",
    synopsis: "An American football coach takes a Premier League job and means it.",
    genre: "comedy",
    rating: "TV-MA",
    app: "appletv",
    accent: "#d4a017",
    year: 2020,
    minutes: 42,
    contentId: "umc.cmc.tedlasso",
  },
  {
    id: "only-murders",
    name: "Only Murders in the Building",
    synopsis: "Three neighbors start a true-crime podcast about a death in their building.",
    genre: "comedy",
    rating: "TV-14",
    app: "hulu",
    accent: "#5b2c6f",
    year: 2021,
    minutes: 34,
    contentId: "hulu-only-murders",
  },
  {
    id: "shrinking",
    name: "Shrinking",
    synopsis: "A grieving therapist tries radical honesty on his patients and himself.",
    genre: "comedy",
    rating: "TV-MA",
    app: "appletv",
    accent: "#2e8b6a",
    year: 2023,
    minutes: 32,
    contentId: "umc.cmc.shrinking",
  },
  {
    id: "the-recruit",
    name: "The Recruit",
    synopsis: "A CIA lawyer discovers the agency's gray areas on day one.",
    genre: "action",
    rating: "TV-14",
    app: "netflix",
    accent: "#1f4e79",
    year: 2022,
    minutes: 55,
    contentId: "81447427",
  },
  {
    id: "for-all-mankind",
    name: "For All Mankind",
    synopsis: "The space race never ended. Neither did the cost.",
    genre: "scifi",
    rating: "TV-MA",
    app: "appletv",
    accent: "#1a365d",
    year: 2019,
    minutes: 58,
    contentId: "umc.cmc.forallmankind",
  },
  {
    id: "planet-earth",
    name: "Planet Earth",
    synopsis: "The planet, at the scale only a living room screen can hold.",
    genre: "documentary",
    rating: "TV-G",
    app: "max",
    accent: "#1b5e3b",
    year: 2006,
    minutes: 50,
    contentId: "max-planet-earth",
  },
  {
    id: "win-or-lose",
    name: "Win or Lose",
    synopsis: "A middle-school softball week, told from every angle.",
    genre: "family",
    rating: "TV-PG",
    app: "disney",
    accent: "#e07a3d",
    year: 2025,
    minutes: 22,
    contentId: "disney-win-or-lose",
  },
  {
    id: "homes-still-standing",
    name: "Homes Still Standing",
    synopsis: "Families who stayed put through blackouts, storms, and supply shocks.",
    genre: "documentary",
    rating: "TV-PG",
    app: "youtube",
    accent: "#6b4f2a",
    year: 2024,
    minutes: 44,
    contentId: "yt-homes-still-standing",
  },
  {
    id: "friday-night-baseball",
    name: "Friday Night Baseball",
    synopsis: "Two games, one couch, no second screen required.",
    genre: "sports",
    rating: "TV-PG",
    app: "appletv",
    accent: "#163a2c",
    year: 2026,
    minutes: 180,
    contentId: "umc.cmc.fnb",
  },
  {
    id: "world-news-tonight",
    name: "World News Tonight",
    synopsis: "A 30-minute pass through the day, then back to your evening.",
    genre: "news",
    rating: "TV-PG",
    app: "hulu",
    accent: "#1c3d5a",
    year: 2026,
    minutes: 30,
    contentId: "hulu-wnt",
  },
  {
    id: "abigail",
    name: "Abigail",
    synopsis: "A faith-forward adventure about a girl, a map, and a promise.",
    genre: "faith",
    rating: "PG",
    app: "angel",
    accent: "#7a4e1d",
    year: 2023,
    minutes: 101,
    contentId: "angel-abigail",
  },
  {
    id: "the-wild-robot",
    name: "The Wild Robot",
    synopsis: "A shipwrecked robot learns the island, then the people on it.",
    genre: "family",
    rating: "PG",
    app: "prime",
    accent: "#3f6b4a",
    year: 2024,
    minutes: 102,
    contentId: "amzn1.dv.gti.wildrobot",
  },
  {
    id: "skeleton-crew",
    name: "Star Wars: Skeleton Crew",
    synopsis: "Lost kids, a ramshackle ship, and a galaxy that is not a playground.",
    genre: "scifi",
    rating: "TV-PG",
    app: "disney",
    accent: "#4a6280",
    year: 2024,
    minutes: 40,
    contentId: "disney-skeleton-crew",
  },
  {
    id: "hacks",
    name: "Hacks",
    synopsis: "A legendary comic and a millennial writer make each other worse, then better.",
    genre: "comedy",
    rating: "TV-MA",
    app: "max",
    accent: "#9b2335",
    year: 2021,
    minutes: 30,
    contentId: "max-hacks",
  },
  {
    id: "fallout",
    name: "Fallout",
    synopsis: "Vault dwellers meet the wasteland. Courtesy is optional.",
    genre: "scifi",
    rating: "TV-MA",
    app: "prime",
    accent: "#6c7a2f",
    year: 2024,
    minutes: 60,
    contentId: "amzn1.dv.gti.fallout",
  },
  {
    id: "shogun",
    name: "Shōgun",
    synopsis: "An English sailor becomes a piece on a Japanese board he barely understands.",
    genre: "drama",
    rating: "TV-MA",
    app: "hulu",
    accent: "#7a1f1f",
    year: 2024,
    minutes: 60,
    contentId: "fx-shogun",
  },
  {
    id: "inside-out-2",
    name: "Inside Out 2",
    synopsis: "Puberty invites new emotions. Headquarters needs a bigger table.",
    genre: "kids",
    rating: "PG",
    app: "disney",
    accent: "#c46b9a",
    year: 2024,
    minutes: 96,
    contentId: "disney-inside-out-2",
  },
  {
    id: "1883",
    name: "1883",
    synopsis: "A family crosses the plains before there is a town to arrive in.",
    genre: "drama",
    rating: "TV-MA",
    app: "paramount",
    accent: "#5a4632",
    year: 2021,
    minutes: 60,
    contentId: "paramount-1883",
  },
];

export const RATING_RANK: Record<AgeRating, number> = {
  "TV-Y": 1,
  G: 2,
  "TV-G": 2,
  PG: 3,
  "TV-PG": 3,
  "PG-13": 4,
  "TV-14": 4,
  R: 5,
  "TV-MA": 5,
};

export function titleById(id: string): Title | undefined {
  return TITLES.find((title) => title.id === id);
}

export function titlesInGenre(genre: GenreId): Title[] {
  return TITLES.filter((title) => title.genre === genre);
}

export function recommendFor(watchedIds: string[], limit = 8): Title[] {
  const watched = watchedIds
    .map((id) => titleById(id))
    .filter((title): title is Title => Boolean(title));
  const genreScores = new Map<GenreId, number>();
  for (const title of watched) {
    genreScores.set(title.genre, (genreScores.get(title.genre) ?? 0) + 2);
  }
  if (genreScores.size === 0) {
    genreScores.set("drama", 1);
    genreScores.set("family", 1);
  }
  const watchedSet = new Set(watchedIds);
  return [...TITLES]
    .filter((title) => !watchedSet.has(title.id))
    .sort((a, b) => (genreScores.get(b.genre) ?? 0) - (genreScores.get(a.genre) ?? 0) || b.year - a.year)
    .slice(0, limit);
}

export function initialsFor(name: string): string {
  const parts = name.replace(/[^a-zA-Z0-9 ]/g, "").split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "TV";
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  const second = parts[1] ?? "";
  return `${first[0] ?? ""}${second[0] ?? ""}`.toUpperCase();
}
