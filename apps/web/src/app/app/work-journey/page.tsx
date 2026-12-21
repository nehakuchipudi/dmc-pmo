"use client";

import { Suspense } from "react";
import { WorkJourneyWorkspace } from "@/components/service-ops/WorkJourneyWorkspace";

export default function WorkJourneyPage() {
  return (
    <Suspense fallback={<div className="p-6 text-[var(--color-muted)]">Loading the work journey…</div>}>
      <WorkJourneyWorkspace />
    </Suspense>
  );
}
