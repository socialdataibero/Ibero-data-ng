import { Skeleton } from '../skeleton/Skeleton';
import './survey-module.css';

/** Una encuesta plegada, como se ve al cargar la lista. */
export function SurveyModuleSkeleton() {
  return (
    <section className="survey-module" aria-hidden="true">
      <header className="survey-module__heading">
        <div className="survey-module__title">
          <Skeleton width="14rem" height="1.5rem" />
          <Skeleton width="16rem" height="1rem" />
        </div>
        <Skeleton width="18rem" height="1rem" />
      </header>
    </section>
  );
}
