## Whatnot Live Monitor (Discord Webhook Bot)

This project monitors one or more **Whatnot** users and sends a Discord webhook notification as soon as they go live.

It is a lightweight polling bot built with Node.js and does not require a Discord bot token. It uses Discord webhooks directly.

## Features

- Monitor multiple Whatnot streamers at once.
- Send Discord embeds when a streamer goes live.
- Optional Discord ping (`@everyone`, role mention, or user mention).
- Optional proxy support.

## Installation

1. Install Node.js (LTS): https://nodejs.org/
2. Clone this repository.
3. Install dependencies:

```bash
npm install
```

## Configuration

### 1) Add streamers

Edit `config/streamers.txt` and put one Whatnot username per line:

```txt
soldbyjoe
anotherstreamer
```

### 2) Add Discord webhook(s)

Edit `config/webhooks.txt` and add one Discord webhook URL per line.

### 3) Optional proxies

Edit `config/proxies.txt`.

Formats supported:
- `host:port`
- `host:port:user:pass`

Leave empty if you don't need proxies.

### 4) Bot behavior

Edit `config/config.json`:

```json
{
  "pollIntervalMs": 30000,
  "discordPing": {
    "enabled": false,
    "type": "role",
    "id": ""
  }
}
```

- `pollIntervalMs`: how often each streamer is checked.
- `discordPing.enabled`: set to `true` to ping in the Discord message.
- `discordPing.type`: `role`, `user`, or `everyone`.
- `discordPing.id`: role ID or user ID (not needed for `everyone`).

## Run

```bash
npm start
```

You should see logs like:
- `Monitor Started for @username`
- `LIVE @username | Stream Title`
- `OFFLINE @username`

## Notes

- Whatnot can change their website payload format over time. If that happens, parser updates may be required.
- This tool is intended for personal monitoring and notification usage.
