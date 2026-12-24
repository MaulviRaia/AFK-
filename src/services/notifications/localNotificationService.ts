// Layanan notifikasi lokal & terjadwal (instan, tertunda 5 detik, harian Codelab 1, pembatalan ID Codelab 2, dan sinkronisasi alarm)

import * as Notifications from "expo-notifications";
import {
  AndroidImportance,
  AndroidNotificationVisibility,
} from "expo-notifications";
import { Platform } from "react-native";
import {
  ALARM_CHANNEL_ID,
  DEFAULT_CHANNEL_ID,
} from "@/services/notifications/notificationHandler";
import type { AlarmItem } from "@/types/alarm";
import type {
  NotificationPayloadData,
  ScheduledNotificationSummary,
} from "@/types/notification";

// Memastikan izin notifikasi lokal sudah diberikan oleh OS sebelum menjadwalkan
export async function ensureLocalNotificationPermissionAsync(): Promise<boolean> {
  if (Platform.OS === "web") {
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === "granted";
}

// Konfigurasi saluran Android (wajib untuk Android 8.0+ agar banner Heads-Up & suara muncul)
export async function configureAndroidNotificationChannelsAsync(): Promise<boolean> {
  if (Platform.OS !== "android") {
    return true;
  }

  await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
    name: "Notifikasi Umum",
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#e53e3e",
  });

  await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
    name: "Pengingat Alarm Utama",
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 500, 250, 500],
    lightColor: "#ef4444",
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  });

  return true;
}

// 1. Notifikasi lokal instan (trigger: null)
export async function sendInstantLocalNotificationAsync(
  title: string,
  body: string,
  data?: NotificationPayloadData
): Promise<string> {
  const granted = await ensureLocalNotificationPermissionAsync();
  if (!granted) {
    throw new Error(
      "Izin notifikasi belum diberikan. Aktifkan izin notifikasi di pengaturan perangkat."
    );
  }

  await configureAndroidNotificationChannelsAsync();

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: {
        source: "local",
        screen: "/notifications",
        ...data,
      },
    },
    trigger: null,
  });
}

// 2. Notifikasi lokal tertunda (TIME_INTERVAL) - mengembalikan notificationId unik
export async function scheduleDelayedLocalNotificationAsync(
  seconds: number,
  title: string,
  body: string,
  data?: NotificationPayloadData
): Promise<string> {
  const granted = await ensureLocalNotificationPermissionAsync();
  if (!granted) {
    throw new Error(
      "Izin notifikasi belum diberikan. Aktifkan izin notifikasi di pengaturan perangkat."
    );
  }

  await configureAndroidNotificationChannelsAsync();

  const safeSeconds = Math.max(1, Math.floor(seconds));

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: {
        source: "local",
        screen: "/alarm-detail",
        label: title,
        ...data,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: safeSeconds,
      repeats: false,
      channelId: DEFAULT_CHANNEL_ID,
    },
  });
}

// 3. Codelab 1: Pengingat harian berulang pada jam dan menit tertentu (DAILY trigger)
export async function scheduleDailyReminderNotificationAsync(
  hour: number,
  minute: number,
  title = "Pengingat Pagi Harian",
  body = "Waktunya cek alarm dan prakiraan cuaca hari ini!",
  data?: NotificationPayloadData
): Promise<string> {
  const granted = await ensureLocalNotificationPermissionAsync();
  if (!granted) {
    throw new Error(
      "Izin notifikasi belum diberikan. Aktifkan izin notifikasi di pengaturan perangkat."
    );
  }

  await configureAndroidNotificationChannelsAsync();

  const safeHour = Math.min(23, Math.max(0, Math.floor(hour)));
  const safeMinute = Math.min(59, Math.max(0, Math.floor(minute)));

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      data: {
        source: "local",
        screen: "/alarm-detail",
        label: title,
        time: `${String(safeHour).padStart(2, "0")}:${String(safeMinute).padStart(2, "0")}`,
        schedule: "Daily",
        ...data,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: safeHour,
      minute: safeMinute,
      channelId: ALARM_CHANNEL_ID,
      delivery: "alarmClock",
    },
  });
}

// Menjadwalkan notifikasi lokal otomatis dari objek AlarmItem aplikasi
export async function scheduleAlarmLocalNotificationAsync(
  alarm: AlarmItem
): Promise<string | null> {
  if (!alarm.isActive || Platform.OS === "web") {
    return null;
  }

  const [hourStr = "07", minuteStr = "00"] = alarm.time.split(":");
  const hour = Number(hourStr);
  const minute = Number(minuteStr);

  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return null;
  }

  const granted = await ensureLocalNotificationPermissionAsync();
  if (!granted) {
    return null;
  }

  await configureAndroidNotificationChannelsAsync();

  return Notifications.scheduleNotificationAsync({
    identifier: `alarm-${alarm.id}`,
    content: {
      title: `Alarm: ${alarm.label}`,
      body: `Sudah pukul ${alarm.time} (${alarm.schedule}). Ketuk untuk membuka simulasi alarm.`,
      sound: true,
      data: {
        source: "alarm",
        screen: "/alarm-detail",
        alarmId: alarm.id,
        label: alarm.label,
        time: alarm.time,
        schedule: alarm.schedule,
        ringtone: alarm.ringtone,
        snoozeEnabled: alarm.snoozeEnabled,
        snoozeInterval: alarm.snoozeInterval,
        snoozeTimes: alarm.snoozeTimes,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: Math.min(23, Math.max(0, hour)),
      minute: Math.min(59, Math.max(0, minute)),
      channelId: ALARM_CHANNEL_ID,
      delivery: "alarmClock",
    },
  });
}

// Codelab 2: Membatalkan satu notifikasi terjadwal tertentu berdasarkan notificationId
export async function completeMissionAndCancelAlertAsync(
  notificationId: string
): Promise<void> {
  if (!notificationId.trim()) {
    return;
  }
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

// Membatalkan notifikasi terjadwal milik alarm tertentu
export async function cancelAlarmLocalNotificationAsync(
  alarmId: string
): Promise<void> {
  if (Platform.OS === "web" || !alarmId) {
    return;
  }
  await Notifications.cancelScheduledNotificationAsync(`alarm-${alarmId}`);
}

// Menghapus semua notifikasi terjadwal mendatang dan membersihkan baki notifikasi aktif
export async function clearAllScheduledRemindersAsync(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

function formatTriggerLabel(
  trigger: Notifications.NotificationRequest["trigger"]
): string {
  if (!trigger || typeof trigger !== "object") {
    return "Instan";
  }

  if ("type" in trigger) {
    const typed = trigger as Record<string, unknown>;
    if (typed.type === "daily") {
      const h = String(typed.hour ?? 0).padStart(2, "0");
      const m = String(typed.minute ?? 0).padStart(2, "0");
      return `Harian ${h}:${m}`;
    }
    if (typed.type === "timeInterval") {
      return `Dalam ${String(typed.seconds ?? 0)} detik`;
    }
    if (typed.type === "date" && typeof typed.value === "number") {
      return new Date(typed.value).toLocaleString("id-ID");
    }
    return String(typed.type);
  }

  if ("hour" in trigger && "minute" in trigger) {
    const h = String(trigger.hour ?? 0).padStart(2, "0");
    const m = String(trigger.minute ?? 0).padStart(2, "0");
    return `Harian ${h}:${m}`;
  }

  return "Terjadwal";
}

// Mengambil daftar seluruh notifikasi terjadwal yang masih mengantre di OS
export async function listScheduledNotificationsAsync(): Promise<
  ScheduledNotificationSummary[]
> {
  if (Platform.OS === "web") {
    return [];
  }

  const requests = await Notifications.getAllScheduledNotificationsAsync();
  return requests.map((req) => ({
    id: req.identifier,
    title: req.content.title ?? "(Tanpa judul)",
    body: req.content.body ?? "",
    triggerLabel: formatTriggerLabel(req.trigger),
    data: (req.content.data ?? {}) as NotificationPayloadData,
  }));
}
