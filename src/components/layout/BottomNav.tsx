"use client";

import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Tv, Film, Flame, Search, Bookmark, User } from "lucide-react";

const BRAND_COLOR = "#2dd4bf"; // Neon Teal (Green + Blue mix)

const navItems = [
  { name: "Shows", href: "/shows", icon: Tv, match: "/shows" },
  { name: "Movies", href: "/movies", icon: Film, match: "/movies" },
  { name: "Discover", href: "/discover", icon: Search, match: "/discover" },
  { name: "Shorts", href: "/shorts", icon: Flame, match: "/shorts" },
  { name: "My List", href: "/lists", icon: Bookmark, match: "/lists" },
  { name: "Profile", href: "/profile", icon: User, match: "/profile" },
];

// Typewriter text — types in when becoming active, static when inactive
function TypewriterLabel({ text, isActive }: { text: string; isActive: boolean }) {
  const letters = Array.from(text);

  if (!isActive) {
    return (
      <span className="text-[10px] font-medium tracking-wide text-zinc-500 transition-colors duration-200 group-hover:text-zinc-200 whitespace-nowrap">
        {text}
      </span>
    );
  }

  return (
    <motion.span
      key={`active-${text}`}
      className="flex text-[10px] font-bold tracking-wide whitespace-nowrap"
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

  if (isLoading || !user || pathname === "/" || pathname === "/offline" || pathname === "/shorts") {
    return null;
  }

  const isItemActive = (match: string, currentPath: string) => {
    if (match === "/discover" || match === "/profile" || match === "/shorts") {
      return currentPath === match;
    }
    return currentPath.startsWith(match);
  };

  return (
    <div className="fixed -bottom-1 left-0 w-full z-50 pointer-events-none">
      <div className="w-full bg-black/60 backdrop-blur-2xl shadow-[0_-8px_30px_rgba(0,0,0,0.3)] pointer-events-auto pb-1 sm:pb-1.5">
        <div className="max-w-md mx-auto flex items-center justify-around px-2 sm:px-4 py-1.5 sm:py-2">
          {navItems.map((item) => {
            const isActive = isItemActive(item.match, pathname);
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                className="group relative flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-[44px]"
              >
                {/* Icon with hover: scale + brighten, active: scale + brand color */}
                <motion.div
                  whileHover={!isActive ? { scale: 1.15, color: "#e4e4e7" } : {}}
                  animate={{
                    scale: isActive ? 1.15 : 1,
                    color: isActive ? BRAND_COLOR : "#52525b",
                  }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="relative flex items-center justify-center"
                >
                  <Icon
                    size={20}
                    strokeWidth={isActive ? 0 : 1.8}
                    style={{
                      fill: isActive ? BRAND_COLOR : "none",
                      transition: "fill 0.25s ease",
                    }}
                  />
                </motion.div>

                {/* Label — always visible */}
                <div className="h-3.5 flex items-center justify-center">
                  <TypewriterLabel text={item.name} isActive={isActive} />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
