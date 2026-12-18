import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import libraryCss from 'sectei-library/style.css?raw';
import type { Account } from '../../core/models/user.model';
import { UserCard } from './UserCard';
import { UserOrganizationsDialog } from './UserOrganizationsDialog';
import { account } from './users-list.testing';

function html(element: ReactElement): string {
  return renderToStaticMarkup(<MemoryRouter>{element}</MemoryRouter>);
}

function card(target: Account, isMe = false): string {
  return html(
    <UserCard account={target} isMe={isMe} onAction={vi.fn()} onShowOrganizations={vi.fn()} />,
  );
}

/** Las reglas de `.modal-body` en el CSS de la librería enlazada. */
function libraryModalBodyRules(): string {
  return [...libraryCss.matchAll(/dialog\.modal \.modal-container \.modal-body\s*\{([^}]*)\}/g)]
    .map((match) => match[1])
    .join('\n');
}

describe('UserCard', () => {
  it('sin organizaciones dice «Sin organización» y no ofrece el enlace', () => {
    const markup = card(account({ organizations: 0 }));
    expect(markup).toContain('Sin organización');
    expect(markup).not.toContain('user-card__orgs-link');
    expect(markup).not.toMatch(/\d+ organizaci/);
  });

  it('con organizaciones muestra el conteo como enlace que abre un diálogo', () => {
    expect(card(account({ organizations: 1 }))).toContain('>1 organización</button>');
    const markup = card(account({ organizations: 10 }));
    expect(markup).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*>10 organizaciones<\/button>/);
    expect(markup).not.toContain('Sin organización');
  });

  it('la cuenta de quien mira lleva «tú» y no tiene menú ⋯', () => {
    const mine = card(account(), true);
    expect(mine).toContain('<span class="user-card__me">tú</span>');
    expect(mine).not.toContain('aria-haspopup="menu"');

    const other = card(account());
    expect(other).not.toContain('class="user-card__me"');
    expect(other).toContain('aria-label="Acciones de Ana Torres"');
    expect(other).toContain('aria-haspopup="menu"');
  });

  it('con contraseña temporal muestra «Activa» y la pastilla «Contraseña temporal»', () => {
    const markup = card(account({ mustChangePassword: true }));
    expect(markup).toContain('<span class="status-badge status-badge--success">Activa</span>');
    expect(markup).toContain(
      '<span class="status-badge status-badge--warning">Contraseña temporal</span>',
    );
    expect(card(account())).not.toContain('Contraseña temporal');
  });

  it('una cuenta desactivada dice «Desactivada» en vez de «Activa»', () => {
    const markup = card(account({ isActive: false }));
    expect(markup).toContain('status-badge--neutral">Desactivada</span>');
    expect(markup).not.toContain('>Activa<');
  });
});

describe('UserOrganizationsDialog', () => {
  it('con 10 organizaciones las lista en dos columnas dentro del cuerpo que se desliza', () => {
    const markup = html(
      <UserOrganizationsDialog account={account({ organizations: 10 })} onClose={vi.fn()} />,
    );

    expect(markup).toMatch(/<th scope="col">Organización<\/th><th scope="col">Rol<\/th>/);
    const body = markup.match(/<div class="modal-body[^"]*">([\s\S]*?)<\/div>/);
    expect(body).not.toBeNull();
    expect(body![1].match(/<tr>/g)).toHaveLength(11); // encabezado + 10 organizaciones
    expect(body![1]).toContain('Organización 10');
    expect(body![1]).toContain('<td>Administrador</td>');
    expect(markup).toMatch(/<div class="modal-footer">[\s\S]*Cerrar/);

    // `.modal-body` es de la librería: tiene altura máxima y se desliza por dentro.
    const rules = libraryModalBodyRules();
    expect(rules).toMatch(/max-height:/);
    expect(rules).toMatch(/overflow-y:\s*auto/);
  });

  it('cerrado no muestra contenido', () => {
    const markup = html(<UserOrganizationsDialog account={null} onClose={vi.fn()} />);
    expect(markup).not.toContain('modal-body');
  });
});
