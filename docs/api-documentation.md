# EventPass — REST API Documentation

Base URL: `http://localhost:5000/api`

All responses follow a consistent JSON envelope:

- **Success**: `{ "success": true, "data": ... }`
- **Error**: `{ "success": false, "error": { "message": "...", "code": "...", "details": [...] } }`

---

## 1. Health Check

### `GET /health` (Root)
- **Access**: Public
- **Response `200 OK`**:
```json
{ "success": true, "data": { "status": "ok" } }
```

---

## 2. Authentication

### `POST /api/auth/register`
- **Access**: Public (always assigns role `USER`)
- **Request Body**:
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Password123!"
}
```
- **Response `201 Created`**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "USER",
      "createdAt": "2026-12-12T10:00:00.000Z",
      "updatedAt": "2026-12-12T10:00:00.000Z"
    },
    "token": "<jwt-access-token>"
  }
}
```
- **Errors**: `400 VALIDATION_ERROR`, `409 EMAIL_ALREADY_EXISTS`

### `POST /api/auth/login`
- **Access**: Public
- **Request Body**:
```json
{
  "email": "jane@example.com",
  "password": "Password123!"
}
```
- **Response `200 OK`**: Returns `{ user, token }` (without `password`).
- **Errors**: `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`

---

## 3. User Management

### `GET /api/users/me`
- **Access**: Authenticated (`Authorization: Bearer <token>`)
- **Response `200 OK`**: Returns current user profile (excluding `password`).
- **Errors**: `401 UNAUTHORIZED` / `INVALID_TOKEN`, `404 USER_NOT_FOUND`

### `PATCH /api/users/me`
- **Access**: Authenticated
- **Request Body**: `{ "name": "Jane Updated" }`
- **Response `200 OK`**: Returns updated safe user object (`role` cannot be changed).
- **Errors**: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`

---

## 4. Events & Search

### `GET /api/events`
- **Access**: Public
- **Query Parameters** (all optional):
  - `search`: Case-insensitive text match across `name`, `venue`, `category`, `eventCode`
  - `name`: Case-insensitive substring match
  - `venue`: Case-insensitive substring match
  - `category`: Case-insensitive substring match
  - `startDate`: ISO date string (`eventDate >= startDate`)
  - `endDate`: ISO date string (`eventDate <= endDate`)
  - `minPrice`: Non-negative number (`ticketPrice >= minPrice`)
  - `maxPrice`: Non-negative number (`ticketPrice <= maxPrice`)
  - `includePast`: `"true"` | `"false"` (defaults to `false`, returning only upcoming events sorted ascending by `eventDate`)
- **Response `200 OK`**: `{ "success": true, "data": [Event, ...] }`
- **Errors**: `400 VALIDATION_ERROR` (e.g., `minPrice > maxPrice` or `startDate > endDate`)

### `GET /api/events/:id`
- **Access**: Public
- **Path Param**: `id` (UUID)
- **Response `200 OK`**: `{ "success": true, "data": Event }`
- **Errors**: `400 VALIDATION_ERROR`, `404 EVENT_NOT_FOUND`

### `POST /api/events`
- **Access**: `ADMIN` only
- **Request Body**:
```json
{
  "eventCode": "EVT-2026-001",
  "name": "Incubyte Tech Day",
  "venue": "Bengaluru Convention Center",
  "category": "Technology",
  "description": "Software craftsmanship and TDD summit",
  "eventDate": "2027-05-10T10:00:00.000Z",
  "ticketPrice": 49.99,
  "totalSeats": 150
}
```
- **Response `201 Created`**: Created event with `availableSeats = totalSeats` and uppercase normalized `eventCode`.
- **Errors**: `400` (invalid input / past date), `401`, `403 FORBIDDEN`, `409 DUPLICATE_EVENT_CODE`

### `PUT /api/events/:id`
- **Access**: `ADMIN` only
- **Request Body**: Any subset of event fields (at least one field required). Updating `totalSeats` recalculates `availableSeats` while blocking reductions below already-booked seats.
- **Response `200 OK`**: Updated `Event`.
- **Errors**: `400 INVALID_SEAT_CAPACITY` / `VALIDATION_ERROR`, `401`, `403`, `404`, `409 DUPLICATE_EVENT_CODE`

### `DELETE /api/events/:id`
- **Access**: `ADMIN` only
- **Response `200 OK`**: `{ "success": true, "data": { "message": "Event deleted successfully" } }`
- **Errors**: `401`, `403`, `404`, `409 EVENT_HAS_BOOKINGS`

### `PATCH /api/events/:id/seats`
- **Access**: `ADMIN` only
- **Request Body**: `{ "additionalSeats": 25 }` (positive integer)
- **Response `200 OK`**: Event with both `totalSeats` and `availableSeats` incremented transactionally.
- **Errors**: `400`, `401`, `403`, `404 EVENT_NOT_FOUND`

---

## 5. Ticket Bookings & Cancellation

### `POST /api/events/:id/book`
- **Access**: Authenticated (`USER` or `ADMIN`)
- **Request Body**: `{ "tickets": 2 }` (positive integer)
- **Transactional Behavior**: Acquires `SELECT ... FOR UPDATE` row lock on `Event`, checks event has not started and `availableSeats >= tickets`, decrements `availableSeats`, computes `totalPrice = ticketPrice * tickets` using `Decimal`, and stores `CONFIRMED` booking.
- **Response `201 Created`**: Booking with nested `event`.
- **Errors**: `400 EVENT_STARTED` / `VALIDATION_ERROR`, `401`, `404 EVENT_NOT_FOUND`, `409 INSUFFICIENT_SEATS`

### `GET /api/bookings/my`
- **Access**: Authenticated
- **Response `200 OK`**: List of caller's bookings ordered newest first, including `event`.

### `GET /api/bookings/:id`
- **Access**: Authenticated booking owner only
- **Response `200 OK`**: Booking with `event`.
- **Errors**: `401`, `403 FORBIDDEN`, `404 BOOKING_NOT_FOUND`

### `POST /api/bookings/:id/cancel`
- **Access**: Authenticated booking owner only
- **Transactional Behavior**: Locks `Booking` and `Event` rows (`FOR UPDATE`), verifies ownership, confirms status is not already `CANCELLED` and `eventDate > now`, restores `availableSeats`, and sets `status = 'CANCELLED'` and `cancelledAt`.
- **Response `200 OK`**: Cancelled booking with `event`.
- **Errors**: `400 EVENT_STARTED`, `401`, `403 FORBIDDEN`, `404 BOOKING_NOT_FOUND`, `409 BOOKING_ALREADY_CANCELLED`

---

## 6. Admin Dashboard

### `GET /api/admin/dashboard`
- **Access**: `ADMIN` only
- **Response `200 OK`**:
```json
{
  "success": true,
  "data": {
    "totalEvents": 5,
    "upcomingEvents": 4,
    "totalUsers": 18,
    "totalBookings": 12,
    "confirmedBookings": 10,
    "cancelledBookings": 2,
    "totalTicketsBooked": 26,
    "totalRevenue": "1249.50",
    "recentBookings": []
  }
}
```
- **Errors**: `401`, `403 FORBIDDEN`
