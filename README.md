# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built using Test-Driven Development (TDD), clean SOLID architecture, a persistent SQLite-backed Express/TypeScript REST API, and a modern React + Tailwind CSS single-page application.

## Features

### Backend REST API (`backend/`)
- **JWT Authentication & Role-Based Access Control**: Register and log in with `bcryptjs` password hashing and signed JWT tokens (`user` and `admin` roles).
- **Persistent SQLite Database**: File-backed SQLite persistence (`node:sqlite` with WAL mode and foreign keys) with automatic schema creation and idempotent seeding.
- **Transactional Integrity**: `BEGIN IMMEDIATE` SQLite transactions guarantee atomic seat decrements on booking and atomic seat restoration on cancellation.
- **Business Rules Enforced**:
  - Unique `eventCode` across all events (case-insensitive check on create and update).
  - Whole-number ticket counts (`>= 1` and `<= seatsAvailable`); invalid requests leave inventory untouched.
  - Past or started events cannot be booked or cancelled.
  - Booking records persist `totalPrice` calculated at booking time (`ticketPrice * tickets`) alongside `bookedAt` and `status` (`confirmed` / `cancelled`).
  - Only the user who created a booking may cancel it, and a booking cannot be cancelled twice.
- **Multi-Criteria Search**: Filter upcoming events by `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).

### Frontend SPA (`frontend/`)
- **Authentication**: Clean Login and Registration flows with validation feedback and one-click Demo Admin auto-fill.
- **Upcoming Events Dashboard**: Responsive grid displaying event cards, category badges, real-time seat indicators (`Sold Out`, `Only N seats left`), and multi-criteria search/filter bar.
- **Interactive Booking Modal**: Whole-number ticket selector with live total calculation and disabled controls for sold-out or started events.
- **My Bookings**: Displays booking history with status badges, booking timestamps, and a **Cancel Booking** button on eligible upcoming reservations.
- **Admin Console**: Role-restricted management dashboard with summary metrics and forms/modals to create, update, delete events, and add seats.

---

## Architecture & Project Structure

```text
TicketBookingSystem/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment loading
│   │   ├── db/              # File-backed SQLite setup, transactions, and seeding
│   │   ├── domain/          # Domain types and typed HTTP error hierarchy
│   │   ├── middleware/      # JWT auth guard, admin guard, error handler
│   │   ├── repositories/    # Repository interfaces & SQLite implementations
│   │   ├── routes/          # Express route handlers (auth, events, bookings)
│   │   ├── services/        # Business logic services
│   │   ├── utils/           # Shared validation helpers
│   │   ├── app.ts           # Express app factory (dependency injection)
│   │   └── server.ts        # Server bootstrap
│   └── tests/
│       ├── unit/            # Service & seeding unit tests
│       └── integration/     # Supertest API integration tests
├── frontend/
│   ├── src/
│   │   ├── api/             # Typed fetch REST client
│   │   ├── components/      # Navbar, cards, search bar, modals, toast
│   │   ├── context/         # AuthContext (JWT + user persistence)
│   │   ├── pages/           # Login, Register, Dashboard, MyBookings, Admin
│   │   └── types/           # Frontend TypeScript interfaces
│   └── tests/               # React Testing Library component tests
├── docs/screenshots/        # Live application screenshots
├── prompts/                 # Raw exported AI conversation transcript
├── TEST_REPORT.md           # Automated test & coverage summary
└── README.md
```

---

## API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/events` | Protected | List all upcoming events |
| `GET` | `/api/events/search` | Protected | Search events (`name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`) |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/:id` | Admin | Update an existing event |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": 2 }`) |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event (`{ "seats": 50 }`) |
| `GET` | `/api/bookings/me` | Protected | List logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Protected | Cancel user's own upcoming booking |

---

## Local Setup & Running the Application

### Prerequisites
- **Node.js v22+** (uses built-in `node:sqlite`)
- **npm v10+**

### 1. Backend Setup

```bash
cd backend
npm install
```

Optionally create a `.env` file from `.env.example`:
```bash
cp .env.example .env
```

Default seeded Admin credentials (configurable via `.env`):
- **Email**: `admin@ticketbooking.com`
- **Password**: `Admin@123`

Start the backend API server (default port `4000`):
```bash
npm run dev
```

Or build and run compiled JavaScript:
```bash
npm run build
npm start
```

### 2. Frontend Setup

In a second terminal:
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests directly to `http://localhost:4000`.

---

## Running Tests

### Backend Tests & Coverage
```bash
cd backend
npm test
npm run test:coverage
```

### Frontend Tests
```bash
cd frontend
npm test
```

See [TEST_REPORT.md](./TEST_REPORT.md) for detailed test results and V8 coverage metrics.

---

## Screenshots

### Sign In Page
![Sign In Page](./docs/screenshots/01-login.png)

### Upcoming Events Dashboard & Search
![Events Dashboard](./docs/screenshots/02-events-dashboard.png)

### Book Tickets Modal
![Book Tickets Modal](./docs/screenshots/03-book-tickets-modal.png)

### My Bookings & Cancellation
![My Bookings](./docs/screenshots/04-my-bookings.png)

### Admin Console
![Admin Console](./docs/screenshots/05-admin-console.png)

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini)**: Used as an AI pair-programming assistant throughout the project lifecycle.

### How I Used AI
1. **Architecture & TDD Planning**: Used Gemini to map out the layered SOLID structure (repositories, transactional services, middleware, Express routes) and plan a Red-Green-Refactor commit sequence.
2. **Test-First Generation (Red Phase)**: Used AI to draft comprehensive unit tests (`Vitest`) and HTTP integration tests (`Supertest`) for Auth, Events, and Bookings before writing production implementations, as well as React Testing Library component tests for the SPA.
3. **Implementation & Refactoring (Green & Refactor Phases)**: Collaborated with AI to implement SQLite repositories using Node's built-in `node:sqlite` (`DatabaseSync`), atomic `BEGIN IMMEDIATE` transactions, shared validation helpers, and the React + Tailwind CSS frontend components.
4. **Debugging & Live Verification**: Used AI to diagnose a TypeScript `typeRoots` parent-directory issue, add `vite/client` type definitions for `import.meta.env`, and run a headless Chrome CDP script to capture live end-to-end screenshots of the running application.

### Reflection on AI Impact
Using an AI assistant inside a strict Red-Green-Refactor TDD workflow significantly accelerated boilerplate creation and test coverage while keeping correctness grounded in executable assertions. Writing failing tests first ensured every generated service method and API route matched exact business rules (such as price snapshots at booking time, non-mutation of seats on invalid requests, and ownership-verified cancellations). At the same time, reviewing test outputs and inspecting live screenshots remained essential for catching subtle environment issues (such as PowerShell argument stripping and TypeScript `typeRoots` resolution).

Raw session transcripts are stored in [`prompts/`](./prompts/).
