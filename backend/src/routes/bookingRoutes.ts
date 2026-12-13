import { NextFunction, Response, Router } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { BookingService } from '../services/bookingService';
import { requirePositiveInteger } from '../utils/validation';

/**
 * Creates Express router for authenticated user booking history and cancellation.
 */
export function createBookingRouter(
  bookingService: BookingService,
  requireAuth: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();

  router.use(requireAuth);

  router.get('/me', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const bookings = bookingService.getUserBookings(req.user!.userId);
      res.status(200).json(bookings);
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/cancel', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const bookingId = requirePositiveInteger(req.params.id, 'Booking id');
      const cancelled = bookingService.cancelBooking(req.user!.userId, bookingId);
      res.status(200).json(cancelled);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
