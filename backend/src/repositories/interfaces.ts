import { EventRecord, User, UserRole } from '../domain/types';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface IUserRepository {
  findByEmail(email: string): User | null;
  findById(id: number): User | null;
  create(input: CreateUserInput): User;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

export interface IEventRepository {
  findById(id: number): EventRecord | null;
  findByEventCode(eventCode: string): EventRecord | null;
  findUpcoming(nowIso: string): EventRecord[];
  search(filters: EventSearchFilters, nowIso: string): EventRecord[];
  create(input: CreateEventInput): EventRecord;
  update(id: number, input: UpdateEventInput): EventRecord | null;
  delete(id: number): boolean;
}
