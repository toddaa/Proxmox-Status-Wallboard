"use client";

import { usePveData } from "@/lib/usePveData";
import { formatClock, formatUptime } from "@/lib/format";
import Wallpaper from "@/components/Wallpaper";
import EffectsGovernor from "@/components/EffectsGovernor";
import HostPanel from "@/components/HostPanel";
import GuestGrid from "@/components/GuestGrid";
import AlertStrip from "@/components/AlertStrip";
import Clock from "@/components/Clock";

const POLL_INTERVAL = parseInt(process.env.NEXT_PUBLIC_POLL_INTERVAL || "10");
const ROTATE_INTERVAL = parseInt(
  process.env.NEXT_PUBLIC_ROTATE_INTERVAL || "8"
);
const TITLE = process.env.NEXT_PUBLIC_TITLE || "Proxmox Wallboard";

export default function WallboardPage() {
  const { data, error, status, lastUpdated, consecutiveErrors } = usePveData({
    pollInterval: POLL_INTERVAL,
  });
  const updatedClock = lastUpdated ? formatClock(lastUpdated) : null;

  const connDotClass =
    status === "connected"
      ? "connected"
      : status === "error"
        ? "error"
        : "connecting";

  const connLabel =
    status === "connected"
      ? "Connected"
      : status === "error"
        ? `Error${consecutiveErrors > 1 ? " ×" + consecutiveErrors : ""}`
        : "Connecting";

  return (
    <>
      <EffectsGovernor />
      <Wallpaper />
      <div className="wallboard">
        {/* Top bar — the one Liquid Glass surface, floating above the content */}
        <header className="header liquid-glass">
          <div className="header-left">
            <div className="pve-logo">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2.6 20.2 7v10L12 21.4 3.8 17V7L12 2.6Z" />
                <path d="M3.8 7 12 11.6 20.2 7M12 11.6v9.8" />
              </svg>
            </div>
            <div className="header-titles">
              <div className="header-title">{TITLE}</div>
              <div className="header-subtitle">
                {data
                  ? `Proxmox VE · ${data.host.name}`
                  : status === "error"
                    ? "Not connected"
                    : "Connecting…"}
              </div>
            </div>
          </div>

          <div className="header-right">
            <div className={`conn-badge ${connDotClass}`}>
              <span className={`conn-dot ${connDotClass}`} />
              <span>{connLabel}</span>
            </div>

            {lastUpdated && (
              <div className="header-stat last-updated-badge">
                <span className="header-stat-label">Updated</span>
                <span className="header-stat-value">
                  {updatedClock?.time} {updatedClock?.period}
                </span>
              </div>
            )}

            <div className="header-stat uptime-badge">
              <span className="header-stat-label">Uptime</span>
              <span className="header-stat-value">
                {data ? formatUptime(data.host.uptime) : "—"}
              </span>
            </div>

            <div className="header-divider" />

            <Clock />
          </div>
        </header>

        {/* Error banner */}
        {status === "error" && !data && (
          <div className="error-banner material">
            <div className="error-title">Can’t reach Proxmox</div>
            <div className="error-detail">{error}</div>
            <div className="error-hint">
              Check PVE_HOST, PVE_NODE, and auth env vars in .env.local
            </div>
          </div>
        )}

        {/* Host Panel */}
        {data && <HostPanel host={data.host} guests={data.guests} />}

        {/* Guest Grid */}
        {data && (
          <GuestGrid
            guests={data.guests}
            visibleCount={3}
            rotateInterval={ROTATE_INTERVAL}
          />
        )}

        {/* Alert strip: only on screen while a guest is in the red. Kept last
            so nothing is painted over it. */}
        {data && <AlertStrip guests={data.guests} />}
      </div>
    </>
  );
}
