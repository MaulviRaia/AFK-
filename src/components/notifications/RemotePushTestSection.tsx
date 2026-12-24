// Bagian UI: Pengujian Pengiriman Push Jarak Jauh (Expo Push HTTP API & Supabase Edge Function)

import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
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
import type {
  AllowedNotificationRoute,
  RemotePushSendResult,
} from "@/types/notification";

interface RemotePushTestSectionProps {
  targetToken: string;
  title: string;
  body: string;
  targetRoute: AllowedNotificationRoute;
  sendMode: "expo_api" | "supabase_edge";
  isSending: boolean;
  result: RemotePushSendResult | null;
  onChangeTargetToken: (value: string) => void;
  onChangeTitle: (value: string) => void;
  onChangeBody: (value: string) => void;
  onChangeTargetRoute: (route: AllowedNotificationRoute) => void;
  onChangeSendMode: (mode: "expo_api" | "supabase_edge") => void;
  onSend: () => void;
}

const ROUTE_OPTIONS: {
  route: AllowedNotificationRoute;
  label: string;
}[] = [
  { route: "/alarm-detail", label: "Detail Alarm" },
  { route: "/notifications", label: "Pusat Notifikasi" },
  { route: "/", label: "Beranda" },
];

export default function RemotePushTestSection({
  targetToken,
  title,
  body,
  targetRoute,
  sendMode,
  isSending,
  result,
  onChangeTargetToken,
  onChangeTitle,
  onChangeBody,
  onChangeTargetRoute,
  onChangeSendMode,
  onSend,
}: RemotePushTestSectionProps) {
  const { theme } = useTheme();

  const openExpoPushTool = () => {
    void WebBrowser.openBrowserAsync("https://expo.dev/notifications");
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.cardTitleRow}>
        <Ionicons name="paper-plane-outline" size={20} color={theme.primary} />
        <Text style={[styles.cardTitle, { color: theme.text }]}>
          Uji Push Jarak Jauh (Cloud)
        </Text>
      </View>

      <Text style={[styles.cardDescription, { color: theme.secondaryText }]}>
        Kirim permintaan HTTP POST ke Expo Push Server atau melalui Supabase
        Edge Function `send-push`. Saat notifikasi diketuk, aplikasi membaca
        muatan data.screen untuk mengarahkan pengguna otomatis.
      </Text>

      {/* Pemilih jalur pengiriman */}
      <View style={styles.routeChipRow}>
        <Pressable
          onPress={() => onChangeSendMode("expo_api")}
          style={[
            styles.routeChip,
            {
              backgroundColor:
                sendMode === "expo_api"
                  ? theme.selectedBackground
                  : theme.inputBackground,
              borderColor:
                sendMode === "expo_api" ? theme.selectedBorder : theme.border,
            },
          ]}
          accessibilityRole="radio"
          accessibilityState={{ checked: sendMode === "expo_api" }}
        >
          <Text
            style={[
              styles.routeChipText,
              {
                color:
                  sendMode === "expo_api" ? theme.primary : theme.secondaryText,
              },
            ]}
          >
            Expo Push API Langsung
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onChangeSendMode("supabase_edge")}
          style={[
            styles.routeChip,
            {
              backgroundColor:
                sendMode === "supabase_edge"
                  ? theme.selectedBackground
                  : theme.inputBackground,
              borderColor:
                sendMode === "supabase_edge"
                  ? theme.selectedBorder
                  : theme.border,
            },
          ]}
          accessibilityRole="radio"
          accessibilityState={{ checked: sendMode === "supabase_edge" }}
        >
          <Text
            style={[
              styles.routeChipText,
              {
                color:
                  sendMode === "supabase_edge"
                    ? theme.primary
                    : theme.secondaryText,
              },
            ]}
          >
            Supabase Edge Function
          </Text>
        </Pressable>
      </View>

      {/* Input Token */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: theme.secondaryText }]}>
          ExponentPushToken Target
          {sendMode === "supabase_edge" ? " (opsional: otomatis dari DB)" : ""}
        </Text>
        <TextInput
          value={targetToken}
          onChangeText={onChangeTargetToken}
          placeholder="ExponentPushToken[xxxxxxxxxxxxxxxxxxxx]"
          placeholderTextColor={theme.subtleText}
          autoCapitalize="none"
          autoCorrect={false}
          style={[
            styles.textInput,
            {
              backgroundColor: theme.inputBackground,
              borderColor: theme.border,
              color: theme.text,
              fontFamily: "monospace",
              fontSize: 12,
            },
          ]}
        />
      </View>

      {/* Input Judul */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: theme.secondaryText }]}>
          Judul Notifikasi
        </Text>
        <TextInput
          value={title}
          onChangeText={onChangeTitle}
          placeholder="Pengingat Alarm Pagi"
          placeholderTextColor={theme.subtleText}
          style={[
            styles.textInput,
            {
              backgroundColor: theme.inputBackground,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
        />
      </View>

      {/* Input Isi */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: theme.secondaryText }]}>
          Isi Pesan
        </Text>
        <TextInput
          value={body}
          onChangeText={onChangeBody}
          placeholder="Tulis isi pesan push jarak jauh..."
          placeholderTextColor={theme.subtleText}
          multiline
          style={[
            styles.textInput,
            styles.textArea,
            {
              backgroundColor: theme.inputBackground,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
        />
      </View>

      {/* Pilihan Target Screen Payload */}
      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: theme.secondaryText }]}>
          Target Perutean Dalam Aplikasi (data.screen)
        </Text>
        <View style={styles.routeChipRow}>
          {ROUTE_OPTIONS.map((opt) => {
            const selected = targetRoute === opt.route;
            return (
              <Pressable
                key={opt.route}
                onPress={() => onChangeTargetRoute(opt.route)}
                style={[
                  styles.routeChip,
                  {
                    backgroundColor: selected
                      ? theme.selectedBackground
                      : theme.inputBackground,
                    borderColor: selected ? theme.selectedBorder : theme.border,
                  },
                ]}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
              >
                <Text
                  style={[
                    styles.routeChipText,
                    { color: selected ? theme.primary : theme.secondaryText },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Preview Payload JSON */}
      <View
        style={[
          styles.codeBox,
          {
            backgroundColor: theme.inputBackground,
            borderColor: theme.border,
          },
        ]}
      >
        <Text style={[styles.codeLabel, { color: theme.mutedText }]}>
          Preview Payload JSON
        </Text>
        <Text style={[styles.codeValue, { color: theme.text }]}>
          {JSON.stringify(
            {
              title: title.trim(),
              body: body.trim(),
              data: { screen: targetRoute, source: "remote" },
            },
            null,
            2
          )}
        </Text>
      </View>

      <Pressable
        onPress={onSend}
        disabled={isSending}
        style={[
          styles.actionButton,
          {
            backgroundColor: theme.primary,
            borderColor: theme.primary,
            opacity: isSending ? 0.65 : 1,
          },
        ]}
        accessibilityRole="button"
      >
        {isSending ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <Ionicons name="send-outline" size={16} color="#ffffff" />
        )}
        <Text style={[styles.actionButtonText, { color: "#ffffff" }]}>
          {isSending ? "Mengirim Push..." : "Kirim Uji Push Sekarang"}
        </Text>
      </Pressable>

      <Pressable
        onPress={openExpoPushTool}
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
          name="open-outline"
          size={16}
          color={theme.secondaryText}
        />
        <Text
          style={[styles.actionButtonText, { color: theme.secondaryText }]}
        >
          Buka expo.dev/notifications (Web Tool)
        </Text>
      </Pressable>

      {result ? (
        <View
          style={[
            styles.infoBanner,
            {
              backgroundColor: result.ok
                ? "rgba(16, 185, 129, 0.12)"
                : "rgba(239, 68, 68, 0.12)",
              borderColor: result.ok
                ? "rgba(16, 185, 129, 0.35)"
                : "rgba(239, 68, 68, 0.35)",
            },
          ]}
        >
          <Ionicons
            name={result.ok ? "checkmark-circle" : "alert-circle"}
            size={16}
            color={result.ok ? "#10b981" : "#ef4444"}
          />
          <Text
            style={[
              styles.infoBannerText,
              { color: result.ok ? "#059669" : "#ef4444" },
            ]}
          >
            {result.message}
            {result.ticketId ? `\nTicket ID: ${result.ticketId}` : ""}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
