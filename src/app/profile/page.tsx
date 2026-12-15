'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { ProfileHeader } from '@/features/profile/components/ProfileHeader';
import { MediaCarousel } from '@/features/profile/components/MediaCarousel';
import { StatsSection } from '@/features/profile/components/StatsSection';
import { useAppSelector } from '@/store';
import { profileService } from '@/features/profile/api/profile.service';
import { WatchHistoryItem, ProfileStats } from '@/features/profile/types';
import { ProfileThemeProvider } from '@/features/profile/context/ProfileThemeContext';
import { siteConfig } from '@/lib/constants/site';

import { useQuery } from '@tanstack/react-query';

export default function ProfilePage() {
    const { user } = useAppSelector(state => state.auth);
    const { data: historyShowsData = [], isLoading: isLoadingHistoryShows } = useQuery({
        queryKey: ['profile', 'history-preview', 'tv'],
        queryFn: async () => {
            const data = await profileService.getWatchHistory(1, 20, 'tv');
            return data?.items || [];
        },
        enabled: !!user,
        staleTime: 1000 * 60 * 5, // 5 minutes
    });

    const { data: historyMoviesData = [], isLoading: isLoadingHistoryMovies } = useQuery({
        queryKey: ['profile', 'history-preview', 'movie'],
        queryFn: async () => {
            const data = await profileService.getWatchHistory(1, 20, 'movie');
            return data?.items || [];
        },
        enabled: !!user,
        staleTime: 1000 * 60 * 5, // 5 minutes
    });

    const isLoadingHistory = isLoadingHistoryShows || isLoadingHistoryMovies;

    const { data: stats = null, isLoading: isLoadingStats } = useQuery({
        queryKey: ['profile', 'stats'],
        queryFn: () => profileService.getStats(),
        enabled: !!user,
        staleTime: 1000 * 60 * 5, // 5 minutes
    });

    const favoriteShows = useMemo(() => {
        return [...(user?.favoriteShows || [])].reverse().map(id => ({ tmdbId: String(id), mediaType: 'tv' as const }));
    }, [user?.favoriteShows]);

    const favoriteMovies = useMemo(() => {
        return [...(user?.favoriteMovies || [])].reverse().map(id => ({ tmdbId: String(id), mediaType: 'movie' as const }));
    }, [user?.favoriteMovies]);

    const historyShows = useMemo(() => {
        if (!Array.isArray(historyShowsData)) return [];
        return historyShowsData.map((item: WatchHistoryItem) => ({ tmdbId: String(item.tmdbId), mediaType: item.mediaType, watchedAt: item.watchedAt }));
    }, [historyShowsData]);

    const historyMovies = useMemo(() => {
        if (!Array.isArray(historyMoviesData)) return [];
        return historyMoviesData.map((item: WatchHistoryItem) => ({ tmdbId: String(item.tmdbId), mediaType: item.mediaType, watchedAt: item.watchedAt }));
    }, [historyMoviesData]);

    // Prevent flashing empty skeletons while logging out / transitioning
    if (!user) {
        return <div className="min-h-screen bg-[#0a0a0a]" />;
    }

    return (
        <ProfileThemeProvider>
            <div className="min-h-screen bg-[#0a0a0a] text-white">
            <ProfileHeader />
            <div className="w-full pb-28 sm:pb-32 mt-8">
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-12">

                    {/* Stats Section */}
                    <StatsSection stats={stats} isLoading={isLoadingStats} />

                    {isLoadingHistory ? (
                        <div className="flex justify-center py-10">
                            <div className="w-8 h-8 border-4 border-zinc-700 border-t-zinc-400 rounded-full animate-spin"></div>
                        </div>
                    ) : (
                        <>
                            <MediaCarousel 
                                title="Shows" 
                                items={historyShows.slice(0, 10)} 
                                emptyMessage="Start watching shows to build your history."
                                viewAllLink="/profile/history/shows"
                            />

                            <MediaCarousel 
                                title="Favorite shows" 
                                items={favoriteShows.slice(0, 10)} 
                                emptyMessage="You haven't added any favorite shows yet."
                                viewAllLink="/profile/favorites/shows"
                            />

                            <MediaCarousel 
                                title="Movies" 
                                items={historyMovies.slice(0, 10)} 
                                emptyMessage="Start watching movies to build your history."
                                viewAllLink="/profile/history/movies"
                            />

                            <MediaCarousel 
                                title="Favorite movies" 
                                items={favoriteMovies.slice(0, 10)} 
                                emptyMessage="You haven't added any favorite movies yet."
                                viewAllLink="/profile/favorites/movies"
                            />
                        </>
                    )}

                    {/* Minimal Brand Footer */}
                    <footer className="pt-8 pb-2 flex flex-col items-center justify-center text-center select-none">
                        <span className="text-5xl sm:text-7xl font-black tracking-tighter text-white">
                            {siteConfig.name.replace(/\.$/, '')}
                            <span className="text-[#2dd4bf]">.</span>
                        </span>
                        <p className="mt-2 text-[11px] sm:text-xs text-zinc-600 tracking-wide">
                            © {new Date().getFullYear()} {siteConfig.name} All rights reserved.
                        </p>
                    </footer>
                </div>
            </div>
        </div>
        </ProfileThemeProvider>
    );
}
