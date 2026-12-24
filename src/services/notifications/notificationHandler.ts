// Konfigurasi perilaku notifikasi saat aplikasi sedang terbuka di layar (foreground)
// File ini dipanggil sekali di level modul (di luar komponen React) pada src/app/_layout.tsx

import * as Notifications from "expo-notifications";

let isHandlerConfigured = false;

export const DEFAULT_CHANNEL_ID = "default";
export const ALARM_CHANNEL_ID = "alarm-urgent";

// Aktifkan tampilan banner, daftar tray, dan suara notifikasi saat aplikasi aktif di foreground
export function configureForegroundNotificationHandler(): void {
  if (isHandlerConfigured) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  isHandlerConfigured = true;
}
