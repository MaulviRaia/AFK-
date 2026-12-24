
// Definisi tipe data untuk notifikasi lokal, pendaftaran push token, remote push, dan routing dalam aplikasi

export type NotificationPlatform = "ios" | "android" | "web" | "unknown";

// Rute yang diizinkan untuk deep linking dari payload notifikasi
export type AllowedNotificationRoute = "/" | "/alarm-detail" | "/notifications";

// Muatan data kustom (JSON payload) yang ikut dibawa notifikasi
export interface NotificationPayloadData {
  screen?: string;
  alarmId?: string;
  label?: string;
  time?: string;
  schedule?: string;
  ringtone?: string;
  snoozeEnabled?: boolean | string;
  snoozeInterval?: number | string;
  snoozeTimes?: number | string;
  orderId?: string;
  promoCode?: string;
  source?: "local" | "remote" | "alarm";
  [key: string]: unknown;
}

// Ringkasan notifikasi terjadwal yang diambil dari sistem OS
export interface ScheduledNotificationSummary {
  id: string;
  title: string;
  body: string;
  triggerLabel: string;
  data: NotificationPayloadData;
}

// Status lengkap pendaftaran perangkat untuk remote push notification
export interface PushRegistrationState {
  isPhysicalDevice: boolean;
  isExpoGoAndroid: boolean;
  permissionStatus: "granted" | "denied" | "undetermined" | "unknown";
  channelConfigured: boolean;
  expoPushToken: string | null;
  projectId: string | null;
  errorMessage: string | null;
  infoMessage: string | null;
}

// Data token push yang disimpan pada tabel public.push_tokens di Supabase
export interface StoredPushToken {
  id: string;
  userId: string;
  expoPushToken: string;
  platform: NotificationPlatform;
  deviceName: string;
  updatedAt: string;
}

// Payload permintaan pengiriman push jarak jauh melalui Expo Push API
export interface RemotePushPayloadInput {
  to: string;
  title: string;
  body: string;
  sound?: "default" | null;
  channelId?: string;
  data?: NotificationPayloadData;
}

// Respons ringkas hasil pengiriman push jarak jauh
export interface RemotePushSendResult {
  ok: boolean;
  ticketId?: string;
  status?: string;
  message: string;
}

// Entri riwayat notifikasi masuk atau diketuk untuk pemantauan siklus hidup
export interface NotificationEventLog {
  id: string;
  eventType: "received_foreground" | "tapped_background" | "cold_start";
  title: string;
  body: string;
  screenTarget: string | null;
  timestamp: string;
  data: NotificationPayloadData;
}
