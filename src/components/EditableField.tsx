import type { CSSProperties } from 'react';
import type { FieldStyle } from '../types/faas';
import type { CalcTrigger } from '../utils/calculations';

interface EditableFieldProps {
  fieldKey: string;
  ariaLabel?: string;
  value: string;
  onChange: (key: string, value: string, calcTrigger?: CalcTrigger) => void;
  onFocusField: (key: string) => void;
  fieldStyle?: FieldStyle;
  isActive?: boolean;
  calcTrigger?: CalcTrigger;
  multiline?: boolean;
  rows?: number;
  className?: string;
  style?: CSSProperties;
  placeholder?: string;
  preprinted?: boolean;
}

export function EditableField({
  fieldKey,
  ariaLabel,
  value,
  onChange,
  onFocusField,
  fieldStyle,
  isActive,
  calcTrigger,
  multiline = false,
  rows = 2,
  className = '',
  style,
  placeholder,
  preprinted = false
}: EditableFieldProps) {
  const inlineStyle: CSSProperties = {
    ...style,
    ...(fieldStyle?.bold !== undefined ? { fontWeight: fieldStyle.bold ? 700 : 400 } : {}),
    ...(fieldStyle?.italic !== undefined ? { fontStyle: fieldStyle.italic ? 'italic' : 'normal' } : {}),
    ...(fieldStyle?.uppercase !== undefined
      ? { textTransform: fieldStyle.uppercase ? 'uppercase' : 'none' }
      : {}),
    ...(fieldStyle?.align ? { textAlign: fieldStyle.align } : {}),
    ...(fieldStyle?.fontSize ? { fontSize: `${fieldStyle.fontSize}px` } : {}),
    ...(fieldStyle?.color ? { color: fieldStyle.color } : {})
  };

  const activeCls = isActive ? 'is-active-field' : '';

  if (multiline) {
    return (
      <textarea
        aria-label={ariaLabel || fieldKey}
        data-field-key={fieldKey}
        className={`f-textarea ${className} ${activeCls}`.trim()}
        rows={rows}
        value={value}
        placeholder={placeholder}
        style={inlineStyle}
        onFocus={() => onFocusField(fieldKey)}
        onChange={(e) => onChange(fieldKey, e.target.value, calcTrigger)}
      />
    );
  }

  return (
    <input
      type="text"
      aria-label={ariaLabel || fieldKey}
      data-field-key={fieldKey}
      className={`f-input ${className} ${activeCls}`.trim()}
      data-preprinted={preprinted ? '1' : undefined}
      value={value}
      placeholder={placeholder}
      style={inlineStyle}
      onFocus={() => onFocusField(fieldKey)}
      onChange={(e) => onChange(fieldKey, e.target.value, calcTrigger)}
    />
  );
}
