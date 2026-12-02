import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  EditorSettings,
  FaasDocument,
  FieldStyle,
  FormType,
  PrintCalibration,
  SketchData
} from '../types/faas';
import { applyAutoCalculations, type CalcTrigger } from '../utils/calculations';
import { createNewDocument, DEFAULT_BUILDING_FIELDS, DEFAULT_LAND_FIELDS } from '../utils/defaults';
import { BUILDING_TEST_FIELDS, LAND_TEST_FIELDS } from '../utils/testData';

const STORAGE_KEY = 'faas_ts_editor_v1';

interface PersistedData {
  documents: FaasDocument[];
  activeDocId: string;
  settings: EditorSettings;
}

export const DEFAULT_CALIBRATION: PrintCalibration = {
  offsetX: 0,
  offsetY: 0,
  scaleX: 100,
  scaleY: 100
};

const DEFAULT_SETTINGS: EditorSettings = {
  autoCalc: true,
  editLabels: false,
  zoom: 1,
  showSidebar: false,
  theme: 'light',
  printMode: 'data-only',
  showCalibration: true,
  calibration: {
    building: { ...DEFAULT_CALIBRATION },
    land: { ...DEFAULT_CALIBRATION }
  }
};

function loadInitialData(): PersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedData>;
      if (Array.isArray(parsed.documents) && parsed.documents.length > 0) {
        const savedSettings = parsed.settings || ({} as Partial<EditorSettings>);
        return {
          documents: parsed.documents,
          activeDocId: parsed.activeDocId || parsed.documents[0].id,
          settings: {
            ...DEFAULT_SETTINGS,
            ...savedSettings,
            calibration: {
              building: { ...DEFAULT_CALIBRATION, ...(savedSettings.calibration?.building || {}) },
              land: { ...DEFAULT_CALIBRATION, ...(savedSettings.calibration?.land || {}) }
            }
          }
        };
      }
    }
  } catch (err) {
    console.warn('Failed to load FAAS editor state:', err);
  }

  const buildingDoc = createNewDocument('building', 'Building FAAS #1');
  const landDoc = createNewDocument('land', 'Land FAAS #1');
  return {
    documents: [buildingDoc, landDoc],
    activeDocId: buildingDoc.id,
    settings: { ...DEFAULT_SETTINGS }
  };
}

export function useFaasEditor() {
  const initial = useMemo(() => loadInitialData(), []);

  const [documents, setDocuments] = useState<FaasDocument[]>(initial.documents);
  const [activeDocId, setActiveDocId] = useState<string>(initial.activeDocId);
  const [settings, setSettings] = useState<EditorSettings>(initial.settings);
  const [activeField, setActiveField] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [toast, setToast] = useState<string | null>(null);

  // Undo / Redo history per active document
  const [past, setPast] = useState<FaasDocument[]>([]);
  const [future, setFuture] = useState<FaasDocument[]>([]);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const activeDoc = useMemo(
    () => documents.find((d) => d.id === activeDocId) || documents[0],
    [documents, activeDocId]
  );

  // Persist to localStorage
  useEffect(() => {
    setSaveState('saving');
    const timer = window.setTimeout(() => {
      try {
        const payload: PersistedData = { documents, activeDocId, settings };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        setSaveState('saved');
      } catch (err) {
        console.warn('Could not persist state:', err);
        setSaveState('saved');
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [documents, activeDocId, settings]);

  // Update browser tab title for clean PDF default filename
  useEffect(() => {
    const isBldg = activeDoc.formType === 'building';
    const td = isBldg ? activeDoc.fields.b_td_arp_no : activeDoc.fields.l_td_arp_no;
    const suffix = td?.trim() ? ` - ${td.trim()}` : '';
    document.title = `FAAS ${isBldg ? 'Building' : 'Land'}${suffix}`;
  }, [activeDoc]);

  const mutateActiveDoc = useCallback(
    (updater: (doc: FaasDocument) => FaasDocument, recordHistory = true) => {
      setDocuments((prevDocs) => {
        const current = prevDocs.find((d) => d.id === activeDocId) || prevDocs[0];
        if (!current) return prevDocs;
        if (recordHistory) {
          setPast((p) => [...p.slice(-39), current]);
          setFuture([]);
        }
        const updated: FaasDocument = {
          ...updater(current),
          updatedAt: new Date().toISOString()
        };
        return prevDocs.map((d) => (d.id === current.id ? updated : d));
      });
    },
    [activeDocId]
  );

  const undo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setDocuments((prevDocs) => {
        const current = prevDocs.find((d) => d.id === activeDocId);
        if (current) {
          setFuture((f) => [current, ...f.slice(0, 39)]);
        }
        return prevDocs.map((d) => (d.id === previous.id ? previous : d));
      });
      showToast('Undid last change');
      return prevPast.slice(0, -1);
    });
  }, [activeDocId, showToast]);

  const redo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setDocuments((prevDocs) => {
        const current = prevDocs.find((d) => d.id === activeDocId);
        if (current) {
          setPast((p) => [...p.slice(-39), current]);
        }
        return prevDocs.map((d) => (d.id === next.id ? next : d));
      });
      showToast('Redid change');
      return prevFuture.slice(1);
    });
  }, [activeDocId, showToast]);

  // Global keyboard shortcuts (Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (past.length > 0 && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
          e.preventDefault();
          undo();
        }
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        if (future.length > 0 && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
          e.preventDefault();
          redo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, past.length, future.length]);

  const updateField = useCallback(
    (fieldKey: string, value: string, calcTrigger?: CalcTrigger) => {
      mutateActiveDoc((doc) => {
        let nextFields = { ...doc.fields, [fieldKey]: value };
        if (settings.autoCalc && calcTrigger) {
          nextFields = applyAutoCalculations(nextFields, calcTrigger);
        }
        return { ...doc, fields: nextFields };
      });
    },
    [mutateActiveDoc, settings.autoCalc]
  );

  const toggleCheckbox = useCallback(
    (key: string) => {
      const pairs: Record<string, string> = {
        b_taxable: 'b_exempt',
        b_exempt: 'b_taxable',
        l_taxable: 'l_exempt',
        l_exempt: 'l_taxable'
      };
      mutateActiveDoc((doc) => {
        const nextVal = !doc.checkboxes[key];
        const nextBoxes = { ...doc.checkboxes, [key]: nextVal };
        if (nextVal && pairs[key]) {
          nextBoxes[pairs[key]] = false;
        }
        return { ...doc, checkboxes: nextBoxes };
      });
    },
    [mutateActiveDoc]
  );

  const updateLabel = useCallback(
    (labelId: string, text: string) => {
      mutateActiveDoc((doc) => ({
        ...doc,
        labels: { ...doc.labels, [labelId]: text }
      }));
    },
    [mutateActiveDoc]
  );

  const updateFieldStyle = useCallback(
    (fieldKey: string, patch: Partial<FieldStyle>) => {
      mutateActiveDoc((doc) => ({
        ...doc,
        fieldStyles: {
          ...doc.fieldStyles,
          [fieldKey]: { ...(doc.fieldStyles[fieldKey] || {}), ...patch }
        }
      }));
    },
    [mutateActiveDoc]
  );

  const updateSketch = useCallback(
    (sketchId: string, patch: Partial<SketchData>) => {
      mutateActiveDoc((doc) => ({
        ...doc,
        sketches: {
          ...doc.sketches,
          [sketchId]: { ...(doc.sketches[sketchId] || {}), ...patch }
        }
      }));
    },
    [mutateActiveDoc]
  );

  const switchFormType = useCallback(
    (formType: FormType) => {
      if (activeDoc.formType === formType) return;
      const existing = documents.find((d) => d.formType === formType);
      if (existing) {
        setActiveDocId(existing.id);
        setPast([]);
        setFuture([]);
        setActiveField(null);
      } else {
        const fresh = createNewDocument(formType);
        setDocuments((prev) => [fresh, ...prev]);
        setActiveDocId(fresh.id);
        setPast([]);
        setFuture([]);
        setActiveField(null);
      }
    },
    [activeDoc.formType, documents]
  );

  const createDocument = useCallback(
    (formType: FormType) => {
      const count = documents.filter((d) => d.formType === formType).length + 1;
      const fresh = createNewDocument(
        formType,
        `${formType === 'building' ? 'Building' : 'Land'} FAAS #${count}`
      );
      setDocuments((prev) => [fresh, ...prev]);
      setActiveDocId(fresh.id);
      setPast([]);
      setFuture([]);
      setActiveField(null);
      showToast(`Created ${fresh.title}`);
    },
    [documents, showToast]
  );

  const duplicateDocument = useCallback(
    (docId: string) => {
      const target = documents.find((d) => d.id === docId);
      if (!target) return;
      const copy: FaasDocument = {
        ...JSON.parse(JSON.stringify(target)),
        id: `faas_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: `${target.title} (Copy)`,
        updatedAt: new Date().toISOString()
      };
      setDocuments((prev) => [copy, ...prev]);
      setActiveDocId(copy.id);
      setPast([]);
      setFuture([]);
      showToast('Duplicated record');
    },
    [documents, showToast]
  );

  const renameDocument = useCallback((docId: string, title: string) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, title, updatedAt: new Date().toISOString() } : d))
    );
  }, []);

  const deleteDocument = useCallback(
    (docId: string) => {
      if (documents.length <= 1) {
        showToast('At least one record must remain');
        return;
      }
      const nextDocs = documents.filter((d) => d.id !== docId);
      setDocuments(nextDocs);
      if (activeDocId === docId) {
        setActiveDocId(nextDocs[0].id);
        setPast([]);
        setFuture([]);
      }
      showToast('Record deleted');
    },
    [documents, activeDocId, showToast]
  );

  const selectDocument = useCallback((docId: string) => {
    setActiveDocId(docId);
    setPast([]);
    setFuture([]);
    setActiveField(null);
  }, []);

  const resetActiveDocument = useCallback(() => {
    const label = activeDoc.formType === 'building' ? 'Building FAAS' : 'Land FAAS';
    if (!window.confirm(`Reset all fields, formatting, sketches, and custom labels on "${activeDoc.title}" (${label})?`)) {
      return;
    }
    const defaults = activeDoc.formType === 'building' ? DEFAULT_BUILDING_FIELDS : DEFAULT_LAND_FIELDS;
    mutateActiveDoc((doc) => ({
      ...doc,
      fields: { ...defaults },
      checkboxes: {},
      labels: {},
      fieldStyles: {},
      sketches: {}
    }));
    showToast(`${label} reset to clean defaults`);
  }, [activeDoc, mutateActiveDoc, showToast]);

  const exportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(activeDoc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const td = (activeDoc.formType === 'building' ? activeDoc.fields.b_td_arp_no : activeDoc.fields.l_td_arp_no) || '';
    const safeTd = td.replace(/[^\w-]+/g, '_');
    a.href = url;
    a.download = `faas-${activeDoc.formType}${safeTd ? '-' + safeTd : ''}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported JSON file');
  }, [activeDoc, showToast]);

  const importJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as Partial<FaasDocument>;
          const formType: FormType = parsed.formType === 'land' ? 'land' : 'building';
          const imported: FaasDocument = {
            ...createNewDocument(formType, parsed.title || `Imported ${formType === 'building' ? 'Building' : 'Land'} FAAS`),
            fields: { ...(formType === 'building' ? DEFAULT_BUILDING_FIELDS : DEFAULT_LAND_FIELDS), ...(parsed.fields || {}) },
            checkboxes: parsed.checkboxes || {},
            labels: parsed.labels || {},
            fieldStyles: parsed.fieldStyles || {},
            sketches: parsed.sketches || {}
          };
          setDocuments((prev) => [imported, ...prev]);
          setActiveDocId(imported.id);
          setPast([]);
          setFuture([]);
          showToast(`Imported "${imported.title}"`);
        } catch {
          window.alert('Invalid JSON file. Please select a previously exported FAAS JSON file.');
        }
      };
      reader.readAsText(file);
    },
    [showToast]
  );

  const updateSettings = useCallback((patch: Partial<EditorSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateCalibration = useCallback(
    (patch: Partial<PrintCalibration>) => {
      const formType = activeDoc.formType;
      setSettings((prev) => ({
        ...prev,
        calibration: {
          ...prev.calibration,
          [formType]: { ...prev.calibration[formType], ...patch }
        }
      }));
    },
    [activeDoc.formType]
  );

  const resetCalibration = useCallback(() => {
    const formType = activeDoc.formType;
    setSettings((prev) => ({
      ...prev,
      calibration: {
        ...prev.calibration,
        [formType]: { ...DEFAULT_CALIBRATION }
      }
    }));
    showToast('Reset print calibration to 0mm / 100%');
  }, [activeDoc.formType, showToast]);

  const fillTestData = useCallback(() => {
    const isBldg = activeDoc.formType === 'building';
    const sampleFields = isBldg ? BUILDING_TEST_FIELDS : LAND_TEST_FIELDS;
    const sketchId = isBldg ? 'b_floorplan' : 'l_sketch';
    const checkKey = isBldg ? 'b_taxable' : 'l_taxable';

    mutateActiveDoc((doc) => ({
      ...doc,
      fields: { ...sampleFields },
      checkboxes: { [checkKey]: true },
      sketches: {
        ...doc.sketches,
        [sketchId]: {
          ...(doc.sketches[sketchId] || {}),
          shapes: [
            { id: 'test_rect_1', kind: 'rect', x1: 220, y1: 110, x2: 740, y2: 430, strokeWidth: 3 }
          ],
          textBoxes: [
            { id: 'test_tb_1', x: 38, y: 45, text: isBldg ? 'FLOOR PLAN TEST (10m x 12m)' : 'LOT SKETCH TEST (240 SQM)' }
          ]
        }
      }
    }));
    showToast('Filled alignment test data (click Undo or Reset to clear)');
  }, [activeDoc.formType, mutateActiveDoc, showToast]);

  return {
    documents,
    activeDoc,
    settings,
    activeField,
    setActiveField,
    saveState,
    toast,
    showToast,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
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
    updateSettings,
    updateCalibration,
    resetCalibration,
    fillTestData
  };
}
