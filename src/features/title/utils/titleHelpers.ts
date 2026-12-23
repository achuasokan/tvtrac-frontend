export function getProviderLink(providerName: string, title: string, fallbackLink: string): string {
  const name = providerName.toLowerCase();
  const query = encodeURIComponent(title);

  if (name.includes("netflix")) return `https://www.netflix.com/search?q=${query}`;
  if (name.includes("amazon") || name.includes("prime")) return `https://www.amazon.com/s?k=${query}&i=movies-tv`;
  if (name.includes("disney")) return `https://www.disneyplus.com/search?q=${query}`;
  if (name.includes("hulu")) return `https://www.hulu.com/search?q=${query}`;
  if (name.includes("apple")) return `https://tv.apple.com/search?term=${query}`;
  if (name.includes("youtube")) return `https://www.youtube.com/results?search_query=${query}`;
  if (name.includes("max") || name.includes("hbo")) return `https://play.max.com/search?q=${query}`;

  return fallbackLink;
}

export function selectBestTitleLogo(logos: any[] | undefined, originalLanguage?: string) {
  if (!logos || !Array.isArray(logos) || logos.length === 0) return null;

  const sortByScore = (list: any[]) =>
    [...list].sort(
      (a: any, b: any) =>
        (b.vote_average || 0) - (a.vote_average || 0) ||
        (b.vote_count || 0) - (a.vote_count || 0)
    )[0];

  const enLogos = logos.filter((l: any) => l.iso_639_1 === "en");
  if (enLogos.length > 0) return sortByScore(enLogos);

  if (originalLanguage) {
    const origLogos = logos.filter((l: any) => l.iso_639_1 === originalLanguage);
    if (origLogos.length > 0) return sortByScore(origLogos);
  }

  const neutralLogos = logos.filter((l: any) => !l.iso_639_1);
  if (neutralLogos.length > 0) return sortByScore(neutralLogos);

  return logos[0];
}

export function extractMainComposer(details: any) {
  if (!details) return null;
  const crew = details?.credits?.crew || [];
  let composer = crew.find(
    (c: any) =>
      c.job === "Original Music Composer" ||
      c.job === "Music" ||
      (c.department === "Sound" && c.job?.toLowerCase().includes("music"))
  );

  if (!composer && details?.aggregate_credits?.crew) {
    composer = details.aggregate_credits.crew.find(
      (c: any) =>
        c.jobs?.some(
          (j: any) =>
            j.job?.toLowerCase().includes("composer") || j.job?.toLowerCase().includes("music")
        ) || c.department === "Sound"
    );
  }
  return composer || null;
}

export function extractCrewNames(credits: any, jobs: string[], departments: string[] = []): string {
  if (!credits?.crew) return "";
  let matches = credits.crew.filter((c: any) => jobs.includes(c.job));
  if (matches.length === 0 && departments.length > 0) {
    matches = credits.crew.filter((c: any) => departments.includes(c.department));
  }
  return Array.from(new Set(matches.map((c: any) => c.name))).join(", ");
}

export function computeTitleReleaseState(details: any, mediaType: string) {
  const title: string = details.title || details.name || "";
  const releaseYear: string = details.release_date
    ? details.release_date.split("-")[0]
    : details.first_air_date
      ? details.first_air_date.split("-")[0]
      : "";
  const duration =
    mediaType === "movie"
      ? `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m`
      : `${details.number_of_seasons} Season${details.number_of_seasons > 1 ? "s" : ""}`;

  let isUnreleased = false;
  const unreleasedStatuses = ["Planned", "In Production", "Post Production", "Rumored"];
  if (unreleasedStatuses.includes(details.status)) {
    isUnreleased = true;
  } else {
    const dateStr = details.release_date || details.first_air_date;
    if (dateStr) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const [year, month, day] = dateStr.split("-").map(Number);
      const releaseDate = new Date(year, month - 1, day);
      if (releaseDate > today) isUnreleased = true;
    }
  }

  let isInTheaters = false;
  let formattedReleaseDate = "";
  if (mediaType === "movie" && details.release_date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [year, month, day] = details.release_date.split("-").map(Number);
    const releaseDate = new Date(year, month - 1, day);

    const diffDays = (today.getTime() - releaseDate.getTime()) / (1000 * 3600 * 24);
    if (diffDays >= -14 && diffDays <= 45) {
      isInTheaters = true;
      formattedReleaseDate = releaseDate.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
      });
    }
  }

  let allImages: string[] = [];
  if (details.images?.backdrops?.length > 0) {
    allImages = details.images.backdrops.map((img: any) => img.file_path);
  } else if (details.backdrop_path) {
    allImages = [details.backdrop_path];
  }

  return {
    title,
    releaseYear,
    duration,
    isUnreleased,
    isInTheaters,
    formattedReleaseDate,
    allImages,
  };
}
