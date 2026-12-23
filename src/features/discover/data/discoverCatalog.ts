export interface DiscoverTmdbItem {
  id: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  profile_path?: string | null;
  media_type: "movie" | "tv" | "person";
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  known_for_department?: string;
  known_for_title?: string;
  gender?: number;
  known_for?: Array<{
    id: number;
    title?: string;
    name?: string;
    media_type?: string;
  }>;
}

export interface WatchedSeed {
  key: string;
  tmdbId: string;
  mediaType: "movie" | "tv";
  title: string;
  year: string;
  posterPath: string | null;
  statusLabel: string;
}

export const DISCOVER_PLATFORMS = [
  { id: 8, name: "Netflix", logoPath: "/pbpMk2JmcoNnQwx5JGpXngfoWtp.jpg" },
  { id: 9, name: "Prime Video", logoPath: "/pvske1MyAoymrs5bguRfVqYiM9a.jpg" },
  { id: 350, name: "Apple TV+", logoPath: "/mcbz1LgtErU9p4UdbZ0rG6RTWHX.jpg" },
  { id: 337, name: "Disney+", logoPath: "/97yvRBw1GzX7fXprcF80er19ot.jpg" },
  { id: 15, name: "Hulu", logoPath: "/bxBlRPEPpMVDc4jMhSrTf2339DW.jpg" },
  { id: 526, name: "AMC+", logoPath: "/ovmu6uot1XVvsemM2dDySXLiX57.jpg" },
  { id: 34, name: "MGM+", logoPath: "/ctiRpS16dlaTXQBSsiFncMrgWmh.jpg" },
  { id: 37, name: "Showtime", logoPath: "/h0ZYcYHicKQ4Ixm5nOjqvwni5NG.jpg" },
  { id: 1899, name: "Max", logoPath: "/jbe4gVSfRlbPTdESXhEKpornsfu.jpg" },
  { id: 386, name: "Peacock", logoPath: "/2aGrp1xw3qhwCYvNGAJZPdjfeeX.jpg" },
  { id: 531, name: "Paramount+", logoPath: "/h5DcR0J2EESLitnhR8xLG1QymTE.jpg" },
  { id: 283, name: "Crunchyroll", logoPath: "/fzN5Jok5Ig1eJ7gyNGoMhnLSCfh.jpg" },
  { id: 122, name: "Hotstar", logoPath: "/kVqjgpcwvDJOhCupjcLzwwtOp52.jpg" },
  { id: 43, name: "Starz", logoPath: "/yIKwylTLP1u8gl84Is7FItpYLGL.jpg" },
  { id: 510, name: "Discovery+", logoPath: "/eMTnWwNVtThkjvQA6zwxaoJG9NE.jpg" },
  { id: 99, name: "Shudder", logoPath: "/vEtdiYRPRbDCp1Tcn3BEPF1Ni76.jpg" },
  { id: 11, name: "MUBI", logoPath: "/x570VpH2C9EKDf1riP83rYc5dnL.jpg" },
  { id: 300, name: "Pluto TV", logoPath: "/dB8G41Q6tSL5NBisrIeqByfepBc.jpg" },
  { id: 344, name: "Rakuten Viki", logoPath: "/73uV3YooOA8gD9YQTXFj2XakZWA.jpg" },
] as const;

export const GENRE_NAMES = [
  "K-Drama", "Action", "Comedy", "Sci-Fi", "Horror",
  "Romance", "Drama", "Animation", "Documentary",
  "Kids", "Mystery", "News", "Reality",
  "Sci-Fi & Fantasy", "Soap", "Talk", "War & Politics", "Western",
] as const;

export const DISCOVER_THEMES = [
  { name: "Based on a True Story", id: "9672" },
  { name: "Based on a Book", id: "818" },
  { name: "True Crime", id: "10714" },
  { name: "Time Travel", id: "4379" },
  { name: "Heist & Con", id: "10051" },
  { name: "Plot Twist", id: "10685" },
  { name: "Survival", id: "10349" },
  { name: "Dystopian", id: "4565" },
  { name: "Whodunit", id: "10718" },
  { name: "Cyberpunk", id: "12190" },
] as const;

export const TOP_STUDIOS = [
  { name: "Warner Bros. Pictures", id: 174 },
  { name: "Walt Disney Pictures", id: 2 },
  { name: "Universal Pictures", id: 33 },
  { name: "Marvel Studios", id: 420 },
  { name: "Sony Pictures", id: 34 },
  { name: "Paramount Pictures", id: 4 },
  { name: "A24", id: 41077 },
  { name: "Columbia Pictures", id: 5 },
  { name: "Pixar", id: 3 },
  { name: "Studio Ghibli", id: 10342 },
  { name: "DreamWorks Pictures", id: 7 },
  { name: "Lucasfilm Ltd.", id: 1 },
  { name: "20th Century Studios", id: 127928 },
  { name: "New Line Cinema", id: 12 },
  { name: "TriStar Pictures", id: 559 },
  { name: "Castle Rock Entertainment", id: 97 },
  { name: "Focus Features", id: 10146 },
  { name: "Searchlight Pictures", id: 43 },
] as const;

export const INVERT_STUDIO_LOGOS: readonly string[] = [
  "20th Century Studios",
  "A24",
  "Castle Rock Entertainment",
  "Columbia Pictures",
  "DreamWorks Pictures",
  "Focus Features",
  "Lucasfilm Ltd.",
  "New Line Cinema",
  "Paramount Pictures",
  "Pixar",
  "Searchlight Pictures",
  "Sony Pictures",
  "Studio Ghibli",
  "TriStar Pictures",
  "Walt Disney Pictures",
];

export function getPersonRoleLabel(person: DiscoverTmdbItem): string | null {
  const dept = person.known_for_department?.trim();
  if (!dept) return null;

  const lower = dept.toLowerCase();
  if (lower === "acting") {
    return person.gender === 1 ? "Actress" : "Actor";
  }
  if (lower === "directing") return "Director";
  if (lower === "writing") return "Writer";
  if (lower === "production") return "Producer";
  if (lower === "sound") return "Music & Sound";
  if (lower === "camera") return "Cinematography";
  if (lower === "editing") return "Editor";
  if (lower === "creator") return "Creator";
  if (lower === "crew") return "Crew";

  return dept;
}
