# Test Report — StagePass Event Ticket Booking System

Generated after final verification across backend, frontend, production builds, and live end-to-end browser flows.

## Summary

| Suite | Runner | Files | Passed | Failed | Status |
| --- | --- | ---: | ---: | ---: | --- |
| Backend Unit & Integration | Vitest (`v3.2.7`) + Supertest | 7 | 33 | 0 | Passed |
| Frontend Component & UI | Vitest (`v3.2.7`) + React Testing Library | 1 | 5 | 0 | Passed |
| **Total Automated Tests** | | **8** | **38** | **0** | **Passed** |

## Backend Test & Coverage Details

Command executed: `cd backend && npm run test:coverage`

```text
 ✓ tests/unit/bookingService.test.ts (6 tests) 117ms
 ✓ tests/unit/eventService.test.ts (7 tests) 120ms
 ✓ tests/unit/seed.test.ts (1 test) 182ms
 ✓ tests/unit/authService.test.ts (5 tests) 671ms
 ✓ tests/integration/auth.test.ts (5 tests) 679ms
 ✓ tests/integration/events.test.ts (5 tests) 1039ms
 ✓ tests/integration/bookings.test.ts (4 tests) 1186ms

 Test Files  7 passed (7)
      Tests  33 passed (33)
```

### V8 Coverage Report (`backend/src`)

| File / Module | % Stmts | % Branch | % Funcs | % Lines |
| --- | ---: | ---: | ---: | ---: |
| **All files** | **91.92** | **81.66** | **98.66** | **91.92** |
| `src/app.ts` | 97.50 | 100.00 | 100.00 | 97.50 |
| `src/db/database.ts` | 86.20 | 60.00 | 100.00 | 86.20 |
| `src/db/seed.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/domain/errors.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/middleware/authMiddleware.ts` | 77.77 | 75.00 | 100.00 | 77.77 |
| `src/middleware/errorHandler.ts` | 78.57 | 50.00 | 100.00 | 78.57 |
| `src/repositories/bookingRepository.ts` | 93.54 | 72.72 | 100.00 | 93.54 |
| `src/repositories/eventRepository.ts` | 95.41 | 86.66 | 100.00 | 95.41 |
| `src/repositories/userRepository.ts` | 95.00 | 80.00 | 100.00 | 95.00 |
| `src/routes/authRoutes.ts` | 100.00 | 75.00 | 100.00 | 100.00 |
| `src/routes/bookingRoutes.ts` | 92.59 | 80.00 | 100.00 | 92.59 |
| `src/routes/eventRoutes.ts` | 93.61 | 80.00 | 100.00 | 93.61 |
| `src/services/authService.ts` | 93.02 | 76.00 | 100.00 | 93.02 |
| `src/services/bookingService.ts` | 90.24 | 85.18 | 100.00 | 90.24 |
| `src/services/eventService.ts` | 88.88 | 85.00 | 100.00 | 88.88 |
| `src/utils/validation.ts` | 100.00 | 83.33 | 100.00 | 100.00 |

## Frontend Test Details

Command executed: `cd frontend && npm test`

```text
 ✓ tests/App.test.tsx (5 tests) 807ms

 Test Files  1 passed (1)
      Tests  5 passed (5)
```

Covered frontend scenarios:
- Sign-in form rendering and navigation to account registration
- Upcoming event listing, disabled booking controls for sold-out and already-started events, and ticket booking modal submission
- My Bookings view showing confirmed/cancelled bookings and single-click cancellation
- Search & filter query submission (`/api/events/search`)
- Role-based Admin Console visibility and event management actions

## TypeScript & Production Builds

- `cd backend && npm run build` (`tsc`) — passed with 0 errors
- `cd frontend && npm run build` (`tsc -b && vite build`) — passed with 0 errors

## Live End-to-End Browser Verification

Verified against running backend (`http://localhost:4000`) and Vite frontend (`http://localhost:5173`) using headless Chrome:
- Authenticated with seeded admin credentials (`admin@ticketbooking.com`)
- Verified all 5 seeded upcoming events rendered with real-time seat badges
- Booked 2 tickets for `CON-2027-01` (`$170.00` total) and confirmed available seats decremented from `140` to `138`
- Verified booking record in **My Bookings** with `confirmed` status and **Cancel Booking** button
- Verified **Admin Console** stats (`5` upcoming events, `962` available seats, `1` sold-out event) and management controls
