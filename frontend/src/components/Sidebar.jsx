import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }) =>
  `block rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
  }`;

export default function Sidebar({ open, onClose }) {
  const { user, isAdmin, logout } = useAuth();

  return (
    <>
      {open ? (
        <button
          type="button"
          aria-label="Close menu overlay"
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-slate-950 text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-6">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-blue-300">Development Flow</div>
            <h1 className="mt-1 text-xl font-semibold">Incident Ops</h1>
          </div>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" onClick={onClose}>
          <NavLink to="/" end className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/incidents" className={linkClass}>
            Incidents
          </NavLink>
          <NavLink to="/services" className={linkClass}>
            Services
          </NavLink>
          {isAdmin ? (
            <NavLink to="/users" className={linkClass}>
              Users
            </NavLink>
          ) : null}
          <NavLink to="/profile" className={linkClass}>
            Profile
          </NavLink>
        </nav>

        <div className="border-t border-slate-800 px-4 py-4">
          <div className="text-sm font-medium">{user?.name}</div>
          <div className="text-xs text-slate-400">{user?.role}</div>
          <button
            type="button"
            onClick={logout}
            className="mt-3 w-full rounded-lg border border-slate-700 px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-900"
          >
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
