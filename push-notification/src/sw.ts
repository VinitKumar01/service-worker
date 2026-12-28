declare const self: ServiceWorkerGlobalScope;

interface PushPayload {
  title?: string;
  body?: string;
}

self.addEventListener("install", (event: ExtendableEvent) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event: ExtendableEvent) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event: PushEvent) => {
  let payload: PushPayload = {
    title: "Hello!",
    body: "You received a notification.",
  };

  if (event.data) {
    try {
      payload = event.data.json() as PushPayload;
    } catch {
      payload = { title: "Hello!", body: event.data.text() };
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title ?? "Hello!", {
      body: payload.body ?? "You received a notification.",
    }),
  );
});

self.addEventListener("notificationclick", (event: NotificationEvent) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/"));
});

export {};
