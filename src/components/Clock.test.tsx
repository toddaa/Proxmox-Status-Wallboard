import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import Clock from "./Clock";

describe("Clock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-05T12:34:56"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the current time in 12-hour format", () => {
    render(<Clock />);
    expect(screen.getByText(/12:34:56/)).toBeInTheDocument();
    expect(screen.getByText("PM")).toBeInTheDocument();
  });

  it("shows afternoon hours as 1 to 11, not 13 to 23", () => {
    vi.setSystemTime(new Date("2026-04-05T15:04:05"));
    render(<Clock />);
    expect(screen.getByText(/^3:04:05/)).toBeInTheDocument();
    expect(screen.getByText("PM")).toBeInTheDocument();
  });

  it("shows AM in the morning", () => {
    vi.setSystemTime(new Date("2026-04-05T09:04:05"));
    render(<Clock />);
    expect(screen.getByText(/^9:04:05/)).toBeInTheDocument();
    expect(screen.getByText("AM")).toBeInTheDocument();
  });

  it("updates every second", () => {
    render(<Clock />);
    expect(screen.getByText(/12:34:56/)).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText(/12:34:57/)).toBeInTheDocument();
  });
});
