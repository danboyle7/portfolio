"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Terminal, PortfolioSplash } from "@/components/terminal";

function subscribeToLocation(notify: () => void) {
  window.addEventListener("hashchange", notify);
  return () => window.removeEventListener("hashchange", notify);
}

export default function Home() {
  const terminal = useSyncExternalStore(
    subscribeToLocation,
    () => window.location.hash === "#terminal",
    () => false,
  );
  const router = useRouter();

  useEffect(() => {
    document.title = terminal
      ? "Daniel Boyle's Portfolio | Terminal"
      : "Daniel Boyle's Portfolio";
  }, [terminal]);

  if (!terminal) {
    return (
      <PortfolioSplash
        onSelectTerminal={() => {
          window.location.hash = "terminal";
        }}
        onSelectModern={() => router.push("/portfolio")}
      />
    );
  }

  return (
    <Terminal
      onBackToSplash={() => {
        window.location.hash = "";
      }}
    />
  );
}
