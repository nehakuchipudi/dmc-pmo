"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CompanyDetail } from "../[id]/company-detail";

function Inner() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  return <CompanyDetail id={id} initialTab={params.get("tab") ?? undefined} />;
}

export default function CompanyViewPage() {
  return (
    <Suspense fallback={<div className="p-6 text-[var(--color-muted)]">Loading company…</div>}>
      <Inner />
    </Suspense>
  );
}
