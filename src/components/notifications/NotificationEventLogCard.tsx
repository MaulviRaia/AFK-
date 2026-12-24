// Bagian UI: Log siklus hidup notifikasi (Foreground, Background Tap, Cold-Start) & status perutean

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { notificationStyles as styles } from "@/styles/notificationStyles";
import type { NotificationEventLog } from "@/types/notification";

interface NotificationEventLogCardProps {
  eventLogs: NotificationEventLog[];
  lastTappedRoute: string | null;
  onClearLogs: () => void;
}

const EVENT_LABEL_MAP: Record<NotificationEventLog["eventType"], string> = {
  received_foreground: "Foreground",
  tapped_background: "Ketuk (Background)",
  cold_start: "Cold-Start",
};

export default function NotificationEventLogCard({
  eventLogs,
  lastTappedRoute,
  onClearLogs,
}: NotificationEventLogCardProps) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.cardHeaderRow}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="pulse-outline" size={20} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Monitor Siklus Hidup ({eventLogs.length})
          </Text>
        </View>

        {eventLogs.length > 0 ? (
          <Pressable
            onPress={onClearLogs}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Bersihkan log notifikasi"
          >
            <Text style={{ color: theme.primary, fontSize: 12, fontWeight: "700" }}>
              Bersihkan
            </Text>
          </Pressable>
        ) : null}
      </View>

      {lastTappedRoute ? (
        <Text style={[styles.listItemMeta, { color: theme.primary }]}>
          Rute terakhir dari ketukan notifikasi: {lastTappedRoute}
        </Text>
      ) : null}

      {eventLogs.length === 0 ? (
        <Text style={[styles.emptyText, { color: theme.mutedText }]}>
          Belum ada event notifikasi masuk atau diketuk.
        </Text>
      ) : (
        eventLogs.map((entry) => (
          <View
            key={entry.id}
            style={[
              styles.listItem,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.listItemHeader}>
              <Text
                numberOfLines={1}
                style={[styles.listItemTitle, { color: theme.text }]}
              >
                {entry.title}
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: theme.primary,
                }}
              >
                {EVENT_LABEL_MAP[entry.eventType]}
              </Text>
            </View>
            <Text
              style={[styles.listItemMeta, { color: theme.secondaryText }]}
            >
              {entry.timestamp}
              {entry.screenTarget ? ` → ${entry.screenTarget}` : ""}
              {entry.body ? ` • ${entry.body}` : ""}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}
