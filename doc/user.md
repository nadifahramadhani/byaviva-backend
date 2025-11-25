# User API Documentation (Revised Standard Version)

Dokumen ini menjelaskan seluruh endpoint terkait user pada backend Byaviva. Semua spesifikasi mengikuti praktik terbaik dari REST API, keamanan, dan konsistensi data.

---

# 1. Model User (Prisma)

```
model User {
  id         Int      @id @default(autoincrement())
  name       String
  email      String   @unique
  phone      String?
  role       String   @default("user")
  password   String?
  provider   String   @default("local") // "local" | "google"
  providerId String?
  createdAt  DateTime @default(now()) @map("created_at")

  bookings Booking[]
  layanan  Layanan[] @relation("UserLayanan")
}
```

Catatan penting:

* `password` boleh null untuk user Google.
* `provider` ditentukan backend, bukan client.
* `role` default adalah "user" dan tidak boleh diubah oleh client.
* `providerId` hanya untuk OAuth.

---

# 2. Authentication dan User Flow

## 2.1 Register (Local User)

**POST** `/api/auth/register`

### Request Body

```
{
  "name": "Nadifah",
  "email": "nadifah@example.com",
  "password": "rahasia123",
  "phone": "08111234567"
}
```

### Response

```
{
  "data": {
    "id": 1,
    "name": "Nadifah",
    "email": "nadifah@example.com",
    "phone": "08111234567",
    "role": "user",
    "provider": "local"
  }
}
```

### Catatan

* Password **tidak boleh** dikembalikan dalam response.
* Field `role` dan `provider` **ditentukan backend**, bukan dari client.

---

## 2.2 Login (Local User)

**POST** `/api/auth/login`

### Request Body

```
{
  "email": "nadifah@example.com",
  "password": "rahasia123"
}
```

### Response

```
{
  "data": {
    "id": 1,
    "name": "Nadifah",
    "email": "nadifah@example.com",
    "role": "user",
    "token": "jwt_token"
  }
}
```

---

## 2.3 Login / Register via Google OAuth

**POST** `/api/auth/google`

### Request Body

```
{
  "token": "id_token_google"
}
```

### Response

```
{
  "data": {
    "id": 2,
    "name": "Zikry Kurniawan",
    "email": "zikry@gmail.com",
    "role": "user",
    "provider": "google",
    "token": "jwt_token"
  }
}
```

### Catatan

* Tidak ada password di Google auth.
* Backend otomatis membuat user jika belum ada.

---

# 3. User Profile (Current User)

Semua endpoint berikut membutuhkan JWT.

## 3.1 Get Current User

**GET** `/api/users/current`

### Response

```
{
  "data": {
    "id": 1,
    "name": "Nadifah",
    "email": "nadifah@example.com",
    "phone": "08111234567",
    "role": "user",
    "provider": "local"
  }
}
```

---

## 3.2 Update Current User

**PATCH** `/api/users/current`

### Request Body

Field yang boleh diperbarui:

* `name`
* `phone`
* `password` (opsional; hanya untuk local user)

### Request Example

```
{
  "name": "Nadifah Ramadhani",
  "phone": "08122334455",
  "password": "baruRahasia123"
}
```

### Response

```
{
  "data": {
    "id": 1,
    "name": "Nadifah Ramadhani",
    "email": "nadifah@example.com",
    "phone": "08122334455"
  }
}
```

### Catatan

* User Google tidak bisa update password.
* Tidak boleh update email, role, provider.

---

# 4. Logout

**POST** `/api/auth/logout`

### Response

```
{
  "message": "Logged out successfully"
}
```

---

# 5. Validation Rules

* Email harus unik.
* Password minimal 6 karakter.
* Role tidak boleh dikirim atau diubah oleh client.
* Provider tidak boleh dikirim oleh client.
* Semua response tidak boleh mengandung `password`.

---

# 6. Error Response (Standar)

Semua error harus mengikuti format:

```
{
  "error": true,
  "message": "Deskripsi error",
  "status": 400
}
```

Contoh:

```
{
  "error": true,
  "message": "Email already exists",
  "status": 409
}
```

---

# 7. Summary

Dokumen ini merupakan versi final yang mengikuti praktik terbaik:

* Aman (tidak leak password)
* Konsisten
* Tidak izinkan manipulasi role/provider
* Endpoint jelas dan tidak membingungkan
* Sesuai Flow Local + Google OAuth

Silakan lanjutkan development sesuai dokumen ini.
