export function isGmailAddress(email?: string | null) {
  const host = (email ?? "").trim().toLowerCase().split("@")[1] ?? "";
  return host === "gmail.com" || host === "googlemail.com";
}
