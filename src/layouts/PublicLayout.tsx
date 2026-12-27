import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useState, useRef, useEffect } from 'react';
import {
  HiMenu,
  HiX,
  HiUser,
  HiLogout,
  HiPlus,
  HiCollection,
  HiHome,
  HiBookmark,
  HiMoon,
  HiSun,
  HiShieldCheck,
} from 'react-icons/hi';
import { ScoutEmblem, ForestSilhouette } from '../components/NaturalMotifs';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { firebaseUser, appUser, isAdmin, signOut } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const savedCount =
    (appUser?.savedActivityIds?.length || 0) + (appUser?.savedMeetingIds?.length || 0);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const navLinkClass = (path: string) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
      isActive(path)
        ? 'bg-[var(--forest-100)] text-[var(--forest-700)] shadow-xs'
        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] bg-paper-grain">
      {/* Subtle cedar wood top hairline */}
      <div className="no-print h-1 w-full bg-wood-strip" />

      {/* Header */}
      <header className="no-print sticky top-0 z-50 bg-[var(--bg-surface)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] shadow-xs">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-label="Glavna navigacija">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link
              to="/"
              className="flex items-center gap-2.5 group focus-visible:outline-offset-4 rounded-xl"
            >
              <ScoutEmblem className="w-9 h-9 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3" />
              <div className="flex flex-col leading-none">
                <span className="font-display font-bold text-xl text-[var(--forest-700)] tracking-tight">
                  eVodnik
                </span>
                <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--wood-600)] mt-0.5">
                  Terenski dnevnik
                </span>
              </div>
            </Link>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-1">
              <Link to="/" className={navLinkClass('/')}>
                <HiHome className="w-4 h-4" /> Početna
              </Link>
              <Link to="/activities" className={navLinkClass('/activities')}>
                Aktivnosti
              </Link>
              <Link to="/meetings" className={navLinkClass('/meetings')}>
                Sastanci
              </Link>
              {firebaseUser && (
                <Link to="/saved" className={navLinkClass('/saved')}>
                  <HiBookmark className="w-4 h-4" />
                  <span>Sačuvano</span>
                  {savedCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[var(--amber-100)] text-[var(--amber-700)]">
                      {savedCount}
                    </span>
                  )}
                </Link>
              )}

              {/* Theme toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                className="ml-2 p-2.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--amber-600)] hover:bg-[var(--bg-surface-muted)] transition-colors"
                title={isDark ? 'Prebaci na Šumski dnevnik (svetli mod)' : 'Prebaci na Noćni kamp (tamni mod)'}
                aria-label={isDark ? 'Svetli mod' : 'Tamni mod'}
              >
                {isDark ? <HiSun className="w-5 h-5" /> : <HiMoon className="w-5 h-5" />}
              </button>

              {firebaseUser ? (
                <div className="relative ml-2" ref={menuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    aria-expanded={userMenuOpen}
                    aria-haspopup="menu"
                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 hover:border-[var(--forest-500)] transition-all text-sm font-medium"
                  >
                    {appUser?.photoURL ? (
                      <img
                        src={appUser.photoURL}
                        alt=""
                        className="w-7 h-7 rounded-full object-cover ring-1 ring-[var(--border-strong)]"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-[var(--forest-100)] text-[var(--forest-700)] flex items-center justify-center">
                        <HiUser className="w-4 h-4" />
                      </span>
                    )}
                    <span className="max-w-[120px] truncate text-[var(--text-primary)]">
                      {appUser?.displayName || 'Korisnik'}
                    </span>
                  </button>

                  {userMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-60 card p-1.5 shadow-[var(--shadow-popover)] animate-fade-up z-50"
                    >
                      <div className="px-3 py-2 border-b border-[var(--border-subtle)] mb-1">
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {appUser?.displayName}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] truncate">
                          {appUser?.troopName || appUser?.email}
                        </p>
                      </div>
                      <Link
                        to="/dashboard"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <HiUser className="w-4 h-4 text-[var(--forest-600)]" /> Moj dnevnik
                      </Link>
                      <Link
                        to="/saved"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <HiBookmark className="w-4 h-4 text-[var(--amber-600)]" /> Sačuvani sadržaj
                        {savedCount > 0 && (
                          <span className="ml-auto badge badge-amber">{savedCount}</span>
                        )}
                      </Link>
                      <Link
                        to="/activities/new"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <HiCollection className="w-4 h-4 text-[var(--forest-600)]" /> Nova aktivnost
                      </Link>
                      <Link
                        to="/meetings/new"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <HiPlus className="w-4 h-4 text-[var(--wood-600)]" /> Novi sastanak
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          role="menuitem"
                          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[var(--amber-700)] bg-[var(--amber-100)]/55 hover:bg-[var(--amber-100)] mt-1"
                        >
                          <HiShieldCheck className="w-4 h-4" /> Admin panel
                        </Link>
                      )}
                      <hr className="my-1.5 border-[var(--border-subtle)]" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => signOut()}
                        className="flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm text-[#B43E32] hover:bg-[#FCECEB] dark:hover:bg-[#3A1D1B]"
                      >
                        <HiLogout className="w-4 h-4" /> Odjavi se
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="btn btn-primary ml-2"
                >
                  Prijavi se
                </button>
              )}
            </div>

            {/* Mobile actions */}
            <div className="md:hidden flex items-center gap-1">
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                aria-label={isDark ? 'Svetli mod' : 'Tamni mod'}
              >
                {isDark ? <HiSun className="w-5 h-5" /> : <HiMoon className="w-5 h-5" />}
              </button>
              <button
                type="button"
                className="p-2 rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label={mobileOpen ? 'Zatvori meni' : 'Otvori meni'}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? <HiX className="w-6 h-6" /> : <HiMenu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile drawer */}
          {mobileOpen && (
            <div className="md:hidden border-t border-[var(--border-subtle)] py-3 space-y-1 animate-fade-up">
              <Link to="/" className="block px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--bg-surface-muted)]">
                Početna
              </Link>
              <Link to="/activities" className="block px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--bg-surface-muted)]">
                Aktivnosti
              </Link>
              <Link to="/meetings" className="block px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--bg-surface-muted)]">
                Sastanci
              </Link>
              {firebaseUser ? (
                <>
                  <Link to="/saved" className="flex items-center justify-between px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--bg-surface-muted)]">
                    <span>Sačuvani sadržaj</span>
                    {savedCount > 0 && <span className="badge badge-amber">{savedCount}</span>}
                  </Link>
                  <hr className="my-2 border-[var(--border-subtle)]" />
                  <Link to="/dashboard" className="block px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--bg-surface-muted)]">
                    Moj dnevnik
                  </Link>
                  <Link to="/activities/new" className="block px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--bg-surface-muted)]">
                    + Nova aktivnost
                  </Link>
                  <Link to="/meetings/new" className="block px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--bg-surface-muted)]">
                    + Novi sastanak
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" className="block px-3 py-2.5 rounded-xl font-semibold text-[var(--amber-700)] bg-[var(--amber-100)]/60">
                      Admin panel
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="block w-full text-left px-3 py-2.5 rounded-xl font-medium text-[#B43E32] hover:bg-[#FCECEB] dark:hover:bg-[#3A1D1B]"
                  >
                    Odjavi se
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="btn btn-primary w-full mt-2"
                >
                  Prijavi se Google nalogom
                </button>
              )}
            </div>
          )}
        </nav>
      </header>

      {/* Main content */}
      <main className="flex-1 w-full">{children}</main>

      {/* Forest Footer */}
      <footer className="no-print mt-16 relative">
        <ForestSilhouette
          className="w-full h-12 sm:h-16 -mb-px block"
          fillColor="var(--bg-bark)"
          backColor="var(--border-strong)"
        />
        <div className="bg-[var(--bg-bark)] text-[#EFE8DA] bg-topo">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 items-start">
              <div>
                <div className="flex items-center gap-2.5 mb-3">
                  <ScoutEmblem className="w-9 h-9" />
                  <span className="font-display font-bold text-xl text-[#F5ECD9]">eVodnik</span>
                </div>
                <p className="text-sm text-[#CFC4B0] leading-relaxed max-w-xs">
                  Digitalni šumski terenski dnevnik za izviđačke vođe — besplatna biblioteka aktivnosti i kompletnih sastanaka.
                </p>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#E0A96D] mb-3">
                  Brza navigacija
                </h4>
                <ul className="space-y-2 text-sm text-[#DFD5C3]">
                  <li><Link to="/activities" className="hover:text-white transition-colors">Biblioteka aktivnosti</Link></li>
                  <li><Link to="/meetings" className="hover:text-white transition-colors">Planovi sastanaka</Link></li>
                  <li><Link to="/activities/new" className="hover:text-white transition-colors">Dodaj aktivnost</Link></li>
                  <li><Link to="/meetings/new" className="hover:text-white transition-colors">Sastavi sastanak</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#E0A96D] mb-3">
                  Izviđački tok
                </h4>
                <p className="text-xs text-[#CFC4B0] leading-relaxed font-medium tracking-wide">
                  ⚜️ PRONAĐI → IZABERI → PRILAGODI → SAČUVAJ → SPROVEDI → PODELI
                </p>
                <p className="text-xs text-[#9E9482] mt-4">
                  Radi na besplatnom Firebase Spark planu • {new Date().getFullYear()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
