import {useCallback, useEffect, useState} from 'react';

export type PushPermissionState = NotificationPermission | 'unsupported';

export function useNotifications() {
  const [permission, setPermission] = useState<PushPermissionState>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    setPermission(Notification.permission);
  }, []);

  const requestPermission = useCallback(async (): Promise<PushPermissionState> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    } catch {
      return Notification.permission;
    }
  }, []);

  const sendPush = useCallback(
    async (title: string, body: string, tag = 'frontera-ev'): Promise<boolean> => {
      if (typeof window === 'undefined' || !('Notification' in window)) {
        return false;
      }
      if (Notification.permission !== 'granted') {
        return false;
      }

      const options: NotificationOptions = {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag,
      };

      try {
        if ('serviceWorker' in navigator) {
          const registration = await navigator.serviceWorker.getRegistration();
          if (registration && typeof registration.showNotification === 'function') {
            await registration.showNotification(title, options);
            return true;
          }
        }
        new Notification(title, options);
        return true;
      } catch {
        try {
          new Notification(title, options);
          return true;
        } catch {
          return false;
        }
      }
    },
    [],
  );

  return {
    permission,
    requestPermission,
    sendPush,
  };
}
