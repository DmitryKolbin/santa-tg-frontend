export interface TelegramApp {
  initData: string;
  initDataUnsafe: {
    start_param?: string;
    user?: { id?: number; allows_write_to_pm?: boolean };
  };
  colorScheme: string;
  ready(): void;
  expand(): void;
  requestWriteAccess?: (callback: (allowed: boolean) => void) => void;
  onEvent(name: string, callback: () => void): void;
  offEvent(name: string, callback: () => void): void;
  BackButton: {
    show(): void;
    hide(): void;
    onClick(fn: () => void): void;
    offClick(fn: () => void): void;
  };
  openTelegramLink(url: string): void;
  openLink?: (url: string) => void;
  isVersionAtLeast?: (version: string) => boolean;
  downloadFile?: (params: { url: string; file_name: string }) => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
}
declare global {
  interface Window {
    Telegram?: { WebApp: TelegramApp };
  }
}
const configuredAPIURL = import.meta.env.VITE_API_URL;
if (!configuredAPIURL) throw new Error("VITE_API_URL is not configured");
const API_URL = configuredAPIURL.replace(/\/+$/, "");

export const tg = window.Telegram?.WebApp;
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const multipart = body instanceof FormData;
  const response = await fetch(API_URL + "/api" + path, {
    method,
    headers: {
      Authorization: "tma " + (tg?.initData ?? ""),
      ...(!multipart && body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body:
      body === undefined ? undefined : multipart ? body : JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ error: "Сервер недоступен" }));
    throw new Error(error.error || "Не удалось выполнить запрос");
  }
  return response.json();
}
export async function fetchFile(key: string) {
  const response = await fetch(
    API_URL + "/api/files/" + encodeURIComponent(key),
    {
      headers: { Authorization: "tma " + (tg?.initData ?? "") },
    },
  );
  if (!response.ok) throw new Error("Файл недоступен");
  return response.blob();
}
// download hands Telegram a short-lived public link: it cannot open blob: URLs
// or send the Authorization header. Clients before Bot API 8.0 use the browser.
export async function download(key: string, name: string) {
  const { path } = await api<{ path: string }>(
      "/files/" + encodeURIComponent(key) + "/link",
    ),
    url = new URL(API_URL + path, location.href).href;
  if (tg?.downloadFile && tg.isVersionAtLeast?.("8.0"))
    tg.downloadFile({ url, file_name: name });
  else if (tg?.openLink) tg.openLink(url);
  else window.open(url, "_blank", "noopener");
}
export interface Game {
  id: number;
  name: string;
  creator_name: string;
  single_cycle: boolean;
  allow_mutual_pairs: boolean;
  /** Every santa is disclosed to their receiver when the game is finished. */
  reveal_pairs: boolean;
  started: boolean;
  /** Archived by the organizer; chats keep working, the setup is frozen. */
  finished: boolean;
  round: number;
  is_owner: boolean;
  is_member: boolean;
  count: number;
  invite_url?: string;
  /** What the current user still has to fill in to be drawn. */
  missing?: string[];
}
export interface GameMember {
  id: number;
  name: string;
  missing: string[];
  wishlist_empty: boolean;
  /** Members this one will not be assigned to give a gift to. */
  blocked: number[];
}
export interface Profile {
  name: string;
  address: string;
  wishlist: string;
  location: string;
  destinations: string[];
}
export interface Thread {
  key: string;
  game_name: string;
  round: number;
  side: "santa" | "receiver";
  counterpart_name?: string;
  tracking_number: string;
  received: boolean;
  /** On the "santa" side a revealed thread carries the santa's name in counterpart_name. */
  reveal: "" | "requested" | "declined" | "revealed";
  unread_count: number;
  read_only: boolean;
}
export interface Message {
  id: number;
  text: string;
  mine: boolean;
  file_key?: string;
  file_name?: string;
  file_type?: string;
  created: string;
}
export interface AnnouncementSummary {
  latest?: Message;
  unread_count: number;
}
export interface Readiness {
  exclusions: string;
  members: { name: string; missing: string[]; wishlist_empty: boolean }[];
  excluded: string[];
  problems: string[];
  ready: boolean;
  error?: string;
}
