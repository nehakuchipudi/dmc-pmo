const SAMPLE_IDS = new Set([
  "p-dmc-internal",
  "p-san-angelo-plan",
  "c-san-angelo",
  "idea-dmc-self-serve",
  "t-dmc-login",
  "t-dmc-report",
  "inv-dmc-1001",
  "inv-dmc-1002",
  "inv-dmc-1003",
  "inv-dmc-1004",
  "fc-live",
  "sd-dmc-runbook",
  "rs-dmc-aws",
  "r-dmc",
]);

const SAMPLE_PREFIXES = [
  "te-dmc-",
  "te-sa-",
  "tm-dmc-",
  "a-dmc-",
  "ms-dmc-",
  "ms-sa-",
  "tk-dmc-",
  "tk-sa-",
  "n-dmc-",
  "wo-dmc-",
  "ex-dmc-",
  "al-dmc-",
  "al-sa-",
  "rk-dmc-",
  "is-dmc-",
  "o-dmc-",
  "rp-dmc-",
  "po-dmc-",
  "bm-dmc-",
  "f-dmc-",
  "il-dmc-",
  "pay-dmc-",
];

export function isSampleRecord(id?: string) {
  if (!id || id.startsWith("accelo-")) return false;
  if (SAMPLE_IDS.has(id)) return true;
  return SAMPLE_PREFIXES.some((prefix) => id.startsWith(prefix));
}

export function hideSampleRecords(ids: Array<string | undefined>) {
  return ids.some((id) => Boolean(id) && !id?.startsWith("derived-") && !isSampleRecord(id));
}

export function keepLiveRecords<T extends { id?: string; projectId?: string }>(rows: T[], hideSamples: boolean) {
  if (!hideSamples) return rows;
  return rows.filter((row) => !isSampleRecord(row.id) && !isSampleRecord(row.projectId));
}
