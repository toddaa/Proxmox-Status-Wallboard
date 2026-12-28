"use client";

import { useEffect, useState } from "react";
import type { GuestData } from "@/types/proxmox";
import { criticalGuests } from "@/lib/alerts";
import type { GuestAlert } from "@/lib/alerts";

interface AlertStripProps {
  guests: GuestData[];
  maxShown?: number;
}

// Must match the .alert-strip.is-leaving animation duration in globals.css
const LEAVE_MS = 350;

// Full-width strip under the guest carousel. It is only on screen while a
// guest has a reading in the red, so the carousel can be showing other
// guests and the problem is still in view.
export default function AlertStrip({ guests, maxShown = 4 }: AlertStripProps) {
  const alerts = criticalGuests(guests);
  const active = alerts.length > 0;

  // The last alerts are kept so the strip can still be drawn while it
  // animates away. State is adjusted during render, as GuestGrid does.
  const key = alerts
    .map((a) => `${a.guest.vmid}:${a.metrics.map((m) => m.label).join("+")}`)
    .join(",");
  const [lastKey, setLastKey] = useState(key);
  const [lastAlerts, setLastAlerts] = useState<GuestAlert[]>(alerts);
  if (active && key !== lastKey) {
    setLastKey(key);
    setLastAlerts(alerts);
  }

  const [wasActive, setWasActive] = useState(active);
  const [leaving, setLeaving] = useState(false);
  if (active !== wasActive) {
    setWasActive(active);
    setLeaving(!active);
  }

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(false), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  const shownAlerts = active ? alerts : leaving ? lastAlerts : [];
  if (shownAlerts.length === 0) return null;

  const visible = shownAlerts.slice(0, maxShown);
  const hidden = shownAlerts.length - visible.length;
  const count = shownAlerts.length;

  return (
    <section
      className={`alert-strip material${leaving ? " is-leaving" : ""}`}
      role="alert"
    >
      <div className="alert-lead">
        <span className="alert-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 7.2v6.2" />
            <circle cx="12" cy="17.1" r="0.6" />
          </svg>
        </span>
        <div className="alert-heading">
          <div className="alert-title">Needs attention</div>
          <div className="alert-subtitle">
            {count} {count === 1 ? "guest" : "guests"} above 95%
          </div>
        </div>
      </div>

      <ul className="alert-list">
        {visible.map(({ guest, metrics }) => (
          <li className="alert-item" key={guest.vmid}>
            <span className="alert-name">{guest.name}</span>
            {metrics.map((m) => (
              <span className="alert-metric" key={m.label}>
                {m.label} <strong>{m.percent.toFixed(0)}%</strong>
              </span>
            ))}
          </li>
        ))}
        {hidden > 0 && <li className="alert-more">+{hidden} more</li>}
      </ul>
    </section>
  );
}
