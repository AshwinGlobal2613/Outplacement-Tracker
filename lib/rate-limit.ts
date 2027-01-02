import { supabase } from "./supabase";

// Fixed-window counters stored in Supabase (serverless instances share no memory).
// If the table is missing or the database errors, every function fails OPEN so that a
// rate-limit problem can never lock everyone out of the system.

interface Row { count: number; window_start: string }

async function read(key: string): Promise<Row | null> {
  const { data, error } = await supabase.from("rate_limits").select("count, window_start").eq("key", key).maybeSingle();
  if (error) throw error;
  return (data as Row | null) ?? null;
}

const expired = (row: Row, windowSec: number) => Date.now() - new Date(row.window_start).getTime() >= windowSec * 1000;
const retryAfter = (row: Row, windowSec: number) =>
  Math.max(1, Math.ceil((new Date(row.window_start).getTime() + windowSec * 1000 - Date.now()) / 1000));

export interface LimitResult { allowed: boolean; retryAfterSec: number }
const OPEN: LimitResult = { allowed: true, retryAfterSec: 0 };

// Is the key currently over its limit? Does not count anything.
export async function isLimited(key: string, max: number, windowSec: number): Promise<LimitResult> {
  try {
    const row = await read(key);
    if (!row || expired(row, windowSec) || row.count < max) return OPEN;
    return { allowed: false, retryAfterSec: retryAfter(row, windowSec) };
  } catch (err) {
    console.warn("[rate-limit] check failed, allowing:", (err as Error).message);
    return OPEN;
  }
}

// Count one event against the key (starting a new window if the old one ended).
export async function record(key: string, windowSec: number): Promise<void> {
  try {
    const row = await read(key);
    if (!row || expired(row, windowSec)) {
      await supabase.from("rate_limits").upsert({ key, count: 1, window_start: new Date().toISOString() });
    } else {
      await supabase.from("rate_limits").update({ count: row.count + 1 }).eq("key", key);
    }
  } catch (err) {
    console.warn("[rate-limit] record failed:", (err as Error).message);
  }
}

// Count an event and report whether it is within the limit (for endpoints where every call counts).
export async function consume(key: string, max: number, windowSec: number): Promise<LimitResult> {
  const state = await isLimited(key, max, windowSec);
  if (!state.allowed) return state;
  await record(key, windowSec);
  return OPEN;
}

export async function clear(key: string): Promise<void> {
  try {
    await supabase.from("rate_limits").delete().eq("key", key);
  } catch { /* ignore */ }
}

// Best-effort client address behind Vercel's proxy.
export function clientIp(headers: Headers | Record<string, string | string[] | undefined>): string {
  const get = (name: string) => {
    const v = headers instanceof Headers ? headers.get(name) : headers[name];
    return Array.isArray(v) ? v[0] : v ?? "";
  };
  return (get("x-forwarded-for").split(",")[0] || get("x-real-ip") || "unknown").trim();
}
