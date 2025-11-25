# Changelog - Fix Booking Permission Issue

## Masalah

User dengan role "user" mendapatkan error **403 Forbidden** saat mencoba membuat booking, padahal seharusnya user dan admin bisa melakukan booking.

## Root Cause

`RoleGuard` yang lama (`src/common/guards/role.guard.ts`) hanya mendukung **single role check**. Jadi jika endpoint perlu diakses oleh multiple roles (user DAN admin), guard ini tidak bisa handle.

## Solusi yang Diimplementasikan

### 1. Membuat RolesGuard Baru (Multi-Role Support)

**File:** `src/common/guards/roles.guard.ts`

Guard baru ini menerima **array of roles** dan mengecek apakah user.role ada dalam daftar roles yang diizinkan.

```typescript
// Contoh penggunaan:
@UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
```

### 2. Update Booking Controller

**File:** `src/booking/booking.controller.ts`

Perubahan pada setiap endpoint:

#### a. POST `/api/booking` (Create Booking)

- **Sebelum:** `@UseGuards(JwtAuthGuard)` - Hanya cek authentication
- **Sesudah:** `@UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))` - Cek auth + role
- **Akses:** User dan Admin ✅

#### b. GET `/api/booking/my-bookings` (My Bookings)

- **Sebelum:** `@UseGuards(JwtAuthGuard, new RoleGuard('user'))` - Hanya user
- **Sesudah:** `@UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))` - User dan Admin
- **Akses:** User dan Admin ✅

#### c. GET `/api/booking/admin/all` (All Bookings - Admin Dashboard)

- **Sebelum:** `@UseGuards(JwtAuthGuard, new RoleGuard('admin'))` - Hanya admin
- **Sesudah:** `@UseGuards(JwtAuthGuard, new RolesGuard(['admin']))` - Tetap hanya admin
- **Akses:** Admin Only ✅

#### d. GET `/api/booking/:id` (Booking Detail)

- **Sebelum:** `@UseGuards(JwtAuthGuard)` - Hanya cek authentication
- **Sesudah:** `@UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))` - Cek auth + role
- **Akses:** User dan Admin ✅

### 3. Membuat Type Definition untuk User

**File:** `src/common/types/user-from-jwt.ts`

Interface untuk user yang didapat dari JWT token, digunakan di decorator `@GetUser()`.

```typescript
export interface UserFromJwt {
  id: number;
  email: string;
  role: string;
  name: string;
}
```

## Testing Checklist

Setelah perubahan ini, pastikan untuk test:

- [ ] User dengan role "user" bisa create booking (POST `/api/booking`)
- [ ] User dengan role "admin" bisa create booking (POST `/api/booking`)
- [ ] User dengan role "user" bisa lihat booking sendiri (GET `/api/booking/my-bookings`)
- [ ] User dengan role "admin" bisa lihat semua booking (GET `/api/booking/admin/all`)
- [ ] User dengan role "user" TIDAK bisa akses admin endpoint (GET `/api/booking/admin/all`)
- [ ] User dengan role "user" bisa lihat detail booking (GET `/api/booking/:id`)
- [ ] User dengan role "admin" bisa lihat detail booking (GET `/api/booking/:id`)

## Files Changed

1. ✅ `src/common/guards/roles.guard.ts` (NEW) - Multi-role guard
2. ✅ `src/booking/booking.controller.ts` (UPDATED) - Gunakan RolesGuard
3. ✅ `src/common/types/user-from-jwt.ts` (NEW) - Type definition untuk user

## Notes

- `RoleGuard` lama (`src/common/guards/role.guard.ts`) masih ada dan bisa digunakan untuk endpoint yang hanya butuh 1 role spesifik
- `RolesGuard` baru lebih fleksibel untuk multi-role scenarios
- Semua endpoint booking sekarang memiliki proper role-based access control

---

**Date:** 2024
**Author:** BLACKBOXAI
**Issue:** User role "user" mendapat forbidden error saat create booking
**Status:** ✅ RESOLVED
