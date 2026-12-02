"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { loadAzureRuntimeConfig } from "@/lib/azure-config";
import { startWorkspaceSync } from "@/lib/workspace-sync";
import { useAppStore } from "@/lib/store";

export function AzureRuntime({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadAzureRuntimeConfig().finally(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-[var(--color-bg)] text-[var(--color-muted)]">
        Connecting to Azure...
      </div>
    );
  }

  return (
    <>
      <AzureWorkspaceBridge />
      {children}
    </>
  );
}

function AzureWorkspaceBridge() {
  const pushToast = useAppStore((s) => s.pushToast);
  const pathname = usePathname();
  const workspacePath = pathname.startsWith("/app") || pathname.startsWith("/portal");

  useEffect(() => {
    if (!workspacePath) return;
    return startWorkspaceSync((message) => pushToast(message, "info"));
  }, [pushToast, workspacePath]);

  return null;
}
