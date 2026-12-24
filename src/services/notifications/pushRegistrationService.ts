// Layanan pendaftaran perangkat untuk Remote Push Notification (4 langkah Modul 6 bagian 3.2 & 3.3):
// 1. Validasi perangkat fisik (Device.isDevice)
// 2. Konfigurasi saluran notifikasi Android (setNotificationChannelAsync)
// 3. Meminta izin pengguna (getPermissionsAsync / requestPermissionsAsync)
// 4. Mengambil ExponentPushToken unik (getExpoPushTokenAsync)

import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { configureAndroidNotificationChannelsAsync } from "@/services/notifications/localNotificationService";
import type {
  NotificationPlatform,
  PushRegistrationState,
} from "@/types/notification";

// Mengambil EAS projectId secara aman dari konfigurasi app.json
export function getExpoProjectId(): string | null {
  return (
    Constants?.expoConfig?.extra?.eas?.projectId ??
    Constants?.easConfig?.projectId ??
    null
  );
}

// Mendeteksi platform aplikasi saat ini
export function getCurrentPlatform(): NotificationPlatform {
  if (Platform.OS === "ios" || Platform.OS === "android" || Platform.OS === "web") {
    return Platform.OS;
  }
  return "unknown";
}

// Mendeteksi nama perangkat untuk disimpan di Supabase bersama token
export function getCurrentDeviceName(): string {
  return Device.modelName ?? Device.deviceName ?? `${Platform.OS.toUpperCase()} Device`;
}

// Mengecek apakah sedang berjalan di Expo Go Android (pada SDK 53+, remote push Android butuh Development Build)
export function isRunningInExpoGoAndroid(): boolean {
  return Platform.OS === "android" && Constants.appOwnership === "expo";
}

// Membaca status izin dan kesiapan perangkat saat ini tanpa memunculkan dialog izin OS
export async function inspectPushEnvironmentAsync(): Promise<PushRegistrationState> {
  const projectId = getExpoProjectId();
  const isPhysicalDevice = Device.isDevice;
  const isExpoGoAndroid = isRunningInExpoGoAndroid();

  if (Platform.OS === "web") {
    return {
      isPhysicalDevice: false,
      isExpoGoAndroid: false,
      permissionStatus: "unknown",
      channelConfigured: false,
      expoPushToken: null,
      projectId,
      errorMessage: null,
      infoMessage:
        "Push notification native hanya tersedia pada perangkat fisik Android/iOS.",
    };
  }

  const { status } = await Notifications.getPermissionsAsync();

  return {
    isPhysicalDevice,
    isExpoGoAndroid,
    permissionStatus: status,
    channelConfigured: Platform.OS === "android",
    expoPushToken: null,
    projectId,
    errorMessage: null,
    infoMessage: isExpoGoAndroid
      ? "Aplikasi berjalan di Expo Go Android. Notifikasi lokal tetap berjalan, namun pada Expo SDK 53+ remote push Android memerlukan Development Build + google-services.json."
      : null,
  };
}

// Menjalankan 4 langkah lengkap pendaftaran Remote Push Notification dan mengembalikan status terbaru
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationState> {
  const projectId = getExpoProjectId();
  const isPhysicalDevice = Device.isDevice;
  const isExpoGoAndroid = isRunningInExpoGoAndroid();

  // Langkah 1: Validasi perangkat fisik
  if (!isPhysicalDevice) {
    return {
      isPhysicalDevice: false,
      isExpoGoAndroid,
      permissionStatus: "unknown",
      channelConfigured: false,
      expoPushToken: null,
      projectId,
      errorMessage:
        "Gunakan perangkat Android/iOS fisik untuk mengambil ExponentPushToken. Emulator tidak memiliki token perangkat keras unik.",
      infoMessage: null,
    };
  }

  // Langkah 2: Konfigurasi saluran notifikasi Android (wajib Android 8.0+)
  let channelConfigured = Platform.OS !== "android";
  if (Platform.OS === "android") {
    channelConfigured = await configureAndroidNotificationChannelsAsync();
  }

  // Langkah 3: Meminta izin notifikasi dari pengguna
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    return {
      isPhysicalDevice,
      isExpoGoAndroid,
      permissionStatus: finalStatus,
      channelConfigured,
      expoPushToken: null,
      projectId,
      errorMessage:
        "Izin notifikasi ditolak. Aktifkan izin melalui Pengaturan perangkat agar notifikasi dapat diterima.",
      infoMessage: null,
    };
  }

  // Langkah 4: Mengambil ExponentPushToken unik dari Expo Push Server
  if (isExpoGoAndroid) {
    return {
      isPhysicalDevice,
      isExpoGoAndroid: true,
      permissionStatus: finalStatus,
      channelConfigured,
      expoPushToken: null,
      projectId,
      errorMessage: null,
      infoMessage:
        "Izin dan saluran Android berhasil disiapkan! Namun di Expo Go Android (SDK 53+), pengambilan ExponentPushToken jarak jauh wajib menggunakan Development Build (npx expo run:android atau eas build --profile development) dengan konfigurasi Firebase FCM (google-services.json).",
    };
  }

  try {
    const pushTokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );

    return {
      isPhysicalDevice,
      isExpoGoAndroid,
      permissionStatus: finalStatus,
      channelConfigured,
      expoPushToken: pushTokenResponse.data,
      projectId,
      errorMessage: null,
      infoMessage: "Token push perangkat berhasil didaftarkan.",
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal mengambil ExponentPushToken dari server Expo.";

    return {
      isPhysicalDevice,
      isExpoGoAndroid,
      permissionStatus: finalStatus,
      channelConfigured,
      expoPushToken: null,
      projectId,
      errorMessage: `Gagal mengambil ExponentPushToken: ${message}`,
      infoMessage:
        "Pastikan projectId EAS valid dan kredensial Firebase FCM v1 (Android) atau APNs (iOS) sudah terpasang pada Development Build.",
    };
  }
}
