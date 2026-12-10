import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

/** Router state the survey form leaves behind so the list can confirm what happened. */
export interface SurveySavedState {
  surveySaved: { id: string; name: string; created: boolean };
}

/** Confirms a created or edited survey on the list and points to the next step. */
export function SurveySavedNotice() {
  const location = useLocation();
  const navigate = useNavigate();
  const [saved] = useState(() => (location.state as Partial<SurveySavedState> | null)?.surveySaved);

  // Shown once: drop it from history so a reload or "back" does not confirm it again.
  useEffect(() => {
    if (saved) {
      void navigate(
        { pathname: location.pathname, search: location.search },
        { replace: true, state: null },
      );
    }
  }, [saved, navigate, location.pathname, location.search]);

  if (!saved) return null;
  return (
    <p className="c-harmonizer-home__notice" role="status">
      {saved.created ? (
        <>
          Encuesta «{saved.name}» creada.{' '}
          <Link to={`/harmonizer/upload?survey=${encodeURIComponent(saved.id)}`}>
            Sube su primera edición
          </Link>
          .
        </>
      ) : (
        <>Cambios de la encuesta «{saved.name}» guardados.</>
      )}
    </p>
  );
}
