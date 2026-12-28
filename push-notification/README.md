# Bun + TypeScript Web Push Example

Minimal Web Push notification example using TypeScript, Bun, and a Service Worker.

## Structure

- `src/index.html` - Minimal page with an Enable Notifications button
- `src/main.ts` - Registers `/sw.js`, requests permission, and subscribes
- `src/sw.ts` - Service Worker handling `push` and `notificationclick`
- `src/server.ts` - `Bun.serve` serving the page, `/sw.js`, `/vapid-public-key`, `/subscribe`, and `/send`

## Run

```bash
bun install
bun run dev
```

1. Open `http://localhost:3000`.
2. Click **Enable Notifications** and allow permission.
3. Trigger a push notification:

```bash
curl -X POST http://localhost:3000/send
```
