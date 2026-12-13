import { NextFunction, Request, Response, Router } from 'express';
import { AuthenticatedRequest, requireAdmin } from '../middleware/authMiddleware';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';
import { requirePositiveInteger } from '../utils/validation';

function parseOptionalNumber(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === '') {
    return undefined;
  }
  return Number(raw);
}

function parseOptionalString(raw: unknown): string | undefined {
  return typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : undefined;
}

/**
 * Creates Express router for protected event endpoints.
 */
export function createEventRouter(
  eventService: EventService,
  bookingService: BookingService,
  requireAuth: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();

  router.use(requireAuth);

  router.get('/', (_req: Request, res: Response, next: NextFunction) => {
    try {
      const events = eventService.listUpcomingEvents();
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  });

  router.get('/search', (req: Request, res: Response, next: NextFunction) => {
    try {
      const q = req.query;
      const events = eventService.searchEvents({
        name: parseOptionalString(q.name),
        venue: parseOptionalString(q.venue),
        category: parseOptionalString(q.category),
        startDate: parseOptionalString(q.startDate ?? q.from),
        endDate: parseOptionalString(q.endDate ?? q.to),
        minPrice: parseOptionalNumber(q.minPrice),
        maxPrice: parseOptionalNumber(q.maxPrice),
      });
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  });

  router.post('/', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const created = eventService.createEvent(req.body ?? {});
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const eventId = requirePositiveInteger(req.params.id, 'Event id');
      const updated = eventService.updateEvent(eventId, req.body ?? {});
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', requireAdmin, (req: Request, res: Response, next: NextFunction) => {
    try {
      const eventId = requirePositiveInteger(req.params.id, 'Event id');
      eventService.deleteEvent(eventId);
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/book', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const eventId = requirePositiveInteger(req.params.id, 'Event id');
      const booking = bookingService.bookTickets(req.user!.userId, eventId, req.body?.tickets);
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/:id/add-seats',
    requireAdmin,
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const eventId = requirePositiveInteger(req.params.id, 'Event id');
        const updated = bookingService.addSeats(eventId, req.body?.seats);
        res.status(200).json(updated);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
