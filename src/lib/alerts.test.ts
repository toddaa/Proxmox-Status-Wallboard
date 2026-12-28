import { describe, it, expect } from "vitest";
import { criticalGuests, guestUsage } from "./alerts";
import type { GuestData } from "@/types/proxmox";

const GB = 1024 ** 3;

function makeGuest(overrides: Partial<GuestData> = {}): GuestData {
  return {
    vmid: 101,
    name: "web-server",
    type: "qemu",
    status: "running",
    cpus: 4,
    cpu: 35,
    mem: { used: 2 * GB, total: 8 * GB },
    disk: { used: 10 * GB, total: 100 * GB },
    netIn: 0,
    netOut: 0,
    netInRate: 0,
    netOutRate: 0,
    uptime: 3600,
    ...overrides,
  };
}

describe("guestUsage", () => {
  it("returns CPU, memory and disk as percentages", () => {
    expect(guestUsage(makeGuest())).toEqual({ cpu: 35, mem: 25, disk: 10 });
  });

  it("reads 0 for a guest that isn't running", () => {
    const stopped = makeGuest({ status: "stopped", cpu: 99 });
    expect(guestUsage(stopped)).toEqual({ cpu: 0, mem: 0, disk: 0 });
  });

  it("reads 0 instead of dividing by a zero total", () => {
    const g = makeGuest({
      mem: { used: 0, total: 0 },
      disk: { used: 0, total: 0 },
    });
    expect(guestUsage(g)).toEqual({ cpu: 35, mem: 0, disk: 0 });
  });
});

describe("criticalGuests", () => {
  it("is empty when nothing is above 95%", () => {
    const guests = [
      makeGuest(),
      makeGuest({ vmid: 102, cpu: 95 }), // exactly 95 is still a warning
      makeGuest({ vmid: 103, mem: { used: 7 * GB, total: 8 * GB } }),
    ];
    expect(criticalGuests(guests)).toEqual([]);
  });

  it("lists only the readings that are in the red", () => {
    const hot = makeGuest({ vmid: 108, name: "runner", cpu: 99.4 });
    const [alert, ...rest] = criticalGuests([makeGuest(), hot]);
    expect(rest).toEqual([]);
    expect(alert.guest).toBe(hot);
    expect(alert.metrics).toEqual([{ label: "CPU", percent: 99.4 }]);
    expect(alert.worst).toBe(99.4);
  });

  it("reports every critical reading of one guest", () => {
    const g = makeGuest({
      cpu: 97,
      mem: { used: 7.9 * GB, total: 8 * GB },
      disk: { used: 99 * GB, total: 100 * GB },
    });
    const [alert] = criticalGuests([g]);
    expect(alert.metrics.map((m) => m.label)).toEqual([
      "CPU",
      "Memory",
      "Disk",
    ]);
    expect(alert.worst).toBe(99);
  });

  it("ignores guests that aren't running", () => {
    const stopped = makeGuest({ status: "stopped", cpu: 100 });
    expect(criticalGuests([stopped])).toEqual([]);
  });

  it("puts the worst guest first, then orders by VMID", () => {
    const guests = [
      makeGuest({ vmid: 105, cpu: 96 }),
      makeGuest({ vmid: 103, cpu: 99 }),
      makeGuest({ vmid: 104, cpu: 96 }),
    ];
    expect(criticalGuests(guests).map((a) => a.guest.vmid)).toEqual([
      103, 104, 105,
    ]);
  });
});
