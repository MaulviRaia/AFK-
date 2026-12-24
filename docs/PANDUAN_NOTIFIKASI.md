# Panduan Struktur & Implementasi Notifikasi (Modul 6)

Dokumen ini memetakan setiap folder dan file baru yang ditambahkan untuk memenuhi 4 kriteria Modul 6 agar mudah dipelajari dan dipresentasikan saat demo.

## 1. Peta Folder & File

```text
src/
├── app/
│   ├── _layout.tsx                      # Root layout: memasang handler foreground & NotificationProvider
│   ├── index.tsx                        # Beranda: ditambah tombol lonceng menuju /notifications
│   └── notifications.tsx                # Halaman Pusat Notifikasi (tab Lokal, Token Push, Tes Push)
│
├── types/
│   └── notification.ts                  # Tipe TypeScript payload, token, terjadwal, dan log event
│
├── context/
│   └── NotificationContext.tsx          # Listener global 3 siklus hidup (Foreground, Background Tap, Cold-Start)
│
├── hooks/
│   ├── useAlarmManager.ts               # Otomatis jadwalkan/batalkan notifikasi lokal saat alarm CRUD/toggle
│   └── useNotificationCenter.ts         # State & aksi UI untuk halaman /notifications
│
├── services/
│   └── notifications/                   # Folder khusus logika inti notifikasi (dipisah per tugas)
│       ├── notificationHandler.ts       # Konfigurasi setNotificationHandler (banner, list, suara foreground)
│       ├── localNotificationService.ts  # Instan, tunda 5 detik, harian (DAILY), batal per ID, hapus semua
│       ├── pushRegistrationService.ts   # 4 langkah: cek Device.isDevice, channel Android, izin, ExponentPushToken
│       ├── pushTokenRepositoryService.ts# Simpan/baca/hapus token ke tabel public.push_tokens Supabase
│       ├── remotePushService.ts         # Kirim HTTP POST ke Expo Push API atau Supabase Edge Function
│       └── notificationRoutingService.ts# routeToMissionScreen (validasi rute deep link & fallback "/")
│
├── components/
│   └── notifications/                   # Komponen UI khusus halaman Pusat Notifikasi
│       ├── LocalNotificationSection.tsx # Tab Lokal & Terjadwal
│       ├── PushTokenSection.tsx         # Tab Pendaftaran Token Push + daftar token Supabase
│       ├── RemotePushTestSection.tsx    # Tab Pengujian Push Jarak Jauh + preview JSON payload
│       └── NotificationEventLogCard.tsx # Monitor riwayat Foreground / Background / Cold-Start
│
└── styles/
    └── notificationStyles.ts            # Stylesheet mengikuti DESIGN.md & ThemeContext

supabase/
├── migrations/
│   └── 20261221_push_tokens.sql         # SQL tabel public.push_tokens + RLS + index + trigger updated_at
└── functions/
    └── send-push/
        └── index.ts                     # Edge Function Supabase untuk kirim push lewat Expo Push API
```

## 2. Pemetaan ke Kriteria Penilaian Modul 6

| Kriteria | Lokasi Utama |
| --- | --- |
| **Pemberitahuan Lokal & Terjadwal** | `localNotificationService.ts`, `LocalNotificationSection.tsx`, `useAlarmManager.ts` |
| **Pendaftaran Token Push** | `pushRegistrationService.ts`, `pushTokenRepositoryService.ts`, `PushTokenSection.tsx` |
| **Pengujian Pemberitahuan Push Jarak Jauh** | `remotePushService.ts`, `RemotePushTestSection.tsx`, `supabase/functions/send-push/index.ts` |
| **Penerima Pemberitahuan & Perutean Dalam Aplikasi** | `NotificationContext.tsx`, `notificationRoutingService.ts`, `_layout.tsx` |

## 3. Catatan Penting Expo SDK 58 (Android)

- **Notifikasi Lokal & Terjadwal** berjalan penuh di **Expo Go** maupun **Development Build**.
- **Remote Push Notification Android** sejak Expo SDK 53+ (proyek ini menggunakan SDK 58) **tidak didukung di Expo Go Android**. Untuk mengambil `ExponentPushToken` asli dan menguji push dari cloud di Android, gunakan:
  1. Konfigurasi proyek Firebase Cloud Messaging (FCM v1):
     - Unduh `google-services.json` dari Firebase Console, simpan di root proyek, lalu tambahkan `"googleServicesFile": "./google-services.json"` pada bagian `android` di `app.json`.
     - Unggah kunci **Service Account (Admin SDK JSON)** ke EAS Credentials (`npx eas-cli@latest credentials`).
  2. Buat Development Build (`npx expo run:android` atau `npx eas-cli@latest build --profile development --platform android`).

## 4. Langkah Setup Supabase

1. Jalankan SQL di `supabase/migrations/20261221_push_tokens.sql` lewat **Supabase Dashboard → SQL Editor** (atau biarkan agen menjalankan via Supabase MCP setelah plugin terhubung).
2. *(Opsional untuk mode Edge Function)* Deploy fungsi:
   ```bash
   supabase functions deploy send-push
   ```
   Jika belum di-deploy, tab **Tes Push** tetap bisa langsung memakai mode **Expo Push API Langsung** atau tombol **Buka expo.dev/notifications**.
