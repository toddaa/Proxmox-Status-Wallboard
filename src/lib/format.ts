export function formatBytes(bytes: number): string {
  if (!bytes || bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(i > 2 ? 1 : 0) + " " + units[i];
}

export function formatTraffic(bytes: number): string {
  if (!bytes || bytes < 1024) return (bytes || 0).toFixed(0) + " B";
  if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 ** 3) return (bytes / 1024 ** 2).toFixed(1) + " MB";
  return (bytes / 1024 ** 3).toFixed(2) + " GB";
}

export function formatRate(bytesPerSec: number): string {
  const bps = bytesPerSec || 0;
  if (bps < 1024) return bps.toFixed(0) + " B/s";
  if (bps < 1024 ** 2) return (bps / 1024).toFixed(1) + " KB/s";
  if (bps < 1024 ** 3) return (bps / 1024 ** 2).toFixed(1) + " MB/s";
  return (bps / 1024 ** 3).toFixed(2) + " GB/s";
}

export function formatUptime(seconds: number): string {
  if (!seconds || seconds <= 0) return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// "Intel(R) Xeon(R) CPU E5-2697 v3 @ 2.60GHz" -> "Intel Xeon E5-2697 v3"
export function formatCpuModel(model: string): string {
  return (model || "")
    .replace(/\((R|TM)\)/gi, "")
    .replace(/\s*@.*$/, "")
    .replace(/\bCPU\b/g, "")
    .replace(/\b\d+-Core Processor\b/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

// "pve-manager/9.2.3/d0fde103346cf89a" -> "Proxmox VE 9.2.3"
export function formatPveVersion(pveversion: string): string {
  const version = (pveversion || "").split("/")[1];
  return version ? `Proxmox VE ${version}` : "Proxmox VE";
}

// "Linux 7.0.6-2-pve #1 SMP ..." -> "7.0.6-2-pve"
export function formatKernel(kversion: string): string {
  const parts = (kversion || "").trim().split(/\s+/);
  const release = parts[0] === "Linux" ? parts[1] : parts[0];
  return release && release !== "—" ? release : "";
}

// 12-hour wall-clock time, split so the AM/PM can be set smaller than the digits.
// 13:05:09 -> { time: "1:05:09", period: "PM" }
export function formatClock(date: Date): { time: string; period: "AM" | "PM" } {
  const h = date.getHours();
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    time: `${h % 12 || 12}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
    period: h >= 12 ? "PM" : "AM",
  };
}
