import type { CSSProperties, ElementType } from 'react';

interface EditableLabelProps {
  labelId: string;
  defaultText: string;
  customText?: string;
  editMode: boolean;
  onChangeLabel: (labelId: string, text: string) => void;
  as?: ElementType;
  className?: string;
  style?: CSSProperties;
}

export function EditableLabel({
  labelId,
  defaultText,
  customText,
  editMode,
  onChangeLabel,
  as: Tag = 'span',
  className = '',
  style
}: EditableLabelProps) {
  const text = customText !== undefined ? customText : defaultText;

  return (
    <Tag
      className={className}
      style={style}
      data-editable-label=""
      contentEditable={editMode}
      suppressContentEditableWarning
      onBlur={(e: React.FocusEvent<HTMLElement>) => {
        if (editMode) {
          onChangeLabel(labelId, e.currentTarget.textContent || '');
        }
      }}
      onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
        if (editMode && e.key === 'Enter') {
          e.preventDefault();
          e.currentTarget.blur();
        }
      }}
    >
      {text}
    </Tag>
  );
}
