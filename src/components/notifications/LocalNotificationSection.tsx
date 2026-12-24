// Bagian UI: Pemberitahuan Lokal & Terjadwal (instan, 5 detik, harian Codelab 1, batal ID Codelab 2, dan daftar terjadwal)

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { notificationStyles as styles } from "@/styles/notificationStyles";
import type { ScheduledNotificationSummary } from "@/types/notification";

interface LocalNotificationSectionProps {
  scheduledList: ScheduledNotificationSummary[];
  lastScheduledId: string | null;
  dailyHour: string;
  dailyMinute: string;
  busy: boolean;
  feedbackMessage: string | null;
  errorMessage: string | null;
  onChangeDailyHour: (value: string) => void;
  onChangeDailyMinute: (value: string) => void;
  onSendInstant: () => void;
  onScheduleFiveSeconds: () => void;
  onScheduleDaily: () => void;
  onCancelById: (id: string) => void;
  onClearAll: () => void;
  onRefreshList: () => void;
}

export default function LocalNotificationSection({
  scheduledList,
  lastScheduledId,
  dailyHour,
  dailyMinute,
  busy,
  feedbackMessage,
  errorMessage,
  onChangeDailyHour,
  onChangeDailyMinute,
  onSendInstant,
  onScheduleFiveSeconds,
  onScheduleDaily,
  onCancelById,
  onClearAll,
  onRefreshList,
}: LocalNotificationSectionProps) {
  const { theme } = useTheme();

  return (
    <>
      {/* Kartu Pemicu Instan & Timer 5 Detik */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardTitleRow}>
            <Ionicons
              name="notifications-outline"
              size={20}
              color={theme.primary}
            />
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Pemicu Lokal Cepat
            </Text>
          </View>
          {busy ? <ActivityIndicator size="small" color={theme.primary} /> : null}
        </View>

        <Text style={[styles.cardDescription, { color: theme.secondaryText }]}>
          Uji notifikasi offline langsung di perangkat tanpa server backend.
          Notifikasi instan menggunakan trigger null, sedangkan timer 5 detik
          menggunakan TIME_INTERVAL.
        </Text>

        <View style={styles.buttonRow}>
          <Pressable
            onPress={onSendInstant}
            disabled={busy}
            style={[
              styles.actionButton,
              styles.actionButtonFlex,
              {
                backgroundColor: theme.primary,
                borderColor: theme.primary,
                opacity: busy ? 0.6 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Ionicons name="flash-outline" size={16} color="#ffffff" />
            <Text style={[styles.actionButtonText, { color: "#ffffff" }]}>
              Kirim Instan
            </Text>
          </Pressable>

          <Pressable
            onPress={onScheduleFiveSeconds}
            disabled={busy}
            style={[
              styles.actionButton,
              styles.actionButtonFlex,
              {
                backgroundColor: theme.selectedBackground,
                borderColor: theme.selectedBorder,
                opacity: busy ? 0.6 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Ionicons name="timer-outline" size={16} color={theme.primary} />
            <Text style={[styles.actionButtonText, { color: theme.primary }]}>
              Tunda 5 Detik
            </Text>
          </Pressable>
        </View>

        {/* Tombol pembatalan spesifik ID terakhir (Codelab 2) */}
        {lastScheduledId ? (
          <Pressable
            onPress={() => onCancelById(lastScheduledId)}
            disabled={busy}
            style={[
              styles.actionButton,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
              },
            ]}
            accessibilityRole="button"
          >
            <Ionicons
              name="close-circle-outline"
              size={16}
              color={theme.secondaryText}
            />
            <Text
              numberOfLines={1}
              style={[styles.actionButtonText, { color: theme.secondaryText }]}
            >
              Batalkan ID Terakhir ({lastScheduledId.slice(0, 12)}...)
            </Text>
          </Pressable>
        ) : null}

        {feedbackMessage ? (
          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: "rgba(16, 185, 129, 0.12)",
                borderColor: "rgba(16, 185, 129, 0.35)",
              },
            ]}
          >
            <Ionicons name="checkmark-circle" size={16} color="#10b981" />
            <Text style={[styles.infoBannerText, { color: "#059669" }]}>
              {feedbackMessage}
            </Text>
          </View>
        ) : null}

        {errorMessage ? (
          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: "rgba(239, 68, 68, 0.12)",
                borderColor: "rgba(239, 68, 68, 0.35)",
              },
            ]}
          >
            <Ionicons name="alert-circle" size={16} color="#ef4444" />
            <Text style={[styles.infoBannerText, { color: "#ef4444" }]}>
              {errorMessage}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Kartu Pengingat Harian Berulang (Codelab 1) */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.cardTitleRow}>
          <Ionicons name="repeat-outline" size={20} color={theme.primary} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Pengingat Harian Berulang
          </Text>
        </View>

        <Text style={[styles.cardDescription, { color: theme.secondaryText }]}>
          Menggunakan pemicu harian (SchedulableTriggerInputTypes.DAILY) agar
          berbunyi otomatis setiap hari pada jam yang dipilih.
        </Text>

        <View style={styles.timePickerRow}>
          <TextInput
            value={dailyHour}
            onChangeText={(text) =>
              onChangeDailyHour(text.replace(/[^0-9]/g, "").slice(0, 2))
            }
            keyboardType="number-pad"
            maxLength={2}
            placeholder="07"
            placeholderTextColor={theme.subtleText}
            style={[
              styles.textInput,
              styles.timeInput,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
            accessibilityLabel="Jam pengingat harian"
          />
          <Text style={[styles.cardTitle, { color: theme.text }]}>:</Text>
          <TextInput
            value={dailyMinute}
            onChangeText={(text) =>
              onChangeDailyMinute(text.replace(/[^0-9]/g, "").slice(0, 2))
            }
            keyboardType="number-pad"
            maxLength={2}
            placeholder="00"
            placeholderTextColor={theme.subtleText}
            style={[
              styles.textInput,
              styles.timeInput,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
            accessibilityLabel="Menit pengingat harian"
          />

          <Pressable
            onPress={onScheduleDaily}
            disabled={busy}
            style={[
              styles.actionButton,
              styles.actionButtonFlex,
              {
                backgroundColor: "#10b981",
                borderColor: "#10b981",
                opacity: busy ? 0.6 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Ionicons name="calendar-outline" size={16} color="#ffffff" />
            <Text style={[styles.actionButtonText, { color: "#ffffff" }]}>
              Jadwalkan Harian
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Kartu Daftar Antrean Notifikasi Terjadwal */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="list-outline" size={20} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Antrean Terjadwal ({scheduledList.length})
            </Text>
          </View>

          <View style={{ flexDirection: "row", gap: 6 }}>
            <Pressable
              onPress={onRefreshList}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Muat ulang daftar notifikasi terjadwal"
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: theme.inputBackground,
                borderWidth: 1,
                borderColor: theme.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="refresh" size={16} color={theme.secondaryText} />
            </Pressable>
            {scheduledList.length > 0 ? (
              <Pressable
                onPress={onClearAll}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Hapus semua notifikasi terjadwal"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: "rgba(239, 68, 68, 0.12)",
                  borderWidth: 1,
                  borderColor: "rgba(239, 68, 68, 0.35)",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="trash-outline" size={16} color="#ef4444" />
              </Pressable>
            ) : null}
          </View>
        </View>

        {scheduledList.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.mutedText }]}>
            Belum ada notifikasi terjadwal di antrean OS.
          </Text>
        ) : (
          scheduledList.map((item) => (
            <View
              key={item.id}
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
                  {item.title}
                </Text>
                <Pressable
                  onPress={() => onCancelById(item.id)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Batalkan notifikasi ${item.title}`}
                >
                  <Ionicons
                    name="close-circle"
                    size={20}
                    color="#ef4444"
                  />
                </Pressable>
              </View>
              <Text
                style={[styles.listItemMeta, { color: theme.secondaryText }]}
              >
                {item.triggerLabel} • {item.body}
              </Text>
              <Text style={[styles.listItemId, { color: theme.mutedText }]}>
                ID: {item.id}
              </Text>
            </View>
          ))
        )}
      </View>
    </>
  );
}
