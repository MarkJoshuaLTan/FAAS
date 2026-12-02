import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface SelectMenuProps<T extends string> {
  id?: string;
  value: T;
  options: ReadonlyArray<SelectOption<T>>;
  onChange: (value: T) => void;
  ariaLabel?: string;
  title?: string;
  variant?: 'inset' | 'raised';
  fullWidth?: boolean;
}

export function SelectMenu<T extends string>({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  title,
  variant = 'raised',
  fullWidth = false
}: SelectMenuProps<T>) {
  const [open, setOpen] = useState(false);
  const autoId = useId();
  const listboxId = `${id || autoId}-listbox`;
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const selected = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const idx = options.findIndex((o) => o.value === value);
        const dir = e.key === 'ArrowDown' ? 1 : -1;
        const nextIdx = (idx + dir + options.length) % options.length;
        onChange(options[nextIdx].value);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, options, value, onChange]);

  return (
    <div
      ref={wrapRef}
      className={`neu-select ${fullWidth ? 'neu-select-full' : ''} ${open ? 'is-open' : ''}`}
    >
      <button
        id={id}
        type="button"
        className={`neu-select-trigger neu-select-${variant}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        title={title}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="neu-select-value">{selected?.label}</span>
        <ChevronDown size={13} className="neu-select-chevron" aria-hidden="true" />
      </button>

      {open && (
        <ul className="neu-select-menu" id={listboxId} role="listbox" aria-label={ariaLabel}>
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={`neu-select-option ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <span>{opt.label}</span>
                  {isSelected && <Check size={13} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
