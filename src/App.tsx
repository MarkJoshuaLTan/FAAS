import { useEffect } from 'react';
import { BuildingForm } from './components/BuildingForm';
import { LandForm } from './components/LandForm';
import { RecordsSidebar } from './components/RecordsSidebar';
import { Toolbar } from './components/Toolbar';
import { ZoomBar } from './components/ZoomBar';
import { useFaasEditor } from './hooks/useFaasEditor';

export function App() {
  const {
    documents,
    activeDoc,
    settings,
    activeField,
    setActiveField,
    saveState,
    toast,
    canUndo,
    canRedo,
    undo,
    redo,
    updateField,
    toggleCheckbox,
    updateLabel,
    updateFieldStyle,
    updateSketch,
    switchFormType,
    createDocument,
    duplicateDocument,
    renameDocument,
    deleteDocument,
    selectDocument,
    resetActiveDocument,
    updateSettings,
    updateCalibration,
    resetCalibration,
    fillTestData
  } = useFaasEditor();

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute('content', settings.theme === 'dark' ? '#1a1a1a' : '#f0f0f0');
  }, [settings.theme]);

  const handlePrint = () => {
    if (settings.editLabels) {
      updateSettings({ editLabels: false });
      window.setTimeout(() => window.print(), 60);
    } else {
      window.print();
    }
  };

  const activeFieldStyle = activeField ? activeDoc.fieldStyles[activeField] || {} : {};
  const activeCal = settings.calibration[activeDoc.formType];

  return (
    <div
      className={`app-shell ${settings.editLabels ? 'edit-labels-mode' : ''} ${
        settings.printMode === 'data-only'
          ? 'print-data-only'
          : settings.printMode === 'test-boxes'
            ? 'print-data-only print-test-boxes'
            : ''
      }`}
      style={
        {
          '--zoom': settings.zoom,
          '--print-ox': `${activeCal.offsetX}mm`,
          '--print-oy': `${activeCal.offsetY}mm`,
          '--print-sx': activeCal.scaleX / 100,
          '--print-sy': activeCal.scaleY / 100
        } as React.CSSProperties
      }
    >
      <Toolbar
        formType={activeDoc.formType}
        docTitle={activeDoc.title}
        settings={settings}
        calibration={activeCal}
        activeField={activeField}
        activeFieldStyle={activeFieldStyle}
        canUndo={canUndo}
        canRedo={canRedo}
        saveState={saveState}
        onSwitchForm={switchFormType}
        onRenameDoc={(title) => renameDocument(activeDoc.id, title)}
        onUndo={undo}
        onRedo={redo}
        onUpdateFieldStyle={(patch) => {
          if (activeField) updateFieldStyle(activeField, patch);
        }}
        onUpdateSettings={updateSettings}
        onUpdateCalibration={updateCalibration}
        onResetCalibration={resetCalibration}
        onFillTestData={fillTestData}
        onReset={resetActiveDocument}
        onPrint={handlePrint}
      />

      <div className="editor-body">
        {settings.showSidebar && (
          <RecordsSidebar
            documents={documents}
            activeDocId={activeDoc.id}
            onSelect={selectDocument}
            onCreate={createDocument}
            onDuplicate={duplicateDocument}
            onDelete={deleteDocument}
          />
        )}

        <main className="workspace">
          <div className="sheet-stage">
            <div className="sheet-wrapper">
              {activeDoc.formType === 'building' ? (
                <BuildingForm
                  doc={activeDoc}
                  editLabels={settings.editLabels}
                  activeField={activeField}
                  onFocusField={setActiveField}
                  onChangeField={updateField}
                  onToggleCheckbox={toggleCheckbox}
                  onChangeLabel={updateLabel}
                  onChangeSketch={updateSketch}
                />
              ) : (
                <LandForm
                  doc={activeDoc}
                  editLabels={settings.editLabels}
                  activeField={activeField}
                  onFocusField={setActiveField}
                  onChangeField={updateField}
                  onToggleCheckbox={toggleCheckbox}
                  onChangeLabel={updateLabel}
                  onChangeSketch={updateSketch}
                />
              )}
            </div>
          </div>
        </main>
      </div>

      <ZoomBar
        zoom={settings.zoom}
        onChange={(zoom) => updateSettings({ zoom })}
      />

      {toast && (
        <div className="toast show no-print" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
