import { useState, useEffect } from "react";

interface PushState {
  permission: NotificationPermission;
  supported: boolean;
  enabled: boolean;
  requestPermission: () => Promise<void>;
  sendLocalNotification: (title: string, body: string, url?: string, critical?: boolean) => void;
}

export function usePushNotifications(): PushState {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [supported] = useState(() => "Notification" in window);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!supported) return;
    setPermission(Notification.permission);
    setEnabled(Notification.permission === "granted");

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [supported]);

  async function requestPermission() {
    if (!supported) return;
    const result = await Notification.requestPermission();
    setPermission(result);
    setEnabled(result === "granted");
  }

  function sendLocalNotification(title: string, body: string, url?: string, critical = false) {
    if (!supported || permission !== "granted") return;

    const options: NotificationOptions = {
      body,
      icon: "/icon-192.png",
      tag: `saas-${Date.now()}`,
      requireInteraction: critical,
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then(reg => {
        reg.showNotification(title, options);
      }).catch(() => {
        new Notification(title, options);
      });
    } else {
      new Notification(title, options);
    }
  }

  return { permission, supported, enabled, requestPermission, sendLocalNotification };
}
