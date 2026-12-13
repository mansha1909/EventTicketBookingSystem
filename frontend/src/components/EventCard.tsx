import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { EventItem } from '../types';

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  conference: 'bg-sky-50 text-sky-700 border-sky-200',
  sports: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  theatre: 'bg-amber-50 text-amber-700 border-amber-200',
};

export function EventCard({
  event,
  onBook,
}: {
  event: EventItem;
  onBook: (event: EventItem) => void;
}) {
  const isSoldOut = event.seatsAvailable <= 0;
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isBookable = !isSoldOut && !hasStarted;

  const categoryClass =
    CATEGORY_STYLES[event.category.toLowerCase()] ??
    'bg-slate-100 text-slate-700 border-slate-200';

  const formattedDate = new Date(event.dateTime).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${categoryClass}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs font-medium text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h3 className="text-lg font-bold leading-snug text-slate-900 group-hover:text-indigo-600 transition">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            {isSoldOut ? (
              <span className="font-semibold text-rose-600">Sold out</span>
            ) : event.seatsAvailable <= 10 ? (
              <span className="font-semibold text-amber-600">
                Only {event.seatsAvailable} seats left
              </span>
            ) : (
              <span>{event.seatsAvailable} seats available</span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <p className="text-xs font-medium text-slate-400">Ticket Price</p>
          <p className="text-xl font-extrabold text-slate-900">
            ${event.ticketPrice.toFixed(2)}
          </p>
        </div>

        <button
          type="button"
          disabled={!isBookable}
          onClick={() => onBook(event)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            isBookable
              ? 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-500'
              : 'cursor-not-allowed bg-slate-100 text-slate-400'
          }`}
        >
          <Ticket className="h-4 w-4" />
          {hasStarted ? 'Started' : isSoldOut ? 'Sold Out' : 'Book'}
        </button>
      </div>
    </article>
  );
}
