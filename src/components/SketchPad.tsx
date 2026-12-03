import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Circle,
  Crop,
  Eraser,
  Grid3X3,
  GripVertical,
  ImageOff,
  ImagePlus,
  Minimize2,
  Minus,
  MousePointer2,
  Pencil,
  PenTool,
  Square,
  Trash2,
  Triangle,
  Type,
  X
} from 'lucide-react';
import type { PercentCrop } from 'react-image-crop';
import type {
  ShapeKind,
  SketchData,
  SketchImageCrop,
  SketchImageRect,
  SketchShape,
  SketchTextBox
} from '../types/faas';
import { EditableLabel } from './EditableLabel';
import { SelectMenu } from './SelectMenu';
import { SketchImageContextMenu } from './SketchImageContextMenu';
import { SketchCropHeader, SketchInlineCropLayer } from './SketchImageCropper';
import {
  applyCropToImageRect,
  areImageRectsClose,
  centerImageRectInStage,
  clampImageRectToStage,
  computeFullImageRect,
  fitImageRectToStage,
  FULL_IMAGE_CROP,
  isFullImageCrop,
  MIN_IMAGE_SIZE,
  readSketchImageInfo,
  sanitizeImageCrop,
  SKETCH_VB_H,
  SKETCH_VB_W
} from '../utils/sketchImages';

const STROKE_OPTIONS = [
  { value: '2', label: 'Thin' },
  { value: '3', label: 'Normal' },
  { value: '5', label: 'Bold' }
] as const;

type DrawMode = 'select' | 'textbox' | 'pen' | 'line' | 'rect' | 'circle' | 'triangle' | 'arrow' | 'eraser';
type BoxHandleId = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
type HandleId = BoxHandleId | 'p1' | 'p2';
type SelectedElement = { type: 'shape'; id: string } | { type: 'image' } | null;

const VB_W = SKETCH_VB_W;
const VB_H = SKETCH_VB_H;

function isShapeMode(m: DrawMode): m is ShapeKind {
  return m === 'rect' || m === 'circle' || m === 'triangle' || m === 'line' || m === 'arrow';
}

function getBounds(s: SketchShape) {
  const minX = Math.min(s.x1, s.x2);
  const maxX = Math.max(s.x1, s.x2);
  const minY = Math.min(s.y1, s.y2);
  const maxY = Math.max(s.y1, s.y2);
  return { minX, maxX, minY, maxY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

function toPercentCrop(crop: SketchImageCrop): PercentCrop {
  return { unit: '%', x: crop.x, y: crop.y, width: crop.width, height: crop.height };
}

function resizeImageRect(
  orig: SketchImageRect,
  handle: BoxHandleId,
  pt: { x: number; y: number },
  freeAspect: boolean
): SketchImageRect {
  const minS = MIN_IMAGE_SIZE;

  if (handle === 'n' || handle === 'e' || handle === 's' || handle === 'w') {
    let { x, y, width, height } = orig;
    if (handle === 'w') {
      const right = orig.x + orig.width;
      x = Math.min(right - minS, pt.x);
      width = right - x;
    } else if (handle === 'e') {
      width = Math.max(minS, pt.x - orig.x);
    } else if (handle === 'n') {
      const bottom = orig.y + orig.height;
      y = Math.min(bottom - minS, pt.y);
      height = bottom - y;
    } else if (handle === 's') {
      height = Math.max(minS, pt.y - orig.y);
    }
    return clampImageRectToStage({ x, y, width, height });
  }

  const ax = handle.includes('w') ? orig.x + orig.width : orig.x;
  const ay = handle.includes('n') ? orig.y + orig.height : orig.y;
  const rawW = Math.max(minS, handle.includes('e') ? pt.x - ax : ax - pt.x);
  const rawH = Math.max(minS, handle.includes('s') ? pt.y - ay : ay - pt.y);

  let newW = rawW;
  let newH = rawH;
  if (!freeAspect) {
    const sx = rawW / orig.width;
    const sy = rawH / orig.height;
    const minScale = Math.max(minS / orig.width, minS / orig.height);
    const scale = Math.max(
      minScale,
      Math.abs(sx - 1) >= Math.abs(sy - 1) ? sx : sy
    );
    newW = orig.width * scale;
    newH = orig.height * scale;
  }

  const x = handle.includes('w') ? ax - newW : ax;
  const y = handle.includes('n') ? ay - newH : ay;
  return clampImageRectToStage({ x, y, width: newW, height: newH });
}

function renderSvgShapeGeometry(s: SketchShape, hitOnly = false) {
  const { minX, minY, w, h } = getBounds(s);
  const stroke = hitOnly ? 'transparent' : '#111111';
  const sw = hitOnly ? Math.max(16, s.strokeWidth + 12) : s.strokeWidth;
  const common = {
    stroke,
    strokeWidth: sw,
    fill: hitOnly ? (s.kind === 'line' || s.kind === 'arrow' ? 'none' : 'rgba(0,0,0,0.001)') : 'none',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const
  };

  if (s.kind === 'rect') {
    return <rect x={minX} y={minY} width={w} height={h} {...common} />;
  }
  if (s.kind === 'circle') {
    return <ellipse cx={minX + w / 2} cy={minY + h / 2} rx={w / 2} ry={h / 2} {...common} />;
  }
  if (s.kind === 'triangle') {
    const pts = `${minX + w / 2},${minY} ${minX + w},${minY + h} ${minX},${minY + h}`;
    return <polygon points={pts} {...common} />;
  }
  if (s.kind === 'line') {
    return <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} {...common} />;
  }
  // Arrow
  const headLen = Math.max(12, s.strokeWidth * 4.5);
  const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
  const hx1 = s.x2 - headLen * Math.cos(angle - Math.PI / 6);
  const hy1 = s.y2 - headLen * Math.sin(angle - Math.PI / 6);
  const hx2 = s.x2 - headLen * Math.cos(angle + Math.PI / 6);
  const hy2 = s.y2 - headLen * Math.sin(angle + Math.PI / 6);
  const d = `M ${s.x1} ${s.y1} L ${s.x2} ${s.y2} M ${s.x2} ${s.y2} L ${hx1} ${hy1} M ${s.x2} ${s.y2} L ${hx2} ${hy2}`;
  return <path d={d} {...common} fill="none" />;
}

function renderBoxSelectionHandles(
  minX: number,
  minY: number,
  w: number,
  h: number,
  onHandlePointerDown: (handle: BoxHandleId, e: React.PointerEvent<SVGRectElement>) => void
) {
  const maxX = minX + w;
  const maxY = minY + h;
  const midX = minX + w / 2;
  const midY = minY + h / 2;
  const handles: Array<[BoxHandleId, number, number, string]> = [
    ['nw', minX, minY, 'nwse-resize'],
    ['n', midX, minY, 'ns-resize'],
    ['ne', maxX, minY, 'nesw-resize'],
    ['e', maxX, midY, 'ew-resize'],
    ['se', maxX, maxY, 'nwse-resize'],
    ['s', midX, maxY, 'ns-resize'],
    ['sw', minX, maxY, 'nesw-resize'],
    ['w', minX, midY, 'ew-resize']
  ];

  return (
    <g>
      <rect
        x={minX}
        y={minY}
        width={w}
        height={h}
        fill="none"
        stroke="#2563eb"
        strokeWidth={1.5}
        strokeDasharray="5 4"
        pointerEvents="none"
      />
      {handles.map(([hId, hx, hy, cursor]) => (
        <rect
          key={hId}
          x={hx - 5}
          y={hy - 5}
          width={10}
          height={10}
          rx={2}
          className="svg-handle"
          style={{ cursor, pointerEvents: 'all' }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.stopPropagation();
            onHandlePointerDown(hId, e);
          }}
        />
      ))}
    </g>
  );
}

interface ImageFrameProps {
  src: string;
  alt: string;
  rect?: SketchImageRect;
  crop?: SketchImageCrop;
  interactive?: boolean;
  selected?: boolean;
  dragging?: boolean;
  onLoad?: (width: number, height: number) => void;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
}

function SketchImageFrame({
  src,
  alt,
  rect,
  crop,
  interactive = false,
  selected = false,
  dragging = false,
  onLoad,
  onPointerDown
}: ImageFrameProps) {
  const activeCrop = crop || FULL_IMAGE_CROP;
  if (!rect && isFullImageCrop(activeCrop)) {
    return (
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={`sketch-preview ${interactive ? 'is-interactive' : ''}`}
        onLoad={(e) => onLoad?.(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
        onPointerDown={interactive ? (onPointerDown as React.PointerEventHandler<HTMLImageElement>) : undefined}
      />
    );
  }

  const r = rect || { x: 0, y: 0, width: VB_W, height: VB_H };
  return (
    <div
      className={`sketch-image-frame ${interactive ? 'is-interactive' : ''} ${selected ? 'is-selected' : ''} ${
        dragging ? 'is-dragging' : ''
      }`}
      style={{
        left: `${(r.x / VB_W) * 100}%`,
        top: `${(r.y / VB_H) * 100}%`,
        width: `${(r.width / VB_W) * 100}%`,
        height: `${(r.height / VB_H) * 100}%`
      }}
      onPointerDown={interactive ? onPointerDown : undefined}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="sketch-image-img"
        onLoad={(e) => onLoad?.(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
        style={{
          width: `${(100 / Math.max(1, activeCrop.width)) * 100}%`,
          height: `${(100 / Math.max(1, activeCrop.height)) * 100}%`,
          left: `${-(activeCrop.x / Math.max(1, activeCrop.width)) * 100}%`,
          top: `${-(activeCrop.y / Math.max(1, activeCrop.height)) * 100}%`
        }}
      />
    </div>
  );
}

interface SketchPadProps {
  sketchId: string;
  labelId: string;
  defaultLabel: string;
  customLabel?: string;
  editLabels: boolean;
  onChangeLabel: (labelId: string, text: string) => void;
  sketch: SketchData | undefined;
  onChangeSketch: (sketchId: string, patch: Partial<SketchData>) => void;
  footerNote?: {
    labelId: string;
    defaultText: string;
    customText?: string;
  };
  placeholder?: string;
  borderBottom?: boolean;
  height?: number;
}

interface StageProps {
  sketchId: string;
  defaultLabel: string;
  mode: DrawMode;
  onChangeMode: (m: DrawMode) => void;
  strokeWidth: number;
  showGrid: boolean;
  selected: SelectedElement;
  onSelect: (target: SelectedElement) => void;
  imageDataUrl: string;
  imageCrop: SketchImageCrop;
  effectiveImageRect: SketchImageRect;
  fullCropRect: SketchImageRect;
  isCropping: boolean;
  hasExplicitImageRect: boolean;
  draftCrop: PercentCrop;
  onChangeDraftCrop: (crop: PercentCrop) => void;
  onCropError: () => void;
  onImageNaturalSize: (width: number, height: number) => void;
  onOpenImageContextMenu: (clientX: number, clientY: number) => void;
  onCloseContextMenu: () => void;
  drawingDataUrl: string;
  textBoxes: SketchTextBox[];
  shapes: SketchShape[];
  onChangeSketch: (sketchId: string, patch: Partial<SketchData>) => void;
}

function SketchStage({
  sketchId,
  defaultLabel,
  mode,
  onChangeMode,
  strokeWidth,
  showGrid,
  selected,
  onSelect,
  imageDataUrl,
  imageCrop,
  effectiveImageRect,
  fullCropRect,
  isCropping,
  hasExplicitImageRect,
  draftCrop,
  onChangeDraftCrop,
  onCropError,
  onImageNaturalSize,
  onOpenImageContextMenu,
  onCloseContextMenu,
  drawingDataUrl,
  textBoxes,
  shapes,
  onChangeSketch
}: StageProps) {
  const [isPenDrawing, setIsPenDrawing] = useState(false);
  const [draftShape, setDraftShape] = useState<SketchShape | null>(null);
  const [editingBoxId, setEditingBoxId] = useState<string | null>(null);

  const [draggingText, setDraggingText] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    offsetX: number;
    offsetY: number;
    moved: boolean;
  } | null>(null);

  const [shapeInteraction, setShapeInteraction] = useState<{
    id: string;
    action: 'move' | 'resize';
    handle?: HandleId;
    startPt: { x: number; y: number };
    orig: SketchShape;
  } | null>(null);

  const [imageInteraction, setImageInteraction] = useState<{
    action: 'move' | 'resize';
    handle?: BoxHandleId;
    startPt: { x: number; y: number };
    orig: SketchImageRect;
  } | null>(null);
  const [draftImageRect, setDraftImageRect] = useState<SketchImageRect | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const suppressStageClickRef = useRef(false);
  const draftImageRectRef = useRef<SketchImageRect | null>(null);

  const textBoxesRef = useRef(textBoxes);
  textBoxesRef.current = textBoxes;
  const shapesRef = useRef(shapes);
  shapesRef.current = shapes;

  // Sync saved freehand drawing onto canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (drawingDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = drawingDataUrl;
    }
  }, [drawingDataUrl]);

  const toViewBoxCoords = (clientX: number, clientY: number) => {
    const stage = stageRef.current!;
    const rect = stage.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VB_W,
      y: ((clientY - rect.top) / rect.height) * VB_H
    };
  };

  // Dragging text boxes
  useEffect(() => {
    if (!draggingText) return;

    const handleMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;

      const dx = Math.abs(e.clientX - draggingText.startClientX);
      const dy = Math.abs(e.clientY - draggingText.startClientY);
      if (!draggingText.moved && dx < 3 && dy < 3) return;

      if (!draggingText.moved) {
        draggingText.moved = true;
        suppressStageClickRef.current = true;
      }

      const rect = stage.getBoundingClientRect();
      const x = Math.max(0, Math.min(92, ((e.clientX - rect.left - draggingText.offsetX) / rect.width) * 100));
      const y = Math.max(0, Math.min(90, ((e.clientY - rect.top - draggingText.offsetY) / rect.height) * 100));

      onChangeSketch(sketchId, {
        textBoxes: textBoxesRef.current.map((b) => (b.id === draggingText.id ? { ...b, x, y } : b))
      });
    };

    const handleUp = () => {
      const wasMoved = draggingText.moved;
      const boxId = draggingText.id;
      setDraggingText(null);

      if (!wasMoved) {
        setEditingBoxId(boxId);
      } else {
        window.setTimeout(() => {
          suppressStageClickRef.current = false;
        }, 50);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [draggingText, onChangeSketch, sketchId]);

  // Moving or resizing an existing vector shape
  useEffect(() => {
    if (!shapeInteraction) return;

    const handleMove = (e: PointerEvent) => {
      if (!stageRef.current) return;
      const pt = toViewBoxCoords(e.clientX, e.clientY);
      const dx = pt.x - shapeInteraction.startPt.x;
      const dy = pt.y - shapeInteraction.startPt.y;
      const orig = shapeInteraction.orig;

      const updated: SketchShape = { ...orig };

      if (shapeInteraction.action === 'move') {
        updated.x1 = orig.x1 + dx;
        updated.y1 = orig.y1 + dy;
        updated.x2 = orig.x2 + dx;
        updated.y2 = orig.y2 + dy;
      } else if (shapeInteraction.action === 'resize' && shapeInteraction.handle) {
        const h = shapeInteraction.handle;
        if (h === 'p1') {
          updated.x1 = pt.x;
          updated.y1 = pt.y;
        } else if (h === 'p2') {
          updated.x2 = pt.x;
          updated.y2 = pt.y;
        } else {
          let { minX, maxX, minY, maxY } = getBounds(orig);
          if (h.includes('w')) minX = Math.min(maxX - 8, pt.x);
          if (h.includes('e')) maxX = Math.max(minX + 8, pt.x);
          if (h.includes('n')) minY = Math.min(maxY - 8, pt.y);
          if (h.includes('s')) maxY = Math.max(minY + 8, pt.y);
          updated.x1 = minX;
          updated.y1 = minY;
          updated.x2 = maxX;
          updated.y2 = maxY;
        }
      }

      onChangeSketch(sketchId, {
        shapes: shapesRef.current.map((s) => (s.id === orig.id ? updated : s))
      });
    };

    const handleUp = () => {
      setShapeInteraction(null);
      suppressStageClickRef.current = true;
      window.setTimeout(() => {
        suppressStageClickRef.current = false;
      }, 50);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [shapeInteraction, onChangeSketch, sketchId]);

  // Moving or resizing the pasted/uploaded image
  useEffect(() => {
    if (!imageInteraction) return;
    draftImageRectRef.current = null;

    const handleMove = (e: PointerEvent) => {
      if (!stageRef.current) return;
      const pt = toViewBoxCoords(e.clientX, e.clientY);
      const { orig, startPt, action, handle } = imageInteraction;
      let nextRect: SketchImageRect;

      if (action === 'move') {
        nextRect = clampImageRectToStage({
          ...orig,
          x: orig.x + (pt.x - startPt.x),
          y: orig.y + (pt.y - startPt.y)
        });
      } else if (handle) {
        nextRect = resizeImageRect(orig, handle, pt, e.shiftKey);
      } else {
        return;
      }

      draftImageRectRef.current = nextRect;
      setDraftImageRect(nextRect);
    };

    const handleUp = () => {
      const committed = draftImageRectRef.current;
      const orig = imageInteraction.orig;
      draftImageRectRef.current = null;
      setImageInteraction(null);
      setDraftImageRect(null);
      suppressStageClickRef.current = true;
      window.setTimeout(() => {
        suppressStageClickRef.current = false;
      }, 50);

      if (committed && !areImageRectsClose(committed, orig, 0.1)) {
        onChangeSketch(sketchId, { imageRect: committed });
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [imageInteraction, onChangeSketch, sketchId]);

  // Drawing a new vector shape via drag
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isCropping) return;
    if (e.button !== 0) return;

    onCloseContextMenu();

    if (mode === 'select') {
      // Clicking empty canvas deselects active shape or image
      onSelect(null);
      return;
    }

    if (isShapeMode(mode)) {
      const pt = toViewBoxCoords(e.clientX, e.clientY);
      const id = `sh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setDraftShape({
        id,
        kind: mode,
        x1: pt.x,
        y1: pt.y,
        x2: pt.x,
        y2: pt.y,
        strokeWidth
      });
      onSelect(null);
    }
  };

  useEffect(() => {
    if (!draftShape) return;

    const handleMove = (e: PointerEvent) => {
      if (!stageRef.current) return;
      const pt = toViewBoxCoords(e.clientX, e.clientY);
      let ex = pt.x;
      let ey = pt.y;

      if (e.shiftKey) {
        const dx = ex - draftShape.x1;
        const dy = ey - draftShape.y1;
        if (draftShape.kind === 'line' || draftShape.kind === 'arrow') {
          if (Math.abs(dx) > Math.abs(dy) * 2) ey = draftShape.y1;
          else if (Math.abs(dy) > Math.abs(dx) * 2) ex = draftShape.x1;
          else {
            const side = Math.max(Math.abs(dx), Math.abs(dy));
            ex = draftShape.x1 + Math.sign(dx) * side;
            ey = draftShape.y1 + Math.sign(dy) * side;
          }
        } else {
          const side = Math.max(Math.abs(dx), Math.abs(dy));
          ex = draftShape.x1 + Math.sign(dx || 1) * side;
          ey = draftShape.y1 + Math.sign(dy || 1) * side;
        }
      }

      setDraftShape((prev) => (prev ? { ...prev, x2: ex, y2: ey } : null));
    };

    const handleUp = () => {
      setDraftShape((curr) => {
        if (!curr) return null;
        const dist = Math.hypot(curr.x2 - curr.x1, curr.y2 - curr.y1);
        if (dist > 6) {
          onChangeSketch(sketchId, { shapes: [...shapesRef.current, curr] });
          onSelect({ type: 'shape', id: curr.id });
          onChangeMode('select');
        }
        return null;
      });
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [draftShape?.id, onChangeSketch, sketchId, onSelect, onChangeMode]);

  // Freehand Pen & Eraser on HTML5 Canvas
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isCropping || e.button !== 0 || (mode !== 'pen' && mode !== 'eraser')) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const pt = toViewBoxCoords(e.clientX, e.clientY);
    setIsPenDrawing(true);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPenDrawing || (mode !== 'pen' && mode !== 'eraser')) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = toViewBoxCoords(e.clientX, e.clientY);
    if (mode === 'pen') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (mode === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = strokeWidth * 7;
      ctx.lineCap = 'round';
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
  };

  const handleCanvasPointerUp = () => {
    if (!isPenDrawing) return;
    setIsPenDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      onChangeSketch(sketchId, { drawingDataUrl: canvas.toDataURL('image/png') });
    }
  };

  // Placing a new text box
  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isCropping || mode !== 'textbox') return;
    if (suppressStageClickRef.current) return;
    const target = e.target as HTMLElement;
    if (target.closest('.sketch-textbox')) return;

    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = Math.max(0, Math.min(82, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(86, ((e.clientY - rect.top) / rect.height) * 100));

    const newBox: SketchTextBox = {
      id: `tb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      x,
      y,
      text: ''
    };
    onChangeSketch(sketchId, { textBoxes: [...textBoxes, newBox] });
    setEditingBoxId(newBox.id);
  };

  const handleStageContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isCropping || !imageDataUrl) return;
    if ((e.target as HTMLElement).closest('.sketch-textbox')) return;

    const pt = toViewBoxCoords(e.clientX, e.clientY);
    const r = draftImageRect ?? effectiveImageRect;
    const hitImage =
      pt.x >= r.x && pt.x <= r.x + r.width && pt.y >= r.y && pt.y <= r.y + r.height;

    if (!hitImage) {
      onCloseContextMenu();
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    onSelect({ type: 'image' });
    if (mode !== 'select') onChangeMode('select');
    onOpenImageContextMenu(e.clientX, e.clientY);
  };

  const handleUpdateBoxText = (id: string, text: string) => {
    onChangeSketch(sketchId, {
      textBoxes: textBoxes.map((b) => (b.id === id ? { ...b, text } : b))
    });
  };

  const handleDeleteBox = (id: string) => {
    onChangeSketch(sketchId, {
      textBoxes: textBoxes.filter((b) => b.id !== id)
    });
    if (editingBoxId === id) setEditingBoxId(null);
  };

  const startTextDrag = (id: string, e: React.PointerEvent<HTMLElement>, boxEl: HTMLElement | null) => {
    if (isCropping || e.button !== 0) return;
    e.stopPropagation();
    onCloseContextMenu();
    if (!boxEl) return;
    const rect = boxEl.getBoundingClientRect();
    setDraggingText({
      id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      moved: false
    });
  };

  const startImageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isCropping || mode !== 'select' || e.button !== 0) return;
    e.stopPropagation();
    onCloseContextMenu();
    onSelect({ type: 'image' });
    setImageInteraction({
      action: 'move',
      startPt: toViewBoxCoords(e.clientX, e.clientY),
      orig: effectiveImageRect
    });
  };

  const displayImageRect = draftImageRect ?? effectiveImageRect;
  const hasContent = Boolean(imageDataUrl || drawingDataUrl || textBoxes.length > 0 || shapes.length > 0);
  const selectedShape = selected?.type === 'shape' ? shapes.find((s) => s.id === selected.id) || null : null;
  const isImageSelected = selected?.type === 'image' && Boolean(imageDataUrl);
  const cursorClass = isCropping
    ? 'cropping-mode'
    : mode === 'textbox'
      ? 'textbox-mode'
      : mode === 'select'
        ? 'select-mode'
        : 'draw-mode';

  return (
    <div
      ref={stageRef}
      className={`sketch-stage sketch-stage-maximized ${cursorClass} ${showGrid ? 'sketch-grid-bg' : ''}`}
      onPointerDown={handleStagePointerDown}
      onClick={handleStageClick}
      onContextMenu={handleStageContextMenu}
    >
      <div className={`sketch-stage-clip ${isCropping ? 'is-cropping' : ''}`}>
        {imageDataUrl && !isCropping && (
          <SketchImageFrame
            src={imageDataUrl}
            alt={defaultLabel}
            rect={hasExplicitImageRect ? displayImageRect : undefined}
            crop={imageCrop}
            interactive={mode === 'select'}
            selected={isImageSelected}
            dragging={imageInteraction?.action === 'move'}
            onLoad={onImageNaturalSize}
            onPointerDown={startImageMove}
          />
        )}

        {/* Freehand raster layer */}
        <canvas
          ref={canvasRef}
          width={VB_W}
          height={VB_H}
          className={`sketch-canvas ${!isCropping && (mode === 'pen' || mode === 'eraser') ? 'drawing-active' : ''} ${
            isCropping ? 'is-crop-background' : ''
          }`}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
        />

        {/* Interactive Vector Shapes SVG Layer */}
        <svg
          className={`sketch-svg-layer ${
            isCropping
              ? 'pointer-none is-crop-background'
              : mode === 'select'
                ? 'select-passthrough'
                : !isShapeMode(mode)
                  ? 'pointer-none'
                  : ''
          }`}
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="none"
          data-svg-bg="1"
        >
          {shapes.map((s) => (
            <g key={s.id}>
              {renderSvgShapeGeometry(s, false)}
              {!isCropping && (mode === 'select' || isShapeMode(mode)) && (
                <g
                  className="svg-shape-hit"
                  style={{ pointerEvents: mode === 'select' ? 'all' : 'none' }}
                  onPointerDown={(e) => {
                    if (mode !== 'select' || e.button !== 0) return;
                    e.stopPropagation();
                    onCloseContextMenu();
                    onSelect({ type: 'shape', id: s.id });
                    setShapeInteraction({
                      id: s.id,
                      action: 'move',
                      startPt: toViewBoxCoords(e.clientX, e.clientY),
                      orig: { ...s }
                    });
                  }}
                >
                  {renderSvgShapeGeometry(s, true)}
                </g>
              )}
            </g>
          ))}

          {/* Live preview while drawing a new shape */}
          {draftShape && <g opacity={0.85}>{renderSvgShapeGeometry(draftShape, false)}</g>}
        </svg>

        {!hasContent && (
          <div className="sketch-empty-hint no-print">
            Draw a shape, add a Text Box, or paste an image with Ctrl+V
          </div>
        )}

        {/* Draggable Text Boxes */}
        {textBoxes.map((box) => {
          const isEditing = !isCropping && editingBoxId === box.id;
          const isBeingDragged = draggingText?.id === box.id && draggingText.moved;
          const interactive = !isCropping && (mode === 'textbox' || mode === 'select');

          return (
            <div
              key={box.id}
              className={`sketch-textbox sketch-textbox-lg ${isEditing ? 'focused' : ''} ${
                isBeingDragged ? 'dragging' : ''
              } ${!interactive ? 'pointer-none' : ''} ${isCropping ? 'is-crop-background' : ''}`}
              style={{ left: `${box.x}%`, top: `${box.y}%` }}
              onClick={(e) => e.stopPropagation()}
            >
              <span
                className="sketch-textbox-drag no-print"
                title="Drag to move"
                onPointerDown={(e) => startTextDrag(box.id, e, e.currentTarget.parentElement)}
              >
                <GripVertical size={13} />
              </span>

              {isEditing ? (
                <input
                  type="text"
                  className="sketch-textbox-input"
                  value={box.text}
                  autoFocus
                  placeholder="Type text..."
                  size={Math.max(6, box.text.length + 1)}
                  onBlur={() => {
                    setEditingBoxId(null);
                    if (!box.text.trim()) {
                      handleDeleteBox(box.id);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                  }}
                  onChange={(e) => handleUpdateBoxText(box.id, e.target.value)}
                />
              ) : (
                <span
                  className="sketch-textbox-display"
                  title="Drag to move, click to edit"
                  onPointerDown={(e) => startTextDrag(box.id, e, e.currentTarget.parentElement)}
                >
                  {box.text || 'Text...'}
                </span>
              )}

              <button
                type="button"
                className="sketch-textbox-del no-print"
                title="Delete text box"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteBox(box.id);
                }}
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Inline crop layer: keeps the full original image visible & dimmed outside crop box */}
      {isCropping && imageDataUrl && (
        <SketchInlineCropLayer
          src={imageDataUrl}
          fullRect={fullCropRect}
          crop={draftCrop}
          onChange={onChangeDraftCrop}
          onError={onCropError}
        />
      )}

      {/* Unclipped Selection Overlay SVG for shapes & image handles */}
      {!isCropping && mode === 'select' && (selectedShape || isImageSelected) && (
        <svg
          className="sketch-selection-svg"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="none"
        >
          {isImageSelected &&
            renderBoxSelectionHandles(
              displayImageRect.x,
              displayImageRect.y,
              displayImageRect.width,
              displayImageRect.height,
              (hId, e) => {
                onCloseContextMenu();
                setImageInteraction({
                  action: 'resize',
                  handle: hId,
                  startPt: toViewBoxCoords(e.clientX, e.clientY),
                  orig: effectiveImageRect
                });
              }
            )}

          {selectedShape && (() => {
            const s = selectedShape;
            if (s.kind === 'line' || s.kind === 'arrow') {
              return (
                <g>
                  <line
                    x1={s.x1}
                    y1={s.y1}
                    x2={s.x2}
                    y2={s.y2}
                    stroke="#2563eb"
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                    pointerEvents="none"
                  />
                  {([
                    ['p1', s.x1, s.y1],
                    ['p2', s.x2, s.y2]
                  ] as const).map(([hId, cx, cy]) => (
                    <circle
                      key={hId}
                      cx={cx}
                      cy={cy}
                      r={6.5}
                      className="svg-handle"
                      style={{ cursor: 'move', pointerEvents: 'all' }}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        onCloseContextMenu();
                        setShapeInteraction({
                          id: s.id,
                          action: 'resize',
                          handle: hId,
                          startPt: toViewBoxCoords(e.clientX, e.clientY),
                          orig: { ...s }
                        });
                      }}
                    />
                  ))}
                </g>
              );
            }

            const { minX, minY, w, h } = getBounds(s);
            return renderBoxSelectionHandles(minX, minY, w, h, (hId, e) => {
              onCloseContextMenu();
              setShapeInteraction({
                id: s.id,
                action: 'resize',
                handle: hId,
                startPt: toViewBoxCoords(e.clientX, e.clientY),
                orig: { ...s }
              });
            });
          })()}
        </svg>
      )}
    </div>
  );
}

export function SketchPad({
  sketchId,
  labelId,
  defaultLabel,
  customLabel,
  editLabels,
  onChangeLabel,
  sketch,
  onChangeSketch,
  footerNote,
  borderBottom = false,
  height
}: SketchPadProps) {
  const [mode, setMode] = useState<DrawMode>('select');
  const [isMaximized, setIsMaximized] = useState(false);
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [showGrid, setShowGrid] = useState(true);
  const [selected, setSelected] = useState<SelectedElement>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [draftCrop, setDraftCrop] = useState<PercentCrop>(() => toPercentCrop(FULL_IMAGE_CROP));
  const [isImporting, setIsImporting] = useState(false);
  const [imageError, setImageError] = useState('');
  const [imageStatus, setImageStatus] = useState('');
  const [naturalSize, setNaturalSize] = useState<{ src: string; width: number; height: number } | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [layoutSize, setLayoutSize] = useState({ bodyW: 0, bodyH: 0, paperW: 0, paperH: 0 });

  const modalRef = useRef<HTMLDialogElement>(null);
  const modalBodyRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cropButtonRef = useRef<HTMLButtonElement>(null);
  const importTicketRef = useRef(0);
  const wasCroppingRef = useRef(false);
  const returnFocusToCropBtnRef = useRef(false);

  const imageDataUrl = sketch?.imageDataUrl || '';
  const activeCrop = sketch?.imageCrop || FULL_IMAGE_CROP;
  const drawingDataUrl = sketch?.drawingDataUrl || '';
  const textBoxes: SketchTextBox[] = sketch?.textBoxes || [];
  const shapes: SketchShape[] = sketch?.shapes || [];
  const hasContent = Boolean(imageDataUrl || drawingDataUrl || textBoxes.length > 0 || shapes.length > 0);
  const selectedShapeId = selected?.type === 'shape' ? selected.id : null;
  const isCropped = !isFullImageCrop(activeCrop);

  const matchingNaturalSize =
    naturalSize && naturalSize.src === imageDataUrl ? naturalSize : null;

  const defaultFittedRect = matchingNaturalSize
    ? fitImageRectToStage(matchingNaturalSize.width, matchingNaturalSize.height, activeCrop)
    : { x: 0, y: 0, width: VB_W, height: VB_H };

  const defaultUncroppedRect = matchingNaturalSize
    ? fitImageRectToStage(matchingNaturalSize.width, matchingNaturalSize.height, FULL_IMAGE_CROP)
    : { x: 0, y: 0, width: VB_W, height: VB_H };

  const effectiveImageRect = sketch?.imageRect || defaultFittedRect;
  const fullCropRect = computeFullImageRect(effectiveImageRect, activeCrop);

  useEffect(() => {
    if (!isMaximized) return;
    const dialog = modalRef.current;
    dialog?.showModal();
    return () => { dialog?.close(); };
  }, [isMaximized]);

  useLayoutEffect(() => {
    if (!isMaximized) return;
    const bodyEl = modalBodyRef.current;
    const paperEl = paperRef.current;
    if (!bodyEl || !paperEl) return;

    const measure = () => {
      setLayoutSize({
        bodyW: bodyEl.clientWidth,
        bodyH: bodyEl.clientHeight,
        paperW: paperEl.offsetWidth,
        paperH: paperEl.offsetHeight
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bodyEl);
    observer.observe(paperEl);
    return () => observer.disconnect();
  }, [isMaximized]);

  useEffect(() => {
    if (!isCropping && wasCroppingRef.current && returnFocusToCropBtnRef.current) {
      cropButtonRef.current?.focus();
      returnFocusToCropBtnRef.current = false;
    }
    wasCroppingRef.current = isCropping;
  }, [isCropping]);

  useEffect(() => {
    if (!imageDataUrl) {
      setContextMenu(null);
      setIsCropping(false);
      setSelected((prev) => (prev?.type === 'image' ? null : prev));
    }
  }, [imageDataUrl]);

  useEffect(() => () => { importTicketRef.current += 1; }, []);

  const startCropping = useCallback((fromToolbar = false) => {
    if (!imageDataUrl) return;
    returnFocusToCropBtnRef.current = fromToolbar;
    setContextMenu(null);
    setSelected({ type: 'image' });
    setMode('select');
    setDraftCrop(toPercentCrop(activeCrop));
    setImageError('');
    setIsCropping(true);
  }, [imageDataUrl, activeCrop]);

  const cancelCropping = useCallback(() => {
    setIsCropping(false);
  }, []);

  const applyCropping = useCallback(() => {
    const clean = sanitizeImageCrop({
      x: draftCrop.x,
      y: draftCrop.y,
      width: draftCrop.width,
      height: draftCrop.height
    });
    const nextIsFull = isFullImageCrop(clean);
    const nextRect = applyCropToImageRect(fullCropRect, nextIsFull ? FULL_IMAGE_CROP : clean);
    onChangeSketch(sketchId, {
      imageCrop: nextIsFull ? undefined : clean,
      imageRect: nextRect
    });
    setIsCropping(false);
    setSelected({ type: 'image' });
    setImageStatus(
      nextIsFull
        ? 'Crop reset to full image.'
        : 'Image cropped. Choose Crop or right-click image to adjust.'
    );
  }, [draftCrop, fullCropRect, onChangeSketch, sketchId]);

  const handleRemoveImage = useCallback(() => {
    importTicketRef.current += 1;
    setIsImporting(false);
    setIsCropping(false);
    setContextMenu(null);
    setSelected((prev) => (prev?.type === 'image' ? null : prev));
    setImageError('');
    setImageStatus('Image removed.');
    onChangeSketch(sketchId, {
      imageDataUrl: '',
      imageCrop: undefined,
      imageRect: undefined
    });
  }, [onChangeSketch, sketchId]);

  // Keyboard shortcuts inside the modal (Delete selection, Enter to apply crop, guard undo while cropping)
  useEffect(() => {
    if (!isMaximized) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (isCropping) {
        if ((e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
          e.stopPropagation();
          return;
        }
        if (e.key === 'Enter' && (e.target as HTMLElement)?.tagName !== 'BUTTON') {
          e.preventDefault();
          applyCropping();
        }
        return;
      }

      const tag = (e.target as HTMLElement)?.tagName;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selected && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        if (selected.type === 'shape') {
          onChangeSketch(sketchId, {
            shapes: shapes.filter((s) => s.id !== selected.id)
          });
          setSelected(null);
        } else if (selected.type === 'image') {
          handleRemoveImage();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isMaximized, isCropping, selected, shapes, onChangeSketch, sketchId, applyCropping, handleRemoveImage]);

  const closeEditor = () => {
    modalRef.current?.close();
    importTicketRef.current += 1;
    setIsImporting(false);
    setIsCropping(false);
    setContextMenu(null);
    setSelected(null);
    setImageError('');
    setImageStatus('');
    setIsMaximized(false);
  };

  const importImage = async (file: File, source: 'paste' | 'upload') => {
    const ticket = ++importTicketRef.current;
    setIsCropping(false);
    setContextMenu(null);
    setIsImporting(true);
    setImageError('');
    setImageStatus('');
    try {
      const { src, width, height } = await readSketchImageInfo(file);
      if (ticket !== importTicketRef.current) return;
      const initialRect = fitImageRectToStage(width, height, FULL_IMAGE_CROP);
      setNaturalSize({ src, width, height });
      onChangeSketch(sketchId, {
        imageDataUrl: src,
        imageCrop: undefined,
        imageRect: initialRect
      });
      setSelected({ type: 'image' });
      setMode('select');
      setImageStatus(
        `Image ${source === 'paste' ? 'pasted' : 'added'}. Drag to move, use handles to resize, or right-click for Crop & options.`
      );
    } catch {
      if (ticket === importTicketRef.current) {
        setImageError('Could not open that image. Try a PNG, JPG, or WebP image.');
      }
    } finally {
      if (ticket === importTicketRef.current) setIsImporting(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDialogElement>) => {
    const file = Array.from(e.clipboardData.items)
      .find((item) => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile()
      || Array.from(e.clipboardData.files).find((item) => item.type.startsWith('image/'));
    if (!file) return; // Leave normal text pasting to the focused text field.
    e.preventDefault();
    e.stopPropagation();
    void importImage(file, 'paste');
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) void importImage(file, 'upload');
  };

  const handleResetCrop = () => {
    if (!imageDataUrl) return;
    const nextRect = applyCropToImageRect(fullCropRect, FULL_IMAGE_CROP);
    onChangeSketch(sketchId, {
      imageCrop: undefined,
      imageRect: nextRect
    });
    setSelected({ type: 'image' });
    setImageStatus('Crop reset to full image.');
  };

  const handleFitToCanvas = () => {
    if (!imageDataUrl) return;
    const nextRect = matchingNaturalSize
      ? fitImageRectToStage(matchingNaturalSize.width, matchingNaturalSize.height, activeCrop)
      : fitImageRectToStage(effectiveImageRect.width, effectiveImageRect.height, FULL_IMAGE_CROP);
    onChangeSketch(sketchId, { imageRect: nextRect });
    setSelected({ type: 'image' });
    setImageStatus('Image fitted to canvas.');
  };

  const handleCenterImage = () => {
    if (!imageDataUrl) return;
    const nextRect = centerImageRectInStage(effectiveImageRect);
    onChangeSketch(sketchId, { imageRect: nextRect });
    setSelected({ type: 'image' });
    setImageStatus('Image centered on canvas.');
  };

  const handleResetImage = () => {
    if (!imageDataUrl) return;
    onChangeSketch(sketchId, {
      imageCrop: undefined,
      imageRect: defaultUncroppedRect
    });
    setSelected({ type: 'image' });
    setImageStatus('Image size, position, and crop reset.');
  };

  const handleDeleteSelectedShape = () => {
    if (!selectedShapeId) return;
    onChangeSketch(sketchId, {
      shapes: shapes.filter((s) => s.id !== selectedShapeId)
    });
    setSelected(null);
  };

  const handleStrokeWidthChange = (nextWidth: number) => {
    setStrokeWidth(nextWidth);
    if (selectedShapeId) {
      onChangeSketch(sketchId, {
        shapes: shapes.map((s) => (s.id === selectedShapeId ? { ...s, strokeWidth: nextWidth } : s))
      });
    }
  };

  const handleClearAll = () => {
    importTicketRef.current += 1;
    setIsImporting(false);
    setIsCropping(false);
    setContextMenu(null);
    setImageError('');
    setImageStatus('');
    setSelected(null);
    onChangeSketch(sketchId, {
      imageDataUrl: '',
      imageCrop: undefined,
      imageRect: undefined,
      drawingDataUrl: '',
      notes: '',
      textBoxes: [],
      shapes: []
    });
  };

  const handleImageNaturalSize = useCallback((width: number, height: number) => {
    if (!imageDataUrl || width <= 0 || height <= 0) return;
    setNaturalSize((prev) =>
      prev && prev.src === imageDataUrl && prev.width === width && prev.height === height
        ? prev
        : { src: imageDataUrl, width, height }
    );
  }, [imageDataUrl]);

  const handleModeButtonClick = (nextMode: DrawMode) => {
    setContextMenu(null);
    if (nextMode !== 'select') setSelected(null);
    setMode(nextMode);
  };

  // Auto-scale/pan paper slightly during crop ONLY if the full uncropped image extends outside modal body bounds
  let cropPaperStyle: React.CSSProperties | undefined;
  if (isCropping && imageDataUrl && layoutSize.paperW > 0 && layoutSize.bodyW > 0) {
    const { paperW, paperH, bodyW, bodyH } = layoutSize;
    const pxX = paperW / VB_W;
    const pxY = paperH / VB_H;
    const padX = Math.max(0, (bodyW - paperW) / 2);
    const padY = Math.max(0, (bodyH - paperH) / 2);
    const handlePad = 14;
    const minPxX = Math.min(0, fullCropRect.x * pxX) - handlePad;
    const minPxY = Math.min(0, fullCropRect.y * pxY) - handlePad;
    const maxPxX = Math.max(paperW, (fullCropRect.x + fullCropRect.width) * pxX) + handlePad;
    const maxPxY = Math.max(paperH, (fullCropRect.y + fullCropRect.height) * pxY) + handlePad;

    if (minPxX < -padX || maxPxX > paperW + padX || minPxY < -padY || maxPxY > paperH + padY) {
      const unionW = maxPxX - minPxX;
      const unionH = maxPxY - minPxY;
      const scale = Math.max(0.15, Math.min(1, (bodyW - 32) / unionW, (bodyH - 32) / unionH));
      const unionCx = (minPxX + maxPxX) / 2;
      const unionCy = (minPxY + maxPxY) / 2;
      const tx = (paperW / 2 - unionCx) * scale;
      const ty = (paperH / 2 - unionCy) * scale;
      cropPaperStyle = {
        transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${scale.toFixed(4)})`,
        transformOrigin: 'center center'
      };
    }
  }

  const isCropDraftFull = isFullImageCrop({
    x: draftCrop.x,
    y: draftCrop.y,
    width: draftCrop.width,
    height: draftCrop.height
  });
  const isDefaultLayout =
    !isCropped && (!sketch?.imageRect || areImageRectsClose(sketch.imageRect, defaultUncroppedRect));

  return (
    <>
      <div
        className={`sketch-box ${hasContent ? 'has-visual' : ''}`}
        style={{
          ...(borderBottom ? { borderBottom: 'var(--form-border)' } : {}),
          ...(height ? { height: `${height}px` } : { flex: 1 })
        }}
      >
        <div className="sketch-header">
          <EditableLabel
            labelId={labelId}
            defaultText={defaultLabel}
            customText={customLabel}
            editMode={editLabels}
            onChangeLabel={onChangeLabel}
            className="lbl"
          />
        </div>

        {/* Clean Read-Only Preview on the Form Sheet */}
        <div className="sketch-preview-wrap">
          {imageDataUrl && (
            <SketchImageFrame
              src={imageDataUrl}
              alt={defaultLabel}
              rect={sketch?.imageRect}
              crop={sketch?.imageCrop}
            />
          )}
          {drawingDataUrl && (
            <img src={drawingDataUrl} alt="" className="sketch-drawing-img" />
          )}
          {shapes.length > 0 && (
            <svg
              className="sketch-svg-readonly"
              viewBox={`0 0 ${VB_W} ${VB_H}`}
              preserveAspectRatio="none"
            >
              {shapes.map((s) => (
                <g key={s.id}>{renderSvgShapeGeometry(s, false)}</g>
              ))}
            </svg>
          )}
          {textBoxes.map((box) => (
            <div
              key={box.id}
              className="sketch-textbox-readonly"
              style={{ left: `${box.x}%`, top: `${box.y}%` }}
            >
              {box.text}
            </div>
          ))}

          <button
            type="button"
            className={`sketch-edit-btn no-print ${hasContent ? 'has-content' : ''}`}
            onClick={() => setIsMaximized(true)}
            title="Open full-screen editor"
          >
            <Pencil size={13} /> Edit
          </button>
        </div>

        {footerNote && (
          <EditableLabel
            as="div"
            labelId={footerNote.labelId}
            defaultText={footerNote.defaultText}
            customText={footerNote.customText}
            editMode={editLabels}
            onChangeLabel={onChangeLabel}
            className="sketch-footer-note"
          />
        )}
      </div>

      {/* Maximized Full-Screen Editor Modal */}
      {isMaximized &&
        createPortal(
          <dialog
            ref={modalRef}
            className="sketch-modal-backdrop no-print"
            aria-label={`Edit ${defaultLabel}`}
            onPaste={handlePaste}
            onCancel={(e) => {
              e.preventDefault();
              if (contextMenu) setContextMenu(null);
              else if (isCropping) cancelCropping();
              else if (selected) setSelected(null);
              else closeEditor();
            }}
          >
            <div className="sketch-modal">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleUpload}
                aria-label="Import sketch image"
              />

              {isCropping ? (
                <SketchCropHeader
                  canReset={!isCropDraftFull}
                  canApply={draftCrop.width > 0 && draftCrop.height > 0}
                  onReset={() => setDraftCrop(toPercentCrop(FULL_IMAGE_CROP))}
                  onCancel={cancelCropping}
                  onApply={applyCropping}
                />
              ) : (
                <div className="sketch-modal-header">
                  <div className="sketch-modal-actions">
                    <button
                      type="button"
                      className={`sketch-btn sketch-btn-lg ${mode === 'select' ? 'active' : ''}`}
                      onClick={() => handleModeButtonClick('select')}
                      title="Select, move, and resize image, shapes & text"
                    >
                      <MousePointer2 size={14} /> Select
                    </button>

                    <div className="toolbar-divider" />

                    <button
                      type="button"
                      className={`sketch-btn sketch-btn-lg ${mode === 'rect' ? 'active' : ''}`}
                      onClick={() => handleModeButtonClick('rect')}
                      title="Rectangle / Room (Hold Shift for square)"
                    >
                      <Square size={14} />
                    </button>
                    <button
                      type="button"
                      className={`sketch-btn sketch-btn-lg ${mode === 'circle' ? 'active' : ''}`}
                      onClick={() => handleModeButtonClick('circle')}
                      title="Circle / Oval (Hold Shift for circle)"
                    >
                      <Circle size={14} />
                    </button>
                    <button
                      type="button"
                      className={`sketch-btn sketch-btn-lg ${mode === 'triangle' ? 'active' : ''}`}
                      onClick={() => handleModeButtonClick('triangle')}
                      title="Triangle"
                    >
                      <Triangle size={14} />
                    </button>
                    <button
                      type="button"
                      className={`sketch-btn sketch-btn-lg ${mode === 'line' ? 'active' : ''}`}
                      onClick={() => handleModeButtonClick('line')}
                      title="Straight Line (Adjustable endpoints)"
                    >
                      <Minus size={14} />
                    </button>
                    <button
                      type="button"
                      className={`sketch-btn sketch-btn-lg ${mode === 'arrow' ? 'active' : ''}`}
                      onClick={() => handleModeButtonClick('arrow')}
                      title="Arrow / North Pointer (Adjustable endpoints)"
                    >
                      <ArrowUpRight size={14} />
                    </button>

                    <div className="toolbar-divider" />

                    <button
                      type="button"
                      className={`sketch-btn sketch-btn-lg ${mode === 'textbox' ? 'active' : ''}`}
                      onClick={() => handleModeButtonClick('textbox')}
                      title="Click anywhere to add a movable text box"
                    >
                      <Type size={14} /> Text Box
                    </button>
                    <button
                      type="button"
                      className={`sketch-btn sketch-btn-lg ${mode === 'pen' ? 'active' : ''}`}
                      onClick={() => handleModeButtonClick('pen')}
                      title="Freehand draw"
                    >
                      <PenTool size={14} /> Draw
                    </button>
                    <button
                      type="button"
                      className={`sketch-btn sketch-btn-lg ${mode === 'eraser' ? 'active' : ''}`}
                      onClick={() => handleModeButtonClick('eraser')}
                      title="Erase freehand drawing"
                    >
                      <Eraser size={14} />
                    </button>

                    <div className="toolbar-divider" />

                    <div className="sketch-stroke-label" title="Line thickness">
                      <span>Size:</span>
                      <SelectMenu
                        value={String(strokeWidth)}
                        options={STROKE_OPTIONS}
                        onChange={(val) => handleStrokeWidthChange(Number(val))}
                        ariaLabel="Line thickness"
                        variant="raised"
                      />
                    </div>

                    <button
                      type="button"
                      className={`sketch-btn sketch-btn-lg ${showGrid ? 'active' : ''}`}
                      onClick={() => setShowGrid((g) => !g)}
                      title="Toggle alignment grid (not printed)"
                    >
                      <Grid3X3 size={14} />
                    </button>

                    <button
                      type="button"
                      className="sketch-btn sketch-btn-lg"
                      disabled={isImporting}
                      onClick={() => fileInputRef.current?.click()}
                      title="Upload floor plan or survey image"
                    >
                      <ImagePlus size={14} /> Image
                    </button>

                    {imageDataUrl && (
                      <button
                        type="button"
                        className="sketch-btn sketch-btn-lg"
                        ref={cropButtonRef}
                        disabled={isImporting}
                        onClick={() => startCropping(true)}
                      >
                        <Crop size={14} /> Crop
                      </button>
                    )}

                    {imageDataUrl && (
                      <button
                        type="button"
                        className="sketch-btn sketch-btn-lg remove"
                        onClick={handleRemoveImage}
                        title="Remove imported image only"
                      >
                        <ImageOff size={14} /> Remove Img
                      </button>
                    )}

                    {selectedShapeId && (
                      <button
                        type="button"
                        className="sketch-btn sketch-btn-lg remove"
                        onClick={handleDeleteSelectedShape}
                        title="Delete selected shape (Del)"
                      >
                        <Trash2 size={14} /> Delete Shape
                      </button>
                    )}

                    {hasContent && !selectedShapeId && (
                      <button
                        type="button"
                        className="sketch-btn sketch-btn-lg remove"
                        onClick={handleClearAll}
                        title="Clear all (image, shapes, drawings & text boxes)"
                      >
                        <Trash2 size={14} /> Clear
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={closeEditor}
                      title="Close full-screen editor (Esc)"
                    >
                      <Minimize2 size={14} /> Done
                    </button>
                  </div>
                </div>
              )}

              <div
                className={`sketch-image-status ${imageError ? 'is-error' : ''}`}
                role={imageError ? 'alert' : 'status'}
              >
                {isCropping
                  ? 'Drag crop edges or corners. Press Enter to apply or Esc to cancel.'
                  : isImporting
                    ? 'Loading image...'
                    : imageError ||
                      imageStatus ||
                      (imageDataUrl
                        ? 'Click image to select, move, or resize. Right-click image for Crop & options.'
                        : 'Paste a screenshot with Ctrl+V, or choose Image.')}
              </div>

              <div ref={modalBodyRef} className="sketch-modal-body">
                <div
                  ref={paperRef}
                  className={`sketch-modal-paper ${isCropping ? 'is-cropping' : ''}`}
                  style={cropPaperStyle}
                >
                  <SketchStage
                    sketchId={sketchId}
                    defaultLabel={defaultLabel}
                    mode={mode}
                    onChangeMode={setMode}
                    strokeWidth={strokeWidth}
                    showGrid={showGrid}
                    selected={selected}
                    onSelect={setSelected}
                    imageDataUrl={imageDataUrl}
                    imageCrop={activeCrop}
                    effectiveImageRect={effectiveImageRect}
                    fullCropRect={fullCropRect}
                    isCropping={isCropping}
                    hasExplicitImageRect={Boolean(sketch?.imageRect || matchingNaturalSize)}
                    draftCrop={draftCrop}
                    onChangeDraftCrop={setDraftCrop}
                    onCropError={() => {
                      setIsCropping(false);
                      setImageError('Could not open this image. Remove and import it again.');
                    }}
                    onImageNaturalSize={handleImageNaturalSize}
                    onOpenImageContextMenu={(x, y) => setContextMenu({ x, y })}
                    onCloseContextMenu={() => setContextMenu(null)}
                    drawingDataUrl={drawingDataUrl}
                    textBoxes={textBoxes}
                    shapes={shapes}
                    onChangeSketch={onChangeSketch}
                  />
                </div>
              </div>

              {contextMenu && imageDataUrl && !isCropping && (
                <SketchImageContextMenu
                  x={contextMenu.x}
                  y={contextMenu.y}
                  isCropped={isCropped}
                  isDefaultLayout={isDefaultLayout}
                  onCrop={() => startCropping(false)}
                  onResetCrop={handleResetCrop}
                  onFitToCanvas={handleFitToCanvas}
                  onCenter={handleCenterImage}
                  onResetImage={handleResetImage}
                  onReplaceImage={() => fileInputRef.current?.click()}
                  onRemoveImage={handleRemoveImage}
                  onClose={() => setContextMenu(null)}
                />
              )}
            </div>
          </dialog>,
          document.body
        )}
    </>
  );
}
