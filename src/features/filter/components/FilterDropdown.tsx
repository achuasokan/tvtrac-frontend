"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FilterOption } from "../data/filterCatalog";

function useAnchoredDropdown(clampMinWidth?: number) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0 });

  const updateMenuPos = useCallback(() => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    if (!clampMinWidth) {
      setMenuPos({ top: rect.bottom + 6, left: rect.left, width: rect.width });
      return;
    }

    const menuWidth = Math.min(Math.max(rect.width, clampMinWidth), window.innerWidth - 16);
    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 8) {
      left = rect.right - menuWidth;
    }
    if (left < 8) left = 8;
    setMenuPos({ top: rect.bottom + 6, left, width: menuWidth });
  }, [clampMinWidth]);

  useEffect(() => {
    if (!open) return;

    updateMenuPos();

    const handleClickOutside = (e: MouseEvent) => {
      if (
        btnRef.current &&
        !btnRef.current.contains(e.target as Node) &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleScroll = (e: Event) => {
      if (
        menuRef.current &&
        (e.target === menuRef.current || menuRef.current.contains(e.target as Node))
      ) {
        return;
      }
      setOpen(false);
    };

    const handleResize = () => setOpen(false);

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleResize);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [open, updateMenuPos]);

  const toggle = () => {
    if (!open) updateMenuPos();
    setOpen((prev) => !prev);
  };

  return { open, setOpen, toggle, btnRef, menuRef, menuPos };
}

interface FilterDropdownShellProps {
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  clampMinWidth?: number;
  menuClassName: string;
  children: (close: () => void) => React.ReactNode;
}

function FilterDropdownShell({
  label,
  icon,
  isActive,
  clampMinWidth,
  menuClassName,
  children,
}: FilterDropdownShellProps) {
  const { open, setOpen, toggle, btnRef, menuRef, menuPos } =
    useAnchoredDropdown(clampMinWidth);

  return (
    <div className="relative w-full">
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        title={label}
        className={`group w-full flex items-center justify-between gap-2 px-3 py-2 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm text-xs transition-all duration-200 border outline-none focus:outline-none focus:ring-0 cursor-pointer active:scale-[0.98] ${
          isActive
            ? "bg-zinc-900/90 border-[#2dd4bf]/70 shadow-[0_0_15px_rgba(45,212,191,0.2)] text-white ring-1 ring-[#2dd4bf]/30 font-bold"
            : "bg-zinc-950/70 border-zinc-800/90 text-zinc-400 hover:text-white hover:bg-zinc-900/70 hover:border-zinc-700 font-semibold"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          <span
            className={`flex-shrink-0 transition-colors ${
              isActive ? "text-[#2dd4bf]" : "text-zinc-500 group-hover:text-zinc-300"
            }`}
          >
            {icon}
          </span>
          <span className="truncate">{label}</span>
        </div>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={`h-3.5 w-3.5 flex-shrink-0 transition-transform duration-200 ${
            open
              ? "rotate-180 text-[#2dd4bf]"
              : isActive
                ? "text-[#2dd4bf]"
                : "text-zinc-500 group-hover:text-zinc-300"
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-[9998]" onClick={() => setOpen(false)} />
          <div
            ref={menuRef}
            className={menuClassName}
            style={{ top: menuPos.top, left: menuPos.left, width: menuPos.width }}
          >
            {children(() => setOpen(false))}
          </div>
        </>
      )}
    </div>
  );
}

interface FilterDropdownProps {
  value: string;
  options: FilterOption[];
  onChange: (val: string) => void;
  icon: React.ReactNode;
  activeCondition?: (val: string) => boolean;
}

/**
 * Cinema-styled single-select dropdown menu anchored via viewport coordinates.
 */
export function FilterDropdown({
  value,
  options,
  onChange,
  icon,
  activeCondition,
}: FilterDropdownProps) {
  const isActive = activeCondition
    ? activeCondition(value)
    : Boolean(value && value !== "" && value !== "0");
  const selectedOption = options.find((o) => o.value === value);
  const displayLabel = selectedOption?.label || options[0]?.label || "";

  return (
    <FilterDropdownShell
      label={displayLabel}
      icon={icon}
      isActive={isActive}
      menuClassName="fixed max-h-60 overflow-y-auto overscroll-contain bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm shadow-[0_12px_40px_rgba(0,0,0,0.9)] py-1 z-[9999] animate-in fade-in zoom-in-95 duration-150 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-zinc-700/90 hover:[&::-webkit-scrollbar-thumb]:bg-[#2dd4bf]/60 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-zinc-900/40"
    >
      {(close) =>
        options.map((opt) => {
          const isSelected = opt.value === value;
          return (
            <button
              type="button"
              key={opt.value}
              onClick={() => {
                onChange(opt.value);
                close();
              }}
              className={`w-full text-left px-3 py-1.5 text-xs transition-colors cursor-pointer truncate ${
                isSelected
                  ? "bg-[#2dd4bf]/15 text-[#2dd4bf] font-bold"
                  : "text-zinc-300 hover:bg-zinc-900 hover:text-white font-medium"
              }`}
            >
              {opt.label}
            </button>
          );
        })
      }
    </FilterDropdownShell>
  );
}

interface FilterSliderDropdownProps {
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  children: React.ReactNode;
}

/**
 * Anchored popover dropdown container for custom range-slider controls.
 */
export function FilterSliderDropdown({
  label,
  icon,
  isActive,
  children,
}: FilterSliderDropdownProps) {
  return (
    <FilterDropdownShell
      label={label}
      icon={icon}
      isActive={isActive}
      clampMinWidth={260}
      menuClassName="fixed bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 rounded-tl-xl rounded-br-xl rounded-tr-sm rounded-bl-sm shadow-[0_12px_40px_rgba(0,0,0,0.9)] p-4 z-[9999] animate-in fade-in zoom-in-95 duration-150"
    >
      {() => children}
    </FilterDropdownShell>
  );
}
