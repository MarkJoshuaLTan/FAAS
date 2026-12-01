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
  FolderOpen,
  Italic,
  Minus,
  PanelLeft,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  Undo2,
  Upload
} from 'lucide-react';
import type { EditorSettings, FieldStyle, FormType, PaperSize } from '../types/faas';

interface ToolbarProps {
  formType: FormType;
  docTitle: string;
  settings: EditorSettings;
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
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onReset: () => void;
  onPrint: () => void;
}

export function Toolbar({
  formType,
  docTitle,
  settings,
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
            <div className="brand-badge">FAAS</div>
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

          <button type="button" className="btn btn-primary" onClick={onPrint} title="Print or Save as PDF">
            <Printer size={14} /> Print / PDF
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
            value={settings.paper}
            onChange={(e) => onUpdateSettings({ paper: e.target.value as PaperSize })}
            aria-label="Paper Size"
            title="Paper Size"
          >
            <option value="letter">Letter (8.5 × 11&quot;)</option>
            <option value="a4">A4 (210 × 297mm)</option>
            <option value="legal">Legal (8.5 × 13&quot;)</option>
          </select>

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

      {settings.editLabels && (
        <div className="mode-banner">
          <FolderOpen size={13} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          <strong>Edit Labels Mode is ON:</strong> Click any highlighted form heading, field label, or signatory caption to customize it.
        </div>
      )}
    </header>
  );
}
