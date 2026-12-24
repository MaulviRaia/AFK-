// Hook utama layar Pusat Notifikasi (/notifications)
// Menghubungkan UI dengan service notifikasi lokal, registrasi token push, Supabase, dan remote push test

import * as Clipboard from "expo-clipboard";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { useAuth } from "@/context/AuthContext";
import {
  clearAllScheduledRemindersAsync,
  completeMissionAndCancelAlertAsync,
  listScheduledNotificationsAsync,
  scheduleDailyReminderNotificationAsync,
  scheduleDelayedLocalNotificationAsync,
  sendInstantLocalNotificationAsync,
} from "@/services/notifications/localNotificationService";
import {
  getCurrentDeviceName,
  getCurrentPlatform,
  inspectPushEnvironmentAsync,
  registerForPushNotificationsAsync,
} from "@/services/notifications/pushRegistrationService";
import {
  deletePushTokenFromDbAsync,
  fetchUserPushTokensAsync,
  upsertPushTokenInDbAsync,
} from "@/services/notifications/pushTokenRepositoryService";
import {
  sendRemotePushViaExpoApiAsync,
  sendRemotePushViaSupabaseEdgeAsync,
} from "@/services/notifications/remotePushService";
import type {
  AllowedNotificationRoute,
  PushRegistrationState,
  RemotePushSendResult,
  ScheduledNotificationSummary,
  StoredPushToken,
} from "@/types/notification";

const INITIAL_PUSH_STATE: PushRegistrationState = {
  isPhysicalDevice: true,
  isExpoGoAndroid: false,
  permissionStatus: "undetermined",
  channelConfigured: false,
  expoPushToken: null,
  projectId: null,
  errorMessage: null,
  infoMessage: null,
};

export function useNotificationCenter() {
  const { user, isConfigured } = useAuth();
  const userId = user?.id ?? null;

  // State Notifikasi Lokal & Terjadwal
  const [scheduledList, setScheduledList] = useState<
    ScheduledNotificationSummary[]
  >([]);
  const [lastScheduledId, setLastScheduledId] = useState<string | null>(null);
  const [dailyHour, setDailyHour] = useState("07");
  const [dailyMinute, setDailyMinute] = useState("00");
  const [localBusy, setLocalBusy] = useState(false);
  const [localFeedback, setLocalFeedback] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  // State Pendaftaran Token Push & Sinkronisasi Supabase
  const [pushState, setPushState] =
    useState<PushRegistrationState>(INITIAL_PUSH_STATE);
  const [isRegisteringToken, setIsRegisteringToken] = useState(false);
  const [savedTokens, setSavedTokens] = useState<StoredPushToken[]>([]);
  const [isSyncingTokens, setIsSyncingTokens] = useState(false);
  const [supabaseTokenError, setSupabaseTokenError] = useState<string | null>(
    null
  );
  const [tokenCopied, setTokenCopied] = useState(false);

  // State Pengujian Push Jarak Jauh
  const [targetTokenInput, setTargetTokenInput] = useState("");
  const [remoteTitle, setRemoteTitle] = useState("Pengingat Alarm Pagi");
  const [remoteBody, setRemoteBody] = useState(
    "Ketuk notifikasi ini untuk membuka halaman tujuan secara otomatis."
  );
  const [remoteTargetRoute, setRemoteTargetRoute] =
    useState<AllowedNotificationRoute>("/alarm-detail");
  const [sendMode, setSendMode] = useState<"expo_api" | "supabase_edge">(
    "expo_api"
  );
  const [isSendingRemote, setIsSendingRemote] = useState(false);
  const [remoteResult, setRemoteResult] = useState<RemotePushSendResult | null>(
    null
  );

  // Muat ulang daftar notifikasi terjadwal dari sistem operasi
  const refreshScheduledList = useCallback(async () => {
    try {
      const items = await listScheduledNotificationsAsync();
      setScheduledList(items);
    } catch {
      // Biarkan daftar terakhir jika platform web
    }
  }, []);

  // Muat daftar token yang sudah tersimpan di Supabase
  const refreshSavedTokens = useCallback(async () => {
    if (!userId || !isConfigured) {
      setSavedTokens([]);
      return;
    }

    setIsSyncingTokens(true);
    setSupabaseTokenError(null);
    try {
      const rows = await fetchUserPushTokensAsync(userId);
      setSavedTokens(rows);
      if (rows.length > 0) {
        setTargetTokenInput((prev) => prev || rows[0].expoPushToken);
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal membaca tabel public.push_tokens.";
      setSupabaseTokenError(message);
    } finally {
      setIsSyncingTokens(false);
    }
  }, [userId, isConfigured]);

  useEffect(() => {
    let isMounted = true;

    listScheduledNotificationsAsync()
      .then((items) => {
        if (isMounted) setScheduledList(items);
      })
      .catch(() => {});

    inspectPushEnvironmentAsync()
      .then((env) => {
        if (isMounted) setPushState(env);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    if (!userId || !isConfigured) {
      Promise.resolve().then(() => {
        if (!isMounted) return;
        setSavedTokens([]);
        setSupabaseTokenError(null);
        setIsSyncingTokens(false);
      });
      return () => {
        isMounted = false;
      };
    }

    Promise.resolve()
      .then(() => {
        if (isMounted) {
          setIsSyncingTokens(true);
          setSupabaseTokenError(null);
        }
        return fetchUserPushTokensAsync(userId);
      })
      .then((rows) => {
        if (!isMounted) return;
        setSavedTokens(rows);
        if (rows.length > 0) {
          setTargetTokenInput((prev) => prev || rows[0].expoPushToken);
        }
      })
      .catch((error: unknown) => {
        if (!isMounted) return;
        const message =
          error instanceof Error
            ? error.message
            : "Gagal membaca tabel public.push_tokens.";
        setSupabaseTokenError(message);
      })
      .finally(() => {
        if (isMounted) setIsSyncingTokens(false);
      });

    return () => {
      isMounted = false;
    };
  }, [userId, isConfigured]);

  // --- Aksi Bagian 1: Pemberitahuan Lokal & Terjadwal ---

  const triggerInstantLocal = useCallback(async () => {
    setLocalBusy(true);
    setLocalError(null);
    setLocalFeedback(null);
    try {
      const id = await sendInstantLocalNotificationAsync(
        "Notifikasi Lokal Instan",
        "Banner ini tampil langsung saat aplikasi terbuka (foreground handler aktif).",
        { screen: "/notifications", source: "local" }
      );
      setLastScheduledId(id);
      setLocalFeedback(`Notifikasi instan dikirim (ID: ${id.slice(0, 12)}...).`);
    } catch (error) {
      setLocalError(
        error instanceof Error ? error.message : "Gagal mengirim notifikasi instan."
      );
    } finally {
      setLocalBusy(false);
    }
  }, []);

  const triggerDelayedFiveSeconds = useCallback(async () => {
    setLocalBusy(true);
    setLocalError(null);
    setLocalFeedback(null);
    try {
      const id = await scheduleDelayedLocalNotificationAsync(
        5,
        "Pengingat Alarm 5 Detik",
        "Ketuk notifikasi ini untuk langsung menuju halaman Detail & Simulasi Alarm.",
        {
          screen: "/alarm-detail",
          alarmId: "demo-5s",
          label: "Tes Timer 5 Detik",
          time: "07:00",
          schedule: "Sekali Jalan",
        }
      );
      setLastScheduledId(id);
      setLocalFeedback(
        `Dijadwalkan dalam 5 detik! Simpan ID (${id.slice(0, 12)}...) jika ingin dibatalkan.`
      );
      await refreshScheduledList();
    } catch (error) {
      setLocalError(
        error instanceof Error ? error.message : "Gagal menjadwalkan notifikasi."
      );
    } finally {
      setLocalBusy(false);
    }
  }, [refreshScheduledList]);

  const triggerDailyReminder = useCallback(async () => {
    setLocalBusy(true);
    setLocalError(null);
    setLocalFeedback(null);
    const parsedHour = Number(dailyHour);
    const parsedMinute = Number(dailyMinute);

    if (
      Number.isNaN(parsedHour) ||
      parsedHour < 0 ||
      parsedHour > 23 ||
      Number.isNaN(parsedMinute) ||
      parsedMinute < 0 ||
      parsedMinute > 59
    ) {
      setLocalError("Masukkan jam (0-23) dan menit (0-59) yang valid.");
      setLocalBusy(false);
      return;
    }

    try {
      const id = await scheduleDailyReminderNotificationAsync(
        parsedHour,
        parsedMinute,
        "Pengingat Pagi Harian",
        `Alarm harian pukul ${String(parsedHour).padStart(2, "0")}:${String(parsedMinute).padStart(2, "0")} siap menemani pagi Anda.`,
        { screen: "/alarm-detail", label: "Pengingat Harian" }
      );
      setLastScheduledId(id);
      setLocalFeedback(
        `Pengingat harian dijadwalkan setiap pukul ${String(parsedHour).padStart(2, "0")}:${String(parsedMinute).padStart(2, "0")}.`
      );
      await refreshScheduledList();
    } catch (error) {
      setLocalError(
        error instanceof Error
          ? error.message
          : "Gagal menjadwalkan pengingat harian."
      );
    } finally {
      setLocalBusy(false);
    }
  }, [dailyHour, dailyMinute, refreshScheduledList]);

  const cancelScheduledById = useCallback(
    async (notificationId: string) => {
      setLocalBusy(true);
      setLocalError(null);
      setLocalFeedback(null);
      try {
        await completeMissionAndCancelAlertAsync(notificationId);
        if (lastScheduledId === notificationId) {
          setLastScheduledId(null);
        }
        setLocalFeedback(
          `Notifikasi terjadwal (${notificationId.slice(0, 12)}...) berhasil dibatalkan.`
        );
        await refreshScheduledList();
      } catch (error) {
        setLocalError(
          error instanceof Error ? error.message : "Gagal membatalkan notifikasi."
        );
      } finally {
        setLocalBusy(false);
      }
    },
    [lastScheduledId, refreshScheduledList]
  );

  const clearAllReminders = useCallback(async () => {
    setLocalBusy(true);
    setLocalError(null);
    setLocalFeedback(null);
    try {
      await clearAllScheduledRemindersAsync();
      setLastScheduledId(null);
      setLocalFeedback("Seluruh notifikasi terjadwal dan baki aktif telah dibersihkan.");
      await refreshScheduledList();
    } catch (error) {
      setLocalError(
        error instanceof Error ? error.message : "Gagal membersihkan notifikasi."
      );
    } finally {
      setLocalBusy(false);
    }
  }, [refreshScheduledList]);

  // --- Aksi Bagian 2: Pendaftaran Token Push & Simpan Supabase ---

  const registerAndSyncToken = useCallback(async () => {
    setIsRegisteringToken(true);
    setSupabaseTokenError(null);
    setTokenCopied(false);

    try {
      const result = await registerForPushNotificationsAsync();
      setPushState(result);

      if (result.expoPushToken) {
        setTargetTokenInput(result.expoPushToken);

        if (userId && isConfigured) {
          try {
            await upsertPushTokenInDbAsync(
              userId,
              result.expoPushToken,
              getCurrentPlatform(),
              getCurrentDeviceName()
            );
            await refreshSavedTokens();
          } catch (dbErr) {
            setSupabaseTokenError(
              dbErr instanceof Error
                ? dbErr.message
                : "Token berhasil diambil, namun gagal disimpan ke Supabase."
            );
          }
        }
      }
    } finally {
      setIsRegisteringToken(false);
    }
  }, [userId, isConfigured, refreshSavedTokens]);

  const copyTokenToClipboard = useCallback(async (token?: string) => {
    const value = (token ?? pushState.expoPushToken ?? "").trim();
    if (!value) return;

    await Clipboard.setStringAsync(value);
    setTokenCopied(true);
    Alert.alert("Token Disalin", "ExponentPushToken berhasil disalin ke clipboard.");
    setTimeout(() => setTokenCopied(false), 2500);
  }, [pushState.expoPushToken]);

  const removeSavedToken = useCallback(
    async (expoPushToken: string) => {
      if (!userId || !isConfigured) return;
      setSupabaseTokenError(null);
      try {
        await deletePushTokenFromDbAsync(userId, expoPushToken);
        await refreshSavedTokens();
      } catch (error) {
        setSupabaseTokenError(
          error instanceof Error ? error.message : "Gagal menghapus token."
        );
      }
    },
    [userId, isConfigured, refreshSavedTokens]
  );

  // --- Aksi Bagian 3: Pengujian Push Jarak Jauh ---

  const sendRemotePushTest = useCallback(async () => {
    setIsSendingRemote(true);
    setRemoteResult(null);

    const dataPayload = {
      screen: remoteTargetRoute,
      source: "remote" as const,
      alarmId: "remote-test",
      label: remoteTitle.trim() || "Uji Push Jarak Jauh",
      time: "07:30",
      schedule: "Remote Push",
    };

    try {
      const result =
        sendMode === "supabase_edge"
          ? await sendRemotePushViaSupabaseEdgeAsync({
              to: targetTokenInput.trim() || undefined,
              title: remoteTitle,
              body: remoteBody,
              data: dataPayload,
            })
          : await sendRemotePushViaExpoApiAsync({
              to: targetTokenInput,
              title: remoteTitle,
              body: remoteBody,
              data: dataPayload,
            });

      setRemoteResult(result);
    } catch (error) {
      setRemoteResult({
        ok: false,
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan jaringan saat mengirim notifikasi push.",
      });
    } finally {
      setIsSendingRemote(false);
    }
  }, [sendMode, targetTokenInput, remoteTitle, remoteBody, remoteTargetRoute]);

  return {
    // Lokal & terjadwal
    scheduledList,
    lastScheduledId,
    dailyHour,
    setDailyHour,
    dailyMinute,
    setDailyMinute,
    localBusy,
    localFeedback,
    localError,
    refreshScheduledList,
    triggerInstantLocal,
    triggerDelayedFiveSeconds,
    triggerDailyReminder,
    cancelScheduledById,
    clearAllReminders,

    // Token push & Supabase
    pushState,
    isRegisteringToken,
    savedTokens,
    isSyncingTokens,
    supabaseTokenError,
    tokenCopied,
    registerAndSyncToken,
    copyTokenToClipboard,
    refreshSavedTokens,
    removeSavedToken,

    // Pengujian push jarak jauh
    targetTokenInput,
    setTargetTokenInput,
    remoteTitle,
    setRemoteTitle,
    remoteBody,
    setRemoteBody,
    remoteTargetRoute,
    setRemoteTargetRoute,
    sendMode,
    setSendMode,
    isSendingRemote,
    remoteResult,
    sendRemotePushTest,
  };
}
