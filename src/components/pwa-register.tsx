"use client";

import { useEffect } from "react";

export default function PWARegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Falha silenciosa em ambientes sem suporte a SW (ex.: iframe restrito)
    });
  }, []);

  return null;
}
