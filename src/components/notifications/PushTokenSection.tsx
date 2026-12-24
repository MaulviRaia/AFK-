// Bagian UI: Pendaftaran Token Push, Salin ke Clipboard, dan Sinkronisasi ke Supabase

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useTheme } from "@/context/ThemeContext";
import { notificationStyles as styles } from "@/styles/notificationStyles";
import type {
  PushRegistrationState,
  StoredPushToken,
} from "@/types/notification";

interface PushTokenSectionProps {
  pushState: PushRegistrationState;
  isRegistering: boolean;
  tokenCopied: boolean;
  savedTokens: StoredPushToken[];
  isSyncingTokens: boolean;
  supabaseError: string | null;
  onRegisterToken: () => void;
  onCopyToken: (token?: string) => void;
  onRefreshSavedTokens: () => void;
  onDeleteSavedToken: (token: string) => void;
  onUseTokenForTest: (token: string) => void;
}

export default function PushTokenSection({
  pushState,
  isRegistering,
  tokenCopied,
  savedTokens,
  isSyncingTokens,
  supabaseError,
  onRegisterToken,
  onCopyToken,
  onRefreshSavedTokens,
  onDeleteSavedToken,
  onUseTokenForTest,
}: PushTokenSectionProps) {
  const { theme } = useTheme();

  const isGranted = pushState.permissionStatus === "granted";

  return (
    <>
      {/* Status Perangkat, Izin & Saluran Android */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="key-outline" size={20} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Pendaftaran ExponentPushToken
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isGranted
                  ? "rgba(16, 185, 129, 0.16)"
                  : "rgba(245, 158, 11, 0.18)",
              },
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                { color: isGranted ? "#059669" : "#d97706" },
              ]}
            >
              {pushState.permissionStatus.toUpperCase()}
            </Text>
          </View>
        </View>

        <View>
          <View style={[styles.metaRow, { borderBottomColor: theme.border }]}>
            <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>
              Perangkat Fisik (Device.isDevice)
            </Text>
            <Text
              style={[
                styles.metaValue,
                { color: pushState.isPhysicalDevice ? "#10b981" : "#ef4444" },
              ]}
            >
              {pushState.isPhysicalDevice ? "Ya (Valid)" : "Emulator"}
            </Text>
          </View>

          <View style={[styles.metaRow, { borderBottomColor: theme.border }]}>
            <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>
              Izin Notifikasi OS
            </Text>
            <Text style={[styles.metaValue, { color: theme.text }]}>
              {pushState.permissionStatus}
            </Text>
          </View>

          <View style={[styles.metaRow, { borderBottomColor: theme.border }]}>
            <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>
              Saluran Android (Android 8.0+)
            </Text>
            <Text
              style={[
                styles.metaValue,
                { color: pushState.channelConfigured ? "#10b981" : theme.mutedText },
              ]}
            >
              {pushState.channelConfigured ? "Siap (MAX)" : "Belum diatur"}
            </Text>
          </View>

          <View style={[styles.metaRow, { borderBottomColor: "transparent" }]}>
            <Text style={[styles.metaLabel, { color: theme.secondaryText }]}>
              EAS Project ID
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.metaValue,
                { color: theme.text, maxWidth: "56%", fontFamily: "monospace", fontSize: 11 },
              ]}
            >
              {pushState.projectId ?? "Belum ada"}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onRegisterToken}
          disabled={isRegistering}
          style={[
            styles.actionButton,
            {
              backgroundColor: theme.primary,
              borderColor: theme.primary,
              opacity: isRegistering ? 0.65 : 1,
            },
          ]}
          accessibilityRole="button"
        >
          {isRegistering ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Ionicons name="shield-checkmark-outline" size={18} color="#ffffff" />
          )}
          <Text style={[styles.actionButtonText, { color: "#ffffff" }]}>
            {isRegistering
              ? "Mendaftarkan Perangkat..."
              : "Minta Izin & Ambil Token Push"}
          </Text>
        </Pressable>

        {/* Tampilan token hasil registrasi */}
        {pushState.expoPushToken ? (
          <View
            style={[
              styles.codeBox,
              {
                backgroundColor: theme.inputBackground,
                borderColor: theme.selectedBorder,
              },
            ]}
          >
            <Text style={[styles.codeLabel, { color: theme.primary }]}>
              ExponentPushToken Aktif
            </Text>
            <Text
              selectable
              style={[styles.codeValue, { color: theme.text }]}
            >
              {pushState.expoPushToken}
            </Text>

            <View style={[styles.buttonRow, { marginTop: 6 }]}>
              <Pressable
                onPress={() => onCopyToken()}
                style={[
                  styles.actionButton,
                  styles.actionButtonFlex,
                  {
                    backgroundColor: theme.selectedBackground,
                    borderColor: theme.selectedBorder,
                  },
                ]}
                accessibilityRole="button"
              >
                <Ionicons
                  name={tokenCopied ? "checkmark" : "copy-outline"}
                  size={16}
                  color={theme.primary}
                />
                <Text
                  style={[styles.actionButtonText, { color: theme.primary }]}
                >
                  {tokenCopied ? "Tersalin!" : "Salin Token"}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {pushState.infoMessage ? (
          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: "rgba(59, 130, 246, 0.1)",
                borderColor: "rgba(59, 130, 246, 0.3)",
              },
            ]}
          >
            <Ionicons
              name="information-circle-outline"
              size={16}
              color="#2563eb"
            />
            <Text style={[styles.infoBannerText, { color: "#2563eb" }]}>
              {pushState.infoMessage}
            </Text>
          </View>
        ) : null}

        {pushState.errorMessage ? (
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
              {pushState.errorMessage}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Daftar Token Tersimpan di Supabase (public.push_tokens) */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="cloud-done-outline" size={20} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              Token Tersimpan di Supabase ({savedTokens.length})
            </Text>
          </View>
          <Pressable
            onPress={onRefreshSavedTokens}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Muat ulang daftar token Supabase"
          >
            {isSyncingTokens ? (
              <ActivityIndicator size="small" color={theme.primary} />
            ) : (
              <Ionicons name="refresh" size={18} color={theme.secondaryText} />
            )}
          </Pressable>
        </View>

        {supabaseError ? (
          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: "rgba(245, 158, 11, 0.14)",
                borderColor: "rgba(245, 158, 11, 0.35)",
              },
            ]}
          >
            <Ionicons name="warning-outline" size={16} color="#d97706" />
            <Text style={[styles.infoBannerText, { color: "#b45309" }]}>
              {supabaseError}
            </Text>
          </View>
        ) : null}

        {savedTokens.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.mutedText }]}>
            Belum ada token push yang tersimpan pada akun ini.
          </Text>
        ) : (
          savedTokens.map((item) => (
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
                  {item.deviceName} ({item.platform})
                </Text>
                <Pressable
                  onPress={() => onDeleteSavedToken(item.expoPushToken)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Hapus token push"
                >
                  <Ionicons name="trash-outline" size={18} color="#ef4444" />
                </Pressable>
              </View>
              <Text
                selectable
                numberOfLines={1}
                ellipsizeMode="middle"
                style={[styles.listItemId, { color: theme.secondaryText }]}
              >
                {item.expoPushToken}
              </Text>
              <View style={[styles.buttonRow, { marginTop: 6 }]}>
                <Pressable
                  onPress={() => onCopyToken(item.expoPushToken)}
                  style={[
                    styles.routeChip,
                    {
                      backgroundColor: theme.card,
                      borderColor: theme.border,
                    },
                  ]}
                >
                  <Text style={[styles.routeChipText, { color: theme.text }]}>
                    Salin
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => onUseTokenForTest(item.expoPushToken)}
                  style={[
                    styles.routeChip,
                    {
                      backgroundColor: theme.selectedBackground,
                      borderColor: theme.selectedBorder,
                    },
                  ]}
                >
                  <Text
                    style={[styles.routeChipText, { color: theme.primary }]}
                  >
                    Pakai untuk Tes Push
                  </Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </View>
    </>
  );
}
