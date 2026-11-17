"use client";

import { useSyncExternalStore } from "react";

function localToday() {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
}

function describe(date: string): string | null {
  const target = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(target)) return null;
  const days = Math.round((target - localToday()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days > 1 && days < 7) return new Date(target).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  return null;
}

const subscribe = () => () => undefined;

/**
 * Renders an air date. The server can't know the viewer's timezone, so it
 * prints the plain date and the browser upgrades it to "Today", "Tomorrow"...
 */
export default function RelativeDay({ date, fallback }: { date: string; fallback: string }) {
  const label = useSyncExternalStore(
    subscribe,
    () => describe(date) ?? fallback,
    () => fallback,
  );
  return <time dateTime={date}>{label}</time>;
}
