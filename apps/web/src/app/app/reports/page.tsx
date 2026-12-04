"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ReportsWorkspace } from "@/components/reports/ReportsWorkspace";

export default function ReportsPage() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") === "analytics" ? "Analytics" : "Reports";
  return (
    <ReportsWorkspace
      tab={tab}
      onTab={(next) => router.replace(next === "Analytics" ? "/app/reports?tab=analytics" : "/app/reports")}
    />
  );
}
