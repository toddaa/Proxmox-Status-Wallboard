"use client";

import { useState, useEffect, useCallback } from "react";
import type { CSSProperties } from "react";
import type { GuestData } from "@/types/proxmox";
import GuestCard from "./GuestCard";

interface GuestGridProps {
  guests: GuestData[];
  visibleCount?: number;
  rotateInterval?: number; // seconds
}

// Must match the .guest-track.is-sliding transition duration in globals.css
const SLIDE_MS = 500;

export default function GuestGrid({
  guests,
  visibleCount = 3,
  rotateInterval = 8,
}: GuestGridProps) {
  const [offset, setOffset] = useState(0);
  const [isSliding, setIsSliding] = useState(false);
  // Reset offset when the guest list length changes. Computing this during
  // render (instead of in a useEffect) avoids a cascading render and is the
  // React-recommended pattern for resetting derived state on prop change.
  // https://react.dev/reference/react/useState#storing-information-from-previous-renders
  const [prevGuestCount, setPrevGuestCount] = useState(guests.length);
  if (prevGuestCount !== guests.length) {
    setPrevGuestCount(guests.length);
    setOffset(0);
    setIsSliding(false);
  }

  const canRotate = guests.length > visibleCount;

  const rotateOne = useCallback(() => {
    if (!canRotate) return;
    setIsSliding(true);
    // After transition ends, jump offset forward and reset transform
    setTimeout(() => {
      setOffset((prev) => (prev + 1) % guests.length);
      setIsSliding(false);
    }, SLIDE_MS);
  }, [canRotate, guests.length]);

  useEffect(() => {
    if (!canRotate) return;
    const timer = setInterval(rotateOne, rotateInterval * 1000);
    return () => clearInterval(timer);
  }, [rotateOne, rotateInterval, canRotate]);

  // Build the visible cards (visibleCount + 1 for the incoming card during slide)
  const displayCount = canRotate ? visibleCount + 1 : guests.length;
  const displayGuests: GuestData[] = [];
  for (let i = 0; i < displayCount && i < guests.length; i++) {
    displayGuests.push(guests[(offset + i) % guests.length]);
  }

  // Which guests are on screen right now, for the page indicator
  const visible = new Set<number>();
  for (let i = 0; i < visibleCount && i < guests.length; i++) {
    visible.add((offset + i) % guests.length);
  }

  return (
    <section className="guest-section">
      <div className="guest-header">
        <div className="guest-title">Virtual Machines & Containers</div>
        {canRotate && (
          <div className="guest-pager">
            <div className="page-dots" aria-hidden="true">
              {guests.map((g, i) => (
                <span
                  key={g.vmid}
                  className={`page-dot${visible.has(i) ? " is-active" : ""}`}
                />
              ))}
            </div>
            <div className="guest-count">{guests.length} guests</div>
          </div>
        )}
      </div>

      <div className="guest-grid-wrapper">
        <div
          className={`guest-track${isSliding ? " is-sliding" : ""}`}
          style={{ "--visible": visibleCount } as CSSProperties}
        >
          {displayGuests.length === 0 ? (
            <div className="no-guests">No guests found</div>
          ) : (
            displayGuests.map((g, i) => (
              <GuestCard
                key={`${g.vmid}-${(offset + i) % guests.length}`}
                guest={g}
              />
            ))
          )}
        </div>
      </div>
    </section>
  );
}
