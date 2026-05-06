# 🎬 Cinetique — Cinema Booking App

A full-stack mobile cinema booking application built with **React Native (Expo)** on the frontend and **Node.js / Express / MongoDB** on the backend. Cinetique allows customers to browse movies, view showtimes, book seats, and write reviews — while giving admins complete control over content and operations.

---

## 📸 Tech Stack

| Layer | Technology |
|---|---|
| Mobile Frontend | React Native (Expo) |
| Navigation | React Navigation (Stack + Bottom Tabs) |
| State / Auth | React Context API + AsyncStorage |
| HTTP Client | Axios |
| Backend | Node.js + Express.js |
| Database | MongoDB + Mongoose |
| Authentication | JWT (JSON Web Tokens) |
| File Storage | Cloudinary |
| Image Picking | expo-image-picker, expo-document-picker |
| UI Blur Effects | expo-blur |
| Icons | react-native-vector-icons (Ionicons) |

---

## 🗂️ Project Structure

```
cinetique/
├── backend/
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── bookingController.js
│   │   ├── cinemaHallController.js
│   │   ├── movieController.js
│   │   ├── reviewController.js
│   │   ├── showtimeController.js
│   │   └── ticketController.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── Booking.js
│   │   ├── CinemaHall.js
│   │   ├── Movie.js
│   │   ├── Review.js
│   │   ├── Showtime.js
│   │   ├── Ticket.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── cinemaHallRoutes.js
│   │   ├── movieRoutes.js
│   │   ├── reviewRoutes.js
│   │   ├── showtimeRoutes.js
│   │   └── ticketRoutes.js
│   └── utils/
│       └── cloudinaryUpload.js
│
└── frontend/
    ├── context/
    │   └── AuthContext.js
    ├── navigation/
    │   └── AuthNavigator.js
    ├── screens/
    │   ├── Admin/
    │   │   ├── AdminDashboard.js
    │   │   ├── AdminBookingsScreen.js
    │   │   ├── AddMovieScreen.js
    │   │   ├── EditMovieScreen.js
    │   │   ├── AddCinemaHallScreen.js
    │   │   ├── AddShowtimeScreen.js
    │   │   └── AdminTicketsScreen.js
    │   └── Customer/
    │       ├── CustomerDashboard.js
    │       ├── CustomerShowtimesScreen.js
    │       ├── MovieDetailScreen.js
    │       ├── CinemaHallDetailScreen.js
    │       ├── SeatSelectionScreen.js
    │       ├── MyBookingsScreen.js
    │       ├── ReviewsScreen.js
    │       ├── ReviewDetailScreen.js
    │       ├── MyReviewsScreen.js
    │       ├── RaiseTicketScreen.js
    │       └── LoginScreen.js
    └── components/
        ├── PromoCarousel.js
        ├── ReviewCard.js
        ├── RatingDistribution.js
        └── ReviewSkeleton.js
```

---

## ✨ Features

### 🧑‍💼 Admin Panel
- **Movie Management** — Add, edit, and delete movies with poster images, genres, trailers, and status (`Now Showing`, `Coming Soon`, `Ended`)
- **Cinema Hall Management** — Create halls with cover photo, gallery images, seating rows/columns, facilities, and active/inactive status
- **Showtime Scheduling** — Schedule showtimes with conflict detection, ticket pricing, and optional promotional posters with configurable display durations
- **Booking Verification** — View all customer bookings, inspect payment slips, confirm or cancel reservations with optional notes
- **Support Tickets** — View and manage customer support tickets, update statuses, and reply to users

### 🎟️ Customer Experience
- **Browse Movies** — Search and filter movies by title or genre
- **Movie Detail** — View synopsis, director, release date, trailer link, and booking CTA
- **Cinema Hall Detail** — View hall info, facilities, seating layout, gallery, and average ratings
- **Seat Selection** — Interactive seat grid with live availability (available / pending / booked states)
- **Booking & Payment** — Upload a payment slip image to confirm a booking; online payments coming soon
- **My Bookings** — Track booking history and statuses
- **Reviews** — Read and write reviews for cinema halls with star ratings, aspect scoring, and helpful votes
- **My Reviews** — View, edit, and delete personal reviews; see admin replies
- **Support Tickets** — Raise tickets with category, priority, and optional attachments

### 🔐 Authentication
- JWT-based login and registration
- Role-based navigation: Admin Stack vs. Customer Tab Navigator
- Auto-logout on token expiry via Axios interceptor
- Persistent sessions with AsyncStorage

---

## 🚀 Getting Started

### Prerequisites
- Node.js >= 18
- MongoDB (local or Atlas)
- Cloudinary account
- Expo CLI (`npm install -g expo-cli`)

---

### Backend Setup

```bash
# 1. Navigate to the backend folder
cd backend

# 2. Install dependencies
npm install

# 3. Create a .env file
touch .env
```

Populate `.env` with:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

```bash
# 4. Seed the admin
node seedAdmin.js

# 5. Start the server
npm server.js
```

The backend will run at `http://localhost:5000`.

---

### Frontend Setup

```bash
# 1. Navigate to the frontend folder
cd frontend

# 2. Install dependencies
npm install

# 3. Configure the API base URL
# Edit constants/config.js:
```

```js
// constants/config.js
export const API_URL = 'http://your-backend-url';
```

```bash
# 4. Start the Expo development server
npx expo start
```

Scan the QR code with the **Expo Go** app, or run on an emulator.

---

## 🔌 API Reference

### Auth
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Login and receive JWT |

### Movies
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/movies` | Public | Get all movies (supports `?search=` and `?genres=`) |
| POST | `/api/movies` | Admin | Add a new movie |
| PUT | `/api/movies/:id` | Admin | Update a movie |
| DELETE | `/api/movies/:id` | Admin | Delete a movie |

### Cinema Halls
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/cinemahalls` | Public | Get all cinema halls |
| POST | `/api/cinemahalls` | Admin | Add a cinema hall |
| PUT | `/api/cinemahalls/:id` | Admin | Update a cinema hall |
| DELETE | `/api/cinemahalls/:id` | Admin | Delete a cinema hall |

### Showtimes
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/showtimes` | Public | Get all scheduled showtimes |
| GET | `/api/showtimes/active` | Public | Get currently active showtimes |
| GET | `/api/showtimes/promo` | Public | Get active promotional posters |
| POST | `/api/showtimes` | Admin | Create a showtime |
| PUT | `/api/showtimes/:id` | Admin | Update a showtime |
| DELETE | `/api/showtimes/:id` | Admin | Delete a showtime |

### Bookings
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/bookings/seats/:showtimeId` | User | Get seat availability for a showtime |
| POST | `/api/bookings` | User | Create a booking (with optional slip upload) |
| GET | `/api/bookings/my` | User | Get current user's bookings |
| GET | `/api/bookings/all` | Admin | Get all bookings |
| PUT | `/api/bookings/:id/status` | Admin | Confirm or cancel a booking |
| DELETE | `/api/bookings/:id` | User/Admin | Cancel a booking |

### Reviews
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/reviews/cinema/:cinemaId` | Public | Get reviews for a cinema hall |
| GET | `/api/reviews/my-reviews` | User | Get current user's reviews |
| GET | `/api/reviews/admin/all` | Admin | Get all reviews |
| POST | `/api/reviews` | User | Create a review |
| PUT | `/api/reviews/:id` | User | Update own review |
| DELETE | `/api/reviews/:id` | User/Admin | Delete a review |
| POST | `/api/reviews/:id/helpful` | User | Toggle helpful vote |
| POST | `/api/reviews/:id/reply` | Admin | Add admin reply |
| DELETE | `/api/reviews/:id/reply` | Admin | Delete admin reply |
| PATCH | `/api/reviews/:id/status` | Admin | Update review status |

### Tickets
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/tickets` | User | Raise a support ticket |
| GET | `/api/tickets/mine` | User | Get own tickets |
| GET | `/api/tickets` | Admin | Get all tickets |
| GET | `/api/tickets/:id` | User/Admin | Get ticket by ID |
| PUT | `/api/tickets/:id` | Admin | Update ticket status/priority |
| DELETE | `/api/tickets/:id` | User/Admin | Delete a ticket |
| POST | `/api/tickets/:id/reply` | User/Admin | Add a reply to a ticket |

---

## 🗄️ Data Models

### User
```
name, email (unique), password (hashed), role (user | admin)
```

### Movie
```
title, genres[], description, releaseDate, duration, language,
rating, posterImage, posterPublicId, trailerUrl,
status (Now Showing | Coming Soon | Ended), director
```

### CinemaHall
```
name, location, rows, columns, totalSeats,
coverImage, coverPublicId, galleryImages[], galleryPublicIds[],
facilities[], isActive, averageRating, totalReviews, ratingDistribution
```

### Showtime
```
movie (ref), hall (ref), startTime, endTime, ticketPrice,
status (Scheduled | Cancelled),
promoPoster, promoPublicId, promoExpiresAt, isPromoActive
```

### Booking
```
user (ref), showtime (ref), seats[{row, number, seatId}],
totalAmount, status (pending_verification | confirmed | cancelled),
paymentMethod (online | slip), slipImage, slipPublicId,
verifiedBy (ref), verifiedAt, verificationNote
```

### Review
```
user (ref), cinema (ref), rating (1–5), title, comment,
images[{url, publicId}], aspects{cleanliness, soundQuality,
seatComfort, staffService, valueForMoney},
visitDate, helpful[], helpfulCount, reply{text, repliedAt, repliedBy},
status (pending | approved | rejected), isVerified, isEdited
```

### Ticket
```
title, description, category (Bug | Complaint | General Inquiry),
priority (Low | Medium | High), status (Open | In Progress | Resolved | Closed),
user (ref), replies[{text, repliedBy, repliedAt}],
attachmentUrl, attachmentPublicId
```

---

## 🔒 Authentication & Authorization

All protected routes require the `x-auth-token` header containing a valid JWT.

| Middleware | Role Required |
|---|---|
| `auth` | Any logged-in user |
| `isAdmin` | Admin only |
| `isUser` | User or Admin |

Tokens expire after **7 days**. The frontend automatically logs out users when a `401` response is received.

---

## ☁️ Cloudinary Integration

All media uploads (movie posters, cinema hall images, payment slips, promo posters, review images) are handled via Cloudinary using in-memory `multer` storage and streamed directly to the cloud. Files are organized into folders:

| Type | Folder |
|---|---|
| Movie posters | `uploads/movies` |
| Cinema hall images | `uploads/halls` |
| Showtime promos | `uploads/promo` |
| Payment slips | `uploads/slips` |
| Review images | `uploads/reviews` |

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'Add your feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.
