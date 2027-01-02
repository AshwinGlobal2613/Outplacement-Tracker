"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";

type Store = Record<string, unknown>;

// Latest values seen this session, so a remounted tab never reads stale server data.
const memory: Record<string, Store> = {};
const serverLoads: Record<string, Promise<Store | null>> = {};
const serverOk: Record<string, boolean> = {};
const timers: Record<string, ReturnType<typeof setTimeout>> = {};
const pending: Record<string, { key: string; value: unknown }> = {};

function localKey(userKey: string, key: string) {
  return `portal:${userKey}:${key}`;
}

function readLocal<T>(userKey: string, key: string): T | undefined {
  try {
    const raw = localStorage.getItem(localKey(userKey, key));
    return raw === null ? undefined : (JSON.parse(raw) as T);
  } catch {
    return undefined;
  }
}

function writeLocal(userKey: string, key: string, value: unknown) {
  try {
    localStorage.setItem(localKey(userKey, key), JSON.stringify(value));
  } catch { /* storage full or blocked */ }
}

function loadServer(userKey: string): Promise<Store | null> {
  if (!serverLoads[userKey]) {
    serverLoads[userKey] = fetch("/api/portal/data")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const data = (j && j.data) ?? null;
        serverOk[userKey] = data !== null;
        if (data === null) delete serverLoads[userKey];
        return data as Store | null;
      })
      .catch(() => {
        delete serverLoads[userKey];
        return null;
      });
  }
  return serverLoads[userKey];
}

function put(key: string, value: unknown, keepalive = false) {
  return fetch("/api/portal/data", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, value }),
    keepalive,
  }).catch(() => undefined);
}

function schedule(userKey: string, key: string, value: unknown) {
  if (serverOk[userKey] === false) return;
  const id = `${userKey}:${key}`;
  pending[id] = { key, value };
  clearTimeout(timers[id]);
  timers[id] = setTimeout(() => {
    delete pending[id];
    put(key, value);
  }, 700);
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    for (const id of Object.keys(pending)) {
      clearTimeout(timers[id]);
      put(pending[id].key, pending[id].value, true);
      delete pending[id];
    }
  });
}

// State that is saved to the candidate's portal data, with a local copy for instant loads.
// The third value turns true once the server copy has been read (or the read has failed and the local copy is all there is).
export function usePortalData<T>(key: string, initial: T): [T, (update: T | ((prev: T) => T)) => void, boolean] {
  const { data: session } = useSession();
  const userKey = session?.user?.id || session?.user?.email || "";
  const [value, setValueState] = useState<T>(initial);
  const valueRef = useRef<T>(initial);
  const hydrated = useRef(false);
  const dirty = useRef(false);
  const [ready, setReady] = useState(false);

  const setValue = useCallback(
    (update: T | ((prev: T) => T)) => {
      const next = typeof update === "function" ? (update as (prev: T) => T)(valueRef.current) : update;
      valueRef.current = next;
      setValueState(next);
      if (!userKey) return;
      (memory[userKey] ||= {})[key] = next;
      writeLocal(userKey, key, next);
      if (hydrated.current) schedule(userKey, key, next);
      else dirty.current = true;
    },
    [userKey, key]
  );

  useEffect(() => {
    if (!userKey) return;
    let cancelled = false;
    const mem = memory[userKey]?.[key] as T | undefined;
    const local = mem !== undefined ? mem : readLocal<T>(userKey, key);
    if (local !== undefined) {
      valueRef.current = local;
      setValueState(local);
    }

    loadServer(userKey).then((server) => {
      if (cancelled) return;
      hydrated.current = true;
      if (server === null) { setReady(true); return; }
      const serverVal = server[key] as T | undefined;

      if (dirty.current) {
        schedule(userKey, key, valueRef.current);
      } else if (mem !== undefined) {
        if (JSON.stringify(mem) !== JSON.stringify(serverVal)) schedule(userKey, key, mem);
      } else if (serverVal !== undefined) {
        valueRef.current = serverVal;
        setValueState(serverVal);
        (memory[userKey] ||= {})[key] = serverVal;
        writeLocal(userKey, key, serverVal);
      } else if (local !== undefined) {
        schedule(userKey, key, local);
      }
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [userKey, key]);

  return [value, setValue, ready];
}
