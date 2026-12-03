import { NAV_GROUPS, NAV_MODULES } from "./modules";

const ALWAYS_LIVE = ["/app/home", "/app/settings", "/login", "/start", "/portal"];

export function liveHelpHref(href?: string) {
  if (!href) return true;
  const path = href.split("?")[0].replace(/\/$/, "") || "/";
  if (ALWAYS_LIVE.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return true;
  return NAV_MODULES.some((item) => {
    const modulePath = item.href.replace(/\/$/, "");
    return path === modulePath || path.startsWith(`${modulePath}/`);
  });
}

export function currentModuleLabels() {
  return ["Home", ...NAV_MODULES.map((item) => item.label)];
}

export function currentModuleLine() {
  return currentModuleLabels().join(", ");
}

export function moduleGroupSummary(href: string) {
  const item = NAV_MODULES.find((row) => row.href === href);
  const group = NAV_GROUPS.find((row) => row.id === item?.group);
  if (!item || !group) return "";
  return `${item.label} is in ${group.label}. ${group.summary}`;
}
