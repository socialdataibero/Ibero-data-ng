import { CardsSectionSkeleton } from '../../shared/cards-section/CardsSectionSkeleton';
import { SkeletonStatus } from '../../shared/skeleton/SkeletonStatus';
import { SurveyModuleSkeleton } from '../../shared/survey-module/SurveyModuleSkeleton';
import './harmonizer-home.css';

const ITEMS = 5;

export function HarmonizerHomeListSkeleton() {
  return (
    <SkeletonStatus label="Cargando encuestas…" className="c-harmonizer-home__list">
      {Array.from({ length: ITEMS }, (_, index) => (
        <SurveyModuleSkeleton key={index} />
      ))}
    </SkeletonStatus>
  );
}

export function HarmonizerHomeSkeleton() {
  return (
    <CardsSectionSkeleton className="c-harmonizer-home">
      <HarmonizerHomeListSkeleton />
    </CardsSectionSkeleton>
  );
}
