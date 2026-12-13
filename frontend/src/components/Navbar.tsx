import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Ticket, CalendarDays, ShieldCheck, LogOut, BookmarkCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = (path: string) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-slate-950/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md shadow-indigo-500/25">
            <Ticket className="h-5 w-5 text-white" />
          </span>
          <div>
            <span className="text-lg font-bold tracking-tight">StagePass</span>
            <span className="ml-2 hidden rounded-full bg-indigo-500/20 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300 sm:inline">
              Live Events
            </span>
          </div>
        </Link>

        {isAuthenticated && user ? (
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <nav className="flex items-center gap-1.5">
              <Link to="/" className={navLinkClass('/')}>
                <CalendarDays className="h-4 w-4" />
                Events
              </Link>
              <Link to="/bookings" className={navLinkClass('/bookings')}>
                <BookmarkCheck className="h-4 w-4" />
                My Bookings
              </Link>
              {isAdmin && (
                <Link to="/admin" className={navLinkClass('/admin')}>
                  <ShieldCheck className="h-4 w-4" />
                  Admin Console
                </Link>
              )}
            </nav>

            <div className="h-5 w-px bg-slate-800 hidden sm:block" />

            <div className="flex items-center gap-2.5">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-white">{user.name}</p>
                <p className="text-[11px] uppercase tracking-wider text-indigo-300">
                  {user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/login" className={navLinkClass('/login')}>
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
            >
              Register
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
