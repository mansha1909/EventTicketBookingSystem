import {
  AuthResponse,
  BookingRecord,
  BookingWithEvent,
  EventItem,
  EventPayload,
  EventSearchQuery,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';
const TOKEN_KEY = 'ticket_booking_token';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data as T;
}

export const authApi = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const eventsApi = {
  listUpcoming(): Promise<EventItem[]> {
    return request<EventItem[]>('/events');
  },
  search(query: EventSearchQuery): Promise<EventItem[]> {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && String(value).trim() !== '') {
        params.set(key, String(value).trim());
      }
    });
    const qs = params.toString();
    return request<EventItem[]>(qs ? `/events/search?${qs}` : '/events');
  },
  create(payload: EventPayload): Promise<EventItem> {
    return request<EventItem>('/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id: number, payload: Partial<EventPayload>): Promise<EventItem> {
    return request<EventItem>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  remove(id: number): Promise<{ message: string }> {
    return request<{ message: string }>(`/events/${id}`, {
      method: 'DELETE',
    });
  },
  addSeats(id: number, seats: number): Promise<EventItem> {
    return request<EventItem>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
  },
  book(id: number, tickets: number): Promise<BookingRecord> {
    return request<BookingRecord>(`/events/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
  },
};

export const bookingsApi = {
  listMine(): Promise<BookingWithEvent[]> {
    return request<BookingWithEvent[]>('/bookings/me');
  },
  cancel(bookingId: number): Promise<BookingRecord> {
    return request<BookingRecord>(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    });
  },
};
