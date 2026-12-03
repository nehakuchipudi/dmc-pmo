import assert from "node:assert/strict";
import { canEnterWorkspace } from "./access";

const memory = new Map<string, string>();
const storage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memory.set(key, value);
  },
  removeItem: (key: string) => {
    memory.delete(key);
  },
  clear: () => memory.clear(),
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() {
    return memory.size;
  },
};
Object.assign(globalThis, {
  window: { localStorage: storage, sessionStorage: storage, location: { origin: "https://uhuruppm.com" } },
  localStorage: storage,
  sessionStorage: storage,
});

async function main() {
  const { useAppStore } = await import("./store");
  const before = useAppStore.getState().team.some((member) => member.email === "new.person@dillonmorgan.com");
  assert.equal(before, false);

  const user = useAppStore.getState().registerAccount({
    name: "New Person",
    email: "new.person@dillonmorgan.com",
    role: "pm",
    acceptInvite: true,
    notifyEmail: false,
  });

  assert.equal(user.signInAllowed, true);
  assert.equal(user.role, "pm");
  assert.equal(canEnterWorkspace(user, useAppStore.getState().team), true);
  const member = useAppStore.getState().team.find((row) => row.email === "new.person@dillonmorgan.com");
  assert.ok(member?.invitedAt);
  assert.equal(member?.active, true);
  const saved = JSON.parse(memory.get("dmc-pmo-account-extras") ?? "{\"team\":[]}") as {
    team: { email: string; invitedAt?: string }[];
  };
  assert.ok(saved.team.some((row) => row.email === "new.person@dillonmorgan.com" && row.invitedAt));
  console.log("invite-signin.verify ok");
}

void main();
