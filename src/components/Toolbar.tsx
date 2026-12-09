import { useEffect, useId, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Calculator,
  CaseUpper,
  FileEdit,
  FlaskConical,
  Italic,
  Minus,
  Moon,
  PanelLeft,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Undo2,
  X
} from 'lucide-react';
import type { EditorSettings, FieldStyle, FormType, PrintCalibration, PrintMode } from '../types/faas';
import { SelectMenu } from './SelectMenu';
import { TextColorMenu } from './TextColorMenu';
import { InstallAppMenu } from './InstallAppMenu';

const PRINT_MODE_OPTIONS: ReadonlyArray<{ value: PrintMode; label: string }> = [
  { value: 'data-only', label: 'Data only (Pre-printed paper)' },
  { value: 'test-boxes', label: 'Test boxes + data (Red outline)' },
  { value: 'full-form', label: 'Full form (Blank paper)' }
];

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
  onReset,
  onPrint
}: ToolbarProps) {
  const [showPrintSetup, setShowPrintSetup] = useState(false);
  const printSetupId = useId();
  const popoverAnchorRef = useRef<HTMLDivElement | null>(null);
  const currentFontSize = activeFieldStyle.fontSize || 10.5;
  const formatDisabledTitle = 'Click any field on the sheet to format text';

  // Close Print setup popover on Escape or outside click
  useEffect(() => {
    if (!showPrintSetup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPrintSetup(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (popoverAnchorRef.current && !popoverAnchorRef.current.contains(e.target as Node)) {
        setShowPrintSetup(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [showPrintSetup]);

  const hasCustomCal =
    calibration.offsetX !== 0 ||
    calibration.offsetY !== 0 ||
    calibration.scaleX !== 100 ||
    calibration.scaleY !== 100;

  return (
    <header className="editor-toolbar no-print" role="banner">
      <div className="toolbar-bar">
        {/* Zone 1: Document & Form Context */}
        <div className="toolbar-zone zone-doc">
          <div className="toolbar-brand" title="FAAS Form Editor — Building & Land">
            <img
              src="./icons/icon.svg"
              alt="FAAS"
              width={28}
              height={28}
              className="toolbar-brand-icon"
              draggable={false}
            />
          </div>

          <button
            type="button"
            className={`btn btn-compact ${settings.showSidebar ? 'active-toggle' : ''}`}
            onClick={() => onUpdateSettings({ showSidebar: !settings.showSidebar })}
            aria-expanded={settings.showSidebar}
            title="Toggle Saved Records sidebar"
          >
            <PanelLeft size={14} />
            <span className="hide-sm">Records</span>
          </button>

          <input
            type="text"
            className="doc-title-input"
            value={docTitle}
            onChange={(e) => onRenameDoc(e.target.value)}
            aria-label="Document Title"
            title="Click to rename this record"
          />

          <div className="segmented" role="tablist" aria-label="Select FAAS Form">
            <button
              type="button"
              role="tab"
              aria-label="Building FAAS"
              aria-selected={formType === 'building'}
              className={`segmented-btn ${formType === 'building' ? 'active' : ''}`}
              onClick={() => onSwitchForm('building')}
            >
              Building
            </button>
            <button
              type="button"
              role="tab"
              aria-label="Land FAAS"
              aria-selected={formType === 'land'}
              className={`segmented-btn ${formType === 'land' ? 'active' : ''}`}
              onClick={() => onSwitchForm('land')}
            >
              Land
            </button>
          </div>
        </div>

        {/* Zone 2: Inline History & Text Formatting Toolbelt */}
        <div
          className={`toolbar-zone zone-format ${activeField ? 'is-field-active' : ''}`}
          role="group"
          aria-label="Text formatting and history"
        >
          <div className="tool-pair">
            <button
              type="button"
              className="tool-btn"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
            >
              <Undo2 size={14} />
            </button>
            <button
              type="button"
              className="tool-btn"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
            >
              <Redo2 size={14} />
            </button>
          </div>

          <span className="tool-sep" aria-hidden="true" />

          <div className="tool-pair">
            <button
              type="button"
              className={`tool-btn ${activeFieldStyle.bold ? 'active-toggle' : ''}`}
              disabled={!activeField}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onUpdateFieldStyle({ bold: !activeFieldStyle.bold })}
              title={activeField ? 'Bold' : formatDisabledTitle}
              aria-label="Bold"
              aria-pressed={Boolean(activeFieldStyle.bold)}
            >
              <Bold size={13} />
            </button>
            <button
              type="button"
              className={`tool-btn ${activeFieldStyle.italic ? 'active-toggle' : ''}`}
              disabled={!activeField}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onUpdateFieldStyle({ italic: !activeFieldStyle.italic })}
              title={activeField ? 'Italic' : formatDisabledTitle}
              aria-label="Italic"
              aria-pressed={Boolean(activeFieldStyle.italic)}
            >
              <Italic size={13} />
            </button>
            <button
              type="button"
              className={`tool-btn ${activeFieldStyle.uppercase ? 'active-toggle' : ''}`}
              disabled={!activeField}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onUpdateFieldStyle({ uppercase: !activeFieldStyle.uppercase })}
              title={activeField ? 'Uppercase' : formatDisabledTitle}
              aria-label="Uppercase"
              aria-pressed={Boolean(activeFieldStyle.uppercase)}
            >
              <CaseUpper size={14} />
            </button>
          </div>

          <span className="tool-sep" aria-hidden="true" />

          <TextColorMenu
            value={activeFieldStyle.color}
            disabled={!activeField}
            disabledTitle={formatDisabledTitle}
            onChange={(color) => onUpdateFieldStyle({ color })}
          />

          <span className="tool-sep" aria-hidden="true" />

          <div className="tool-pair">
            <button
              type="button"
              className={`tool-btn ${activeFieldStyle.align === 'left' ? 'active-toggle' : ''}`}
              disabled={!activeField}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onUpdateFieldStyle({ align: 'left' })}
              title={activeField ? 'Align left' : formatDisabledTitle}
              aria-label="Align left"
            >
              <AlignLeft size={13} />
            </button>
            <button
              type="button"
              className={`tool-btn ${activeFieldStyle.align === 'center' ? 'active-toggle' : ''}`}
              disabled={!activeField}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onUpdateFieldStyle({ align: 'center' })}
              title={activeField ? 'Align center' : formatDisabledTitle}
              aria-label="Align center"
            >
              <AlignCenter size={13} />
            </button>
            <button
              type="button"
              className={`tool-btn ${activeFieldStyle.align === 'right' ? 'active-toggle' : ''}`}
              disabled={!activeField}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onUpdateFieldStyle({ align: 'right' })}
              title={activeField ? 'Align right' : formatDisabledTitle}
              aria-label="Align right"
            >
              <AlignRight size={13} />
            </button>
          </div>

          <span className="tool-sep" aria-hidden="true" />

          <div className="font-size-stepper" aria-label="Font size">
            <button
              type="button"
              className="tool-btn tool-btn-xs"
              disabled={!activeField || currentFontSize <= 8}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                onUpdateFieldStyle({ fontSize: Math.max(8, Number((currentFontSize - 0.5).toFixed(1))) })
              }
              title={activeField ? 'Decrease font size' : formatDisabledTitle}
              aria-label="Decrease font size"
            >
              <Minus size={11} />
            </button>
            <span className="font-size-val">{currentFontSize}px</span>
            <button
              type="button"
              className="tool-btn tool-btn-xs"
              disabled={!activeField || currentFontSize >= 16}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() =>
                onUpdateFieldStyle({ fontSize: Math.min(16, Number((currentFontSize + 0.5).toFixed(1))) })
              }
              title={activeField ? 'Increase font size' : formatDisabledTitle}
              aria-label="Increase font size"
            >
              <Plus size={11} />
            </button>
          </div>
        </div>

        {/* Zone 3: Sheet Utilities & Print Actions */}
        <div className="toolbar-zone zone-actions">
          <div className="utility-cluster">
            <button
              type="button"
              className={`btn btn-ghost btn-compact ${settings.autoCalc ? 'active-toggle' : ''}`}
              onClick={() => onUpdateSettings({ autoCalc: !settings.autoCalc })}
              aria-pressed={settings.autoCalc}
              title={`Auto-calculate areas, market values, and assessed values (${settings.autoCalc ? 'On' : 'Off'})`}
            >
              <Calculator size={13} />
              <span className="hide-md">Auto-calc</span>
              <span className={`state-pill ${settings.autoCalc ? 'on' : ''}`}>
                {settings.autoCalc ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              className={`btn btn-ghost btn-compact ${settings.editLabels ? 'active-toggle' : ''}`}
              onClick={() => onUpdateSettings({ editLabels: !settings.editLabels })}
              aria-pressed={settings.editLabels}
              title="Edit static form headings, labels, and signatory captions"
            >
              <FileEdit size={13} />
              <span className="hide-md">Labels</span>
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-compact icon-only btn-danger"
              onClick={onReset}
              title="Reset current form to defaults"
              aria-label="Reset current form"
            >
              <RotateCcw size={13} />
            </button>

            <button
              type="button"
              className="btn btn-compact icon-only theme-toggle-btn"
              onClick={() =>
                onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              aria-label={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={settings.theme === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode'}
            >
              {settings.theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>

            <InstallAppMenu />
          </div>

          <span className="toolbar-divider" aria-hidden="true" />

          <span
            className="save-status"
            title={saveState === 'saving' ? 'Saving changes…' : 'All changes saved locally'}
            role="status"
          >
            <span className={`save-dot ${saveState === 'saving' ? 'saving' : ''}`} />
            <span className="save-label">{saveState === 'saving' ? 'Saving…' : 'Saved'}</span>
          </span>

          <div className="print-setup-anchor" ref={popoverAnchorRef}>
            <button
              type="button"
              className={`btn btn-compact ${showPrintSetup ? 'active-toggle' : ''}`}
              onClick={() => setShowPrintSetup((open) => !open)}
              aria-label="Print setup"
              aria-expanded={showPrintSetup}
              aria-controls={printSetupId}
              title="Print mode, alignment offsets, and test data"
            >
              <SlidersHorizontal size={14} />
              <span className="hide-sm">Setup</span>
              {hasCustomCal && <span className="cal-badge-dot" title="Custom alignment active" />}
            </button>

            {showPrintSetup && (
              <div
                className="print-popover"
                id={printSetupId}
                role="dialog"
                aria-label="Print setup and alignment"
              >
                <div className="popover-header">
                  <div>
                    <strong>Print setup</strong>
                    <span>Align output to pre-printed paper</span>
                  </div>
                  <button
                    type="button"
                    className="tool-btn"
                    aria-label="Close print setup"
                    onClick={() => setShowPrintSetup(false)}
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="popover-section">
                  <label className="popover-field-label" htmlFor={`${printSetupId}-mode`}>
                    Output mode
                  </label>
                  <SelectMenu
                    id={`${printSetupId}-mode`}
                    value={settings.printMode}
                    options={PRINT_MODE_OPTIONS}
                    onChange={(next) => onUpdateSettings({ printMode: next })}
                    ariaLabel="Output mode"
                    variant="inset"
                    fullWidth
                  />
                </div>

                <div className="popover-section">
                  <div className="popover-section-row">
                    <span className="popover-field-label">Alignment calibration</span>
                    <button
                      type="button"
                      className="link-reset-btn"
                      onClick={onResetCalibration}
                      disabled={!hasCustomCal}
                    >
                      Reset
                    </button>
                  </div>

                  <div className="cal-grid">
                    <label className="cal-cell" title="Shift printed output Left (-) or Right (+) in mm">
                      <span>Offset X (mm)</span>
                      <input
                        type="number"
                        step="0.5"
                        value={calibration.offsetX}
                        onChange={(e) => onUpdateCalibration({ offsetX: Number(e.target.value) || 0 })}
                      />
                    </label>
                    <label className="cal-cell" title="Shift printed output Up (-) or Down (+) in mm">
                      <span>Offset Y (mm)</span>
                      <input
                        type="number"
                        step="0.5"
                        value={calibration.offsetY}
                        onChange={(e) => onUpdateCalibration({ offsetY: Number(e.target.value) || 0 })}
                      />
                    </label>
                    <label className="cal-cell" title="Horizontal stretch/shrink (%)">
                      <span>Scale X (%)</span>
                      <input
                        type="number"
                        step="0.5"
                        min="80"
                        max="120"
                        value={calibration.scaleX}
                        onChange={(e) => onUpdateCalibration({ scaleX: Number(e.target.value) || 100 })}
                      />
                    </label>
                    <label className="cal-cell" title="Vertical stretch/shrink (%)">
                      <span>Scale Y (%)</span>
                      <input
                        type="number"
                        step="0.5"
                        min="80"
                        max="120"
                        value={calibration.scaleY}
                        onChange={(e) => onUpdateCalibration({ scaleY: Number(e.target.value) || 100 })}
                      />
                    </label>
                  </div>
                </div>

                <div className="popover-footer">
                  <button
                    type="button"
                    className="btn btn-compact popover-test-btn"
                    onClick={onFillTestData}
                    title="Populate all fields with sample alignment text"
                  >
                    <FlaskConical size={13} /> Fill test data
                  </button>
                  <button type="button" className="btn btn-compact btn-primary" onClick={onPrint}>
                    <Printer size={13} /> Print now
                  </button>
                </div>

                <p className="print-paper-hint">
                  <strong>Letter · 8.5 × 11 in</strong> · Scale 100% · Margins none · Headers off
                </p>
              </div>
            )}
          </div>

          <button type="button" className="btn btn-compact btn-primary" onClick={onPrint} title="Print or Save as PDF (Ctrl+P)">
            <Printer size={14} />
            <span>
              {settings.printMode === 'data-only'
                ? 'Print data'
                : settings.printMode === 'test-boxes'
                  ? 'Print test'
                  : 'Print form'}
            </span>
          </button>
        </div>
      </div>

      {settings.editLabels && (
        <div className="mode-banner">
          <FileEdit size={13} /> <strong>Editing labels.</strong> Click any highlighted heading or field label to customize it.
        </div>
      )}
    </header>
  );
}
