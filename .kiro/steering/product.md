---
inclusion: always
---

# Product Vision: KIRO POS

## Apa itu KIRO POS?
KIRO POS adalah aplikasi kasir modern berbasis web yang menggabungkan antarmuka kasir konvensional dengan sistem **Chat-to-POS** — kasir dapat memberi perintah lewat chat (teks bebas), dan sistem mengeksekusinya sebagai aksi kasir nyata.

Aksi-aksi sensitif (void transaksi, diskon besar, tutup shift) memerlukan konfirmasi eksplisit melalui **action card** di UI, bukan perintah chat langsung.

## Dua Mode Bisnis (Preset)
Satu core engine mendukung dua preset yang dapat diaktifkan kapan saja:

### 🍵 F&B / Kafe (`fnb`)
- Mendukung dine-in dan takeaway
- Manajemen meja (table management) dengan open bill
- Item bisa dimodifikasi (catatan, varian, ukuran)
- Flow: pilih meja → isi order → kirim ke dapur → bayar

### 🛍️ Retail / Toko (`retail`)
- Scan barcode cepat sebagai input utama
- Tampilan produk dalam grid atau list
- Tidak ada meja/open bill — setiap transaksi berdiri sendiri
- Flow: scan/pilih produk → keranjang → bayar

## Chat-to-POS
- Kasir mengetik perintah natural di panel chat (contoh: "tambah es kopi susu 2", "diskon 10%", "tutup meja 3")
- Sistem menerjemahkan ke aksi dan menampilkan **action card** untuk konfirmasi jika aksi sensitif
- Riwayat perintah tersimpan dalam sesi shift aktif

## Target UX
- **Langsung pakai tanpa login ribet** — cukup pilih preset bisnis saat pertama buka
- **Responsif** — nyaman di desktop kasir (1280px+), tablet (768px–1024px), dan smartphone (< 768px)
- **Tema** — mendukung Light, OLED Dark, dan Kiroween; default ke OLED Dark
- **Performa** — target first interaction < 1 detik, tidak ada loading spinner di aksi kasir biasa

## Arsitektur UI Utama
```
AppShell
├── Sidebar (navigasi + preset switcher + tema switcher)
└── MainContent
    ├── /pos     → Tampilan kasir (ProductGrid + CartPanel)
    ├── /chat    → Chat Copilot (ChatWindow)
    ├── /shift   → Shift & Laporan
    └── /settings → Pengaturan
```
