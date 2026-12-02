import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Circle,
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
import type { ShapeKind, SketchData, SketchShape, SketchTextBox } from '../types/faas';
import { EditableLabel } from './EditableLabel';
import { SelectMenu } from './SelectMenu';

const STROKE_OPTIONS = [
  { value: '2', label: 'Thin' },
  { value: '3', label: 'Normal' },
  { value: '5', label: 'Bold' }
] as const;

type DrawMode = 'select' | 'textbox' | 'pen' | 'line' | 'rect' | 'circle' | 'triangle' | 'arrow' | 'eraser';
type HandleId = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'p1' | 'p2';

const VB_W = 960;
const VB_H = 560;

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
  selectedShapeId: string | null;
  onSelectShape: (id: string | null) => void;
  imageDataUrl: string;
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
  selectedShapeId,
  onSelectShape,
  imageDataUrl,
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

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const suppressStageClickRef = useRef(false);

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

      let updated: SketchShape = { ...orig };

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
          // Box resize handles (normalize bounds first)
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

  // Drawing a new vector shape via drag
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode === 'select') {
      // Clicking empty space deselects shape
      if (e.target === stageRef.current || e.target === canvasRef.current || (e.target as HTMLElement).dataset.svgBg === '1') {
        onSelectShape(null);
      }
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
      onSelectShape(null);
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
          onSelectShape(curr.id);
          // Automatically switch to Select mode so the user can adjust the shape right away!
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
  }, [draftShape?.id, onChangeSketch, sketchId, onSelectShape, onChangeMode]);

  // Freehand Pen & Eraser on HTML5 Canvas
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'pen' && mode !== 'eraser') return;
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
    if (mode !== 'textbox') return;
    if (suppressStageClickRef.current) return;
    const target = e.target as HTMLElement;
    if (target !== stageRef.current && target !== canvasRef.current && target.dataset.svgBg !== '1') return;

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
    e.stopPropagation();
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

  const hasContent = Boolean(imageDataUrl || drawingDataUrl || textBoxes.length > 0 || shapes.length > 0);
  const selectedShape = shapes.find((s) => s.id === selectedShapeId) || null;
  const cursorClass =
    mode === 'textbox'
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
    >
      {imageDataUrl && (
        <img src={imageDataUrl} alt={defaultLabel} className="sketch-preview" />
      )}

      {/* Freehand raster layer */}
      <canvas
        ref={canvasRef}
        width={VB_W}
        height={VB_H}
        className={`sketch-canvas ${mode === 'pen' || mode === 'eraser' ? 'drawing-active' : ''}`}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
      />

      {/* Interactive Vector Shapes SVG Layer */}
      <svg
        className={`sketch-svg-layer ${mode === 'pen' || mode === 'eraser' ? 'pointer-none' : ''}`}
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="none"
        data-svg-bg="1"
      >
        {shapes.map((s) => (
          <g key={s.id}>
            {renderSvgShapeGeometry(s, false)}
            {(mode === 'select' || isShapeMode(mode)) && (
              <g
                className="svg-shape-hit"
                onPointerDown={(e) => {
                  if (mode !== 'select') return;
                  e.stopPropagation();
                  onSelectShape(s.id);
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

        {/* Selection box & resize handles for the selected shape */}
        {selectedShape && mode === 'select' && (() => {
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
                    style={{ cursor: 'move' }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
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

          const { minX, maxX, minY, maxY, w, h } = getBounds(s);
          const midX = minX + w / 2;
          const midY = minY + h / 2;
          const handles: Array<[HandleId, number, number, string]> = [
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
                  style={{ cursor }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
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
        })()}
      </svg>

      {!hasContent && (
        <div className="sketch-empty-hint no-print">
          Draw a shape or line (adjustable after placing), place a draggable Text Box, or upload an image
        </div>
      )}

      {/* Draggable Text Boxes */}
      {textBoxes.map((box) => {
        const isEditing = editingBoxId === box.id;
        const isBeingDragged = draggingText?.id === box.id && draggingText.moved;
        const interactive = mode === 'textbox' || mode === 'select';

        return (
          <div
            key={box.id}
            className={`sketch-textbox sketch-textbox-lg ${isEditing ? 'focused' : ''} ${
              isBeingDragged ? 'dragging' : ''
            } ${!interactive ? 'pointer-none' : ''}`}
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
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const imageDataUrl = sketch?.imageDataUrl || '';
  const drawingDataUrl = sketch?.drawingDataUrl || '';
  const textBoxes: SketchTextBox[] = sketch?.textBoxes || [];
  const shapes: SketchShape[] = sketch?.shapes || [];
  const hasContent = Boolean(imageDataUrl || drawingDataUrl || textBoxes.length > 0 || shapes.length > 0);

  // Keyboard shortcuts in maximized editor: Escape to close, Delete/Backspace to delete selected shape
  useEffect(() => {
    if (!isMaximized) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === 'Escape') {
        if (selectedShapeId) setSelectedShapeId(null);
        else setIsMaximized(false);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedShapeId && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        onChangeSketch(sketchId, {
          shapes: shapes.filter((s) => s.id !== selectedShapeId)
        });
        setSelectedShapeId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMaximized, selectedShapeId, shapes, onChangeSketch, sketchId]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onChangeSketch(sketchId, { imageDataUrl: String(reader.result) });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveImage = () => {
    onChangeSketch(sketchId, { imageDataUrl: '' });
  };

  const handleDeleteSelectedShape = () => {
    if (!selectedShapeId) return;
    onChangeSketch(sketchId, {
      shapes: shapes.filter((s) => s.id !== selectedShapeId)
    });
    setSelectedShapeId(null);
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
    setSelectedShapeId(null);
    onChangeSketch(sketchId, {
      imageDataUrl: '',
      drawingDataUrl: '',
      notes: '',
      textBoxes: [],
      shapes: []
    });
  };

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

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={handleUpload}
        />

        {/* Clean Read-Only Preview on the Form Sheet */}
        <div className="sketch-preview-wrap">
          {imageDataUrl && (
            <img src={imageDataUrl} alt={defaultLabel} className="sketch-preview" />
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
          <div className="sketch-modal-backdrop no-print" role="dialog" aria-modal="true" aria-label={`Edit ${defaultLabel}`}>
            <div className="sketch-modal">
              <div className="sketch-modal-header">
                <div className="sketch-modal-actions">
                  <button
                    type="button"
                    className={`sketch-btn sketch-btn-lg ${mode === 'select' ? 'active' : ''}`}
                    onClick={() => setMode('select')}
                    title="Select, move, and resize shapes & text"
                  >
                    <MousePointer2 size={14} /> Select
                  </button>

                  <div className="toolbar-divider" />

                  <button
                    type="button"
                    className={`sketch-btn sketch-btn-lg ${mode === 'rect' ? 'active' : ''}`}
                    onClick={() => setMode('rect')}
                    title="Rectangle / Room (Hold Shift for square)"
                  >
                    <Square size={14} />
                  </button>
                  <button
                    type="button"
                    className={`sketch-btn sketch-btn-lg ${mode === 'circle' ? 'active' : ''}`}
                    onClick={() => setMode('circle')}
                    title="Circle / Oval (Hold Shift for circle)"
                  >
                    <Circle size={14} />
                  </button>
                  <button
                    type="button"
                    className={`sketch-btn sketch-btn-lg ${mode === 'triangle' ? 'active' : ''}`}
                    onClick={() => setMode('triangle')}
                    title="Triangle"
                  >
                    <Triangle size={14} />
                  </button>
                  <button
                    type="button"
                    className={`sketch-btn sketch-btn-lg ${mode === 'line' ? 'active' : ''}`}
                    onClick={() => setMode('line')}
                    title="Straight Line (Adjustable endpoints)"
                  >
                    <Minus size={14} />
                  </button>
                  <button
                    type="button"
                    className={`sketch-btn sketch-btn-lg ${mode === 'arrow' ? 'active' : ''}`}
                    onClick={() => setMode('arrow')}
                    title="Arrow / North Pointer (Adjustable endpoints)"
                  >
                    <ArrowUpRight size={14} />
                  </button>

                  <div className="toolbar-divider" />

                  <button
                    type="button"
                    className={`sketch-btn sketch-btn-lg ${mode === 'textbox' ? 'active' : ''}`}
                    onClick={() => setMode('textbox')}
                    title="Click anywhere to add a movable text box"
                  >
                    <Type size={14} /> Text Box
                  </button>
                  <button
                    type="button"
                    className={`sketch-btn sketch-btn-lg ${mode === 'pen' ? 'active' : ''}`}
                    onClick={() => setMode('pen')}
                    title="Freehand draw"
                  >
                    <PenTool size={14} /> Draw
                  </button>
                  <button
                    type="button"
                    className={`sketch-btn sketch-btn-lg ${mode === 'eraser' ? 'active' : ''}`}
                    onClick={() => setMode('eraser')}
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
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload floor plan or survey image"
                  >
                    <ImagePlus size={14} /> Image
                  </button>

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
                    onClick={() => {
                      setSelectedShapeId(null);
                      setIsMaximized(false);
                    }}
                    title="Close full-screen editor (Esc)"
                  >
                    <Minimize2 size={14} /> Done
                  </button>
                </div>
              </div>

              <div className="sketch-modal-body">
                <div className="sketch-modal-paper">
                  <SketchStage
                    sketchId={sketchId}
                    defaultLabel={defaultLabel}
                    mode={mode}
                    onChangeMode={setMode}
                    strokeWidth={strokeWidth}
                    showGrid={showGrid}
                    selectedShapeId={selectedShapeId}
                    onSelectShape={setSelectedShapeId}
                    imageDataUrl={imageDataUrl}
                    drawingDataUrl={drawingDataUrl}
                    textBoxes={textBoxes}
                    shapes={shapes}
                    onChangeSketch={onChangeSketch}
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
