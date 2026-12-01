import { useEffect } from 'react';
import { BuildingForm } from './components/BuildingForm';
import { LandForm } from './components/LandForm';
import { RecordsSidebar } from './components/RecordsSidebar';
import { Toolbar } from './components/Toolbar';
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
    exportJson,
    importJson,
    updateSettings
  } = useFaasEditor();

  // Dynamic @page size for printing
  useEffect(() => {
    const id = 'faas-dynamic-page-style';
    let styleEl = document.getElementById(id) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = id;
      document.head.appendChild(styleEl);
    }
    const sizeMap = {
      letter: 'letter portrait',
      a4: 'A4 portrait',
      legal: 'legal portrait'
    };
    styleEl.textContent = `@media print { @page { size: ${sizeMap[settings.paper]}; margin: 0.25in; } }`;
  }, [settings.paper]);

  const handlePrint = () => {
    if (settings.editLabels) {
      updateSettings({ editLabels: false });
      window.setTimeout(() => window.print(), 60);
    } else {
      window.print();
    }
  };

  const activeFieldStyle = activeField ? activeDoc.fieldStyles[activeField] || {} : {};

  return (
    <div
      className={`app-shell paper-${settings.paper} ${settings.editLabels ? 'edit-labels-mode' : ''}`}
      style={{ '--zoom': settings.zoom } as React.CSSProperties}
    >
      <Toolbar
        formType={activeDoc.formType}
        docTitle={activeDoc.title}
        settings={settings}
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
        onExportJson={exportJson}
        onImportJson={importJson}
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
        </main>
      </div>

      {toast && (
        <div className="toast show no-print" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
