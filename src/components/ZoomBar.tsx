import { Minus, Plus } from 'lucide-react';

interface ZoomBarProps {
  zoom: number;
  onChange: (zoom: number) => void;
}

const MIN_ZOOM = 50;
const MAX_ZOOM = 150;
const STEP = 5;

export function ZoomBar({ zoom, onChange }: ZoomBarProps) {
  const pct = Math.round(zoom * 100);
  const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, pct));
  const fillPct = ((clamped - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)) * 100;

  const setPct = (next: number) => {
    const bounded = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
    onChange(Number((bounded / 100).toFixed(2)));
  };

  return (
    <div className="zoom-bar no-print" role="region" aria-label="Document zoom">
      <button
        type="button"
        className="zoom-step-btn"
        onClick={() => setPct(clamped - 10)}
        disabled={clamped <= MIN_ZOOM}
        aria-label="Zoom out"
        title="Zoom out (-10%)"
      >
        <Minus size={12} />
      </button>

      <div className="zoom-slider-wrap">
        <span className="zoom-center-tick" aria-hidden="true" />
        <input
          type="range"
          className="zoom-slider"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={STEP}
          value={clamped}
          style={{ '--zoom-fill': `${fillPct}%` } as React.CSSProperties}
          onChange={(e) => setPct(Number(e.target.value))}
          aria-label="Zoom slider"
          title={`Zoom: ${clamped}%`}
        />
      </div>

      <button
        type="button"
        className="zoom-step-btn"
        onClick={() => setPct(clamped + 10)}
        disabled={clamped >= MAX_ZOOM}
        aria-label="Zoom in"
        title="Zoom in (+10%)"
      >
        <Plus size={12} />
      </button>

      <button
        type="button"
        className="zoom-pct-btn"
        onClick={() => setPct(100)}
        title="Click to reset zoom to 100%"
        aria-label={`Current zoom ${clamped} percent. Click to reset to 100 percent`}
      >
        {clamped}%
      </button>
    </div>
  );
}
