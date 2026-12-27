"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { AppHeader } from "./TerminalHeader";
import type { BlogPost } from "@/lib/terminal/types";
import { getContentData } from "@/lib/terminal/file-system";

interface InteractiveBlogProps {
  onExit: () => void;
  onSelectPost: (slug: string) => void;
}

export function InteractiveBlog({
  onExit,
  onSelectPost,
}: InteractiveBlogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.children[selectedIndex]?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  // Get posts from content cache - YAML is the source of truth
  const blogData = getContentData("blog") as BlogPost[] | undefined;
  const allPosts = blogData ?? [];

  // Filter posts based on search
  const filteredPosts = allPosts.filter((post) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      post.title.toLowerCase().includes(query) ||
      post.excerpt.toLowerCase().includes(query) ||
      post.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  });

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(0, prev - 1));
          break;
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((prev) =>
            Math.min(Math.max(0, filteredPosts.length - 1), prev + 1),
          );
          break;
        case "Enter":
          e.preventDefault();
          if (filteredPosts[selectedIndex]) {
            onSelectPost(filteredPosts[selectedIndex].slug);
          }
          break;
        case "Escape":
          e.preventDefault();
          onExit();
          break;
        case "q":
          if (!searchQuery) {
            e.preventDefault();
            onExit();
          }
          break;
      }
    },
    [filteredPosts, selectedIndex, searchQuery, onSelectPost, onExit],
  );

  return (
    <div className="flex h-full flex-col" onKeyDown={handleKeyDown}>
      <AppHeader title="BLOG / INDEX" onExit={onExit} />
      <label className="mx-4 my-2 flex items-center gap-2 border-b border-green-800 py-1">
        <span>Search /</span>
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSelectedIndex(0);
            setSearchQuery(e.target.value);
          }}
          aria-label="Search blog posts"
          className="terminal-input min-w-0 flex-1 border-none bg-transparent text-green-300"
          spellCheck={false}
        />
        <span>
          {filteredPosts.length} / {allPosts.length}
        </span>
      </label>
      <div
        ref={list}
        className="terminal-scrollbar min-h-0 flex-1 overflow-y-auto px-4"
      >
        {!filteredPosts.length && <p>No matching posts.</p>}
        {filteredPosts.map((post, index) => (
          <article
            key={post.slug}
            aria-current={index === selectedIndex}
            className="mb-3"
          >
            <h2
              className="px-1 aria-[current=true]:bg-green-400 aria-[current=true]:text-black"
              aria-current={index === selectedIndex}
            >
              {index === selectedIndex ? "> " : "  "}
              {post.title}
            </h2>
            <p className="my-1 px-2 text-green-600">
              {post.date} | {post.readTime}
            </p>
            <p className="px-2">{post.excerpt}</p>
            <p className="mt-1 px-2 text-green-600">
              {post.tags.map((tag) => "#" + tag).join(" ")}
            </p>
          </article>
        ))}
      </div>
      <footer className="border-t border-green-800 px-4 py-2 text-green-600">
        [↑↓] Select [Enter] Read [Esc] Exit
      </footer>
    </div>
  );
}
