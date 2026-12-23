"use client";

import { useState } from "react";

interface TitleTrailersTabProps {
  videos: any[];
}

export function TitleTrailersTab({ videos }: TitleTrailersTabProps) {
  const [playingVideos, setPlayingVideos] = useState<Record<string, boolean>>({});
  const ytVideos = (videos || []).filter((v: any) => v.site === "YouTube");

  return (
    <div className="animate-in fade-in duration-300">
      {ytVideos.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ytVideos.map((video: any) => (
            <div key={video.id} className="flex flex-col gap-2">
              <div
                className="cursor-pointer aspect-video w-full rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 relative group"
                onClick={() => setPlayingVideos((prev) => ({ ...prev, [video.id]: true }))}
              >
                {playingVideos[video.id] ? (
                  <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${video.key}?autoplay=1`}
                    title={video.name}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <>
                    <img
                      src={`https://img.youtube.com/vi/${video.key}/hqdefault.jpg`}
                      alt={video.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/10 transition-colors duration-300">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-2xl group-hover:scale-110 transition-all duration-300 pl-0.5 sm:pl-1">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 text-white" viewBox="0 0 24 24" fill="currentColor">
                          <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
                        </svg>
                      </div>
                    </div>
                  </>
                )}
              </div>
              <p className="text-sm font-bold text-white truncate">{video.name}</p>
              <p className="text-xs text-zinc-500">{video.type}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-zinc-500">No trailers available.</p>
      )}
    </div>
  );
}
