"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { defaultData, mergeData, normalize, signature, uid, type AppData } from "./model";
import type { Note, Result } from "./actions";
import { idbGet, idbSet } from "./idb";
import { syncWithCloud } from "./sync";

export type SyncStatus = "local" | "synced" | "syncing" | "offline" | "error" | "attention";
export type Toast = Note & { id: string };

type Ctx = {
  ready: boolean;
  session: Session | null;
  data: AppData;
  mutate: (fn: (d: AppData) => Result) => Result;
  replaceAll: (d: AppData) => void;
  syncStatus: SyncStatus;
  syncMessage: string;
  lastSync: string | null;
  syncNow: () => Promise<void>;
  signOut: () => Promise<void>;
  toasts: Toast[];
  notify: (n: Note) => void;
  userKey: string;
};

const StoreCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useApp خارج StoreProvider");
  return c;
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AppData>(defaultData);
  const [syncStatus, setStatus] = useState<SyncStatus>("local");
  const [syncMessage, setSyncMessage] = useState("");
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const key = session?.user.id ?? "guest";
  const keyRef = useRef(key);
  keyRef.current = key;
  const dataRef = useRef<AppData>(data);
  const syncing = useRef(false);
  const fails = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncRef = useRef<() => Promise<void>>(async () => {});

  const notify = useCallback((n: Note) => {
    const id = uid();
    setToasts((t) => [...t.slice(-3), { ...n, id }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);

  const schedule = (ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void syncRef.current(), ms);
  };

  // --- الجلسة ---
  useEffect(() => {
    let alive = true;
    supabase.auth
      .getSession()
      .then(({ data: s }) => alive && setSession(s.session))
      .catch(() => undefined)
      .finally(() => alive && setAuthReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // --- المزامنة ---
  const syncNow = useCallback(async () => {
    const k = keyRef.current;
    if (k === "guest" || syncing.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setStatus("offline");
      return;
    }
    syncing.current = true;
    setStatus("syncing");
    try {
      const merged = await syncWithCloud(k, dataRef.current);
      if (keyRef.current !== k) return; // تبدّل الحساب أثناء المزامنة
      const combined = mergeData(dataRef.current, merged);
      dataRef.current = combined;
      setData(combined);
      await idbSet(`data:${k}`, combined);
      const stillDirty = signature(combined) !== signature(merged);
      const now = new Date().toISOString();
      await idbSet(`dirty:${k}`, stillDirty);
      await idbSet(`last:${k}`, now);
      setLastSync(now);
      fails.current = 0;
      setSyncMessage("");
      setStatus("synced");
      if (stillDirty) schedule(500);
    } catch (e) {
      fails.current++;
      const err = e as { code?: string; message?: string };
      const missing = err.code === "PGRST205" || err.code === "42P01";
      setSyncMessage(missing ? "جدول user_data غير موجود: نفّذ ملف SQL من SETUP.md" : err.message || "فشلت المزامنة");
      setStatus(missing ? "attention" : navigator.onLine ? "error" : "offline");
      schedule(Math.min(60000, 2000 * 2 ** fails.current)); // exponential backoff
    } finally {
      syncing.current = false;
    }
  }, []);
  syncRef.current = syncNow;

  // --- تحميل بيانات الحساب الحالي (مفصولة لكل مستخدم) ---
  useEffect(() => {
    if (!authReady) return;
    let alive = true;
    setReady(false);
    (async () => {
      const stored = await idbGet<AppData>(`data:${key}`);
      const d = stored ? normalize(stored) : defaultData();
      const last = (await idbGet<string>(`last:${key}`)) ?? null;
      if (!alive) return;
      dataRef.current = d;
      setData(d);
      setLastSync(last);
      setReady(true);
      if (key === "guest") setStatus("local");
      else void syncNow();
    })();
    return () => {
      alive = false;
    };
  }, [authReady, key, syncNow]);

  // --- الاتصال والتحديث الدوري ---
  useEffect(() => {
    const on = () => void syncRef.current();
    const off = () => keyRef.current !== "guest" && setStatus("offline");
    const vis = () => document.visibilityState === "visible" && on();
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    document.addEventListener("visibilitychange", vis);
    const iv = setInterval(() => document.visibilityState === "visible" && on(), 45000);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      document.removeEventListener("visibilitychange", vis);
      clearInterval(iv);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.motion = data.settings.reducedMotion ? "reduced" : "full";
  }, [data.settings.reducedMotion]);

  const persist = (d: AppData) => {
    const k = keyRef.current;
    void idbSet(`data:${k}`, d);
    void idbSet(`dirty:${k}`, true);
    if (k !== "guest") schedule(1200);
  };

  const mutate = useCallback((fn: (d: AppData) => Result): Result => {
    const res = fn(dataRef.current);
    if (res.data !== dataRef.current) {
      dataRef.current = res.data;
      setData(res.data);
      persist(res.data);
    }
    res.notes.forEach(notify);
    return res;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notify]);

  const replaceAll = useCallback((d: AppData) => {
    dataRef.current = d;
    setData(d);
    persist(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signOut = useCallback(async () => {
    try {
      await syncRef.current();
    } catch {
      /* نتابع الخروج */
    }
    await supabase.auth.signOut(); // لا نحذف البيانات المحلية
  }, []);

  const value = useMemo<Ctx>(
    () => ({ ready, session, data, mutate, replaceAll, syncStatus, syncMessage, lastSync, syncNow, signOut, toasts, notify, userKey: key }),
    [ready, session, data, mutate, replaceAll, syncStatus, syncMessage, lastSync, syncNow, signOut, toasts, notify, key]
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
