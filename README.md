<<<<<<< HEAD
# Backend PPDB

Backend menggunakan Bun, Hono, Drizzle ORM, PostgreSQL, dan S3.

Instal dependensi:
```sh
bun install
```

Jalankan server:
```sh
bun run dev
```

Perintah `dev` menjalankan migrasi sebelum menyalakan server. Jika migrasi
gagal, server tidak dimulai. Setelah menambahkan schema atau migrasi baru,
hentikan server lama lalu jalankan kembali `bun run dev`.

Untuk error login `relation "sessions" does not exist`, migrasi
`0003_add-sessions-table.sql` membuat tabel sesi beserta foreign key ke `users`
dan indeksnya. Terapkan dengan `bun run db:migrate`, atau mulai ulang melalui
`bun run dev`. Pastikan keduanya memakai `DATABASE_URL` yang sama.

Buka http://localhost:4000.

Konfigurasi `.env`: `DATABASE_URL`, `S3_ACCESS_KEY_ID`, `S3_SECRET`,
`S3_BUCKET`, `S3_ENDPOINT`, dan `S3_REGION`.

## Migrasi database

Setelah `DATABASE_URL` di `.env` mengarah ke database yang benar, jalankan:

```sh
bun run db:check
bun run db:migrate
```

Migrasi `0000` mendukung database kosong dan database lama yang sudah memiliki
tabel `users` serta `ppdb_files`. Tabel dan sequence ID lama dipertahankan;
kolom UUID serta kolom autentikasi ditambahkan tanpa menghapus data.
Migrasi `0001` menyelaraskan kolom `nim`, `age`, dan kredensial nullable
dengan schema aplikasi. Akun lama tidak diberi email atau password buatan.
Nilai `nim` tidak otomatis disalin ke `nisn` karena keduanya berbeda.

Jika tabel `users` masih hanya memiliki `id`, `first_name`, `nim`, dan `age`,
jalankan `bun run db:migrate` untuk menerapkan `0002_repair-legacy-users`.
Migrasi baru ini tetap dijalankan meskipun migrasi sebelumnya sudah tercatat:
menambahkan `public_id`, `email`, `password_hash`, `role`, `created_at`, dan
`updated_at`, serta mengisi UUID dan role `student` untuk akun lama.
Email dan password akun lama tetap `NULL`; data dan ID lama dipertahankan.
Perubahan pada file migrasi yang sudah tercatat tidak dijalankan ulang oleh Drizzle.

Verifikasi pada database yang sama dengan `DATABASE_URL`:

```sql
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'users'
ORDER BY ordinal_position;
```

Pesan `schema "drizzle" already exists, skipping` dan
`relation "__drizzle_migrations" already exists, skipping` adalah NOTICE normal.
Error `relation "users_id_seq" already exists` terjadi ketika migrasi awal
mencoba membuat ulang tabel/sequence lama; migrasi awal sudah disesuaikan
untuk kasus tersebut. Jangan menghapus tabel atau riwayat migrasi untuk mengatasinya.

Untuk perubahan schema berikutnya, gunakan `bun run db:generate --name=nama-perubahan`,
tinjau SQL yang dihasilkan, lalu jalankan `bun run db:migrate`.

## Struktur dan penamaan file

Gunakan huruf kecil dan kebab-case untuk nama file TypeScript. Tambahkan
akhiran sesuai fungsi: `-routes`, `-service`, `-validator`, `-schema`, atau
`-client`. `index.ts` digunakan untuk entry point aplikasi atau ekspor folder.
Nama konfigurasi standar seperti `drizzle.config.ts` dan `tsconfig.json`
mengikuti konvensi tool masing-masing.

```text
src/
  index.ts                         # Entry point HTTP, port 4000
  db/
    index.ts                       # Koneksi database
    schema/
      index.ts                     # Ekspor seluruh schema
      users-schema.ts
      ppdb-files-schema.ts
  lib/
    s3-client.ts
  routes/
    files-routes.ts
  scripts/
    s3-init.ts                     # Validasi env dan inisialisasi client S3
  services/
    files-service.ts
  validators/
    ppdb-validator.ts              # Validasi PPDB/users dan error handler
```

Endpoint: `/`, `/users`, `/users/:id`, `/files`, `/files/:id`, dan
`POST /api/ppdb/:kodeSekolah/daftar?jalur=reguler` (atau `prestasi`).
Pendaftaran saat ini memvalidasi data dan mengembalikan UID; belum menyimpan
pendaftaran ke database.
=======
# Reacteev-Intern-BE
>>>>>>> 79f991a84d35e2fc59d9383b403a6538505a4bc8
