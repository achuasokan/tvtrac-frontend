"use client";

import { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Home, Bookmark, Flame, Folders, User } from "lucide-react";

const BRAND_COLOR = "#2dd4bf"; // Neon Teal (Green + Blue mix)

const navItems = [
  { name: "Home", href: "/discover", icon: Home, match: "/discover" },
  { name: "Shorts", href: "/shorts", icon: Flame, match: "/shorts" },
  { name: "Watchlist", href: "/watchlist", icon: Bookmark, match: "/watchlist" },
  { name: "Lists", href: "/lists", icon: Folders, match: "/lists" },
  { name: "Profile", href: "/profile", icon: User, match: "/profile" },
];

// Typewriter text — types in when becoming active, static when inactive
function TypewriterLabel({ text, isActive }: { text: string; isActive: boolean }) {
  const letters = Array.from(text);

  if (!isActive) {
    return (
      <span className="text-[9.5px] font-medium tracking-wide text-zinc-500 transition-colors duration-200 group-hover:text-zinc-200 whitespace-nowrap">
        {text}
      </span>
    );
  }

  return (
    <motion.span
      key={`active-${text}`}
      className="flex text-[9.5px] font-bold tracking-wide whitespace-nowrap"
      style={{ color: BRAND_COLOR }}
    >
      {letters.map((letter, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05, duration: 0.15, ease: "easeOut" }}
          className="inline-block"
        >
          {letter === " " ? "\u00A0" : letter}
        </motion.span>
      ))}
    </motion.span>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const { user, isLoading } = useSelector((state: RootState) => state.auth);
  const [avatarError, setAvatarError] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollYRef = useRef(0);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setIsVisible(true);
    lastScrollYRef.current = typeof window !== "undefined" ? window.scrollY : 0;
  }, [pathname]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.innerWidth >= 768) {
        setIsVisible(true);
        return;
      }

      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastScrollYRef.current;
      const atBottom =
        currentY + window.innerHeight >= document.documentElement.scrollHeight - 40;

      if (currentY <= 32 || atBottom) {
        setIsVisible(true);
      } else if (delta > 6) {
        setIsVisible(false);
      } else if (delta < -6) {
        setIsVisible(true);
      }

      lastScrollYRef.current = currentY;

      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = setTimeout(() => {
        setIsVisible(true);
      }, 450);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
    };
  }, []);

  if (isLoading || !user || pathname === "/" || pathname === "/offline" || pathname === "/shorts") {
    return null;
  }

  const isItemActive = (match: string, currentPath: string) => {
    if (match === "/watchlist") {
      return (
        currentPath.startsWith("/watchlist") ||
        currentPath.startsWith("/shows") ||
        currentPath.startsWith("/movies")
      );
    }
    if (match === "/discover" || match === "/profile" || match === "/shorts") {
      return currentPath === match;
    }
    return currentPath.startsWith(match);
  };

  return (
    <div
      className={`fixed bottom-2.5 sm:bottom-4 left-0 right-0 z-50 flex justify-center px-3 pointer-events-none pb-[env(safe-area-inset-bottom)] transition-all duration-200 ease-out md:translate-y-0 md:opacity-100 ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0"
      }`}
    >
      <nav
        aria-label="Primary Navigation"
        className={`${
          isVisible ? "pointer-events-auto" : "pointer-events-none md:pointer-events-auto"
        } w-full max-w-[330px] sm:w-auto sm:min-w-[320px] bg-zinc-950/80 backdrop-blur-2xl border border-white/10 rounded-full shadow-[0_12px_40px_rgba(0,0,0,0.85)] px-2.5 sm:px-4 py-1.5`}
      >
        <div className="flex items-center justify-around sm:gap-2.5">
          {navItems.map((item) => {
            const isActive = isItemActive(item.match, pathname);
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                className="group relative flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-[48px] py-0.5"
              >
                {/* Soft borderless ambient glow behind active icon */}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0.5 w-8 h-6 rounded-full bg-[#2dd4bf]/25 blur-md"
                  />
                )}

                {/* Icon with hover: scale + brighten, active: crisp stroke + brand color */}
                <motion.div
                  whileHover={!isActive ? { scale: 1.12, color: "#e4e4e7" } : {}}
                  animate={{
                    scale: isActive ? 1.08 : 1,
                    color: isActive ? BRAND_COLOR : "#71717a",
                  }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="relative flex items-center justify-center"
                >
                  {item.href === "/profile" && user.avatar && !avatarError ? (
                    <img
                      src={user.avatar}
                      alt={user.name || "Profile"}
                      onError={() => setAvatarError(true)}
                      className="w-[18px] h-[18px] rounded-full object-cover"
                    />
                  ) : (
                    <Icon
                      size={18}
                      strokeWidth={isActive ? 2.3 : 1.75}
                      fill="none"
                    />
                  )}
                </motion.div>

                {/* Label — always visible */}
                <div className="h-3 flex items-center justify-center">
                  <TypewriterLabel text={item.name} isActive={isActive} />
                </div>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
