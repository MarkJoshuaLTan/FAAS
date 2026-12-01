import { Copy, FilePlus2, Trash2 } from 'lucide-react';
import type { FaasDocument, FormType } from '../types/faas';

interface RecordsSidebarProps {
  documents: FaasDocument[];
  activeDocId: string;
  onSelect: (id: string) => void;
  onCreate: (type: FormType) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export function RecordsSidebar({
  documents,
  activeDocId,
  onSelect,
  onCreate,
  onDuplicate,
  onDelete
}: RecordsSidebarProps) {
  return (
    <aside className="records-sidebar no-print" aria-label="Saved FAAS Records">
      <div className="sidebar-header">
        <h3>Saved Records ({documents.length})</h3>
        <div className="sidebar-new-btns">
          <button type="button" className="btn btn-sm" onClick={() => onCreate('building')}>
            <FilePlus2 size={13} /> + Building
          </button>
          <button type="button" className="btn btn-sm" onClick={() => onCreate('land')}>
            <FilePlus2 size={13} /> + Land
          </button>
        </div>
      </div>

      <div className="sidebar-list">
        {documents.map((doc) => {
          const isActive = doc.id === activeDocId;
          const owner = doc.formType === 'building' ? doc.fields.b_owner : doc.fields.l_owner;
          const td = doc.formType === 'building' ? doc.fields.b_td_arp_no : doc.fields.l_td_arp_no;
          return (
            <div
              key={doc.id}
              className={`record-card ${isActive ? 'active' : ''}`}
              onClick={() => onSelect(doc.id)}
            >
              <div className="record-card-top">
                <span className={`record-pill ${doc.formType}`}>
                  {doc.formType === 'building' ? 'BUILDING' : 'LAND'}
                </span>
                <div className="record-card-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="icon-mini"
                    title="Duplicate"
                    onClick={() => onDuplicate(doc.id)}
                  >
                    <Copy size={12} />
                  </button>
                  <button
                    type="button"
                    className="icon-mini danger"
                    title="Delete"
                    onClick={() => onDelete(doc.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
              <div className="record-title">{doc.title}</div>
              <div className="record-meta">
                {td ? `TD: ${td}` : owner ? owner : 'Blank draft'}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
