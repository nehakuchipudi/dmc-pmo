"use client";

import { useEffect } from "react";

const BUILD_KEY = "uhuru-build-id";
const RELOAD_KEY = "uhuru-build-reload";

async function readBuildId() {
  const response = await fetch(`/build-id.txt?t=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) return "";
  return (await response.text()).trim();
}

function pageBuildId() {
  return document.querySelector('meta[name="uhuru-build-id"]')?.getAttribute("content")?.trim() || "";
}

function reloadFor(next: string) {
  const already = window.sessionStorage.getItem(RELOAD_KEY);
  if (already === next) return;
  window.sessionStorage.setItem(BUILD_KEY, next);
  window.sessionStorage.setItem(RELOAD_KEY, next);
  window.location.reload();
}

export function BuildRefresh() {
  useEffect(() => {
    let cancelled = false;

    async function sync() {
      try {
        const next = await readBuildId();
        if (!next || next === "dev" || cancelled) return;
        const pageId = pageBuildId();
        if (pageId && pageId !== "dev" && pageId !== next) {
          reloadFor(next);
          return;
        }
        const current = window.sessionStorage.getItem(BUILD_KEY);
        if (!current) {
          window.sessionStorage.setItem(BUILD_KEY, next);
          return;
        }
        if (current !== next) reloadFor(next);
      } catch {
        // A failed check should not block the workspace.
      }
    }

    void sync();
    const onVisible = () => {
      if (document.visibilityState === "visible") void sync();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void sync();
    };
    window.addEventListener("focus", sync);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", sync);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
