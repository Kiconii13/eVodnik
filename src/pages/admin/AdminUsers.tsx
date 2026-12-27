import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllUsers } from '../../services/userService';
import type { AppUser } from '../../types';
import { Loading, ErrorMessage } from '../../components/CommonStates';
import { HiArrowLeft } from 'react-icons/hi';

export function AdminUsers() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers() {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllUsers();
      setUsers(data);
    } catch (err) {
      setError('Greška pri učitavanju korisnika.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <Loading message="Učitavam listu korisnika..." />;
  if (error) return <div className="max-w-7xl mx-auto px-4 py-8"><ErrorMessage message={error} onRetry={loadUsers} /></div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-up">
      <div className="mb-6">
        <Link to="/admin" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--forest-700)] mb-2">
          <HiArrowLeft className="w-3.5 h-3.5" /> Nazad na admin panel
        </Link>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Korisnici</h1>
        <p className="text-sm text-[var(--text-muted)]">{users.length} registrovanih naloga</p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-surface-muted)] border-b border-[var(--border-subtle)]">
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-[var(--text-secondary)]">Korisnik</th>
                <th className="text-left px-4 py-3 font-semibold text-[var(--text-secondary)] hidden sm:table-cell">Odred</th>
                <th className="text-left px-4 py-3 font-semibold text-[var(--text-secondary)] hidden md:table-cell">Email</th>
                <th className="text-center px-4 py-3 font-semibold text-[var(--text-secondary)]">Uloga</th>
                <th className="text-right px-4 py-3 font-semibold text-[var(--text-secondary)] hidden lg:table-cell">Registrovan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {users.map((user) => (
                <tr key={user.uid} className="hover:bg-[var(--bg-surface-hover)]/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {user.photoURL ? (
                        <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full object-cover" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[var(--forest-100)] text-[var(--forest-700)] flex items-center justify-center text-sm">
                          🧭
                        </div>
                      )}
                      <span className="font-semibold text-[var(--text-primary)]">{user.displayName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--text-secondary)] hidden sm:table-cell">
                    {user.troopName || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--text-muted)] hidden md:table-cell">
                    {user.email}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={user.role === 'admin' ? 'badge badge-amber' : 'badge badge-gray'}>
                      {user.role === 'admin' ? 'Admin' : 'Korisnik'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-[var(--text-muted)] hidden lg:table-cell">
                    {new Date(user.createdAt).toLocaleDateString('sr-RS')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {users.length === 0 && (
          <p className="text-center py-10 text-sm text-[var(--text-muted)]">
            Nema registrovanih korisnika.
          </p>
        )}
      </div>

      <div className="card p-4 mt-6 bg-[var(--forest-100)]/55 border-[var(--forest-200)]">
        <h3 className="font-semibold text-[var(--forest-700)] text-sm mb-1">
          ℹ️ Upravljanje admin privilegijama
        </h3>
        <p className="text-xs text-[var(--text-secondary)]">
          Admin uloga se dodeljuje isključivo preko Firebase Admin SDK skripte (Custom Claims + Firestore). Pogledaj{' '}
          <code className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            docs/ADMIN_SETUP.md
          </code>
          .
        </p>
      </div>
    </div>
  );
}
