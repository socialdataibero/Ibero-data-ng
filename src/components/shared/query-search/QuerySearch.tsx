import { useEffect, useRef, useState, type FormEvent } from 'react';

interface Props {
  /** La búsqueda aplicada (por ejemplo, la de la URL). El campo la muestra y la sigue si cambia. */
  value: string;
  onSearch: (text: string) => void;
  id: string;
  placeholder?: string;
  label?: string;
}

/**
 * Buscador con el mismo marcado y las mismas clases que el `SearchField` de sectei-library, así
 * que se ve igual que en Organizaciones y Conjuntos de datos y busca igual (Enter o la lupa).
 * Existe porque aquél no puede empezar con un texto ni avisa al borrarlo: este arranca con la
 * búsqueda de la URL, y la «X» también quita la búsqueda.
 */
export function QuerySearch({ value, onSearch, id, placeholder, label = 'Buscar' }: Props) {
  const [text, setText] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setText(value), [value]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(text.trim());
  };

  const clear = () => {
    setText('');
    if (value) onSearch('');
    inputRef.current?.focus();
  };

  return (
    <form className="search-field" role="search" onSubmit={submit}>
      <label htmlFor={id} className="a11y-sr-only">
        {label}
      </label>
      <input
        id={id}
        ref={inputRef}
        type="search"
        className="search-field-input"
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoComplete="off"
      />
      {text.trim() ? (
        <button
          type="button"
          className="button button-pictogram button-bare-secondary search-field-clear"
          aria-label="Borrar la búsqueda"
          onClick={clear}
        >
          <span className="pictogram-close" aria-hidden="true" />
        </button>
      ) : null}
      <button
        type="submit"
        className="button button-primary button-pictogram search-field-submit"
        aria-label="Buscar"
      >
        <span className="pictogram-search" aria-hidden="true" />
      </button>
    </form>
  );
}
