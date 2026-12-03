import { Check, RotateCcw, X } from 'lucide-react';
import ReactCrop, { type PercentCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import type { SketchImageRect } from '../types/faas';
import { SKETCH_VB_H, SKETCH_VB_W } from '../utils/sketchImages';

interface CropHeaderProps {
  canReset: boolean;
  canApply: boolean;
  onReset: () => void;
  onCancel: () => void;
  onApply: () => void;
}

export function SketchCropHeader({ canReset, canApply, onReset, onCancel, onApply }: CropHeaderProps) {
  return (
    <div className="sketch-modal-header sketch-crop-header">
      <div className="sketch-crop-heading">
        <strong>Crop image</strong>
        <span>Drag edges, corners, or the selection box. Surrounding area stays visible outside the crop.</span>
      </div>
      <div className="sketch-modal-actions">
        <button
          type="button"
          className="sketch-btn sketch-btn-lg"
          disabled={!canReset}
          onClick={onReset}
        >
          <RotateCcw size={14} /> Reset crop
        </button>
        <button
          type="button"
          className="sketch-btn sketch-btn-lg"
          onClick={onCancel}
          autoFocus
        >
          <X size={14} /> Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!canApply}
          onClick={onApply}
        >
          <Check size={14} /> Apply crop
        </button>
      </div>
    </div>
  );
}

interface InlineCropLayerProps {
  src: string;
  fullRect: SketchImageRect;
  crop: PercentCrop;
  onChange: (nextCrop: PercentCrop) => void;
  onError: () => void;
}

export function SketchInlineCropLayer({
  src,
  fullRect,
  crop,
  onChange,
  onError
}: InlineCropLayerProps) {
  return (
    <div
      className="sketch-crop-anchor"
      aria-label="Image crop editor"
      style={{
        left: `${(fullRect.x / SKETCH_VB_W) * 100}%`,
        top: `${(fullRect.y / SKETCH_VB_H) * 100}%`,
        width: `${(fullRect.width / SKETCH_VB_W) * 100}%`,
        height: `${(fullRect.height / SKETCH_VB_H) * 100}%`
      }}
      onPointerDownCapture={(e) => {
        if (e.button !== 0) e.stopPropagation();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <ReactCrop
        className="sketch-image-crop sketch-inline-crop"
        crop={crop}
        onChange={(_, percent) => onChange(percent)}
        keepSelection
        ruleOfThirds
        minWidth={12}
        minHeight={12}
      >
        <img
          src={src}
          alt="Image to crop"
          draggable={false}
          onError={onError}
        />
      </ReactCrop>
    </div>
  );
}
