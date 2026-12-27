"use client";

import { AppHeader } from "./TerminalHeader";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { getContentData } from "@/lib/terminal/file-system";

interface SkillsSectionProps {
  onExit: () => void;
  onBack?: () => void;
}

interface Skill {
  name: string;
  years?: number;
}

interface SkillCategory {
  name: string;
  icon?: string;
  skills: Skill[];
}

export function SkillsSection({ onExit, onBack }: SkillsSectionProps) {
  const [categories, setCategories] = useState<SkillCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"none" | "asc" | "desc">("none");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Use requestAnimationFrame to batch state update and avoid React Compiler warning
    const frame = requestAnimationFrame(() => {
      const data = getContentData("skills") as
        | { categories?: SkillCategory[] }
        | SkillCategory[];
      if (Array.isArray(data)) {
        setCategories(data);
      } else if (data?.categories) {
        setCategories(data.categories);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    containerRef.current?.focus({ preventScroll: true });
  }, [categories]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "q":
          e.preventDefault();
          onExit();
          break;
        case "b":
        case "Backspace":
          if (onBack) {
            e.preventDefault();
            onBack();
          }
          break;
        case "Escape":
          e.preventDefault();
          setSelectedCategory(null);
          break;
        case "a":
        case "A":
          e.preventDefault();
          setSelectedCategory(null);
          break;
        case "1":
        case "2":
        case "3":
        case "4":
        case "5":
        case "6":
        case "7":
        case "8":
        case "9": {
          const category = categories[Number.parseInt(e.key, 10) - 1];
          if (category) {
            e.preventDefault();
            setSelectedCategory(category.name);
          }
          break;
        }
        case "o":
        case "O":
          e.preventDefault();
          setSortOrder((s) =>
            s === "none" ? "desc" : s === "desc" ? "asc" : "none",
          );
          break;
      }
    },
    [categories, onExit, onBack],
  );

  // Get all skills or filtered by category, then sort
  const displayedSkills = useMemo(() => {
    let skills = selectedCategory
      ? (categories.find((c) => c.name === selectedCategory)?.skills ?? [])
      : categories.flatMap((c) =>
          c.skills.map((s) => ({ ...s, category: c.name })),
        );

    if (sortOrder === "asc") {
      skills = [...skills].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortOrder === "desc") {
      skills = [...skills].sort((a, b) => b.name.localeCompare(a.name));
    }

    return skills;
  }, [categories, selectedCategory, sortOrder]);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="terminal-text flex h-full flex-col bg-black font-mono outline-none"
    >
      <AppHeader title="SKILLS" onBack={onBack} onExit={onExit} />

      {/* Keyboard-only filter bar */}
      <div className="shrink-0 border-b border-green-900 bg-green-950/20 px-2 py-1 text-xs text-green-600">
        <span>[a] all</span>
        {categories.map((cat, index) => (
          <span key={cat.name} className="ml-2">
            [{index + 1}] {cat.name}
          </span>
        ))}
        <span className="ml-2 text-green-800">
          active:{selectedCategory ?? "all"}
        </span>
      </div>

      {/* Keyboard-only sort status */}
      <div className="shrink-0 border-b border-green-900 bg-green-950/10 px-2 py-1 text-xs text-green-600">
        [o] sort:{" "}
        {sortOrder === "none"
          ? "none"
          : sortOrder === "desc"
            ? "Z to A"
            : "A to Z"}
      </div>

      {/* Separator */}
      <div className="border-b border-green-900" />

      {/* Skills grid - max 4 columns */}
      <div className="flex-1 overflow-auto p-1.5">
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 md:grid-cols-4">
          {displayedSkills.map((skill, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-1 border border-green-900 p-1.5"
            >
              <span className="truncate text-xs text-green-400">
                <span className="text-green-700">›</span> {skill.name}
              </span>
              {skill.years && (
                <span className="shrink-0 text-xs text-green-600">
                  {skill.years}y
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 flex-wrap gap-x-3 border-t border-green-800 px-2 py-1 text-green-600">
        <span>
          <span className="text-green-700">[esc]</span> clear
        </span>
        <span>
          <span className="text-green-700">[o]</span> sort
        </span>
        {onBack && (
          <span>
            <span className="text-green-700">[b]</span> back
          </span>
        )}
        <span>
          <span className="text-green-700">[q]</span> exit
        </span>
      </div>
    </div>
  );
}
