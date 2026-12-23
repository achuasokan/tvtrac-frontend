import { FRANCHISES, FranchiseDef } from "../data/franchises";
import { FranchiseTimelineItem, isMcuValid, isStarWarsValid } from "./franchiseTimeline";

const COLLECTION_FRANCHISES = FRANCHISES.filter((f) => f.type === "collection");
const DC_STUDIO_IDS = new Set([128064, 184898]);

/**
 * Builds the canonical Franchise Timeline route URL for a franchise or collection entry.
 */
export function buildFranchiseUrl(
  franchise: Pick<FranchiseDef, "type" | "id" | "name">
): string {
  return `/discover/franchise/${franchise.type}/${encodeURIComponent(
    String(franchise.id)
  )}/${encodeURIComponent(franchise.name)}`;
}

function getTokens(id: string | number): string[] {
  return String(id)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function matchCollectionToken(collectionId: string | number): FranchiseDef | null {
  const target = String(collectionId).trim();
  if (!target) return null;

  const matches = COLLECTION_FRANCHISES.filter((f) => getTokens(f.id).includes(target));
  if (matches.length === 0) return null;

  // Prefer expanded multi-part/Universe franchises (e.g. X-Men Universe over Deadpool, Harry Potter 1241,435259 over 1241)
  return (
    matches.find((f) => String(f.id) !== target && f.categories.includes("Universes")) ||
    matches.find((f) => String(f.id) !== target) ||
    matches.find((f) => f.categories.includes("Universes")) ||
    null
  );
}

function matchCompanyOrKeywordUniverse(details: any): FranchiseDef | null {
  if (!details) return null;
  const titleText = String(details.title || details.name || "");
  const releaseDate = String(details.release_date || details.first_air_date || "");

  const companyIds = new Set<number>(
    (details.production_companies || [])
      .map((c: any) => Number(c?.id))
      .filter((n: number) => !Number.isNaN(n))
  );

  // Marvel Studios -> MCU (guarded against pre-2008 / animated Marvel projects)
  if (companyIds.has(420) && isMcuValid(titleText, releaseDate, "MCU")) {
    return FRANCHISES.find((f) => f.type === "company" && f.id === 420) || null;
  }

  // Lucasfilm -> Star Wars (guarded so Indiana Jones doesn't match)
  const collectionName = String(details?.belongs_to_collection?.name || "");
  if (
    companyIds.has(1) &&
    (isStarWarsValid(titleText, "Star Wars") ||
      collectionName.toLowerCase().includes("star wars"))
  ) {
    return FRANCHISES.find((f) => f.type === "company" && f.id === 1) || null;
  }

  // DCU via TMDB keyword (229266) or DC Films / DC Studios companies
  const keywordList: any[] = details?.keywords?.keywords || details?.keywords?.results || [];
  const hasDcuKeyword = keywordList.some((k: any) => Number(k?.id) === 229266);
  const hasDcUniverseCompany = Array.from(companyIds).some((id) => DC_STUDIO_IDS.has(id));
  if (hasDcuKeyword || hasDcUniverseCompany) {
    return FRANCHISES.find((f) => f.type === "keyword" && f.id === 229266) || null;
  }

  return null;
}

export function isSameSeriesName(a: string, b: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/\([^)]*\)/g, "")
      .replace(/\b(collection|series|saga|trilogy|universe|franchise)\b/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

/**
 * Resolves a curated parent Universe or multi-part Franchise for a movie/TV title details object,
 * if one exists beyond its single TMDB belongs_to_collection entry.
 */
export function findParentUniverseForTitle(
  details: any,
  mediaType: string
): FranchiseDef | null {
  if (!details) return null;

  const colId = details?.belongs_to_collection?.id
    ? String(details.belongs_to_collection.id)
    : null;
  const colName = String(details?.belongs_to_collection?.name || "");

  // 1. Direct movie:<id> match (e.g. YRF Spy, Maddock, Cop Universe, Bumblebee, Animatrix)
  if (mediaType === "movie" && details.id) {
    const movieToken = `movie:${details.id}`;
    const directMatches = COLLECTION_FRANCHISES.filter((f) =>
      getTokens(f.id).includes(movieToken)
    );
    const preferredDirect =
      directMatches.find((f) => f.categories.includes("Universes")) || directMatches[0];

    if (preferredDirect && String(preferredDirect.id) !== colId) {
      const hasMultipleCollections = colId
        ? getTokens(preferredDirect.id).includes(colId) && getTokens(preferredDirect.id).length > 1
        : false;
      const isBroaderUniverse =
        preferredDirect.categories.includes("Universes") &&
        (!colName || !isSameSeriesName(colName, preferredDirect.name));

      // When TMDB already links a collection, only surface a secondary match if it's a genuinely broader Universe or merged saga
      if (!colId || hasMultipleCollections || isBroaderUniverse) {
        return preferredDirect;
      }
    }
  }

  // 2. Collection ID maps into an expanded / multi-part Franchise (e.g. Harry Potter, Conjuring, X-Men, LOTR, Matrix)
  if (colId) {
    const expandedMatch = matchCollectionToken(colId);
    if (expandedMatch && String(expandedMatch.id) !== colId) {
      return expandedMatch;
    }
  }

  // 3. Shared Studio / Keyword Universe match (e.g. MCU, Star Wars, DCU)
  return matchCompanyOrKeywordUniverse(details);
}

/**
 * Resolves ANY matching curated franchise/universe from FRANCHISES for a movie or TV show
 * (prioritizing shared Universes and expanded multi-part sagas, then exact collection or movie:<id> matches).
 * Used for the Title Page "Part of [Franchise Name] • View Timeline" progress card.
 */
export function findCuratedFranchiseForTitle(
  details: any,
  mediaType: string
): FranchiseDef | null {
  if (!details) return null;

  // 1. Prefer broader shared Universe / expanded saga first (e.g. Iron Man -> MCU, Stree -> Maddock, Annabelle -> Conjuring)
  const broaderUniverse = findParentUniverseForTitle(details, mediaType);
  if (broaderUniverse) return broaderUniverse;

  const colId = details?.belongs_to_collection?.id
    ? String(details.belongs_to_collection.id)
    : null;

  // 2. Exact movie:<id> match against all curated collection entries (e.g. Dhoom, Krrish, Hera Pheri, Don, Pacific Rim)
  if (mediaType === "movie" && details.id) {
    const movieToken = `movie:${details.id}`;
    const direct = COLLECTION_FRANCHISES.find((f) => getTokens(f.id).includes(movieToken));
    if (direct) return direct;
  }

  // 3. Exact collection ID match against all curated franchises (e.g. James Bond 645, John Wick 404609, LCU 1539122)
  if (colId) {
    const exactCollection = COLLECTION_FRANCHISES.find((f) =>
      getTokens(f.id).includes(colId)
    );
    if (exactCollection) return exactCollection;
  }

  return null;
}

/**
 * Resolves a parent Full Universe when the user is viewing a collection timeline page
 * (for example, opening "Iron Man Collection" or "Annabelle Collection").
 */
export function findParentUniverseForCollection(
  type: string,
  entityId: string,
  results: FranchiseTimelineItem[],
  leadTitleDetails?: any
): FranchiseDef | null {
  if (type !== "collection") return null;

  const decodedEntityId = decodeURIComponent(entityId);
  const currentTokens = getTokens(decodedEntityId);

  // 1. Direct token match against expanded / Universe collection franchises
  for (const token of currentTokens) {
    const match = matchCollectionToken(token);
    if (match && String(match.id) !== decodedEntityId) {
      return match;
    }
  }

  // 2. Check if any item in the collection is explicitly linked via movie:<id> to a genuinely larger Universe
  for (const item of results) {
    if (item.media_type !== "movie") continue;
    const movieToken = `movie:${item.id}`;
    const directMatches = COLLECTION_FRANCHISES.filter((f) => {
      if (String(f.id) === decodedEntityId) return false;
      const tokens = getTokens(f.id);
      if (!tokens.includes(movieToken)) return false;
      const sharesCollection = tokens.some((t) => currentTokens.includes(t));
      const isBroaderUniverse =
        f.categories.includes("Universes") && tokens.length > results.length;
      return sharesCollection || isBroaderUniverse;
    });
    const preferred =
      directMatches.find((f) => f.categories.includes("Universes")) || directMatches[0];
    if (preferred) return preferred;
  }

  // 3. Check studio/keyword Universe on the lead movie (e.g. Iron Man -> MCU, Aquaman -> DCU)
  if (leadTitleDetails) {
    const companyOrKeyword = matchCompanyOrKeywordUniverse(leadTitleDetails);
    if (
      companyOrKeyword &&
      !(companyOrKeyword.type === type && String(companyOrKeyword.id) === decodedEntityId)
    ) {
      return companyOrKeyword;
    }
  }

  return null;
}
