// Halaman Pusat Notifikasi (/notifications)
// Menyatukan seluruh kriteria Modul 6:
// 1. Pemberitahuan Lokal & Terjadwal
// 2. Pendaftaran Token Push (+ simpan Supabase)
// 3. Pengujian Push Jarak Jauh (Expo Push API / Supabase Edge Function)
// 4. Pemantau Siklus Hidup & Perutean Dalam Aplikasi

import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ThemeToggle from "@/components/ThemeToggle";
import LocalNotificationSection from "@/components/notifications/LocalNotificationSection";
import NotificationEventLogCard from "@/components/notifications/NotificationEventLogCard";
import PushTokenSection from "@/components/notifications/PushTokenSection";
import RemotePushTestSection from "@/components/notifications/RemotePushTestSection";
import { useNotificationEvents } from "@/context/NotificationContext";
import { useTheme } from "@/context/ThemeContext";
import { useNotificationCenter } from "@/hooks/useNotificationCenter";
import { notificationStyles as styles } from "@/styles/notificationStyles";

type ActiveTab = "local" | "token" | "remote";

export default function NotificationsScreen() {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<ActiveTab>("local");
  const { eventLogs, lastTappedRoute, clearEventLogs } =
    useNotificationEvents();
  const center = useNotificationCenter();

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const handleUseTokenForTest = (token: string) => {
    center.setTargetTokenInput(token);
    setActiveTab("remote");
  };

  const tabs: {
    key: ActiveTab;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    { key: "local", label: "Lokal", icon: "alarm-outline" },
    { key: "token", label: "Token Push", icon: "key-outline" },
    { key: "remote", label: "Tes Push", icon: "paper-plane-outline" },
  ];

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: theme.headerBackground },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={handleGoBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke daftar alarm"
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Pusat Notifikasi</Text>
            <Text style={styles.headerSubtitle}>
              Lokal, Token Push, &amp; Perutean Dalam Aplikasi
            </Text>
          </View>
        </View>

        <ThemeToggle />
      </View>

      {/* Isi Halaman */}
      <KeyboardAvoidingView
        style={[
          styles.bodyContainer,
          { backgroundColor: theme.background },
        ]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Navigasi Tab */}
        <View style={styles.tabBar}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[
                  styles.tabChip,
                  {
                    backgroundColor: isActive
                      ? theme.selectedBackground
                      : theme.card,
                    borderColor: isActive
                      ? theme.selectedBorder
                      : theme.border,
                  },
                ]}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
              >
                <Ionicons
                  name={tab.icon}
                  size={16}
                  color={isActive ? theme.primary : theme.secondaryText}
                />
                <Text
                  style={[
                    styles.tabChipText,
                    { color: isActive ? theme.primary : theme.secondaryText },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {activeTab === "local" ? (
            <LocalNotificationSection
              scheduledList={center.scheduledList}
              lastScheduledId={center.lastScheduledId}
              dailyHour={center.dailyHour}
              dailyMinute={center.dailyMinute}
              busy={center.localBusy}
              feedbackMessage={center.localFeedback}
              errorMessage={center.localError}
              onChangeDailyHour={center.setDailyHour}
              onChangeDailyMinute={center.setDailyMinute}
              onSendInstant={center.triggerInstantLocal}
              onScheduleFiveSeconds={center.triggerDelayedFiveSeconds}
              onScheduleDaily={center.triggerDailyReminder}
              onCancelById={center.cancelScheduledById}
              onClearAll={center.clearAllReminders}
              onRefreshList={center.refreshScheduledList}
            />
          ) : null}

          {activeTab === "token" ? (
            <PushTokenSection
              pushState={center.pushState}
              isRegistering={center.isRegisteringToken}
              tokenCopied={center.tokenCopied}
              savedTokens={center.savedTokens}
              isSyncingTokens={center.isSyncingTokens}
              supabaseError={center.supabaseTokenError}
              onRegisterToken={center.registerAndSyncToken}
              onCopyToken={center.copyTokenToClipboard}
              onRefreshSavedTokens={center.refreshSavedTokens}
              onDeleteSavedToken={center.removeSavedToken}
              onUseTokenForTest={handleUseTokenForTest}
            />
          ) : null}

          {activeTab === "remote" ? (
            <RemotePushTestSection
              targetToken={center.targetTokenInput}
              title={center.remoteTitle}
              body={center.remoteBody}
              targetRoute={center.remoteTargetRoute}
              sendMode={center.sendMode}
              isSending={center.isSendingRemote}
              result={center.remoteResult}
              onChangeTargetToken={center.setTargetTokenInput}
              onChangeTitle={center.setRemoteTitle}
              onChangeBody={center.setRemoteBody}
              onChangeTargetRoute={center.setRemoteTargetRoute}
              onChangeSendMode={center.setSendMode}
              onSend={center.sendRemotePushTest}
            />
          ) : null}

          {/* Log Siklus Hidup Notifikasi selalu terlihat di bawah agar mudah diverifikasi */}
          <NotificationEventLogCard
            eventLogs={eventLogs}
            lastTappedRoute={lastTappedRoute}
            onClearLogs={clearEventLogs}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
