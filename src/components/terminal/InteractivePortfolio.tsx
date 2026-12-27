"use client";

import { AppHeader } from "./TerminalHeader";

import React, { useState, useEffect, useRef } from "react";
import { getContentData } from "@/lib/terminal/file-system";

type PortfolioSection =
  | "skills"
  | "experience"
  | "education"
  | "projects"
  | "hobbies";

interface InteractivePortfolioProps {
  section: PortfolioSection;
  onExit: () => void;
  onBack?: () => void;
}

interface Hobby {
  name: string;
  description: string;
  icon?: string;
  level?: string;
}

interface Skill {
  name: string;
  years?: number;
}

interface SkillCategory {
  name: string;
  icon?: string;
  skills: Skill[];
  items?: string[];
}

interface Experience {
  company: string;
  role: string;
  position?: string;
  period: string;
  location?: string;
  description: string;
  highlights?: string[];
  achievements?: string[];
  technologies?: string[];
}

interface Education {
  institution: string;
  degree: string;
  field?: string;
  period: string;
  gpa?: string;
  achievements?: string[];
}

interface Project {
  name: string;
  description: string;
  technologies?: string[];
  url?: string;
  github?: string;
  repo?: string;
  repo_source?: "github" | "gitlab" | "bitbucket";
  live?: string;
  highlights?: string[];
  status?: "production" | "beta" | "development" | "archived";
  start_date?: string;
  end_date?: string;
}

export function InteractivePortfolio({
  section,
  onExit,
  onBack,
}: InteractivePortfolioProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [data, setData] = useState<unknown>(null);
  const [reversed, setReversed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Use requestAnimationFrame to batch state update and avoid React Compiler warning
    const frame = requestAnimationFrame(() => {
      const content = getContentData(section);
      setData(content);
    });
    return () => cancelAnimationFrame(frame);
  }, [section]);

  useEffect(() => {
    containerRef.current?.focus({ preventScroll: true });
  }, [data]);

  // Scroll detail panel to top when selection changes
  useEffect(() => {
    if (detailRef.current) {
      detailRef.current.scrollTop = 0;
    }
  }, [selectedIndex]);

  const getItems = (): unknown[] => {
    if (!data) return [];
    if (Array.isArray(data)) return data;

    switch (section) {
      case "skills":
        return (data as { categories?: SkillCategory[] })?.categories ?? [];
      case "experience":
        return (data as { positions?: Experience[] })?.positions ?? [];
      case "education":
        return (data as { schools?: Education[] })?.schools ?? [];
      case "projects":
        return (data as { items?: Project[] })?.items ?? [];
      case "hobbies":
        return (data as { items?: Hobby[] })?.items ?? [];
      default:
        return [];
    }
  };

  const rawItems = getItems();
  const items = reversed ? [...rawItems].reverse() : rawItems;
  const selectedItem = items[selectedIndex];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "ArrowUp":
      case "w":
      case "W":
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(0, prev - 1));
        break;
      case "ArrowDown":
      case "s":
      case "S":
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(items.length - 1, prev + 1));
        break;
      case "Escape":
      case "q":
        e.preventDefault();
        onExit();
        break;
      case "Backspace":
      case "b":
        if (onBack) {
          e.preventDefault();
          onBack();
        }
        break;
      case "r":
      case "R":
        e.preventDefault();
        setReversed((prev) => !prev);
        setSelectedIndex(0);
        break;
      case "l":
      case "L":
      case "g":
      case "G": {
        const selectedProject = selectedItem as Project | undefined;
        if (section !== "projects" || !selectedProject) break;
        const target =
          e.key.toLowerCase() === "l"
            ? (selectedProject.url ?? selectedProject.live)
            : (selectedProject.repo ?? selectedProject.github);
        if (target) {
          e.preventDefault();
          window.open(
            target.startsWith("http") ? target : `https://${target}`,
            "_blank",
            "noopener,noreferrer",
          );
        }
        break;
      }
    }
  };

  const getSectionTitle = () => {
    switch (section) {
      case "skills":
        return "SKILLS";
      case "experience":
        return "EXPERIENCE";
      case "education":
        return "EDUCATION";
      case "projects":
        return "PROJECTS";
      case "hobbies":
        return "HOBBIES";
    }
  };

  const getItemName = (item: unknown): string => {
    switch (section) {
      case "skills":
        return (item as SkillCategory).name;
      case "experience":
        return (item as Experience).role ?? (item as Experience).position ?? "";
      case "education":
        return (item as Education).degree;
      case "projects":
        return (item as Project).name;
      case "hobbies":
        return (item as Hobby).name;
      default:
        return "";
    }
  };

  if (!data) {
    return (
      <div className="terminal-text flex h-full items-center justify-center font-mono text-green-700">
        Loading...
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="terminal-text flex h-full flex-col bg-black font-mono outline-none"
    >
      <AppHeader
        title={getSectionTitle() + " (" + items.length + ")"}
        onBack={onBack}
        onExit={onExit}
      >
        <span className="text-green-700">
          [R] reverse:{reversed ? "↑" : "↓"}
        </span>
      </AppHeader>

      {/* Main TUI content */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
        {/* Left: Item list - auto width */}
        <div className="shrink-0 overflow-auto border-b border-green-900 md:border-r md:border-b-0">
          <div className="py-1">
            {items.map((item, index) => {
              const isSelected = index === selectedIndex;
              const name = getItemName(item);
              return (
                <div
                  key={index}
                  aria-current={isSelected ? "true" : undefined}
                  className={`flex items-center gap-2 px-2 py-1 whitespace-nowrap ${
                    isSelected
                      ? "bg-green-950/45 text-green-300"
                      : "text-green-700"
                  }`}
                >
                  <span
                    className={isSelected ? "text-green-400" : "text-green-900"}
                  >
                    {isSelected ? "▸" : "│"}
                  </span>
                  <span>{name}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Detail view */}
        <div
          ref={detailRef}
          className="min-w-0 flex-1 overflow-auto p-2 md:p-3"
        >
          {selectedItem !== undefined && selectedItem !== null && (
            <DetailView section={section} item={selectedItem} />
          )}
        </div>
      </div>

      {/* TUI Footer */}
      <div className="flex shrink-0 flex-wrap gap-x-3 border-t border-green-800 px-2 py-1 text-green-600">
        <span>
          <span className="text-green-700">[↑↓]</span> nav
        </span>
        {onBack && (
          <span>
            <span className="text-green-700">[b]</span> back
          </span>
        )}
        {section === "projects" && <span>[l] live · [g] source</span>}
        <span>
          <span className="text-green-700">[q]</span> exit
        </span>
      </div>
    </div>
  );
}

function DetailView({
  section,
  item,
}: {
  section: PortfolioSection;
  item: unknown;
}): React.ReactNode {
  switch (section) {
    case "skills":
      return <SkillsView skill={item as SkillCategory} />;
    case "experience":
      return <ExperienceView exp={item as Experience} />;
    case "education":
      return <EducationView edu={item as Education} />;
    case "projects":
      return <ProjectView project={item as Project} />;
    case "hobbies":
      return <HobbiesView hobby={item as Hobby} />;
    default:
      return null;
  }
}

function SkillsView({ skill }: { skill: SkillCategory }) {
  const skills = skill.skills || [];

  return (
    <div className="space-y-2">
      <div className="border-b border-green-900 pb-1 text-green-400">
        ── {skill.name} ──
      </div>

      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {skills.map((s, i) => (
          <div key={i} className="flex items-center justify-between gap-2">
            <span className="truncate text-green-500">
              <span className="text-green-700">›</span> {s.name}
            </span>
            {s.years && (
              <span className="shrink-0 text-xs text-green-600">
                {s.years}y
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ExperienceView({ exp }: { exp: Experience }) {
  const achievements = exp.highlights ?? exp.achievements ?? [];

  return (
    <div className="space-y-2">
      <div>
        <div className="text-green-400">{exp.role ?? exp.position}</div>
        <div className="text-green-500">{exp.company}</div>
        <div className="text-xs text-green-600">
          {exp.period} {exp.location && `• ${exp.location}`}
        </div>
      </div>

      <div className="border-l-2 border-green-900 pl-2 text-green-600">
        {exp.description}
      </div>

      {achievements.length > 0 && (
        <div>
          <div className="mb-1 text-xs text-green-600 uppercase">
            Achievements
          </div>
          <div className="space-y-1">
            {achievements.map((a, i) => (
              <div key={i} className="flex gap-2 text-green-600">
                <span className="text-green-700">▹</span>
                <span>{a}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {exp.technologies && exp.technologies.length > 0 && (
        <div>
          <div className="mb-1 text-xs text-green-600 uppercase">Tech</div>
          <div className="flex flex-wrap gap-1">
            {exp.technologies.map((tech, i) => (
              <span
                key={i}
                className="border border-green-900 px-1 text-xs text-green-700"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function EducationView({ edu }: { edu: Education }) {
  return (
    <div className="space-y-2">
      <div>
        <div className="text-green-400">{edu.degree}</div>
        {edu.field && <div className="text-green-500">{edu.field}</div>}
        <div className="text-green-600">{edu.institution}</div>
        <div className="text-xs text-green-600">{edu.period}</div>
      </div>

      {edu.gpa && (
        <div className="text-green-600">
          GPA: <span className="text-green-400">{edu.gpa}</span>
        </div>
      )}

      {edu.achievements && edu.achievements.length > 0 && (
        <div>
          <div className="mb-1 text-xs text-green-600 uppercase">
            Highlights
          </div>
          <div className="space-y-1">
            {edu.achievements.map((a, i) => (
              <div key={i} className="flex gap-2 text-green-600">
                <span className="text-green-700">▹</span>
                <span>{a}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Format date string (YYYY-MM) to readable format (e.g., "Jan 2024")
function formatDate(dateStr: string): string {
  const [year, month] = dateStr.split("-");
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthIndex = parseInt(month ?? "1", 10) - 1;
  return `${monthNames[monthIndex]} ${year}`;
}

// Calculate duration between two dates
function calculateDuration(startDate: string, endDate?: string): string {
  const [startYear, startMonth] = startDate.split("-").map(Number);
  const end = endDate
    ? endDate.split("-").map(Number)
    : [new Date().getFullYear(), new Date().getMonth() + 1];
  const [endYear, endMonth] = end;

  if (!startYear || !startMonth || !endYear || !endMonth) return "";

  let months = (endYear - startYear) * 12 + (endMonth - startMonth);
  months = Math.max(1, months + 1);

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (years === 0) {
    return `${remainingMonths}mo`;
  } else if (remainingMonths === 0) {
    return `${years}yr`;
  } else {
    return `${years}yr ${remainingMonths}mo`;
  }
}

// Normalize description text: join lines within paragraphs, preserve paragraph breaks
function normalizeDescription(description: string): string {
  return description
    .split(/\n\s*\n/) // Split on paragraph breaks (double newlines)
    .map((paragraph) =>
      paragraph
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line !== "")
        .join(" "),
    )
    .filter((p) => p.trim() !== "")
    .join("\n\n"); // Rejoin with double newlines for paragraph breaks
}

function ProjectView({ project }: { project: Project }) {
  const liveUrl = project.url ?? project.live;
  const repoUrl = project.repo ?? project.github;

  // Status styling
  const statusStyles: Record<string, { color: string; icon: string }> = {
    production: { color: "text-green-500", icon: "●" },
    beta: { color: "text-green-400", icon: "◐" },
    development: { color: "text-green-500", icon: "○" },
    archived: { color: "text-green-600", icon: "◌" },
  };
  const statusStyle = project.status ? statusStyles[project.status] : null;

  return (
    <div className="space-y-2">
      <div>
        <div className="flex items-center gap-2 text-green-400">
          {project.name}
          {statusStyle && (
            <span className={`text-xs ${statusStyle.color}`}>
              {statusStyle.icon} {project.status}
            </span>
          )}
        </div>
        {project.start_date && (
          <div className="text-xs text-green-600">
            {formatDate(project.start_date)} –{" "}
            {project.end_date ? formatDate(project.end_date) : "Present"}
            <span className="ml-2 text-green-700">
              ({calculateDuration(project.start_date, project.end_date)})
            </span>
          </div>
        )}
      </div>

      <div className="border-l-2 border-green-900 pl-2 whitespace-pre-line text-green-600">
        {normalizeDescription(project.description)}
      </div>

      {(liveUrl ?? repoUrl) && (
        <div className="flex gap-3 text-green-700">
          {liveUrl && <span>[l] live ↗</span>}
          {repoUrl && <span>[g] source ↗</span>}
        </div>
      )}

      {project.highlights && project.highlights.length > 0 && (
        <div>
          <div className="mb-1 text-xs text-green-600 uppercase">
            Highlights
          </div>
          <div className="space-y-1">
            {project.highlights.map((h, i) => (
              <div key={i} className="flex gap-2 text-green-600">
                <span className="text-green-700">▹</span>
                <span>{h}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {project.technologies && project.technologies.length > 0 && (
        <div>
          <div className="mb-1 text-xs text-green-600 uppercase">
            Tech Stack
          </div>
          <div className="flex flex-wrap gap-1">
            {project.technologies.map((tech, i) => (
              <span
                key={i}
                className="border border-green-900 px-1 text-xs text-green-600"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function HobbiesView({ hobby }: { hobby: Hobby }) {
  return (
    <div className="space-y-2">
      <div>
        <div className="flex items-center gap-2 text-green-400">
          {hobby.icon && <span>{hobby.icon}</span>}
          {hobby.name}
        </div>
        {hobby.level && (
          <div className="mt-1 text-xs text-green-600">{hobby.level}</div>
        )}
      </div>

      <div className="border-l-2 border-green-900 pl-2 text-green-600">
        {hobby.description}
      </div>
    </div>
  );
}
