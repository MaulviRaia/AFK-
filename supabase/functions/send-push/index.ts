// Supabase Edge Function: send-push
// Mengirim notifikasi push jarak jauh melalui Expo Push Service (HTTP POST https://exp.host/--/api/v2/push/send)

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface SendPushBody {
  to?: string;
  title?: string;
  body?: string;
  data?: Record<string, unknown>;
  channelId?: string;
}

function isValidExpoPushToken(token: string): boolean {
  return (
    token.startsWith("ExponentPushToken[") ||
    token.startsWith("ExpoPushToken[")
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Header Authorization wajib disertakan." }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseUrl = Deno.env.get("https://iucrweoqzcsupdslugoa.supabase.co") ?? "";
    const supabaseAnonKey = Deno.env.get("sb_publishable_6mWqvb_XXPVtMPa1GiBzow_scPuUgbH") ?? "";
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Sesi pengguna tidak valid." }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const payload = (await req.json()) as SendPushBody;
    const title = (payload.title ?? "").trim();
    const body = (payload.body ?? "").trim();

    if (!title || !body) {
      return new Response(
        JSON.stringify({ error: "Judul dan isi notifikasi wajib diisi." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let targetTokens: string[] = [];
    if (payload.to && payload.to.trim().length > 0) {
      const manualToken = payload.to.trim();
      if (!isValidExpoPushToken(manualToken)) {
        return new Response(
          JSON.stringify({
            error:
              "Format token tidak valid. Gunakan format ExponentPushToken[...].",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      targetTokens = [manualToken];
    } else {
      const { data: rows, error: dbError } = await supabaseClient
        .from("push_tokens")
        .select("expo_push_token")
        .eq("user_id", user.id);

      if (dbError) {
        return new Response(
          JSON.stringify({
            error: `Gagal membaca token dari database: ${dbError.message}`,
          }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      targetTokens = (rows ?? [])
        .map((r) => String(r.expo_push_token))
        .filter(isValidExpoPushToken);
    }

    if (targetTokens.length === 0) {
      return new Response(
        JSON.stringify({ error: "Belum ada ExponentPushToken terdaftar." }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const messages = targetTokens.map((token) => ({
      to: token,
      sound: "default",
      title,
      body,
      channelId: payload.channelId ?? "default",
      data: payload.data ?? {},
    }));

    const expoResponse = await fetch(EXPO_PUSH_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messages.length === 1 ? messages[0] : messages),
    });

    const expoJson = await expoResponse.json();
    return new Response(JSON.stringify(expoJson), {
      status: expoResponse.ok ? 200 : 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan server.";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
