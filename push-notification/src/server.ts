import { appendFileSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import webpush from "web-push";
import indexHtml from "./index.html";

function loadOrCreateVapidKeys(): webpush.VapidKeys {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return {
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY,
    };
  }

  const keys = webpush.generateVAPIDKeys();
  process.env.VAPID_PUBLIC_KEY = keys.publicKey;
  process.env.VAPID_PRIVATE_KEY = keys.privateKey;

  const envPath = path.join(import.meta.dir, "..", ".env");
  const existing = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
  if (!existing.includes("VAPID_PUBLIC_KEY=")) {
    const prefix = existing && !existing.endsWith("\n") ? "\n" : "";
    appendFileSync(
      envPath,
      `${prefix}VAPID_PUBLIC_KEY=${keys.publicKey}\nVAPID_PRIVATE_KEY=${keys.privateKey}\n`,
    );
  }

  return keys;
}

const vapidKeys = loadOrCreateVapidKeys();

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT ?? "mailto:you@example.com",
  vapidKeys.publicKey,
  vapidKeys.privateKey,
);

const subscriptions: webpush.PushSubscription[] = [];
const swEntry = path.join(import.meta.dir, "sw.ts");

const server = Bun.serve({
  port: Number(process.env.PORT ?? 3000),
  routes: {
    "/": indexHtml,

    "/sw.js": async () => {
      const result = await Bun.build({
        entrypoints: [swEntry],
        target: "browser",
      });
      const output = result.outputs[0];
      if (!result.success || !output) {
        return new Response("Failed to compile service worker", { status: 500 });
      }
      return new Response(await output.text(), {
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      });
    },

    "/vapid-public-key": () => {
      return Response.json({ publicKey: vapidKeys.publicKey });
    },

    "/subscribe": {
      POST: async (req) => {
        const sub = (await req.json()) as webpush.PushSubscription;
        if (!subscriptions.some((s) => s.endpoint === sub.endpoint)) {
          subscriptions.push(sub);
        }
        return new Response("Subscribed", { status: 201 });
      },
    },

    "/send": {
      POST: async () => {
        const payload = JSON.stringify({
          title: "Hello from server!",
          body: "Your push notification works!",
        });

        await Promise.all(
          subscriptions.map(async (sub) => {
            try {
              await webpush.sendNotification(sub, payload);
            } catch (err) {
              const statusCode = (err as { statusCode?: number }).statusCode;
              if (statusCode === 404 || statusCode === 410) {
                const idx = subscriptions.findIndex(
                  (s) => s.endpoint === sub.endpoint,
                );
                if (idx !== -1) subscriptions.splice(idx, 1);
              } else {
                console.error("Push failed:", err);
              }
            }
          }),
        );

        return new Response("Notification sent");
      },
    },
  },
  fetch() {
    return new Response("Not found", { status: 404 });
  },
});

console.log(`Server running at ${server.url}`);
