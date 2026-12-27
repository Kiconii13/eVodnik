import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useEffect, useState } from 'react';
import { FcGoogle } from 'react-icons/fc';
import { ScoutEmblem } from '../components/NaturalMotifs';
import { Loading } from '../components/CommonStates';

export function LoginPage() {
  const { firebaseUser, signInWithGoogle, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as { from?: string })?.from || '/dashboard';

  useEffect(() => {
    if (firebaseUser && !loading) {
      navigate(from, { replace: true });
    }
  }, [firebaseUser, loading, navigate, from]);

  async function handleGoogleLogin() {
    setSigningIn(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setError('Prozor za prijavu je zatvoren pre završetka.');
      } else if (code === 'auth/popup-blocked') {
        setError('Pregledač je blokirao pop-up prozor za Google prijavu. Dozvoli pop-up i pokušaj ponovo.');
      } else {
        setError('Prijava nije uspela. Proveri internet konekciju i pokušaj ponovo.');
      }
    } finally {
      setSigningIn(false);
    }
  }

  if (loading) return <Loading message="Pripremam logorski sto..." />;
  if (firebaseUser) return null;

  return (
    <div className="max-w-md mx-auto px-4 py-14 sm:py-20 animate-fade-up">
      <div className="text-center mb-7">
        <ScoutEmblem className="w-16 h-16 mx-auto shadow-lg" />
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] mt-4">
          Prijavi se na eVodnik
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-2">
          Otvori svoj terenski dnevnik — kreiraj, prilagodi i čuvaj aktivnosti i sastanke.
        </p>
      </div>

      <div className="card card-wood-top p-6 sm:p-7">
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-[#FCECEB] dark:bg-[#3A1D1B] border border-[#F3C6C1] dark:border-[#5E2E2B] text-xs font-medium text-[#9A3328] dark:text-[#F4A39B]">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={signingIn}
          onClick={handleGoogleLogin}
          className="w-full btn btn-secondary py-3.5 text-sm font-semibold rounded-xl gap-3"
        >
          <FcGoogle className="w-5 h-5" />
          <span>{signingIn ? 'Povezivanje...' : 'Prijavi se Google nalogom'}</span>
        </button>

        <div className="mt-6 pt-5 border-t border-[var(--border-subtle)]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--wood-600)] mb-3">
            Šta dobijaš prijavom?
          </h3>
          <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
            <li className="flex items-start gap-2.5">
              <span className="text-[var(--forest-600)] font-bold">✓</span>
              Kreiranje i objavljivanje aktivnosti sa prilozima
            </li>
            <li className="flex items-start gap-2.5">
              <span className="text-[var(--forest-600)] font-bold">✓</span>
              Interaktivni sastavljač sastanaka i automatska lista opreme
            </li>
            <li className="flex items-start gap-2.5">
              <span className="text-[var(--forest-600)] font-bold">✓</span>
              Kloniranje tuđih planova u svoje nacrte
            </li>
            <li className="flex items-start gap-2.5">
              <span className="text-[var(--forest-600)] font-bold">✓</span>
              Čuvanje omiljenih aktivnosti i sastanaka
            </li>
          </ul>
        </div>

        <p className="text-xs text-[var(--text-muted)] text-center mt-6">
          Pregledanje javnih aktivnosti, tajmer i štampa otvoreni su za sve bez prijave.
        </p>
      </div>
    </div>
  );
}
