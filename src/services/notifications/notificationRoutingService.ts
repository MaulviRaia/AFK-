// Perutean dalam aplikasi berbasis muatan data notifikasi (implementasi Codelab 3: routeToMissionScreen)
// Menjamin setiap nilai `data.screen` tervalidasi ke rute Expo Router yang sah dan fallback ke "/" bila tidak ada

import { type useRouter } from "expo-router";
import type {
  AllowedNotificationRoute,
  NotificationPayloadData,
} from "@/types/notification";

type AppRouter = ReturnType<typeof useRouter>;

const ALLOWED_ROUTES: readonly AllowedNotificationRoute[] = [
  "/",
  "/alarm-detail",
  "/notifications",
];

// Normalisasi string rute dari payload JSON eksternal menjadi rute Expo Router yang valid
export function resolveNotificationRoute(
  rawScreen?: string
): AllowedNotificationRoute {
  if (!rawScreen || typeof rawScreen !== "string") {
    return "/";
  }

  const normalized = rawScreen.trim();
  const withLeadingSlash = normalized.startsWith("/")
    ? normalized
    : `/${normalized}`;

  if (ALLOWED_ROUTES.includes(withLeadingSlash as AllowedNotificationRoute)) {
    return withLeadingSlash as AllowedNotificationRoute;
  }

  // Fallback ke beranda jika payload tidak memuat rute yang dikenali
  return "/";
}

// Mengekstrak muatan data dari objek response notifikasi secara aman
export function extractPayloadData(
  rawData: unknown
): NotificationPayloadData {
  if (!rawData || typeof rawData !== "object" || Array.isArray(rawData)) {
    return {};
  }
  return rawData as NotificationPayloadData;
}

// Mengarahkan pengguna ke layar yang tepat saat notifikasi diketuk (foreground / background / cold-start)
export function routeToMissionScreen(
  router: AppRouter,
  rawData: unknown
): AllowedNotificationRoute {
  const data = extractPayloadData(rawData);
  const targetRoute = resolveNotificationRoute(
    typeof data.screen === "string" ? data.screen : undefined
  );

  if (targetRoute === "/alarm-detail") {
    router.push({
      pathname: "/alarm-detail",
      params: {
        id: data.alarmId ? String(data.alarmId) : "notif-demo",
        label: data.label ? String(data.label) : "Pengingat Alarm",
        time: data.time ? String(data.time) : "07:00",
        schedule: data.schedule ? String(data.schedule) : "Daily",
        ringtone: data.ringtone ? String(data.ringtone) : "Default",
        snoozeEnabled:
          data.snoozeEnabled !== undefined
            ? String(data.snoozeEnabled)
            : "false",
        snoozeInterval:
          data.snoozeInterval !== undefined
            ? String(data.snoozeInterval)
            : "5",
        snoozeTimes:
          data.snoozeTimes !== undefined ? String(data.snoozeTimes) : "3",
      },
    });
    return targetRoute;
  }

  if (targetRoute === "/notifications") {
    router.push("/notifications");
    return targetRoute;
  }

  router.replace("/");
  return "/";
}
