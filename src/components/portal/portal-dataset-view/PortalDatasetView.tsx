import { Link } from 'react-router-dom';
import { Button } from 'sectei-library';
import { PortalDatasetHeader } from '../portal-dataset-header/PortalDatasetHeader';
import { PortalDatasetViewSkeleton } from './PortalDatasetViewSkeleton';
import { usePortalDatasetView } from './usePortalDatasetView';
import { publicErrorMessage } from '../../../core/api/http';
import { useDocumentTitle } from '../../../core/hooks/useDocumentTitle';
import './portal-dataset-view.css';

function Unavailable({ message }: { message: string }) {
  useDocumentTitle('Conjunto de datos');
  return (
    <main id="main-content">
      <section className="container width-fixed" style={{ paddingBlock: '3rem' }}>
        <p role="alert" className="text-color-secondary">
          {message}
        </p>
        <Link className="hyperlink" to="/data?type=datasets">
          Ver los conjuntos de datos públicos
        </Link>
      </section>
    </main>
  );
}

export default function PortalDatasetView() {
  const {
    loading,
    dataset,
    notFound,
    error,
    organization,
    lastUpdated,
    files,
    info,
    analyses,
    newerVersion,
  } = usePortalDatasetView();

  if (loading) return <PortalDatasetViewSkeleton />;
  if (notFound) {
    return <Unavailable message="No encontramos este conjunto de datos entre los públicos." />;
  }
  if (error || !dataset) {
    return (
      <Unavailable
        message={publicErrorMessage(
          error,
          'No se pudo cargar el conjunto de datos. Intenta de nuevo más tarde.',
        )}
      />
    );
  }

  const title = dataset.title || dataset.name;

  return (
    <main id="main-content" className="c-portal-dataset">
      <PortalDatasetHeader
        title={title}
        label="Conjunto de datos"
        source={dataset.source_org || organization}
        institution={organization}
        lastUpdated={lastUpdated}
        breadcrumbs={[
          { label: 'Inicio', href: '/' },
          { label: 'Datos', href: '/data?type=datasets' },
          { label: title },
        ]}
      />

      <div className="container width-fixed c-portal-dataset__body">
        {newerVersion ? (
          <p className="c-portal-dataset__notice">
            Hay una versión más reciente de estos datos:{' '}
            <Link className="hyperlink" to={newerVersion.href}>
              {newerVersion.title}
            </Link>
          </p>
        ) : null}

        {dataset.notes ? <p className="c-portal-dataset__description">{dataset.notes}</p> : null}

        <section aria-labelledby="dataset-files-title">
          <h2 id="dataset-files-title" className="c-portal-dataset__title">
            Archivos
          </h2>
          {files.length > 0 ? (
            <>
              <p className="c-portal-dataset__help">
                Puedes descargarlos sin cuenta. Están en formato Parquet, que se abre con Python, R,
                DuckDB y otras herramientas de análisis.
              </p>
              <ul className="c-portal-dataset__files">
                {files.map((file) => (
                  <li key={file.id} className="c-portal-dataset__file">
                    <div className="c-portal-dataset__file-text">
                      <p className="c-portal-dataset__file-name">{file.name}</p>
                      <p className="c-portal-dataset__file-detail">{file.detail}</p>
                    </div>
                    <Button
                      variant="secondary"
                      href={file.url}
                      icon="pictogram-file-download"
                      aria-label={`Descargar ${file.name}`}
                    >
                      Descargar
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="c-portal-dataset__help">
              Este conjunto de datos todavía no tiene archivos.
            </p>
          )}
        </section>

        {analyses.length > 0 ? (
          <section aria-labelledby="dataset-analyses-title">
            <h2 id="dataset-analyses-title" className="c-portal-dataset__title">
              Análisis con estos datos
            </h2>
            <ul className="c-portal-dataset__analyses">
              {analyses.map((analysis) => (
                <li key={analysis.name}>
                  <Link className="hyperlink" to={analysis.href}>
                    {analysis.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="dataset-info-title">
          <h2 id="dataset-info-title" className="c-portal-dataset__title">
            Información
          </h2>
          <dl className="c-portal-dataset__info">
            {info.map((row) => (
              <div key={row.label} className="c-portal-dataset__info-row">
                <dt>{row.label}</dt>
                <dd>
                  {!row.href ? (
                    row.value
                  ) : row.external ? (
                    <a
                      className="hyperlink c-portal-dataset__external"
                      href={row.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${row.value} (se abre en otra pestaña)`}
                    >
                      {row.value}
                      <span className="pictogram-link-external" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link className="hyperlink" to={row.href}>
                      {row.value}
                    </Link>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </main>
  );
}
