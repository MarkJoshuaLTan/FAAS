import { useRef } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Calculator,
  CaseUpper,
  Download,
  FileEdit,
  FlaskConical,
  FolderOpen,
  Italic,
  Minus,
  PanelLeft,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
  Upload
} from 'lucide-react';
import type { EditorSettings, FieldStyle, FormType, PrintCalibration, PrintMode } from '../types/faas';

interface ToolbarProps {
  formType: FormType;
  docTitle: string;
  settings: EditorSettings;
  calibration: PrintCalibration;
  activeField: string | null;
  activeFieldStyle: FieldStyle;
  canUndo: boolean;
  canRedo: boolean;
  saveState: 'saved' | 'saving';
  onSwitchForm: (type: FormType) => void;
  onRenameDoc: (title: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateFieldStyle: (patch: Partial<FieldStyle>) => void;
  onUpdateSettings: (patch: Partial<EditorSettings>) => void;
  onUpdateCalibration: (patch: Partial<PrintCalibration>) => void;
  onResetCalibration: () => void;
  onFillTestData: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onReset: () => void;
  onPrint: () => void;
}

export function Toolbar({
  formType,
  docTitle,
  settings,
  calibration,
  activeField,
  activeFieldStyle,
  canUndo,
  canRedo,
  saveState,
  onSwitchForm,
  onRenameDoc,
  onUndo,
  onRedo,
  onUpdateFieldStyle,
  onUpdateSettings,
  onUpdateCalibration,
  onResetCalibration,
  onFillTestData,
  onExportJson,
  onImportJson,
  onReset,
  onPrint
}: ToolbarProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const currentFontSize = activeFieldStyle.fontSize || 10.5;

  return (
    <header className="editor-toolbar no-print" role="banner">
      {/* Row 1: Primary Navigation & Document Actions */}
      <div className="toolbar-row">
        <div className="toolbar-group">
          <button
            type="button"
            className={`btn icon-btn ${settings.showSidebar ? 'active-toggle' : ''}`}
            onClick={() => onUpdateSettings({ showSidebar: !settings.showSidebar })}
            title="Toggle Saved Records Sidebar"
          >
            <PanelLeft size={15} />
            <span>Records</span>
          </button>

          <div className="brand">
            <input
              type="text"
              className="doc-title-input"
              value={docTitle}
              onChange={(e) => onRenameDoc(e.target.value)}
              aria-label="Document Title"
              title="Click to rename this record"
            />
          </div>

          <div className="segmented" role="tablist" aria-label="Select FAAS Form">
            <button
              type="button"
              role="tab"
              aria-selected={formType === 'building'}
              className={`segmented-btn ${formType === 'building' ? 'active' : ''}`}
              onClick={() => onSwitchForm('building')}
            >
              Building FAAS
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={formType === 'land'}
              className={`segmented-btn ${formType === 'land' ? 'active' : ''}`}
              onClick={() => onSwitchForm('land')}
            >
              Land FAAS
            </button>
          </div>
        </div>

        <div className="toolbar-group">
          <button
            type="button"
            className="btn"
            onClick={onExportJson}
            title="Download record as JSON"
          >
            <Download size={14} /> Save JSON
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => fileRef.current?.click()}
            title="Load record from JSON"
          >
            <Upload size={14} /> Load JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportJson(f);
              e.target.value = '';
            }}
          />

          <button type="button" className="btn btn-danger" onClick={onReset} title="Reset current form">
            <RotateCcw size={14} /> Reset
          </button>

          <button
            type="button"
            className={`btn ${settings.showCalibration ? 'active-toggle' : ''}`}
            onClick={() => onUpdateSettings({ showCalibration: !settings.showCalibration })}
            title="Show/hide Pre-Printed Paper Test & Alignment Calibration bar"
          >
            <SlidersHorizontal size={14} /> Align / Test
          </button>

          <button type="button" className="btn btn-primary" onClick={onPrint} title="Print or Save as PDF">
            <Printer size={14} />{' '}
            {settings.printMode === 'data-only'
              ? 'Print Data Only'
              : settings.printMode === 'test-boxes'
                ? 'Print Test Boxes'
                : 'Print Full Form'}
          </button>

          <span className="save-status" title="Auto-saved in browser storage">
            <span className={`save-dot ${saveState === 'saving' ? 'saving' : ''}`} />
            <span>{saveState === 'saving' ? 'Saving...' : 'Saved'}</span>
          </span>
        </div>
      </div>

      {/* Row 2: Rich Editing Tools Ribbon */}
      <div className="toolbar-row toolbar-row-tools">
        <div className="toolbar-group">
          {/* Undo / Redo */}
          <button
            type="button"
            className="btn icon-only"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            className="btn icon-only"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 size={14} />
          </button>

          <div className="toolbar-divider" />

          {/* Per-field Formatting Controls */}
          <span className="toolbar-hint">
            {activeField ? 'Field Style:' : 'Click a field to format:'}
          </span>

          <button
            type="button"
            className={`btn icon-only ${activeFieldStyle.bold ? 'active-toggle' : ''}`}
            disabled={!activeField}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onUpdateFieldStyle({ bold: !activeFieldStyle.bold })}
            title="Bold"
          >
            <Bold size={14} />
          </button>
          <button
            type="button"
            className={`btn icon-only ${activeFieldStyle.italic ? 'active-toggle' : ''}`}
            disabled={!activeField}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onUpdateFieldStyle({ italic: !activeFieldStyle.italic })}
            title="Italic"
          >
            <Italic size={14} />
          </button>
          <button
            type="button"
            className={`btn icon-only ${activeFieldStyle.uppercase ? 'active-toggle' : ''}`}
            disabled={!activeField}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onUpdateFieldStyle({ uppercase: !activeFieldStyle.uppercase })}
            title="UPPERCASE"
          >
            <CaseUpper size={15} />
          </button>

          <div className="toolbar-divider" />

          <button
            type="button"
            className={`btn icon-only ${activeFieldStyle.align === 'left' ? 'active-toggle' : ''}`}
            disabled={!activeField}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onUpdateFieldStyle({ align: 'left' })}
            title="Align Left"
          >
            <AlignLeft size={14} />
          </button>
          <button
            type="button"
            className={`btn icon-only ${activeFieldStyle.align === 'center' ? 'active-toggle' : ''}`}
            disabled={!activeField}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onUpdateFieldStyle({ align: 'center' })}
            title="Align Center"
          >
            <AlignCenter size={14} />
          </button>
          <button
            type="button"
            className={`btn icon-only ${activeFieldStyle.align === 'right' ? 'active-toggle' : ''}`}
            disabled={!activeField}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onUpdateFieldStyle({ align: 'right' })}
            title="Align Right"
          >
            <AlignRight size={14} />
          </button>

          <div className="toolbar-divider" />

          {/* Font size +/- */}
          <div className="font-size-control">
            <button
              type="button"
              className="btn icon-only"
              disabled={!activeField || currentFontSize <= 8}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onUpdateFieldStyle({ fontSize: Math.max(8, Number((currentFontSize - 0.5).toFixed(1))) })}
              title="Decrease font size"
            >
              <Minus size={12} />
            </button>
            <span className="font-size-val">{currentFontSize}px</span>
            <button
              type="button"
              className="btn icon-only"
              disabled={!activeField || currentFontSize >= 16}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onUpdateFieldStyle({ fontSize: Math.min(16, Number((currentFontSize + 0.5).toFixed(1))) })}
              title="Increase font size"
            >
              <Plus size={12} />
            </button>
          </div>
        </div>

        <div className="toolbar-group">
          <button
            type="button"
            className={`btn ${settings.autoCalc ? 'active-toggle' : ''}`}
            onClick={() => onUpdateSettings({ autoCalc: !settings.autoCalc })}
            title="Auto-calculate areas, market values, and assessed values"
          >
            <Calculator size={14} /> Auto-Calc: {settings.autoCalc ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            className={`btn ${settings.editLabels ? 'active-toggle' : ''}`}
            onClick={() => onUpdateSettings({ editLabels: !settings.editLabels })}
            title="Make all static form headings, labels, and captions editable"
          >
            <FileEdit size={14} /> Edit Labels{settings.editLabels ? ': ON' : ''}
          </button>

          <div className="toolbar-divider" />

          <select
            className="select-control"
            value={String(settings.zoom)}
            onChange={(e) => onUpdateSettings({ zoom: Number(e.target.value) })}
            aria-label="Zoom"
            title="Zoom"
          >
            <option value="0.8">80%</option>
            <option value="0.9">90%</option>
            <option value="1">100%</option>
            <option value="1.15">115%</option>
            <option value="1.3">130%</option>
          </select>
        </div>
      </div>

      {settings.showCalibration && (
        <div className="calibration-bar">
          <div className="toolbar-group">
            <span className="cal-title">Print Mode:</span>
            <select
              className="select-control"
              value={settings.printMode}
              onChange={(e) => onUpdateSettings({ printMode: e.target.value as PrintMode })}
              aria-label="Print mode"
              title="Choose what prints: Data Only, Red Test Rectangles with Data, or Full Form"
            >
              <option value="data-only">Data Only (Pre-Printed Paper)</option>
              <option value="test-boxes">Test Boxes + Data (Red Rectangles)</option>
              <option value="full-form">Full Form (Blank Paper)</option>
            </select>

            <div className="toolbar-divider" />

            <label className="cal-control" title="Move printed text Left (-) or Right (+) in mm">
              <span>X (mm)</span>
              <input
                type="number"
                step="0.5"
                value={calibration.offsetX}
                onChange={(e) => onUpdateCalibration({ offsetX: Number(e.target.value) || 0 })}
              />
            </label>

            <label className="cal-control" title="Move printed text Up (-) or Down (+) in mm">
              <span>Y (mm)</span>
              <input
                type="number"
                step="0.5"
                value={calibration.offsetY}
                onChange={(e) => onUpdateCalibration({ offsetY: Number(e.target.value) || 0 })}
              />
            </label>

            <label className="cal-control" title="Horizontal stretch/shrink (%)">
              <span>Scale X%</span>
              <input
                type="number"
                step="0.5"
                min="80"
                max="120"
                value={calibration.scaleX}
                onChange={(e) => onUpdateCalibration({ scaleX: Number(e.target.value) || 100 })}
              />
            </label>

            <label className="cal-control" title="Vertical stretch/shrink (%)">
              <span>Scale Y%</span>
              <input
                type="number"
                step="0.5"
                min="80"
                max="120"
                value={calibration.scaleY}
                onChange={(e) => onUpdateCalibration({ scaleY: Number(e.target.value) || 100 })}
              />
            </label>

            <button
              type="button"
              className="btn btn-sm"
              onClick={onResetCalibration}
              title="Reset X/Y offsets and scale to 0mm / 100%"
            >
              Reset Align
            </button>
          </div>

          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-sm"
              onClick={onFillTestData}
              title="Fill all fields with sample text to test alignment on pre-printed Letter paper (8.5 × 11 inches)"
            >
              <FlaskConical size={13} /> Fill Test Data
            </button>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={onPrint}
              title="Print / Save PDF using current mode & alignment"
            >
              <Printer size={13} /> Test Print
            </button>
          </div>
          <p className="print-paper-hint">
            Paper: <strong>Letter · 8.5 × 11 in</strong>. Print at 100% / Actual size, with no margins and headers/footers off.
          </p>
        </div>
      )}

      {settings.editLabels && (
        <div className="mode-banner">
          <FolderOpen size={13} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          <strong>Edit Labels Mode is ON:</strong> Click any highlighted form heading, field label, or signatory caption to customize it.
        </div>
      )}
    </header>
  );
}
