import type { GuestData } from "@/types/proxmox";
import { healthLevel } from "./health";

export interface GuestUsage {
  cpu: number;
  mem: number;
  disk: number;
}

// Usage percentages for a guest, exactly as its gauges show them. A guest
// that isn't running reads 0 everywhere.
export function guestUsage(g: GuestData): GuestUsage {
  const isUp = g.status === "running";
  return {
    cpu: isUp ? g.cpu : 0,
    mem: isUp && g.mem.total > 0 ? (g.mem.used / g.mem.total) * 100 : 0,
    disk: isUp && g.disk.total > 0 ? (g.disk.used / g.disk.total) * 100 : 0,
  };
}

export interface AlertMetric {
  label: string;
  percent: number;
}

export interface GuestAlert {
  guest: GuestData;
  metrics: AlertMetric[]; // only the readings that are critical
  worst: number; // the highest of them
}

// Guests with at least one reading in the red (the same "critical" level
// that turns a gauge red), worst first.
export function criticalGuests(guests: GuestData[]): GuestAlert[] {
  const alerts: GuestAlert[] = [];
  for (const guest of guests) {
    const usage = guestUsage(guest);
    const metrics: AlertMetric[] = [
      { label: "CPU", percent: usage.cpu },
      { label: "Memory", percent: usage.mem },
      { label: "Disk", percent: usage.disk },
    ].filter((m) => healthLevel(m.percent) === "critical");
    if (metrics.length > 0) {
      alerts.push({
        guest,
        metrics,
        worst: Math.max(...metrics.map((m) => m.percent)),
      });
    }
  }
  return alerts.sort(
    (a, b) => b.worst - a.worst || a.guest.vmid - b.guest.vmid
  );
}
