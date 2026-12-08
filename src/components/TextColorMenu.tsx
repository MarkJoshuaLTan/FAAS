import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Palette } from 'lucide-react';

interface ColorEntry {
  hex: string;
  name: string;
}

const THEME_BASE_COLORS: ReadonlyArray<ColorEntry> = [
  { hex: '#FFFFFF', name: 'White' },
  { hex: '#000000', name: 'Black' },
  { hex: '#E8E8E8', name: 'Light Gray' },
  { hex: '#0E2841', name: 'Dark Navy' },
  { hex: '#156082', name: 'Deep Teal' },
  { hex: '#E97132', name: 'Orange' },
  { hex: '#196B24', name: 'Forest Green' },
  { hex: '#0F9ED5', name: 'Sky Blue' },
  { hex: '#A02B93', name: 'Plum' },
  { hex: '#4EA72E', name: 'Green' }
];

// 5 tint/shade rows matching the 10 Theme Colors columns
const THEME_SHADE_ROWS: ReadonlyArray<ReadonlyArray<ColorEntry>> = [
  [
    { hex: '#F2F2F2', name: 'White, Darker 5%' },
    { hex: '#7F7F7F', name: 'Black, Lighter 50%' },
    { hex: '#D1D1D1', name: 'Light Gray, Darker 10%' },
    { hex: '#DAE9F8', name: 'Dark Navy, Lighter 80%' },
    { hex: '#C1E5F5', name: 'Deep Teal, Lighter 80%' },
    { hex: '#FBE3D6', name: 'Orange, Lighter 80%' },
    { hex: '#C2F1C8', name: 'Forest Green, Lighter 80%' },
    { hex: '#CAEEFB', name: 'Sky Blue, Lighter 80%' },
    { hex: '#F2CEEF', name: 'Plum, Lighter 80%' },
    { hex: '#DAF2D0', name: 'Green, Lighter 80%' }
  ],
  [
    { hex: '#D9D9D9', name: 'White, Darker 15%' },
    { hex: '#595959', name: 'Black, Lighter 35%' },
    { hex: '#AEAEAE', name: 'Light Gray, Darker 25%' },
    { hex: '#A6CAEC', name: 'Dark Navy, Lighter 60%' },
    { hex: '#83CBEB', name: 'Deep Teal, Lighter 60%' },
    { hex: '#F7C7AC', name: 'Orange, Lighter 60%' },
    { hex: '#84E291', name: 'Forest Green, Lighter 60%' },
    { hex: '#96DCF8', name: 'Sky Blue, Lighter 60%' },
    { hex: '#E59EDD', name: 'Plum, Lighter 60%' },
    { hex: '#B5E6A2', name: 'Green, Lighter 60%' }
  ],
  [
    { hex: '#BFBFBF', name: 'White, Darker 25%' },
    { hex: '#404040', name: 'Black, Lighter 25%' },
    { hex: '#757575', name: 'Light Gray, Darker 50%' },
    { hex: '#4D93D9', name: 'Dark Navy, Lighter 40%' },
    { hex: '#46B1E1', name: 'Deep Teal, Lighter 40%' },
    { hex: '#F1A983', name: 'Orange, Lighter 40%' },
    { hex: '#47D45A', name: 'Forest Green, Lighter 40%' },
    { hex: '#61CBF4', name: 'Sky Blue, Lighter 40%' },
    { hex: '#D86ECC', name: 'Plum, Lighter 40%' },
    { hex: '#8ED973', name: 'Green, Lighter 40%' }
  ],
  [
    { hex: '#A6A6A6', name: 'White, Darker 35%' },
    { hex: '#262626', name: 'Black, Lighter 15%' },
    { hex: '#3B3B3B', name: 'Light Gray, Darker 75%' },
    { hex: '#215F9A', name: 'Dark Navy, Darker 25%' },
    { hex: '#104861', name: 'Deep Teal, Darker 25%' },
    { hex: '#C04F15', name: 'Orange, Darker 25%' },
    { hex: '#13501B', name: 'Forest Green, Darker 25%' },
    { hex: '#0B76A0', name: 'Sky Blue, Darker 25%' },
    { hex: '#78206E', name: 'Plum, Darker 25%' },
    { hex: '#3B7D23', name: 'Green, Darker 25%' }
  ],
  [
    { hex: '#808080', name: 'White, Darker 50%' },
    { hex: '#0D0D0D', name: 'Black, Lighter 5%' },
    { hex: '#171717', name: 'Light Gray, Darker 90%' },
    { hex: '#163E64', name: 'Dark Navy, Darker 50%' },
    { hex: '#0A3041', name: 'Deep Teal, Darker 50%' },
    { hex: '#80350E', name: 'Orange, Darker 50%' },
    { hex: '#0C3512', name: 'Forest Green, Darker 50%' },
    { hex: '#074F6B', name: 'Sky Blue, Darker 50%' },
    { hex: '#50164A', name: 'Plum, Darker 50%' },
    { hex: '#275317', name: 'Green, Darker 50%' }
  ]
];

const STANDARD_COLORS: ReadonlyArray<ColorEntry> = [
  { hex: '#C00000', name: 'Dark Red' },
  { hex: '#FF0000', name: 'Red' },
  { hex: '#FFC000', name: 'Orange' },
  { hex: '#FFFF00', name: 'Yellow' },
  { hex: '#92D050', name: 'Light Green' },
  { hex: '#00B050', name: 'Green' },
  { hex: '#00B0F0', name: 'Light Blue' },
  { hex: '#0070C0', name: 'Blue' },
  { hex: '#002060', name: 'Dark Blue' },
  { hex: '#7030A0', name: 'Purple' }
];

interface TextColorMenuProps {
  value?: string;
  disabled: boolean;
  disabledTitle: string;
  onChange: (color: string | undefined) => void;
}

function normalizeHex(hex?: string): string {
  return (hex || '').trim().toUpperCase();
}

export function TextColorMenu({ value, disabled, disabledTitle, onChange }: TextColorMenuProps) {
  const [open, setOpen] = useState(false);
  const [lastColor, setLastColor] = useState('#C00000');
  const [recentColors, setRecentColors] = useState<string[]>([]);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const customInputRef = useRef<HTMLInputElement | null>(null);
  const popoverId = useId();

  const normalizedValue = normalizeHex(value);
  const indicatorColor = value || lastColor;

  useEffect(() => {
    if (disabled && open) setOpen(false);
  }, [disabled, open]);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current || !popoverRef.current) return;
    const updatePosition = () => {
      if (!triggerRef.current || !popoverRef.current) return;
      const anchor = triggerRef.current.getBoundingClientRect();
      const pop = popoverRef.current.getBoundingClientRect();
      const pad = 8;
      const left = Math.max(
        pad,
        Math.min(anchor.left, window.innerWidth - pop.width - pad)
      );
      const fitsBelow = anchor.bottom + 8 + pop.height <= window.innerHeight - pad;
      const top = fitsBelow
        ? anchor.bottom + 8
        : Math.max(pad, anchor.top - pop.height - 8);
      setPos({ left, top });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, recentColors.length]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  const applyColor = (hex: string, recordRecent = false) => {
    const clean = normalizeHex(hex);
    setLastColor(clean);
    if (recordRecent) {
      setRecentColors((prev) => [clean, ...prev.filter((c) => c !== clean)].slice(0, 10));
    }
    onChange(clean);
    setOpen(false);
  };

  const applyAutomatic = () => {
    onChange(undefined);
    setOpen(false);
  };

  const handleQuickApply = () => {
    if (disabled) return;
    onChange(indicatorColor);
  };

  return (
    <div ref={triggerRef} className={`color-split-control ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="tool-btn color-apply-btn"
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleQuickApply}
        title={disabled ? disabledTitle : `Font color (${indicatorColor})`}
        aria-label="Apply font color"
      >
        <span className="color-glyph-wrap" aria-hidden="true">
          <span className="color-glyph-a">A</span>
          <span
            className="color-glyph-bar"
            style={{ backgroundColor: indicatorColor }}
          />
        </span>
      </button>

      <button
        type="button"
        className={`tool-btn color-caret-btn ${open ? 'is-active' : ''}`}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popoverId}
        title={disabled ? disabledTitle : 'Choose font color'}
        aria-label="Font color palette"
      >
        <ChevronDown size={11} aria-hidden="true" />
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            className="color-popover no-print"
            role="dialog"
            aria-label="Font color picker"
            style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
          >
            <button
              type="button"
              className={`color-auto-btn ${!normalizedValue ? 'is-selected' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={applyAutomatic}
            >
              <span className="color-auto-swatch" aria-hidden="true" />
              <span className="color-auto-label">Automatic</span>
              {!normalizedValue && <Check size={13} className="color-auto-check" aria-hidden="true" />}
            </button>

            <div className="color-popover-divider" />

            <div className="color-section">
              <div className="color-section-title">Theme Colors</div>
              <div className="color-grid-row color-theme-base" role="group" aria-label="Base theme colors">
                {THEME_BASE_COLORS.map((c) => {
                  const selected = normalizedValue === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      className={`color-swatch ${selected ? 'is-selected' : ''} ${
                        c.hex === '#FFFFFF' ? 'is-light-swatch' : ''
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                      aria-label={c.name}
                      aria-pressed={selected}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyColor(c.hex)}
                    />
                  );
                })}
              </div>

              <div className="color-shade-matrix" role="group" aria-label="Theme color shades">
                {THEME_SHADE_ROWS.map((shadeRow, rIdx) => (
                  <div key={rIdx} className="color-grid-row color-shade-row">
                    {shadeRow.map((c) => {
                      const selected = normalizedValue === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          className={`color-swatch color-swatch-shade ${selected ? 'is-selected' : ''}`}
                          style={{ backgroundColor: c.hex }}
                          title={c.name}
                          aria-label={c.name}
                          aria-pressed={selected}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyColor(c.hex)}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="color-popover-divider" />

            <div className="color-section">
              <div className="color-section-title">Standard Colors</div>
              <div className="color-grid-row" role="group" aria-label="Standard colors">
                {STANDARD_COLORS.map((c) => {
                  const selected = normalizedValue === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      className={`color-swatch ${selected ? 'is-selected' : ''}`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                      aria-label={c.name}
                      aria-pressed={selected}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applyColor(c.hex)}
                    />
                  );
                })}
              </div>
            </div>

            {recentColors.length > 0 && (
              <>
                <div className="color-popover-divider" />
                <div className="color-section">
                  <div className="color-section-title">Recent Colors</div>
                  <div className="color-grid-row" role="group" aria-label="Recent custom colors">
                    {recentColors.map((hex) => {
                      const selected = normalizedValue === hex;
                      return (
                        <button
                          key={hex}
                          type="button"
                          className={`color-swatch ${selected ? 'is-selected' : ''}`}
                          style={{ backgroundColor: hex }}
                          title={hex}
                          aria-label={`Custom color ${hex}`}
                          aria-pressed={selected}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => applyColor(hex)}
                        />
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <div className="color-popover-divider" />

            <div className="color-footer">
              <button
                type="button"
                className="color-more-btn"
                onClick={() => customInputRef.current?.click()}
              >
                <Palette size={14} aria-hidden="true" />
                <span>More Colors...</span>
                <span className="color-hex-chip">
                  <span
                    className={`color-hex-dot ${!value ? 'is-auto' : ''}`}
                    style={value ? { backgroundColor: value } : undefined}
                    aria-hidden="true"
                  />
                  {normalizedValue || 'AUTO'}
                </span>
              </button>
              <input
                ref={customInputRef}
                type="color"
                className="color-native-input"
                aria-label="Pick custom font color"
                value={/^#[0-9A-F]{6}$/.test(normalizedValue) ? normalizedValue : lastColor}
                onChange={(e) => {
                  const picked = normalizeHex(e.target.value);
                  setLastColor(picked);
                  setRecentColors((prev) => [picked, ...prev.filter((c) => c !== picked)].slice(0, 10));
                  onChange(picked);
                }}
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
