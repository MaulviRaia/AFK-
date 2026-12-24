// Layanan pengiriman push notification jarak jauh ke Expo Push Service atau Supabase Edge Function

import { supabase } from "@/services/supabaseClient";
import type {
  RemotePushPayloadInput,
  RemotePushSendResult,
} from "@/types/notification";

const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";

interface ExpoTicketResponse {
  data?: {
    id?: string;
    status?: "ok" | "error";
    message?: string;
    details?: { error?: string };
  };
  errors?: { message?: string }[];
}

// Kirim langsung permintaan HTTP POST ke Endpoint Resmi Expo Push API (untuk pengujian Modul 6 bagian 3.5)
export async function sendRemotePushViaExpoApiAsync(
  payload: RemotePushPayloadInput
): Promise<RemotePushSendResult> {
  const token = payload.to.trim();
  if (!token) {
    return {
      ok: false,
      message: "ExponentPushToken target belum diisi.",
    };
  }

  if (!token.startsWith("ExponentPushToken[") && !token.startsWith("ExpoPushToken[")) {
    return {
      ok: false,
      message:
        "Format token tidak valid. Gunakan format ExponentPushToken[xxxxxx].",
    };
  }

  const response = await fetch(EXPO_PUSH_ENDPOINT, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "gzip, deflate",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      to: token,
      sound: payload.sound ?? "default",
      title: payload.title.trim(),
      body: payload.body.trim(),
      channelId: payload.channelId ?? "default",
      data: payload.data ?? {},
    }),
  });

  const result = (await response.json()) as ExpoTicketResponse;

  if (!response.ok) {
    const errorMsg =
      result.errors?.[0]?.message ??
      `HTTP ${response.status} dari Expo Push Service.`;
    return { ok: false, status: "error", message: errorMsg };
  }

  const ticket = result.data;
  if (ticket?.status === "error") {
    return {
      ok: false,
      status: "error",
      ticketId: ticket.id,
      message:
        ticket.message ??
        ticket.details?.error ??
        "Expo Push Service menolak pengiriman notifikasi.",
    };
  }

  return {
    ok: true,
    status: ticket?.status ?? "ok",
    ticketId: ticket?.id,
    message: "Notifikasi push berhasil dikirim ke antrean Expo Push Server.",
  };
}

// Kirim melalui Supabase Edge Function `send-push` (lebih aman untuk skenario produksi)
export async function sendRemotePushViaSupabaseEdgeAsync(
  payload: Omit<RemotePushPayloadInput, "to"> & { to?: string }
): Promise<RemotePushSendResult> {
  const { data, error } = await supabase.functions.invoke<ExpoTicketResponse>(
    "send-push",
    {
      body: {
        to: payload.to?.trim() || undefined,
        title: payload.title.trim(),
        body: payload.body.trim(),
        channelId: payload.channelId ?? "default",
        data: payload.data ?? {},
      },
    }
  );

  if (error) {
    return {
      ok: false,
      status: "error",
      message: `Gagal memanggil Edge Function send-push: ${error.message}. Pastikan fungsi sudah di-deploy di Supabase.`,
    };
  }

  const ticket = data?.data;
  if (ticket?.status === "error") {
    return {
      ok: false,
      status: "error",
      ticketId: ticket.id,
      message: ticket.message ?? "Edge Function gagal meneruskan push.",
    };
  }

  return {
    ok: true,
    status: ticket?.status ?? "ok",
    ticketId: ticket?.id,
    message: "Notifikasi berhasil dikirim lewat Supabase Edge Function.",
  };
}
