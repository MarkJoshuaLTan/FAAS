import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  Crop,
  ImageOff,
  ImagePlus,
  Maximize2,
  RefreshCw,
  RotateCcw
} from 'lucide-react';

interface SketchImageContextMenuProps {
  x: number;
  y: number;
  isCropped: boolean;
  isDefaultLayout: boolean;
  onCrop: () => void;
  onResetCrop: () => void;
  onFitToCanvas: () => void;
  onCenter: () => void;
  onResetImage: () => void;
  onReplaceImage: () => void;
  onRemoveImage: () => void;
  onClose: () => void;
}

export function SketchImageContextMenu({
  x,
  y,
  isCropped,
  isDefaultLayout,
  onCrop,
  onResetCrop,
  onFitToCanvas,
  onCenter,
  onResetImage,
  onReplaceImage,
  onRemoveImage,
  onClose
}: SketchImageContextMenuProps) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 8;
    const left =
      x + rect.width > window.innerWidth - pad
        ? Math.max(pad, x - rect.width)
        : Math.max(pad, x);
    const top =
      y + rect.height > window.innerHeight - pad
        ? Math.max(pad, y - rect.height)
        : Math.max(pad, y);
    setPos({ left, top });
  }, [x, y]);

  useEffect(() => {
    const firstItem = menuRef.current?.querySelector<HTMLButtonElement>(
      'button[role="menuitem"]:not(:disabled)'
    );
    firstItem?.focus({ preventScroll: true });

    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onWindowBlur = () => onClose();
    const onWindowResize = () => onClose();

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('resize', onWindowResize);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onWindowResize);
    };
  }, [onClose]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      return;
    }

    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)') || []
    );
    if (items.length === 0) return;

    const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(currentIdx + 1) % items.length].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(currentIdx - 1 + items.length) % items.length].focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0].focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1].focus();
    }
  };

  const runAction = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Image actions"
      className="sketch-context-menu"
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      onKeyDown={handleKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      <button
        type="button"
        role="menuitem"
        className="sketch-context-item"
        onClick={() => runAction(onCrop)}
      >
        <Crop size={14} aria-hidden="true" />
        <span>Crop</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className="sketch-context-item"
        disabled={!isCropped}
        onClick={() => runAction(onResetCrop)}
      >
        <RotateCcw size={14} aria-hidden="true" />
        <span>Reset Crop</span>
      </button>

      <div className="sketch-context-sep" role="separator" />

      <button
        type="button"
        role="menuitem"
        className="sketch-context-item"
        onClick={() => runAction(onFitToCanvas)}
      >
        <Maximize2 size={14} aria-hidden="true" />
        <span>Fit to Canvas</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className="sketch-context-item"
        onClick={() => runAction(onCenter)}
      >
        <AlignCenter size={14} aria-hidden="true" />
        <span>Center on Canvas</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className="sketch-context-item"
        disabled={isDefaultLayout}
        onClick={() => runAction(onResetImage)}
      >
        <RefreshCw size={14} aria-hidden="true" />
        <span>Reset Image</span>
      </button>

      <div className="sketch-context-sep" role="separator" />

      <button
        type="button"
        role="menuitem"
        className="sketch-context-item"
        onClick={() => runAction(onReplaceImage)}
      >
        <ImagePlus size={14} aria-hidden="true" />
        <span>Replace Image...</span>
      </button>

      <button
        type="button"
        role="menuitem"
        className="sketch-context-item is-danger"
        onClick={() => runAction(onRemoveImage)}
      >
        <ImageOff size={14} aria-hidden="true" />
        <span>Remove Image</span>
      </button>
    </div>
  );
}
