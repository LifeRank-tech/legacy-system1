"use client";
import { useEffect } from "react";
import { BASE_PATH } from "@/lib/config";

// يسجَّل في الإنتاج فقط حتى لا يتعارض مع التطوير (HMR). لا يخزّن إلا ملفات التطبيق الثابتة، لا بيانات المستخدم.
export function SwRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
      return;
    }
    navigator.serviceWorker.register(`${BASE_PATH}/sw.js`, { scope: `${BASE_PATH}/` }).catch(() => undefined);
  }, []);
  return null;
}
