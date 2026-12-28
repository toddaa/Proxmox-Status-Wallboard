"use client";

import type { ReactNode } from "react";
import type { GuestData } from "@/types/proxmox";
import { formatBytes, formatRate, formatUptime } from "@/lib/format";
import { healthColor, healthLevel } from "@/lib/health";
import type { HealthLevel } from "@/lib/health";
import RingGauge from "./RingGauge";

interface GuestCardProps {
  guest: GuestData;
}

const RING_SIZE = 132;

interface CellProps {
  label: string;
  percent: number;
  accent: string;
  children?: ReactNode;
}

function Cell({ label, percent, accent, children }: CellProps) {
  const level: HealthLevel = healthLevel(percent);
  return (
    <div className={`guest-metric-cell level-${level}`}>
      <RingGauge
        percent={percent}
        color={healthColor(percent, accent)}
        value={`${percent.toFixed(0)}%`}
        unit=""
        size={RING_SIZE}
      />
      <div className="guest-metric-text">
        <div className="metric-label">{label}</div>
        {children}
      </div>
    </div>
  );
}

export default function GuestCard({ guest: g }: GuestCardProps) {
  const isUp = g.status === "running";
  const cpuPct = isUp ? g.cpu : 0;
  const memPct = isUp ? (g.mem.used / g.mem.total) * 100 : 0;
  const diskPct =
    isUp && g.disk.total > 0 ? (g.disk.used / g.disk.total) * 100 : 0;
  const typeLabel = g.type === "qemu" ? "VM" : "LXC";
  const statusLabel =
    g.status.charAt(0).toUpperCase() + g.status.slice(1).toLowerCase();

  return (
    <article className={`guest-card material ${isUp ? "is-up" : "is-down"}`}>
      <header className="guest-card-header">
        <div className="guest-card-info">
          <div className="guest-card-name">{g.name}</div>
          <div className="guest-card-meta">
            <span className={`guest-type-badge ${g.type}`}>{typeLabel}</span>
            <span className="guest-vmid">VMID {g.vmid}</span>
          </div>
        </div>
        <div className={`guest-status-dot ${g.status}`} />
      </header>

      <div className="guest-metrics-grid">
        <Cell label="CPU" percent={cpuPct} accent="var(--accent-cpu)">
          <div className="metric-detail">{g.cpus} vCPU</div>
        </Cell>

        <Cell label="Memory" percent={memPct} accent="var(--accent-mem)">
          <div className="metric-detail">{formatBytes(g.mem.used)}</div>
          <div className="metric-detail is-dim">
            of {formatBytes(g.mem.total)}
          </div>
        </Cell>

        <Cell label="Disk" percent={diskPct} accent="var(--accent-disk)">
          <div className="metric-detail">{formatBytes(g.disk.used)}</div>
          <div className="metric-detail is-dim">
            of {formatBytes(g.disk.total)}
          </div>
        </Cell>
      </div>

      <footer className="guest-footer">
        <div className="guest-uptime">
          {isUp ? `Up ${formatUptime(g.uptime)}` : statusLabel}
        </div>
        <div className="guest-net">
          <span className="guest-net-in">↓{formatRate(g.netInRate)}</span>
          <span className="guest-net-out">↑{formatRate(g.netOutRate)}</span>
        </div>
      </footer>
    </article>
  );
}
