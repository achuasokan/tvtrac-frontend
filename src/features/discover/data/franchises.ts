export type FranchiseCategory =
  | "Universes"
  | "Action"
  | "Sci-Fi"
  | "Horror"
  | "Animation"
  | "Fantasy"
  | "Indian"
  | "Comedy";

export type FranchiseSize = "short" | "long";

export const FRANCHISE_CATEGORIES: readonly ("All" | FranchiseCategory)[] = [
  "All",
  "Universes",
  "Action",
  "Sci-Fi",
  "Horror",
  "Animation",
  "Fantasy",
  "Indian",
  "Comedy",
] as const;

export interface FranchiseDef {
  name: string;
  id: string | number;
  type: "company" | "keyword" | "collection";
  categories: FranchiseCategory[];
  size: FranchiseSize;
}

export const FRANCHISES: FranchiseDef[] = [
  // Flagship Universes & Franchises (shown in Discover carousel)
  { name: "MCU", id: 420, type: "company", categories: ["Universes", "Action", "Sci-Fi"], size: "long" },
  { name: "DCU", id: 229266, type: "keyword", categories: ["Universes", "Action", "Sci-Fi"], size: "long" },
  { name: "Star Wars", id: 1, type: "company", categories: ["Universes", "Sci-Fi", "Fantasy"], size: "long" },
  { name: "Harry Potter", id: "1241,435259", type: "collection", categories: ["Universes", "Fantasy"], size: "long" },
  { name: "The Lord of the Rings", id: "119,121938", type: "collection", categories: ["Universes", "Fantasy"], size: "long" },
  { name: "James Bond", id: 645, type: "collection", categories: ["Action"], size: "long" },
  { name: "The Conjuring Universe", id: "313086,402074,968052", type: "collection", categories: ["Universes", "Horror"], size: "long" },
  { name: "Fast & Furious Saga", id: "9485", type: "collection", categories: ["Action"], size: "long" },
  { name: "Transformers Saga", id: "8650,movie:424783,movie:667538,movie:698687", type: "collection", categories: ["Action", "Sci-Fi"], size: "long" },
  { name: "Saw Franchise", id: "656", type: "collection", categories: ["Horror"], size: "long" },
  { name: "X-Men Universe", id: "748,453993,448150,movie:340102", type: "collection", categories: ["Universes", "Action", "Sci-Fi"], size: "long" },

  // Iconic Movie Collections & Trilogies (shown on /discover/franchises)
  { name: "John Wick", id: 404609, type: "collection", categories: ["Action"], size: "long" },
  { name: "Mission: Impossible", id: 87359, type: "collection", categories: ["Action"], size: "long" },
  { name: "Jurassic Park", id: 328, type: "collection", categories: ["Sci-Fi", "Action"], size: "long" },
  { name: "Pirates of the Caribbean", id: 295, type: "collection", categories: ["Fantasy", "Action"], size: "long" },
  { name: "The Dark Knight", id: 263, type: "collection", categories: ["Action", "Universes"], size: "short" },
  { name: "Dune", id: 726871, type: "collection", categories: ["Sci-Fi"], size: "short" },
  { name: "Spider-Verse", id: 573436, type: "collection", categories: ["Animation", "Universes", "Action"], size: "short" },
  { name: "Avatar", id: 87096, type: "collection", categories: ["Sci-Fi", "Fantasy"], size: "short" },
  { name: "The Matrix", id: "2344,movie:55931", type: "collection", categories: ["Sci-Fi", "Action"], size: "long" },
  { name: "Toy Story", id: 10194, type: "collection", categories: ["Animation", "Comedy"], size: "long" },
  { name: "MonsterVerse", id: "535313,movie:293167,movie:399566,movie:823464", type: "collection", categories: ["Universes", "Sci-Fi", "Action"], size: "long" },
  { name: "Planet of the Apes", id: 173710, type: "collection", categories: ["Sci-Fi", "Action"], size: "long" },
  { name: "The Hunger Games", id: 131635, type: "collection", categories: ["Sci-Fi", "Action"], size: "long" },
  { name: "Indiana Jones", id: 84, type: "collection", categories: ["Action", "Fantasy"], size: "long" },
  { name: "Terminator", id: 528, type: "collection", categories: ["Sci-Fi", "Action"], size: "long" },
  { name: "Alien", id: 8091, type: "collection", categories: ["Sci-Fi", "Horror"], size: "long" },
  { name: "Predator", id: 399, type: "collection", categories: ["Sci-Fi", "Action", "Horror"], size: "long" },
  { name: "Jason Bourne", id: 31562, type: "collection", categories: ["Action"], size: "long" },
  { name: "Scream", id: 2602, type: "collection", categories: ["Horror"], size: "long" },
  { name: "Insidious", id: 228446, type: "collection", categories: ["Horror"], size: "long" },
  { name: "Deadpool", id: 448150, type: "collection", categories: ["Action", "Comedy", "Universes"], size: "short" },
  { name: "Kung Fu Panda", id: 77816, type: "collection", categories: ["Animation", "Comedy", "Action"], size: "long" },
  { name: "Despicable Me", id: 86066, type: "collection", categories: ["Animation", "Comedy"], size: "long" },
  { name: "Shrek", id: 2150, type: "collection", categories: ["Animation", "Comedy", "Fantasy"], size: "long" },
  { name: "How to Train Your Dragon", id: 89137, type: "collection", categories: ["Animation", "Fantasy"], size: "short" },
  { name: "Mad Max", id: 8945, type: "collection", categories: ["Action", "Sci-Fi"], size: "long" },
  { name: "Rocky", id: 1575, type: "collection", categories: ["Action"], size: "long" },
  { name: "Baahubali", id: "movie:256040,movie:350312", type: "collection", categories: ["Indian", "Action", "Fantasy"], size: "short" },
  { name: "K.G.F", id: "movie:564147,movie:587412", type: "collection", categories: ["Indian", "Action"], size: "short" },
  { name: "Drishyam", id: "movie:244049,movie:706872", type: "collection", categories: ["Indian"], size: "short" },
  { name: "Pushpa", id: "movie:690957,movie:857598", type: "collection", categories: ["Indian", "Action"], size: "short" },
  { name: "Back to the Future", id: 264, type: "collection", categories: ["Sci-Fi", "Comedy"], size: "short" },
  { name: "The Godfather", id: 230, type: "collection", categories: ["Action"], size: "short" },
  { name: "Men in Black", id: 86055, type: "collection", categories: ["Sci-Fi", "Comedy", "Action"], size: "long" },
  { name: "Ghostbusters", id: 2980, type: "collection", categories: ["Comedy", "Fantasy"], size: "long" },
  { name: "Die Hard", id: 1570, type: "collection", categories: ["Action"], size: "long" },
  { name: "Creed", id: 553717, type: "collection", categories: ["Action"], size: "short" },
  { name: "Rambo", id: 5039, type: "collection", categories: ["Action"], size: "long" },
  { name: "Ocean's", id: 304, type: "collection", categories: ["Comedy", "Action"], size: "long" },
  { name: "Now You See Me", id: 382685, type: "collection", categories: ["Action"], size: "short" },
  { name: "Kingsman", id: 391860, type: "collection", categories: ["Action", "Comedy"], size: "short" },
  { name: "The Equalizer", id: 523855, type: "collection", categories: ["Action"], size: "short" },
  { name: "Taken", id: 135483, type: "collection", categories: ["Action"], size: "short" },
  { name: "A Quiet Place", id: 521226, type: "collection", categories: ["Horror", "Sci-Fi"], size: "short" },
  { name: "Final Destination", id: 8864, type: "collection", categories: ["Horror"], size: "long" },
  { name: "Halloween", id: 91361, type: "collection", categories: ["Horror"], size: "long" },
  { name: "The Purge", id: 256322, type: "collection", categories: ["Horror", "Sci-Fi"], size: "long" },
  { name: "Twilight", id: 33514, type: "collection", categories: ["Fantasy"], size: "long" },
  { name: "The Maze Runner", id: 295130, type: "collection", categories: ["Sci-Fi", "Action"], size: "short" },
  { name: "Ice Age", id: 8354, type: "collection", categories: ["Animation", "Comedy"], size: "long" },
  { name: "The Incredibles", id: 468222, type: "collection", categories: ["Animation", "Action"], size: "short" },
  { name: "Finding Nemo", id: 137697, type: "collection", categories: ["Animation", "Comedy"], size: "short" },
  { name: "Cars", id: 87118, type: "collection", categories: ["Animation", "Comedy"], size: "short" },
  { name: "Sonic the Hedgehog", id: 720879, type: "collection", categories: ["Animation", "Action", "Comedy"], size: "short" },
  { name: "LCU (Lokesh Universe)", id: "movie:587030,movie:743563,movie:949229", type: "collection", categories: ["Indian", "Universes", "Action"], size: "short" },
  { name: "Dhoom", id: "movie:17478,movie:14194,movie:44977", type: "collection", categories: ["Indian", "Action"], size: "short" },
  { name: "Train to Busan", id: 619537, type: "collection", categories: ["Horror", "Action"], size: "short" },
  { name: "[REC]", id: 74508, type: "collection", categories: ["Horror"], size: "long" },
  { name: "Blade Runner", id: 422837, type: "collection", categories: ["Sci-Fi"], size: "short" },
  { name: "The Mummy", id: 1733, type: "collection", categories: ["Action", "Fantasy"], size: "short" },
  { name: "Bad Boys", id: 14890, type: "collection", categories: ["Action", "Comedy"], size: "long" },
  { name: "Rush Hour", id: 90863, type: "collection", categories: ["Action", "Comedy"], size: "short" },
  { name: "Madagascar", id: 14740, type: "collection", categories: ["Animation", "Comedy"], size: "short" },
  { name: "The Hangover", id: 86119, type: "collection", categories: ["Comedy"], size: "short" },
  { name: "Sherlock Holmes", id: 102322, type: "collection", categories: ["Action"], size: "short" },
  { name: "Jumanji", id: 495527, type: "collection", categories: ["Fantasy", "Comedy", "Action"], size: "long" },
  { name: "Evil Dead", id: 1960, type: "collection", categories: ["Horror"], size: "long" },
  { name: "Jump Street", id: 212562, type: "collection", categories: ["Comedy", "Action"], size: "short" },
  { name: "Resident Evil", id: 17255, type: "collection", categories: ["Horror", "Action", "Sci-Fi"], size: "long" },
  { name: "Underworld", id: 2326, type: "collection", categories: ["Action", "Fantasy", "Horror"], size: "long" },
  { name: "Divergent", id: 283579, type: "collection", categories: ["Sci-Fi", "Action"], size: "short" },
  { name: "The Chronicles of Narnia", id: 420, type: "collection", categories: ["Fantasy"], size: "short" },
  { name: "Paddington", id: 488924, type: "collection", categories: ["Comedy", "Animation"], size: "short" },
  { name: "Pitch Perfect", id: 306031, type: "collection", categories: ["Comedy"], size: "short" },
  { name: "IT", id: 477962, type: "collection", categories: ["Horror"], size: "short" },
  { name: "The Karate Kid", id: 8580, type: "collection", categories: ["Action"], size: "long" },
  { name: "Hera Pheri", id: "movie:21614,movie:20359", type: "collection", categories: ["Indian", "Comedy"], size: "short" },
  { name: "Krrish", id: "movie:25516,movie:43630,movie:204435", type: "collection", categories: ["Indian", "Sci-Fi", "Action"], size: "short" },
  { name: "Knives Out", id: 722971, type: "collection", categories: ["Comedy"], size: "short" },
  { name: "Top Gun", id: 531330, type: "collection", categories: ["Action"], size: "short" },
  { name: "Hotel Transylvania", id: 185103, type: "collection", categories: ["Animation", "Comedy"], size: "long" },
  { name: "Riddick", id: 2794, type: "collection", categories: ["Sci-Fi", "Action"], size: "short" },
  { name: "Venom", id: 558216, type: "collection", categories: ["Action", "Sci-Fi", "Universes"], size: "short" },
  { name: "The Ring", id: 14563, type: "collection", categories: ["Horror"], size: "short" },
  { name: "The Expendables", id: 126125, type: "collection", categories: ["Action"], size: "long" },
  { name: "Night at the Museum", id: 85943, type: "collection", categories: ["Comedy", "Fantasy"], size: "short" },
  { name: "The Transporter", id: 9518, type: "collection", categories: ["Action"], size: "long" },
  { name: "Hannibal Lecter", id: 9743, type: "collection", categories: ["Horror"], size: "long" },
  { name: "Millennium (Dragon Tattoo)", id: 24761, type: "collection", categories: ["Action"], size: "short" },
];
