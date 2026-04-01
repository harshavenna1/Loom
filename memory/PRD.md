# Loom App — Product Requirements Document

## Overview
**Loom** is a hyperlocal delivery + home services platform (like Blinkit + Urban Company combined). 
Customer-focused MVP with grocery ordering and home services booking within 5–10 km radius.

## Architecture
- **Frontend**: React Native (Expo) with expo-router file-based routing
- **Backend**: FastAPI (Python) on port 8001
- **Database**: MongoDB (Motor async driver)
- **State Management**: React Context (CartContext)
- **Local Storage**: AsyncStorage for orders, bookings, profile

## Design System
- **Theme**: Dark (`#0A0A0F` background)
- **Accent**: Orange (`#FF6B35`) → Purple (`#9B59B6`) gradient
- **Logo**: Loom fluid "L" glowing gradient logo
- **Mobile-first**: Android-first, thumb-friendly design

## What's Been Implemented (April 2026)

### Backend API (`/app/backend/server.py`)
- `GET /api/products` — list products (optional `category`, `limit` params)
- `GET /api/products/{id}` — product detail
- `GET /api/services` — list services (optional `category`, `limit` params)
- `GET /api/services/{id}` — service detail
- `POST /api/orders` — create order (COD/UPI payment mocked)
- `GET /api/orders/{id}` — get order by ID
- `PATCH /api/orders/{id}/status` — update order status
- `POST /api/bookings` — create service booking
- `GET /api/bookings/{id}` — get booking by ID
- `PATCH /api/bookings/{id}/status` — update booking status
- **Seed data**: 30 products (6 categories) + 20 services (6 categories) auto-seeded on startup

### Frontend Screens
| Screen | Path | Features |
|--------|------|----------|
| Home | `(tabs)/home.tsx` | Banner carousel, mode toggle, categories, product/service grid |
| Cart | `(tabs)/cart.tsx` | Items list, qty controls, price breakdown, checkout CTA |
| Orders | `(tabs)/orders.tsx` | Orders/Bookings tabs, status badges, track links |
| Profile | `(tabs)/profile.tsx` | Guest profile, edit name/phone, activity stats, menu |
| Grocery Category | `grocery/[category].tsx` | Products by category, search, add to cart |
| Product Detail | `product/[id].tsx` | Details, qty control, related products |
| Service Category | `services/[category].tsx` | Services list, ratings, book button |
| Service Detail | `service-detail/[id].tsx` | Date picker, time slots, booking form |
| Checkout | `checkout.tsx` | Order summary, delivery details, COD/UPI selection |
| Order Tracking | `track/[id].tsx` | Status timeline, order details, demo status simulator |

### Grocery Categories
- Fruits & Veggies, Dairy & Eggs, Snacks, Beverages, Bakery, Cleaning

### Service Categories
- Electrician, Plumber, Cleaning, AC Repair, Painting, Carpentry

## User Flows
### Grocery Order Flow
1. Home → Groceries mode → Browse/search products
2. Add to cart (+ badge on Cart tab)
3. Cart → Review items + price → Checkout
4. Checkout → Fill name/phone/address → COD payment → Place Order
5. Track → Status timeline (pending → confirmed → preparing → assigned → out for delivery → delivered)

### Service Booking Flow
1. Home → Services mode → Browse categories
2. Service Category → Service list → Service Detail
3. Select date + time slot → Fill details → Book Now
4. Track → Status timeline (pending → confirmed → en route → in progress → completed)

## Seed Products (30 items)
Categories: fruits-veggies, dairy-eggs, snacks, beverages, bakery, cleaning

## Seed Services (20 items)
Categories: electrician, plumber, cleaning, ac-repair, painting, carpentry

## Payment
- COD (Cash on Delivery) — enabled
- UPI/Wallet — mocked (no real gateway)
- Razorpay integration — deferred (P1 backlog)

## Authentication
- No auth in MVP (guest mode)
- Profile stored in AsyncStorage (name, phone)
- Orders/bookings stored in AsyncStorage by session

## Prioritized Backlog

### P0 — Critical for Scale
- [ ] Phone OTP authentication (Firebase Phone Auth)
- [ ] Real payment gateway (Razorpay UPI/Cards)
- [ ] Push notifications for order/booking status updates
- [ ] Location-based delivery radius check

### P1 — High Priority
- [ ] Delivery partner assignment workflow
- [ ] Service provider acceptance/rejection UI
- [ ] Admin dashboard (web) for order management
- [ ] Search with filtering and sorting
- [ ] User reviews and ratings for services

### P2 — Nice to Have
- [ ] Saved addresses management
- [ ] Order cancellation flow
- [ ] Promo codes and discounts
- [ ] Loyalty points / rewards
- [ ] Dark/light theme toggle
- [ ] Multi-language support (Hindi, etc.)

## Next Tasks (Post-MVP)
1. Add phone OTP auth → link orders to user accounts
2. Integrate Razorpay for real payments
3. Build delivery partner mobile app (separate role)
4. Build admin web dashboard for order management
5. Add push notifications via FCM
