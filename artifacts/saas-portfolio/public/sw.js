self.addEventListener("push", function (event) {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "SaaS Portfolio";
  const options = {
    body: data.body || "Nouvelle notification",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: data.tag || "saas-notification",
    data: data.url || "/",
    requireInteraction: data.critical || false,
    actions: data.actions || [],
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data || "/"));
});

self.addEventListener("install", function (event) {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(clients.claim());
});
