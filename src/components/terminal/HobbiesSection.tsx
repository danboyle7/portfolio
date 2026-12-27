"use client";

import { AppHeader } from "./TerminalHeader";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { getContentData } from "@/lib/terminal/file-system";

interface HobbiesSectionProps {
  onExit: () => void;
  onBack?: () => void;
}

interface Hobby {
  name: string;
  description: string;
  icon?: string;
  level?: string;
}

export function HobbiesSection({ onExit, onBack }: HobbiesSectionProps) {
  const [hobbies, setHobbies] = useState<Hobby[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Use requestAnimationFrame to batch state update and avoid React Compiler warning
    const frame = requestAnimationFrame(() => {
      const data = getContentData("hobbies") as { items?: Hobby[] } | Hobby[];
      if (Array.isArray(data)) {
        setHobbies(data);
      } else if (data?.items) {
        setHobbies(data.items);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    containerRef.current?.focus({ preventScroll: true });
  }, [hobbies]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "Escape":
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
      }
    },
    [onExit, onBack],
  );

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="terminal-text flex h-full flex-col bg-black font-mono outline-none"
    >
      <AppHeader title="HOBBIES" onBack={onBack} onExit={onExit} />

      {/* Hobbies grid */}
      <div className="flex-1 overflow-auto p-1.5">
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {hobbies.map((hobby, index) => (
            <div key={index} className="border border-green-900 px-1.5 py-1">
              <div className="flex items-center gap-1">
                <span className="text-xs text-green-600">[{index + 1}]</span>
                <span className="text-xs font-bold text-green-400">
                  {hobby.name}
                </span>
              </div>
              {hobby.level && (
                <div className="text-xs text-green-700">{hobby.level}</div>
              )}
              <div className="mt-1 text-xs text-green-700">
                {hobby.description}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="flex shrink-0 flex-wrap gap-x-3 border-t border-green-800 px-2 py-1 text-xs text-green-600">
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
