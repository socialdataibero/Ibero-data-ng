import { Button } from 'sectei-library';
import { useHarmonizerListHref } from '../../../core/hooks/useHarmonizerListHref';
import { EmptyState } from '../empty-state/EmptyState';
import { PageHeader } from '../page-header/PageHeader';

interface Props {
  /** The address is that of an edition, not of a whole survey. */
  edition?: boolean;
}

/**
 * Shown for a survey (or edition) that does not exist or that the user cannot see. The text names
 * both cases because the server answers the same 404 on purpose: it does not reveal that a survey
 * of another organization exists.
 */
export function SurveyNotFound({ edition = false }: Props) {
  const listHref = useHarmonizerListHref();
  const subject = edition ? 'edición' : 'encuesta';

  return (
    <div>
      <PageHeader
        title={edition ? 'Edición no encontrada' : 'Encuesta no encontrada'}
        crumbs={[
          { label: 'Inicio', href: '/dashboard' },
          { label: 'Armonizador', href: listHref },
          { label: 'No encontrada' },
        ]}
      />
      <section className="container width-fixed">
        <EmptyState
          icon="pictogram-layers"
          title={`Esta ${subject} no existe o no tienes acceso`}
          actions={
            <Button type="button" variant="primary" icon="pictogram-arrow-left" href={listHref}>
              Ver encuestas
            </Button>
          }
        >
          Puede que se haya borrado, que la dirección esté mal escrita o que sea de una organización
          a la que no perteneces. Si la necesitas, pide acceso a quien administra la organización.
        </EmptyState>
      </section>
    </div>
  );
}
