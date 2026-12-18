import { ConfirmDialog } from '../confirm-dialog/ConfirmDialog';
import type { PublishRequest } from './usePublishConfirm';
import './publish-confirm.css';

interface Props {
  request: PublishRequest | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/** «Esto quedará público»: lista lo que cualquiera podrá ver y descargar. Cancelar no guarda nada. */
export function PublishConfirmDialog({ request, onConfirm, onCancel }: Props) {
  return (
    <ConfirmDialog
      open={request !== null}
      title={request?.title ?? ''}
      message={
        request ? (
          <div className="publish-confirm">
            <p className="m-0">{request.intro}</p>
            {request.groups
              .filter((group) => group.items.length > 0)
              .map((group) => (
                <div key={group.label}>
                  <p className="publish-confirm__label">{group.label}</p>
                  <ul className="publish-confirm__list">
                    {group.items.map((item) => (
                      <li key={item.id}>
                        {item.name}
                        {item.detail ? (
                          <span className="text-color-secondary"> ({item.detail})</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            {request.note ? <p className="m-0 text-color-secondary">{request.note}</p> : null}
          </div>
        ) : null
      }
      confirmLabel={request?.confirmLabel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
