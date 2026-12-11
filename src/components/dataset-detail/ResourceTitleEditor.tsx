import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Button } from 'sectei-library';
import { errorMessage } from '../../core/api/http';
import type { Resource } from '../../core/models/resource.model';

interface ResourceTitleEditorProps {
  resource: Resource;
  /** Saves the title (blank takes it away); rejects when the server does. */
  onSave: (resourceId: string, title: string) => Promise<void>;
}

/**
 * «Editar título» of the selected resource. Use it with `key={resource.id}`: another resource
 * starts with its form closed.
 */
export function ResourceTitleEditor({ resource, onSave }: ResourceTitleEditorProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const openRef = useRef<HTMLDivElement>(null);
  const wasEditing = useRef(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Focus goes into the form when it opens, and back to its button when it closes.
  useEffect(() => {
    if (editing) inputRef.current?.select();
    else if (wasEditing.current) openRef.current?.querySelector('button')?.focus();
    wasEditing.current = editing;
  }, [editing]);

  const open = () => {
    setTitle(resource.title ?? '');
    setSaved(false);
    setError(null);
    setEditing(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(resource.id, title.trim());
      setSaved(true);
      setEditing(false);
    } catch (err) {
      setError(errorMessage(err, 'No se pudo guardar el título.'));
    } finally {
      setSaving(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !saving) setEditing(false);
  };

  if (!editing) {
    return (
      <div ref={openRef} className="c-dataset-detail__title-editor">
        <Button type="button" variant="secondary" icon="pictogram-edit" onClick={open}>
          {resource.title ? 'Editar título' : 'Agregar título'}
        </Button>
        <p className="c-dataset-detail__success" role="status">
          {saved ? (resource.title ? 'Se guardó el título.' : 'Se quitó el título.') : ''}
        </p>
      </div>
    );
  }

  return (
    <form className="c-dataset-detail__title-editor" onSubmit={submit} onKeyDown={onKeyDown}>
      <label className="c-dataset-detail__label" htmlFor={id}>
        Título del recurso
      </label>
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={200}
        aria-describedby={`${id}-help`}
      />
      <p id={`${id}-help`} className="c-dataset-detail__help">
        Si lo dejas vacío, se muestra el nombre del archivo: {resource.filename}
      </p>
      {error ? (
        <p className="c-dataset-detail__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="c-dataset-detail__header-actions">
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar título'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setEditing(false)}
          disabled={saving}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
