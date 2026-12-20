import { BookOpen, GraduationCap, LayoutDashboard, LogOut, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { apiClient, IS_DEMO_MODE } from '../../services/apiClient';
import type { User } from '../../types/api';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export function Navbar({ user, onAuthChange }: { user: User | null; onAuthChange: () => void }) {
  const navigate = useNavigate();

  async function handleLogout() {
    await apiClient.logout();
    onAuthChange();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-white">
            <GraduationCap className="h-6 w-6 text-indigo-400" />
            <span>NovaCode AI</span>
          </Link>
          {IS_DEMO_MODE && <Badge tone="amber">GitHub Pages Demo Mode</Badge>}
        </div>

        <nav className="flex items-center gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <BookOpen className="h-4 w-4" />
            Catalog
          </Link>

          {user ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </Link>
              )}
              <span className="hidden text-xs text-slate-400 sm:inline">Hi, {user.display_name}</span>
              <Button variant="ghost" onClick={handleLogout} aria-label="Log out">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Link to="/auth">
              <Button>Sign In</Button>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
