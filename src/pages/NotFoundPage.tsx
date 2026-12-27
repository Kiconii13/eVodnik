import { Link } from 'react-router-dom';
import { CompassIcon } from '../components/NaturalMotifs';

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4 animate-fade-up">
      <div className="text-[var(--forest-700)] mb-4">
        <CompassIcon className="w-20 h-20" />
      </div>
      <span className="badge badge-wood mb-2">Greška 404</span>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] mb-2">
        Izgleda da smo skrenuli sa staze
      </h1>
      <p className="text-sm text-[var(--text-muted)] max-w-md mb-6">
        Stranica koju tražiš ne postoji ili je premeštena na drugu lokaciju. Proveri kompas i vrati se na početnu.
      </p>
      <div className="flex gap-3">
        <Link to="/" className="btn btn-primary">
          Nazad na početnu
        </Link>
        <Link to="/activities" className="btn btn-secondary">
          Biblioteka aktivnosti
        </Link>
      </div>
    </div>
  );
}
