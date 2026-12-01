# Sistem RT 02 (Rukun Damai Sejahtera)

Aplikasi administrasi, keuangan kas RT, iuran, arisan, layanan surat, pengaduan, dan informasi warga berbasis web modular dengan dukungan sinkronisasi Supabase.

## Setup GitHub & Supabase

1. **Siapkan Project Supabase**
   - Buat project di dasbor Supabase dan salin **Project URL** serta **anon / public key** dari *Project Settings -> API*.
   - Jalankan isi berkas `supabase/schema.sql` di *SQL Editor* Supabase.
   - Atur kebijakan *Row Level Security (RLS)* sesuai kebutuhan tahap uji coba atau produksi.

2. **Konfigurasi Koneksi di `js/supabase-client.js`**
   - Isi `url` dan `anonKey` pada `SUPABASE_CONFIG`.
   - Ubah `enabled: true`.

3. **Push ke GitHub & Hosting (Opsional GitHub Pages)**
   ```bash
   git init
   git add .
   git commit -m "Setup Sistem RT 02 dengan integrasi Supabase"
   git branch -M main
   git remote add origin https://github.com/USERNAME-ANDA/sistem-rt-02.git
   git push -u origin main
   ```
   - Untuk GitHub Pages, aktifkan di *Settings -> Pages* (`main` / `/(root)`), lalu tambahkan URL tersebut ke *Authentication -> URL Configuration* di Supabase bila menggunakan Supabase Auth.
