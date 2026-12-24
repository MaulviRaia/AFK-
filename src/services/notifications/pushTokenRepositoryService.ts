// Layanan penyimpanan dan pembacaan ExponentPushToken pada tabel public.push_tokens di Supabase

import { supabase } from "@/services/supabaseClient";
import type {
  NotificationPlatform,
  StoredPushToken,
} from "@/types/notification";

interface PushTokenDbRow {
  id: string;
  user_id: string;
  expo_push_token: string;
  platform: string;
  device_name: string;
  updated_at: string;
}

function normalizePlatform(value: string): NotificationPlatform {
  if (value === "ios" || value === "android" || value === "web") {
    return value;
  }
  return "unknown";
}

function mapRowToStoredPushToken(row: PushTokenDbRow): StoredPushToken {
  return {
    id: row.id,
    userId: row.user_id,
    expoPushToken: row.expo_push_token,
    platform: normalizePlatform(row.platform),
    deviceName: row.device_name,
    updatedAt: row.updated_at,
  };
}

// Mengambil daftar seluruh token push milik pengguna yang sedang login
export async function fetchUserPushTokensAsync(
  userId: string
): Promise<StoredPushToken[]> {
  const { data, error } = await supabase
    .from("push_tokens")
    .select("id, user_id, expo_push_token, platform, device_name, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(20);

  if (error) {
    throw new Error(
      `Gagal memuat token push dari Supabase: ${error.message}`
    );
  }

  return ((data ?? []) as PushTokenDbRow[]).map(mapRowToStoredPushToken);
}

// Menyimpan atau memperbarui ExponentPushToken perangkat ke tabel public.push_tokens
export async function upsertPushTokenInDbAsync(
  userId: string,
  expoPushToken: string,
  platform: NotificationPlatform,
  deviceName: string
): Promise<StoredPushToken> {
  const { data, error } = await supabase
    .from("push_tokens")
    .upsert(
      {
        user_id: userId,
        expo_push_token: expoPushToken.trim(),
        platform,
        device_name: deviceName.trim() || "Perangkat Mobile",
      },
      { onConflict: "expo_push_token" }
    )
    .select("id, user_id, expo_push_token, platform, device_name, updated_at")
    .single();

  if (error || !data) {
    throw new Error(
      `Gagal menyimpan token push ke Supabase: ${error?.message ?? "Respons kosong"}. Pastikan migrasi supabase/migrations/20261221_push_tokens.sql sudah dijalankan.`
    );
  }

  return mapRowToStoredPushToken(data as PushTokenDbRow);
}

// Menghapus satu token push milik pengguna dari tabel public.push_tokens
export async function deletePushTokenFromDbAsync(
  userId: string,
  expoPushToken: string
): Promise<void> {
  const { error } = await supabase
    .from("push_tokens")
    .delete()
    .eq("user_id", userId)
    .eq("expo_push_token", expoPushToken);

  if (error) {
    throw new Error(
      `Gagal menghapus token push dari Supabase: ${error.message}`
    );
  }
}
