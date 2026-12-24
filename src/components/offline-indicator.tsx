"use client";

import { useSyncExternalStore } from "react";

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function getServerSnapshot() {
  return true;
}

export default function OfflineIndicator() {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerSnapshot
  );

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 right-4 z-[65] mx-auto flex max-w-sm items-center justify-center gap-2 rounded-xl border border-borda bg-superficie-forte px-4 py-2.5 text-xs font-medium text-texto shadow-xl md:bottom-4"
    >
      <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
      <span>Sem conexão — verifique sua internet para atualizar os dados.</span>
    </div>
  );
}
