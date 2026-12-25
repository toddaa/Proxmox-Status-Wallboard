"use client";

import type { ReactNode } from "react";
import type { HostData, GuestData } from "@/types/proxmox";
import {
  formatBytes,
  formatCpuModel,
  formatKernel,
  formatPveVersion,
  formatRate,
} from "@/lib/format";
import { healthColor, healthLevel, healthWord } from "@/lib/health";
import type { HealthLevel } from "@/lib/health";
import RingGauge from "./RingGauge";

interface HostPanelProps {
  host: HostData;
  guests: GuestData[];
}

// Gauge scaled to 1 Gbit/s (~125 MB/s) of aggregate in+out throughput
const NET_SCALE_BPS = 125 * 1024 * 1024;

interface MetricProps {
  label: string;
  level?: HealthLevel;
  ring: ReactNode;
  children?: ReactNode;
}

function Metric({ label, level = "ok", ring, children }: MetricProps) {
  return (
    <div className={`metric-card level-${level}`}>
      {ring}
      <div className="metric-label">
        {label}
        {level !== "ok" && (
          <span className="level-chip">{healthWord(level)}</span>
        )}
      </div>
      {children}
    </div>
  );
}

export default function HostPanel({ host, guests }: HostPanelProps) {
  const cpu = host.cpuUsage;
  const mem = (host.memUsed / host.memTotal) * 100;
  const swap = host.swapTotal > 0 ? (host.swapUsed / host.swapTotal) * 100 : 0;
  const disk = (host.rootUsed / host.rootTotal) * 100;
  const iow = host.ioWait;

  const load = Array.isArray(host.loadavg)
    ? host.loadavg.map((l) => parseFloat(l).toFixed(2))
    : [];

  // Current (not cumulative) network throughput across all guests, bytes/sec
  const totalInRate = guests.reduce((s, g) => s + (g.netInRate || 0), 0);
  const totalOutRate = guests.reduce((s, g) => s + (g.netOutRate || 0), 0);
  const netPct = Math.min(
    ((totalInRate + totalOutRate) / NET_SCALE_BPS) * 100,
    100
  );

  const vmCount = guests.filter((g) => g.type === "qemu").length;
  const lxcCount = guests.filter((g) => g.type === "lxc").length;
  const cpuLabel = formatCpuModel(host.cpuModel);
  const kernel = formatKernel(host.kversion);
  const memGB = Math.round(host.memTotal / 1024 ** 3);

  return (
    <section className="host-section material">
      <div className="host-identity">
        <div className="host-name-area">
          <div className="host-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="4" width="18" height="6.5" rx="2.2" />
              <rect x="3" y="13.5" width="18" height="6.5" rx="2.2" />
              <circle cx="6.8" cy="7.25" r="1" className="host-icon-dot" />
              <circle cx="6.8" cy="16.75" r="1" className="host-icon-dot" />
              <line x1="11" y1="7.25" x2="17.5" y2="7.25" />
              <line x1="11" y1="16.75" x2="17.5" y2="16.75" />
            </svg>
          </div>
          <div className="host-name-text">
            <div className="host-label">{host.name}</div>
            <div className="host-version">
              {formatPveVersion(host.pveversion)}
            </div>
          </div>
        </div>

        <div className="host-specs">
          <div>
            {host.cpuSockets > 1 ? `${host.cpuSockets}× ` : ""}
            {cpuLabel}
          </div>
          <div>
            {host.cpuCores} threads · {memGB} GB memory
          </div>
          {kernel && <div>Kernel {kernel}</div>}
        </div>

        <div className="status-pills">
          <div className="status-pill is-online">
            <span className="pulse-dot" />
            Online
          </div>
          <div className="status-pill">
            {vmCount} VMs · {lxcCount} LXC
          </div>
        </div>
      </div>

      <div className="host-metrics-grid">
        <Metric
          label="CPU"
          level={healthLevel(cpu)}
          ring={
            <RingGauge
              percent={cpu}
              color={healthColor(cpu, "var(--accent-cpu)")}
              value={cpu.toFixed(1)}
              unit="%"
            />
          }
        >
          <div className="metric-detail">
            {load.length ? `Load ${load[0]}` : "Load —"}
          </div>
          {load.length === 3 && (
            <div className="metric-detail is-dim">15 min {load[2]}</div>
          )}
        </Metric>

        <Metric
          label="Memory"
          level={healthLevel(mem)}
          ring={
            <RingGauge
              percent={mem}
              color={healthColor(mem, "var(--accent-mem)")}
              value={mem.toFixed(1)}
              unit="%"
            />
          }
        >
          <div className="metric-detail">{formatBytes(host.memUsed)} used</div>
          <div className="metric-detail is-dim">
            {formatBytes(host.memTotal - host.memUsed)} free
          </div>
        </Metric>

        <Metric
          label="Swap"
          level={healthLevel(swap)}
          ring={
            <RingGauge
              percent={swap}
              color={healthColor(swap, "var(--accent-swap)")}
              value={swap.toFixed(1)}
              unit="%"
            />
          }
        >
          <div className="metric-detail">{formatBytes(host.swapUsed)} used</div>
          <div className="metric-detail is-dim">
            {formatBytes(host.swapTotal - host.swapUsed)} free
          </div>
        </Metric>

        <Metric
          label="Root FS"
          level={healthLevel(disk)}
          ring={
            <RingGauge
              percent={disk}
              color={healthColor(disk, "var(--accent-disk)")}
              value={disk.toFixed(1)}
              unit="%"
            />
          }
        >
          <div className="metric-detail">{formatBytes(host.rootUsed)} used</div>
          <div className="metric-detail is-dim">
            {formatBytes(host.rootTotal - host.rootUsed)} free
          </div>
        </Metric>

        <Metric
          label="IO Wait"
          level={healthLevel(iow)}
          ring={
            <RingGauge
              percent={iow}
              color={healthColor(iow)}
              value={iow.toFixed(1)}
              unit="%"
            />
          }
        >
          <div className="metric-detail">of CPU time</div>
        </Metric>

        <Metric
          label="Network"
          ring={
            <RingGauge
              percent={netPct}
              color="var(--accent-net)"
              value=""
              unit=""
              center={
                <svg
                  className="ring-glyph"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M8 4v15M8 19l-4-4.2M8 19l4-4.2" />
                  <path d="M16 20V5M16 5l-4 4.2M16 5l4 4.2" />
                </svg>
              }
            />
          }
        >
          <div className="metric-detail">↓ {formatRate(totalInRate)}</div>
          <div className="metric-detail is-dim">↑ {formatRate(totalOutRate)}</div>
        </Metric>
      </div>
    </section>
  );
}
