import { describe, it, expect } from "vitest";
import {
  formatBytes,
  formatTraffic,
  formatRate,
  formatUptime,
  formatCpuModel,
  formatPveVersion,
  formatKernel,
  formatClock,
  clamp,
} from "./format";

describe("formatBytes", () => {
  it("returns 0 B for zero and falsy values", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(NaN)).toBe("0 B");
    expect(formatBytes(undefined as unknown as number)).toBe("0 B");
  });

  it("formats bytes through TB", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5 MB");
    expect(formatBytes(3 * 1024 ** 3)).toBe("3.0 GB");
    expect(formatBytes(1.5 * 1024 ** 4)).toBe("1.5 TB");
  });
});

describe("formatTraffic", () => {
  it("handles small byte counts", () => {
    expect(formatTraffic(0)).toBe("0 B");
    expect(formatTraffic(512)).toBe("512 B");
  });

  it("formats KB / MB / GB", () => {
    expect(formatTraffic(2048)).toBe("2.0 KB");
    expect(formatTraffic(5 * 1024 * 1024)).toBe("5.0 MB");
    expect(formatTraffic(2.5 * 1024 ** 3)).toBe("2.50 GB");
  });
});

describe("formatRate", () => {
  it("shows B/s for tiny throughput", () => {
    expect(formatRate(0)).toBe("0 B/s");
    expect(formatRate(800)).toBe("800 B/s");
  });

  it("scales to KB/s, MB/s, GB/s", () => {
    expect(formatRate(2048)).toBe("2.0 KB/s");
    expect(formatRate(5 * 1024 ** 2)).toBe("5.0 MB/s");
    expect(formatRate(1.5 * 1024 ** 3)).toBe("1.50 GB/s");
  });

  it("treats undefined as 0", () => {
    expect(formatRate(undefined as unknown as number)).toBe("0 B/s");
  });
});

describe("formatUptime", () => {
  it("returns em-dash for invalid uptime", () => {
    expect(formatUptime(0)).toBe("—");
    expect(formatUptime(-1)).toBe("—");
  });

  it("formats minutes, hours, and days", () => {
    expect(formatUptime(5 * 60)).toBe("5m");
    expect(formatUptime(3600 + 5 * 60)).toBe("1h 5m");
    expect(formatUptime(2 * 86400 + 3 * 3600 + 10 * 60)).toBe("2d 3h 10m");
  });
});

describe("clamp", () => {
  it("clamps below min and above max", () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(5, 0, 10)).toBe(5);
  });
});

describe("formatCpuModel", () => {
  it("strips trademark marks, the CPU token, and the clock speed", () => {
    expect(formatCpuModel("Intel(R) Xeon(R) CPU E5-2697 v3 @ 2.60GHz")).toBe(
      "Intel Xeon E5-2697 v3"
    );
    expect(formatCpuModel("Intel(R) Core(TM) i7-8700 CPU @ 3.20GHz")).toBe(
      "Intel Core i7-8700"
    );
  });

  it("drops the core-count suffix AMD adds", () => {
    expect(formatCpuModel("AMD Ryzen 7 5700G 8-Core Processor")).toBe(
      "AMD Ryzen 7 5700G"
    );
  });

  it("handles an empty model", () => {
    expect(formatCpuModel("")).toBe("");
  });
});

describe("formatPveVersion", () => {
  it("pulls the release out of the pve-manager string", () => {
    expect(formatPveVersion("pve-manager/9.2.3/d0fde103346cf89a")).toBe(
      "Proxmox VE 9.2.3"
    );
  });

  it("falls back to the product name", () => {
    expect(formatPveVersion("")).toBe("Proxmox VE");
  });
});

describe("formatKernel", () => {
  it("returns the kernel release", () => {
    expect(formatKernel("Linux 7.0.6-2-pve #1 SMP PREEMPT_DYNAMIC")).toBe(
      "7.0.6-2-pve"
    );
  });

  it("returns an empty string when the kernel is unknown", () => {
    expect(formatKernel("—")).toBe("");
    expect(formatKernel("")).toBe("");
  });
});

describe("formatClock", () => {
  const at = (h: number, m: number, sec: number) =>
    formatClock(new Date(2026, 3, 5, h, m, sec));

  it("uses 12-hour time with AM and PM", () => {
    expect(at(9, 5, 7)).toEqual({ time: "9:05:07", period: "AM" });
    expect(at(13, 5, 9)).toEqual({ time: "1:05:09", period: "PM" });
    expect(at(23, 59, 59)).toEqual({ time: "11:59:59", period: "PM" });
  });

  it("shows 12 at midnight and noon", () => {
    expect(at(0, 0, 0)).toEqual({ time: "12:00:00", period: "AM" });
    expect(at(12, 0, 0)).toEqual({ time: "12:00:00", period: "PM" });
  });
});
