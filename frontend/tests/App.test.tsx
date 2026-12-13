import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App';

const futureIso = (daysAhead: number) =>
  new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

const pastIso = (daysAgo: number) =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

function mockFetch(responses: Record<string, (url: string, init?: RequestInit) => unknown>) {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    const method = (init?.method ?? 'GET').toUpperCase();
    const key = `${method} ${url.replace(/^https?:\/\/[^/]+/, '').split('?')[0]}`;

    const handler = responses[key] ?? responses[url.split('?')[0]];
    if (!handler) {
      return new Response(JSON.stringify({ error: `Unmocked ${key}` }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    const result = handler(url, init) as { status?: number; body: unknown };
    return new Response(JSON.stringify(result.body), {
      status: result.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
}

describe('Ticket Booking SPA (Frontend TDD)', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
    vi.restoreAllMocks();
  });

  it('renders login form by default and navigates to registration form', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    const registerLink = screen.getByRole('link', { name: /create an account/i });
    await user.click(registerLink);

    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
  });

  it('displays upcoming events, disables Book on sold-out/started events, and books tickets', async () => {
    const user = userEvent.setup();
    localStorage.setItem('ticket_booking_token', 'fake-jwt');
    localStorage.setItem(
      'ticket_booking_user',
      JSON.stringify({ id: 2, name: 'Alice', email: 'alice@test.com', role: 'user' })
    );

    const events = [
      {
        id: 1,
        eventCode: 'CON-1',
        name: 'Summer Jazz Live',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 12,
      },
      {
        id: 2,
        eventCode: 'CON-SOLD',
        name: 'Sold Out Show',
        venue: 'Small Club',
        category: 'concert',
        dateTime: futureIso(6),
        ticketPrice: 40,
        seatsAvailable: 0,
      },
      {
        id: 3,
        eventCode: 'PAST-1',
        name: 'Started Event',
        venue: 'Old Arena',
        category: 'sports',
        dateTime: pastIso(1),
        ticketPrice: 30,
        seatsAvailable: 20,
      },
    ];

    const fetchMock = mockFetch({
      'GET /api/events': () => ({ body: events }),
      'POST /api/events/1/book': (_url, init) => {
        const parsed = JSON.parse(String(init?.body ?? '{}'));
        return {
          status: 201,
          body: {
            id: 99,
            userId: 2,
            eventId: 1,
            tickets: parsed.tickets,
            totalPrice: parsed.tickets * 50,
            bookedAt: new Date().toISOString(),
            status: 'confirmed',
          },
        };
      },
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Summer Jazz Live')).toBeInTheDocument();
    });

    const bookButtons = screen.getAllByRole('button', { name: /book|sold out|started/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();

    await user.click(bookButtons[0]);
    expect(screen.getByText(/confirm booking/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/events/1/book'),
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('lists user bookings on My Bookings page and cancels an active upcoming booking', async () => {
    const user = userEvent.setup();
    localStorage.setItem('ticket_booking_token', 'fake-jwt');
    localStorage.setItem(
      'ticket_booking_user',
      JSON.stringify({ id: 2, name: 'Alice', email: 'alice@test.com', role: 'user' })
    );

    let bookingsState = [
      {
        id: 10,
        userId: 2,
        eventId: 1,
        tickets: 2,
        totalPrice: 100,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        event: {
          id: 1,
          eventCode: 'CON-1',
          name: 'Upcoming Gala',
          venue: 'Grand Hall',
          category: 'concert',
          dateTime: futureIso(4),
          ticketPrice: 50,
        },
      },
      {
        id: 11,
        userId: 2,
        eventId: 2,
        tickets: 1,
        totalPrice: 40,
        bookedAt: new Date().toISOString(),
        status: 'cancelled',
        event: {
          id: 2,
          eventCode: 'CON-2',
          name: 'Cancelled Show',
          venue: 'Club',
          category: 'theatre',
          dateTime: futureIso(8),
          ticketPrice: 40,
        },
      },
    ];

    const fetchMock = mockFetch({
      'GET /api/events': () => ({ body: [] }),
      'GET /api/bookings/me': () => ({ body: bookingsState }),
      'POST /api/bookings/10/cancel': () => {
        bookingsState = bookingsState.map((b) =>
          b.id === 10 ? { ...b, status: 'cancelled' } : b
        );
        return { body: bookingsState[0] };
      },
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await user.click(screen.getByRole('link', { name: /my bookings/i }));

    await waitFor(() => {
      expect(screen.getByText('Upcoming Gala')).toBeInTheDocument();
      expect(screen.getByText('Cancelled Show')).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
    await user.click(cancelButtons[0]);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/bookings/10/cancel'),
        expect.objectContaining({ method: 'POST' })
      );
    });
  });

  it('shows Admin Console link and event management controls only for admin users', async () => {
    const user = userEvent.setup();
    localStorage.setItem('ticket_booking_token', 'admin-jwt');
    localStorage.setItem(
      'ticket_booking_user',
      JSON.stringify({ id: 1, name: 'Admin', email: 'admin@test.com', role: 'admin' })
    );

    const fetchMock = mockFetch({
      'GET /api/events': () => ({
        body: [
          {
            id: 5,
            eventCode: 'ADM-5',
            name: 'Admin Event',
            venue: 'Center',
            category: 'conference',
            dateTime: futureIso(10),
            ticketPrice: 120,
            seatsAvailable: 50,
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    const adminLink = await screen.findByRole('link', { name: /admin console/i });
    await user.click(adminLink);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /add event/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
    });
  });

  it('filters events using search bar and hides Admin Console from regular users', async () => {
    const user = userEvent.setup();
    localStorage.setItem('ticket_booking_token', 'user-jwt');
    localStorage.setItem(
      'ticket_booking_user',
      JSON.stringify({ id: 3, name: 'Bob', email: 'bob@test.com', role: 'user' })
    );

    const fetchMock = mockFetch({
      'GET /api/events': () => ({
        body: [
          {
            id: 1,
            eventCode: 'CON-1',
            name: 'Rock Concert',
            venue: 'Arena',
            category: 'concert',
            dateTime: futureIso(5),
            ticketPrice: 50,
            seatsAvailable: 20,
          },
        ],
      }),
      'GET /api/events/search': () => ({
        body: [
          {
            id: 1,
            eventCode: 'CON-1',
            name: 'Rock Concert',
            venue: 'Arena',
            category: 'concert',
            dateTime: futureIso(5),
            ticketPrice: 50,
            seatsAvailable: 20,
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Rock Concert')).toBeInTheDocument();
    });
    expect(screen.queryByRole('link', { name: /admin console/i })).not.toBeInTheDocument();

    await user.type(screen.getByLabelText(/event name/i), 'Rock');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/events/search?name=Rock&category=concert'),
        expect.anything()
      );
    });
  });
});
