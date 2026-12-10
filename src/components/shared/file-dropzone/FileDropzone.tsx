import { useRef, useState, type DragEvent } from 'react';
import { sizeInMegabytes } from '../../../core/utils/file-size';
import './file-dropzone.css';

interface Props {
  /** `id` del campo: la etiqueta visible lo apunta con `htmlFor`. */
  id: string;
  file: File | null;
  onChange: (file: File | null) => void;
  /** Extensiones aceptadas, como en `<input accept>`: «.xls,.xlsx,.csv». También se muestran. */
  accept: string;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * Selector de un archivo: se arrastra o se elige. El campo es el `<input type="file">` del
 * navegador, oculto a la vista, así que funciona igual con teclado y lector de pantalla. Un archivo
 * arrastrado no pasa por `accept`: quien lo usa valida el tipo y el tamaño.
 */
export function FileDropzone({
  id,
  file,
  onChange,
  accept,
  disabled = false,
  required = false,
  invalid = false,
  describedBy,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const onDragOver = (event: DragEvent) => {
    event.preventDefault();
    if (!disabled) setDragging(true);
  };
  const onDragLeave = (event: DragEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
  };
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files[0];
    if (dropped && !disabled) onChange(dropped);
  };

  const classes = [
    'file-dropzone',
    dragging ? 'file-dropzone--dragging' : '',
    file ? 'file-dropzone--filled' : '',
    invalid ? 'file-dropzone--invalid' : '',
    disabled ? 'file-dropzone--disabled' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        className="a11y-sr-only"
        disabled={disabled}
        aria-required={required}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(event) => {
          const chosen = event.target.files?.[0];
          // Sin esto, volver a elegir el mismo archivo después de quitarlo no avisa.
          event.target.value = '';
          if (chosen) onChange(chosen);
        }}
      />
      <label htmlFor={id} className="file-dropzone__pick">
        <span
          className={file ? 'pictogram-document' : 'pictogram-file-upload'}
          aria-hidden="true"
        />
        {file ? (
          <span className="file-dropzone__text">
            <span className="file-dropzone__name" title={file.name}>
              {file.name}
            </span>
            <span className="file-dropzone__note">{sizeInMegabytes(file.size)}</span>
          </span>
        ) : (
          <span className="file-dropzone__text">
            <span>
              Arrastra o <span className="file-dropzone__link">elige un archivo</span>
            </span>
            <span className="file-dropzone__note">{accept.split(',').join(' ')}</span>
          </span>
        )}
      </label>
      {file ? (
        <button
          type="button"
          className="file-dropzone__remove"
          aria-label={`Quitar ${file.name}`}
          disabled={disabled}
          onClick={() => {
            onChange(null);
            inputRef.current?.focus();
          }}
        >
          <span className="pictogram-close" aria-hidden="true" />
        </button>
      ) : null}
      <span className="a11y-sr-only" role="status">
        {file ? `Archivo elegido: ${file.name}` : ''}
      </span>
    </div>
  );
}
