export type FormType = 'building' | 'land';
export type TextAlign = 'left' | 'center' | 'right';
export type PrintMode = 'data-only' | 'test-boxes' | 'full-form';
export type ThemeMode = 'dark' | 'light';

export interface PrintCalibration {
  offsetX: number; // mm
  offsetY: number; // mm
  scaleX: number;  // percent (100 = 1.0)
  scaleY: number;  // percent (100 = 1.0)
}

export interface FieldStyle {
  bold?: boolean;
  italic?: boolean;
  uppercase?: boolean;
  align?: TextAlign;
  fontSize?: number; // in px, e.g. 9 - 16
  color?: string;
}

export interface SketchTextBox {
  id: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  text: string;
}

export type ShapeKind = 'rect' | 'circle' | 'triangle' | 'line' | 'arrow';

export interface SketchShape {
  id: string;
  kind: ShapeKind;
  x1: number; // SVG viewBox 0..960
  y1: number; // SVG viewBox 0..560
  x2: number;
  y2: number;
  strokeWidth: number;
}

export interface SketchImageCrop {
  x: number;      // percentage 0..100 of original image
  y: number;      // percentage 0..100 of original image
  width: number;  // percentage 0..100 of original image
  height: number; // percentage 0..100 of original image
}

export interface SketchImageRect {
  x: number;      // SVG viewBox 0..960
  y: number;      // SVG viewBox 0..560
  width: number;  // SVG viewBox units
  height: number; // SVG viewBox units
}

export interface SketchData {
  imageDataUrl?: string;
  imageCrop?: SketchImageCrop;
  imageRect?: SketchImageRect;
  drawingDataUrl?: string;
  notes?: string;
  textBoxes?: SketchTextBox[];
  shapes?: SketchShape[];
}

export interface FaasDocument {
  id: string;
  title: string;
  formType: FormType;
  updatedAt: string;
  fields: Record<string, string>;
  checkboxes: Record<string, boolean>;
  labels: Record<string, string>;
  fieldStyles: Record<string, FieldStyle>;
  sketches: Record<string, SketchData>;
}

export interface EditorSettings {
  autoCalc: boolean;
  editLabels: boolean;
  zoom: number;
  showSidebar: boolean;
  theme: ThemeMode;
  printMode: PrintMode;
  showCalibration: boolean;
  calibration: {
    building: PrintCalibration;
    land: PrintCalibration;
  };
}
