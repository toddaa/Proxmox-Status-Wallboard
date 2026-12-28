# Proxmox Wallboard

[![Build](https://github.com/toddaa/Proxmox-Status-Wallboard/actions/workflows/build.yml/badge.svg)](https://github.com/toddaa/Proxmox-Status-Wallboard/actions/workflows/build.yml)
[![Test](https://github.com/toddaa/Proxmox-Status-Wallboard/actions/workflows/test.yml/badge.svg)](https://github.com/toddaa/Proxmox-Status-Wallboard/actions/workflows/test.yml)
[![Lint](https://github.com/toddaa/Proxmox-Status-Wallboard/actions/workflows/lint.yml/badge.svg)](https://github.com/toddaa/Proxmox-Status-Wallboard/actions/workflows/lint.yml)

A glass-themed monitoring wallboard for Proxmox VE, built with Next.js / TypeScript / React. Designed to run on a Raspberry Pi connected to a display (landscape or portrait) on the same network as your homelab.

## Design

The look follows Apple's material guidance, with three depth layers:

1. **Wallpaper** — two soft colour fields that drift continuously behind everything, visible through the glass. Change the speed with `--drift-pace` in `globals.css`.
2. **Material** — frosted content panels (the host panel and guest cards).
3. **Liquid Glass** — the floating top bar only. Glass is kept to this functional layer and never stacked on a material.

Colour is reserved for data and status: each metric has one accent, and a gauge turns orange above 80% and red above 95%, with a "High" / "Critical" label so state is never carried by colour alone. Text is sized for across-the-room reading and the whole layout scales with the screen, so it fills a 1080p or 4K display in either orientation.

When a running VM or container has a reading in the red (CPU, memory or disk above 95%), a full-width alert strip appears under the guest section naming the guest and the reading. The carousel only shows three guests at a time, so this keeps the problem in view whichever guests are on screen. The strip leaves again as soon as nothing is above 95%.

### Effects and Raspberry Pi performance

Live backdrop blur is the one GPU-heavy effect. By default the page measures its own frame rate a few seconds after load and, if the display can't hold about 24 fps, switches to a lite look: the same design and moving wallpaper, without live blur, the pulsing halo on status dots, or the easing on gauges. Force either mode with `NEXT_PUBLIC_EFFECTS=full` or `NEXT_PUBLIC_EFFECTS=lite` in `.env.local` (rebuild after changing it).

A moving wallpaper makes the GPU redraw the whole screen on every frame, so the cost is how many screen-sized layers it has to blend. The page is built to keep that low: the wallpaper is two layers painted once from small textures, the content is a single layer, and anything that changes often (clock, gauges, carousel) sits on its own small layer so an update repaints only that. Measured on a Raspberry Pi 4 driving 1200×1920, the lite look averages about 50 fps with most frames at 60.

## Architecture

```
┌─────────────────────────────────────────────┐
│  Raspberry Pi                               │
│  ┌───────────────────────────────────────┐   │
│  │  Next.js App (port 3000)              │   │
│  │  ┌─────────────┐  ┌───────────────┐   │   │
│  │  │  React UI   │  │  /api/proxmox │──────── Proxmox API (:8006)
│  │  │  (client)   │──│  (server)     │   │   │
│  │  └─────────────┘  └───────────────┘   │   │
│  └───────────────────────────────────────┘   │
│  Chromium Kiosk → http://localhost:3000      │
└─────────────────────────────────────────────┘
```

The Next.js API route (`/api/proxmox`) proxies all Proxmox API calls server-side, so:
- No CORS issues (browser only talks to localhost)
- Self-signed cert handling via `NODE_TLS_REJECT_UNAUTHORIZED=0`
- API credentials stay server-side, never exposed to the browser

## Quick Start

### 1. Create a Proxmox API Token

On your Proxmox host:

```bash
# Create a dedicated user
pveum user add wallboard@pve

# Grant read-only access
pveum aclmod / -user wallboard@pve -role PVEAuditor

# Create API token (save the output!)
pveum user token add wallboard@pve wallboard --privsep 0
```

### 2. Setup on Raspberry Pi

You have two options: an **automated installer** that handles everything interactively, or a **manual setup** if you'd rather do each step yourself.

#### Option A — Automated installer (recommended)

The repo ships with a guided installer that uses `whiptail` (pre-installed on Raspberry Pi OS) to walk you through the entire setup. It installs Node.js 22, builds the app, generates `.env.local` from your answers, configures display rotation, and optionally sets up a systemd service and Chromium kiosk autostart.

```bash
git clone https://github.com/toddaa/Proxmox-Status-Wallboard.git
cd Proxmox-Status-Wallboard
sudo bash scripts/install-pi.sh
```

The installer will prompt you for:
- Proxmox host/port/node
- Auth method (token or password) and credentials
- Wallboard title, poll interval, and rotate interval
- Display orientation (0° / 90° / 180° / 270°)
- Whether to create a systemd auto-start service
- Whether to configure Chromium kiosk mode

Re-running the installer pre-fills each prompt with your current values, so you can safely use it to tweak settings later. After it finishes, reboot for the display rotation to take effect.

#### Option B — Manual setup

```bash
# Install Node.js 20+ (Trixie/Debian 13 ships Node 20 in its repos)
sudo apt install -y nodejs npm
# Or, on older distros without Node 20+, use NodeSource:
# curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
# sudo apt install -y nodejs

# Clone and install
git clone <your-repo> proxmox-wallboard
cd proxmox-wallboard
npm install

# Configure
cp .env.example .env.local
nano .env.local
# Fill in your PVE_HOST, PVE_NODE, PVE_TOKEN_ID, PVE_TOKEN_SECRET

# Build and run
npm run build
npm run start
```

### 3. Auto-Start on Boot

> If you used the automated installer above, skip this section — the service is already set up.


Create a systemd service:

```bash
sudo tee /etc/systemd/system/wallboard.service << 'EOF'
[Unit]
Description=Proxmox Wallboard
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/proxmox-wallboard
ExecStart=/usr/bin/npm run start
Restart=always
RestartSec=10
Environment=NODE_ENV=production
Environment=PORT=3000

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl enable wallboard
sudo systemctl start wallboard
```

### 4. Chromium Kiosk Mode

> If you used the automated installer above, skip this section — kiosk mode is already configured (if you opted in).


Create `/home/pi/start-kiosk.sh`:

```bash
#!/bin/bash
xset s off
xset -dpms
xset s noblank
unclutter -idle 0.5 -root &

# Wait for wallboard to be ready
until curl -s http://localhost:3000 > /dev/null 2>&1; do
  sleep 2
done

chromium-browser \
  --noerrors \
  --disable-infobars \
  --kiosk \
  --incognito \
  --disable-translate \
  --no-first-run \
  --disable-features=TranslateUI \
  --disk-cache-dir=/dev/null \
  http://localhost:3000
```

Add to your desktop autostart (for Raspberry Pi OS with desktop):

```bash
# For LXDE (Bullseye)
echo '@bash /home/pi/start-kiosk.sh' >> ~/.config/lxsession/LXDE-pi/autostart

# For labwc/Wayland (Bookworm)
echo 'bash /home/pi/start-kiosk.sh &' >> ~/.config/labwc/autostart
```

Install unclutter to hide the cursor:

```bash
sudo apt install unclutter
```

## Project Structure

```
src/
├── app/
│   ├── api/proxmox/route.ts   # Server-side Proxmox API proxy
│   ├── globals.css             # Glass theme & all styling
│   ├── layout.tsx              # Root layout
│   └── page.tsx                # Main wallboard page
├── components/
│   ├── Wallpaper.tsx           # Drifting colour-field background
│   ├── EffectsGovernor.tsx     # Picks full or lite effects for the display
│   ├── HostPanel.tsx           # Host metrics with ring gauges
│   ├── GuestGrid.tsx           # Rotating VM/container grid
│   ├── GuestCard.tsx           # Individual guest card
│   ├── AlertStrip.tsx          # Strip shown while a guest is in the red
│   ├── RingGauge.tsx           # SVG ring gauge component
│   └── Clock.tsx               # Live clock
├── lib/
│   ├── format.ts               # Formatting utilities
│   ├── alerts.ts               # Guest usage and which guests are critical
│   ├── health.ts               # Warning / critical thresholds
│   └── usePveData.ts           # Polling hook
└── types/
    └── proxmox.ts              # TypeScript types
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PVE_HOST` | Proxmox IP/hostname | `localhost` |
| `PVE_PORT` | Proxmox API port | `8006` |
| `PVE_NODE` | Proxmox node name | `pve` |
| `PVE_AUTH_METHOD` | `token` or `password` | `token` |
| `PVE_TOKEN_ID` | API token ID | — |
| `PVE_TOKEN_SECRET` | API token secret | — |
| `PVE_USER` | Username (password auth) | — |
| `PVE_PASS` | Password (password auth) | — |
| `NEXT_PUBLIC_TITLE` | Custom Title | `Proxmox Wallboard` |
| `NEXT_PUBLIC_POLL_INTERVAL` | API poll interval (seconds) | `10` |
| `NEXT_PUBLIC_ROTATE_INTERVAL` | Guest page rotation (seconds) | `8` |
| `NEXT_PUBLIC_EFFECTS` | Glass effects: `auto`, `full`, or `lite` | `auto` |

## Display Orientation

For a vertical wallboard, set your Pi's display rotation:

```bash
# /boot/config.txt (or /boot/firmware/config.txt on Bookworm)
display_rotate=1  # 90 degrees clockwise
# or
display_rotate=3  # 90 degrees counter-clockwise
```

## License

MIT
