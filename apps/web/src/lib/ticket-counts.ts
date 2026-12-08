export function adjustOpenTickets<T extends { id: string; openTickets: number }>(
  companies: T[],
  prev: { companyId: string; status: string },
  next: { companyId: string; status: string },
): T[] {
  const wasOpen = prev.status !== "Resolved";
  const willOpen = next.status !== "Resolved";
  if (prev.companyId === next.companyId && wasOpen === willOpen) return companies;
  return companies.map((company) => {
    let delta = 0;
    if (company.id === prev.companyId && wasOpen) delta -= 1;
    if (company.id === next.companyId && willOpen) delta += 1;
    if (!delta) return company;
    return { ...company, openTickets: Math.max(0, company.openTickets + delta) };
  });
}
