// Pinned chats, kept on this device (localStorage).
const KEY = "gm_pinned_chats_v1";
export function loadPinned(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]; } catch { return []; }
}
export function togglePinned(id: string): string[] {
  const list = loadPinned();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [id, ...list].slice(0, 50);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}
