"use client";

import { useEffect } from "react";

const BUILD_KEY = "uhuru-build-id";

async function readBuildId() {
  const response = await fetch(`/build-id.txt?t=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) return "";
  return (await response.text()).trim();
}

export function BuildRefresh() {
  useEffect(() => {
    let cancelled = false;

    async function sync() {
      try {
        const next = await readBuildId();
        if (!next || next === "dev" || cancelled) return;
        const current = window.sessionStorage.getItem(BUILD_KEY);
        if (!current) {
          window.sessionStorage.setItem(BUILD_KEY, next);
          return;
        }
        if (current !== next) {
          window.sessionStorage.setItem(BUILD_KEY, next);
          window.location.reload();
        }
      } catch {
        // A failed check should not block the workspace.
      }
    }

    void sync();
    const onVisible = () => {
      if (document.visibilityState === "visible") void sync();
    };
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
