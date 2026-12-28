"use client";

import { useState, useEffect } from "react";
import { formatClock } from "@/lib/format";

export default function Clock() {
  const [time, setTime] = useState("--:--:--");
  const [period, setPeriod] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    function tick() {
      const now = new Date();
      const clock = formatClock(now);
      setTime(clock.time);
      setPeriod(clock.period);
      setDate(
        now.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        })
      );
    }
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="clock-block">
      <div className="clock">
        {time}
        {period && <span className="clock-period">{period}</span>}
      </div>
      {date && <div className="clock-date">{date}</div>}
    </div>
  );
}
