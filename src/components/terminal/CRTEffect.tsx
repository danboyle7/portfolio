"use client";

export function CRTEffect() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[210] overflow-hidden"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "repeating-linear-gradient(0deg, #0003 0 1px, transparent 1px 3px), radial-gradient(ellipse at center, #5aff7d08, transparent 78%)",
        }}
      />
      <div
        className="crt-scanline absolute right-0 left-0 h-[24px] motion-reduce:hidden"
        style={{
          background:
            "linear-gradient(transparent, #72ff930c 86%, #72ff9315 96%, transparent)",
        }}
      />
    </div>
  );
}

export function GlitchEffect({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-[215] h-[16%] motion-reduce:hidden"
      style={{
        background:
          "repeating-linear-gradient(0deg, #69ff9130 0 1px, transparent 1px 6px, #69ff910c 6px 9px, transparent 9px 17px)",
        mixBlendMode: "screen",
        animation: "scan 0.65s steps(14) infinite",
      }}
      aria-hidden="true"
    />
  );
}
