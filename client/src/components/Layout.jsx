import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  Check,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  School,
  ShieldCheck,
  UserCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Avatar from './Avatar.jsx';
import { todayISO } from '../utils/format.js';

const SECTIONS = [
  {
    label: 'Pilotage',
    items: [{ to: '/', label: 'Tableau de bord', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Présences',
    items: [
      { to: '/presences/eleves', label: 'Élèves', icon: ClipboardCheck },
      { to: '/presences/personnel', label: 'Personnel & enseignants', icon: UserCheck },
      { to: '/presences/formations', label: 'Participants formation', icon: BookOpenCheck },
    ],
  },
  {
    label: 'Gestion',
    items: [
      { to: '/eleves', label: 'Élèves', icon: GraduationCap },
      { to: '/personnel', label: 'Personnel', icon: Users },
      { to: '/participants', label: 'Participants', icon: UserRound },
      { to: '/classes', label: 'Classes', icon: School },
      { to: '/formations', label: 'Formations', icon: BookOpen },
    ],
  },
  {
    label: 'Administration',
    adminOnly: true,
    items: [{ to: '/utilisateurs', label: 'Utilisateurs', icon: ShieldCheck }],
  },
];

const TITLES = {
  '/': 'Tableau de bord',
  '/presences/eleves': 'Présences · Élèves',
  '/presences/personnel': 'Présences · Personnel & enseignants',
  '/presences/formations': 'Présences · Participants formation',
  '/eleves': 'Gestion · Élèves',
  '/personnel': 'Gestion · Personnel',
  '/participants': 'Gestion · Participants',
  '/classes': 'Gestion · Classes',
  '/formations': 'Gestion · Formations',
  '/utilisateurs': 'Administration · Utilisateurs',
};

function dateLabel() {
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${todayISO()}T00:00:00`));
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const { meta } = useMeta();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const handleLogout = () => {
    logout();
    toast.info('Vous êtes déconnecté. À bientôt !');
    navigate('/login', { replace: true });
  };

  const title = TITLES[location.pathname] || 'Nash Présence';
  const roleLabel = user?.role === 'admin' ? 'Administrateur' : 'Utilisateur';

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Navigation principale">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Check size={23} strokeWidth={3.2} />
          </span>
          <div className="brand-text">
            <span className="brand-name">Nash</span>
            <span className="brand-sub">Présence</span>
          </div>
          <button
            type="button"
            className="icon-btn sidebar-close"
            onClick={() => setOpen(false)}
            aria-label="Fermer le menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {SECTIONS.filter((section) => !section.adminOnly || isAdmin).map((section) => (
            <div className="nav-section" key={section.label}>
              <span className="nav-section-label">{section.label}</span>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={17} strokeWidth={2.1} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-card">
            <span className="sidebar-card-icon" aria-hidden="true">
              <CalendarDays size={18} />
            </span>
            <div>
              <span>Année scolaire</span>
              <strong>{meta.currentAcademicYear}</strong>
            </div>
          </div>
          <p className="sidebar-version">Nash Présence · v1.0</p>
        </div>
      </aside>

      {open && <button type="button" className="sidebar-overlay" aria-label="Fermer le menu" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn menu-btn"
              onClick={() => setOpen(true)}
              aria-label="Ouvrir le menu"
            >
              <Menu size={20} />
            </button>
            <span className="topbar-title">{title}</span>
          </div>
          <div className="topbar-right">
            <span className="date-chip">
              <CalendarDays size={15} aria-hidden="true" />
              {dateLabel()}
            </span>
            <div className="user-chip">
              <Avatar name={user?.fullName} size="sm" />
              <div className="user-meta">
                <strong>{user?.fullName}</strong>
                <span>{roleLabel}</span>
              </div>
            </div>
            <button
              type="button"
              className="icon-btn logout-btn"
              onClick={handleLogout}
              title="Se déconnecter"
              aria-label="Se déconnecter"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
