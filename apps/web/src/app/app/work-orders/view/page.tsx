"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { WorkOrderDetail } from "@/components/service-ops/WorkOrderDetail";

function Inner() {
  const params = useSearchParams();
  return <WorkOrderDetail id={params.get("id") ?? ""} />;
}

export default function WorkOrderViewPage() {
  return (
    <Suspense fallback={<div className="p-6 text-[var(--color-muted)]">Loading work order…</div>}>
      <Inner />
    </Suspense>
  );
}
