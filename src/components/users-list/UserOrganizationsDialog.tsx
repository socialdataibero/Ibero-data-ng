import { useEffect, useId, useRef, type MouseEvent, type SyntheticEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'sectei-library';
import { ORG_ROLE_LABEL, type Account } from '../../core/models/user.model';
import './user-card.css';

interface Props {
  /** La cuenta cuyas organizaciones se muestran; `null` lo cierra. */
  account: Account | null;
  onClose: () => void;
}

/**
 * Las organizaciones de una cuenta y su rol en cada una. La lista va en `.modal-body` de la
 * librería, que tiene altura máxima y se desliza por dentro: con muchas organizaciones el diálogo
 * no crece más allá de la pantalla.
 */
export function UserOrganizationsDialog({ account, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const open = account !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (open) {
      if (!dialog.open) dialog.showModal();
      document.body.classList.add('overflow-hidden');
    } else if (dialog.open) {
      dialog.close();
    }
    return () => document.body.classList.remove('overflow-hidden');
  }, [open]);

  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onClose();
  };

  // Un clic en el fondo (fuera del contenido) también lo cierra.
  const onClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal modal-small user-orgs-dialog"
      aria-labelledby={titleId}
      onCancel={onCancel}
      onClick={onClick}
    >
      {account ? (
        <div className="modal-container">
          <div className="modal-header">
            <h2 id={titleId} className="modal-title">
              Organizaciones de {account.fullName}
            </h2>
            <p className="user-orgs-dialog__subtitle">{account.email}</p>
          </div>

          <div className="modal-body user-orgs-dialog__body">
            <table className="table-condensed">
              <thead>
                <tr>
                  <th scope="col">Organización</th>
                  <th scope="col">Rol</th>
                </tr>
              </thead>
              <tbody>
                {account.memberships.map(({ organization, role }) => (
                  <tr key={organization.id}>
                    <td>
                      <Link to={`/organizations/${organization.id}`}>{organization.name}</Link>
                    </td>
                    <td>{ORG_ROLE_LABEL[role]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="modal-footer">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
