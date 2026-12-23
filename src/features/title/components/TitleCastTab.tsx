"use client";

import Link from "next/link";

interface TitleCastTabProps {
  credits: any;
}

export function TitleCastTab({ credits }: TitleCastTabProps) {
  const uniqueCrewMap = new Map();
  if (credits?.crew) {
    credits.crew.forEach((c: any) => {
      if (uniqueCrewMap.has(c.id)) {
        const existing = uniqueCrewMap.get(c.id);
        if (!existing.job.includes(c.job)) {
          existing.job += `, ${c.job}`;
        }
      } else {
        uniqueCrewMap.set(c.id, { ...c });
      }
    });
  }
  const uniqueCrew = Array.from(uniqueCrewMap.values());

  return (
    <div className="animate-in fade-in duration-300">
      <h2 className="text-xl font-bold text-white mb-6">Cast</h2>
      {credits?.cast?.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 mb-12">
          {credits.cast.map((actor: any) => (
            <Link href={`/person/${actor.id}`} key={actor.id} className="text-center group block cursor-pointer">
              <div className="w-full aspect-[2/3] rounded-xl overflow-hidden mb-3 bg-zinc-900 border border-zinc-800 transition-transform group-hover:scale-105 group-hover:border-zinc-500 shadow-md">
                {actor.profile_path ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w300${actor.profile_path}`}
                    alt={actor.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-700">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>
              <p className="text-sm font-bold text-zinc-200 truncate group-hover:text-white transition-colors">
                {actor.name}
              </p>
              <p className="text-xs text-zinc-500 truncate" title={actor.character}>
                {actor.character}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-zinc-500 mb-12">No cast information available.</p>
      )}

      <h2 className="text-xl font-bold text-white mb-6">Crew</h2>
      {uniqueCrew.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {uniqueCrew.map((person: any) => (
            <Link href={`/person/${person.id}`} key={person.id} className="text-center group block cursor-pointer">
              <div className="w-full aspect-[2/3] rounded-xl overflow-hidden mb-3 bg-zinc-900 border border-zinc-800 transition-transform group-hover:scale-105 group-hover:border-zinc-500 shadow-md">
                {person.profile_path ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w300${person.profile_path}`}
                    alt={person.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-700">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>
              <p className="text-sm font-bold text-zinc-200 truncate group-hover:text-white transition-colors">
                {person.name}
              </p>
              <p className="text-xs text-zinc-500 truncate" title={person.job}>
                {person.job}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-zinc-500">No crew information available.</p>
      )}
    </div>
  );
}
