import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import AlertStrip from "./AlertStrip";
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

const calm = [makeGuest(), makeGuest({ vmid: 102, name: "db", cpu: 90 })];
const spiking = [
  makeGuest(),
  makeGuest({ vmid: 108, name: "runner", cpu: 98.6 }),
];

describe("AlertStrip", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders nothing while every guest is healthy", () => {
    const { container } = render(<AlertStrip guests={calm} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("names the guest and the reading that is in the red", () => {
    render(<AlertStrip guests={spiking} />);
    const strip = screen.getByRole("alert");
    expect(strip).toHaveTextContent("Needs attention");
    expect(strip).toHaveTextContent("1 guest above 95%");
    expect(screen.getByText("runner")).toBeInTheDocument();
    expect(strip).toHaveTextContent("CPU 99%");
    expect(screen.queryByText("web-server")).not.toBeInTheDocument();
  });

  it("shows every critical reading of a guest", () => {
    const guest = makeGuest({
      name: "nas",
      mem: { used: 7.9 * GB, total: 8 * GB },
      disk: { used: 97 * GB, total: 100 * GB },
    });
    render(<AlertStrip guests={[guest]} />);
    const strip = screen.getByRole("alert");
    expect(strip).toHaveTextContent("Memory 99%");
    expect(strip).toHaveTextContent("Disk 97%");
    expect(strip).not.toHaveTextContent("CPU");
  });

  it("ignores stopped guests", () => {
    const { container } = render(
      <AlertStrip guests={[makeGuest({ status: "stopped", cpu: 100 })]} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("collapses guests beyond the limit into a count", () => {
    const guests = [1, 2, 3, 4, 5].map((n) =>
      makeGuest({ vmid: 200 + n, name: `guest-${n}`, cpu: 100 - n / 10 })
    );
    render(<AlertStrip guests={guests} maxShown={3} />);
    expect(screen.getByRole("alert")).toHaveTextContent("5 guests above 95%");
    expect(screen.getByText("guest-1")).toBeInTheDocument();
    expect(screen.getByText("guest-3")).toBeInTheDocument();
    expect(screen.queryByText("guest-4")).not.toBeInTheDocument();
    expect(screen.getByText("+2 more")).toBeInTheDocument();
  });

  it("appears when a guest spikes", () => {
    const { rerender } = render(<AlertStrip guests={calm} />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    rerender(<AlertStrip guests={spiking} />);
    expect(screen.getByRole("alert")).not.toHaveClass("is-leaving");
    expect(screen.getByText("runner")).toBeInTheDocument();
  });

  it("animates away, then is removed, once the spike is over", () => {
    vi.useFakeTimers();
    const { rerender, container } = render(<AlertStrip guests={spiking} />);

    rerender(<AlertStrip guests={calm} />);
    // Still drawn, with the guest it was warning about, while it leaves
    expect(screen.getByRole("alert")).toHaveClass("is-leaving");
    expect(screen.getByText("runner")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(container).toBeEmptyDOMElement();
  });

  it("comes straight back if a guest spikes while it is leaving", () => {
    vi.useFakeTimers();
    const { rerender } = render(<AlertStrip guests={spiking} />);
    rerender(<AlertStrip guests={calm} />);
    rerender(<AlertStrip guests={spiking} />);

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByRole("alert")).not.toHaveClass("is-leaving");
  });
});
