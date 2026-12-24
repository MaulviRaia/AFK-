// Context & Listener siklus hidup notifikasi global (Foreground, Background Tap, dan Cold-Start)
// Dipasang sekali di root src/app/_layout.tsx agar tidak terjadi listener ganda / kebocoran memori

import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";
import { useAuth } from "@/context/AuthContext";
import {
  extractPayloadData,
  resolveNotificationRoute,
  routeToMissionScreen,
} from "@/services/notifications/notificationRoutingService";
import type { NotificationEventLog } from "@/types/notification";

interface NotificationContextValue {
  eventLogs: NotificationEventLog[];
  lastTappedRoute: string | null;
  clearEventLogs: () => void;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined
);

const MAX_EVENT_LOGS = 15;

function createEventLog(
  eventType: NotificationEventLog["eventType"],
  notification: Notifications.Notification
): NotificationEventLog {
  const content = notification.request.content;
  const data = extractPayloadData(content.data);
  const screenTarget =
    typeof data.screen === "string"
      ? resolveNotificationRoute(data.screen)
      : null;

  return {
    id: `${notification.request.identifier}-${Date.now()}`,
    eventType,
    title: content.title ?? "(Tanpa judul)",
    body: content.body ?? "",
    screenTarget,
    timestamp: new Date().toLocaleTimeString("id-ID"),
    data,
  };
}

// Provider pembungkus untuk menangkap semua event notifikasi dan menjalankan perutean dalam aplikasi
export function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { session, isInitializing } = useAuth();

  const [eventLogs, setEventLogs] = useState<NotificationEventLog[]>([]);
  const [lastTappedRoute, setLastTappedRoute] = useState<string | null>(null);

  // Menyimpan payload notifikasi yang diketuk sebelum sesi login selesai diverifikasi
  const pendingPayloadRef = useRef<unknown>(null);
  const hasCheckedColdStartRef = useRef(false);

  const appendLog = useCallback((entry: NotificationEventLog) => {
    setEventLogs((prev) => [entry, ...prev].slice(0, MAX_EVENT_LOGS));
  }, []);

  const clearEventLogs = useCallback(() => {
    setEventLogs([]);
    setLastTappedRoute(null);
  }, []);

  // Jalankan perutean sekarang jika sudah login, atau tunda sampai sesi siap
  const handleNavigationFromPayload = useCallback(
    (rawData: unknown) => {
      if (isInitializing || !session) {
        pendingPayloadRef.current = rawData;
        return;
      }

      const route = routeToMissionScreen(router, rawData);
      setLastTappedRoute(route);
    },
    [isInitializing, session, router]
  );

  // Eksekusi payload tertunda segera setelah proses autentikasi selesai dan pengguna sudah login
  useEffect(() => {
    if (isInitializing || !session || pendingPayloadRef.current === null) {
      return;
    }

    const pendingData = pendingPayloadRef.current;
    pendingPayloadRef.current = null;
    const route = routeToMissionScreen(router, pendingData);
    Promise.resolve().then(() => {
      setLastTappedRoute(route);
    });
  }, [isInitializing, session, router]);

  // 1. Cold-Start: cek apakah aplikasi dibuka dari ketukan notifikasi saat mati total
  useEffect(() => {
    if (Platform.OS === "web" || hasCheckedColdStartRef.current) {
      return;
    }
    hasCheckedColdStartRef.current = true;

    Notifications.getLastNotificationResponseAsync()
      .then(async (response) => {
        if (!response) return;

        const log = createEventLog("cold_start", response.notification);
        appendLog(log);
        handleNavigationFromPayload(
          response.notification.request.content.data
        );

        await Notifications.clearLastNotificationResponseAsync();
      })
      .catch(() => {
        // Abaikan error platform bila tidak mendukung cold-start response
      });
  }, [appendLog, handleNavigationFromPayload]);

  // 2. Foreground & 3. Background Tap listeners beserta pembersihan .remove()
  useEffect(() => {
    if (Platform.OS === "web") {
      return;
    }

    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        appendLog(createEventLog("received_foreground", notification));
      }
    );

    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        appendLog(createEventLog("tapped_background", response.notification));
        handleNavigationFromPayload(
          response.notification.request.content.data
        );
      });

    // Wajib bersihkan langganan listener agar tidak terjadi kebocoran memori / listener zombie
    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [appendLog, handleNavigationFromPayload]);

  const value = useMemo(
    () => ({ eventLogs, lastTappedRoute, clearEventLogs }),
    [eventLogs, lastTappedRoute, clearEventLogs]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

// Hook untuk membaca riwayat event notifikasi di halaman mana pun
export function useNotificationEvents(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotificationEvents must be used within a NotificationProvider"
    );
  }
  return context;
}
