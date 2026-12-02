import type { FaasDocument, SketchData } from '../types/faas';
import type { CalcTrigger } from '../utils/calculations';
import { EditableField } from './EditableField';
import { EditableLabel } from './EditableLabel';
import { SketchPad } from './SketchPad';

interface FormProps {
  doc: FaasDocument;
  editLabels: boolean;
  activeField: string | null;
  onFocusField: (key: string) => void;
  onChangeField: (key: string, value: string, calcTrigger?: CalcTrigger) => void;
  onToggleCheckbox: (key: string) => void;
  onChangeLabel: (labelId: string, text: string) => void;
  onChangeSketch: (sketchId: string, patch: Partial<SketchData>) => void;
}

export function LandForm({
  doc,
  editLabels,
  activeField,
  onFocusField,
  onChangeField,
  onToggleCheckbox,
  onChangeLabel,
  onChangeSketch
}: FormProps) {
  const f = (
    key: string,
    opts?: {
      className?: string;
      calcTrigger?: CalcTrigger;
      multiline?: boolean;
      rows?: number;
      style?: React.CSSProperties;
      placeholder?: string;
      preprinted?: boolean;
    }
  ) => (
    <EditableField
      fieldKey={key}
      value={doc.fields[key] ?? ''}
      onChange={onChangeField}
      onFocusField={onFocusField}
      fieldStyle={doc.fieldStyles[key]}
      isActive={activeField === key}
      {...opts}
    />
  );

  const l = (
    id: string,
    defaultText: string,
    className = 'lbl',
    as: 'span' | 'div' | 'th' = 'span',
    style?: React.CSSProperties
  ) => (
    <EditableLabel
      as={as}
      labelId={id}
      defaultText={defaultText}
      customText={doc.labels[id]}
      editMode={editLabels}
      onChangeLabel={onChangeLabel}
      className={className}
      style={style}
    />
  );

  return (
    <section
      className="faas-sheet faas-sheet-land"
      aria-label="Real Property Field Appraisal and Assessment Sheet - Land"
    >
      <div className="form-frame">
        {/* Title */}
        {l(
          'l_title',
          'REAL PROPERTY FIELD APPRAISAL & ASSESSMENT SHEET - LAND',
          'form-title-bar',
          'div'
        )}

        {/* TD / ARP No. & PIN */}
        <div className="form-row">
          <div className="cell" style={{ width: '50%' }}>
            {l('l_lbl_td', 'TD / ARP No.')}
            {f('l_td_arp_no', { className: 'f-bold' })}
          </div>
          <div className="cell" style={{ width: '50%' }}>
            {l('l_lbl_pin', 'PIN :')}
            {f('l_pin', { className: 'f-bold' })}
          </div>
        </div>

        {/* OCT/TCT No. & Survey / Lot / Blk */}
        <div className="form-row">
          <div className="cell" style={{ width: '50%' }}>
            {l('l_lbl_oct', 'OCT/TCT No.')}
            {f('l_oct_tct')}
          </div>
          <div className="cell" style={{ width: '50%' }}>
            {l('l_lbl_survey', 'Survey No.')}
            {f('l_survey_no', { style: { flex: 1.1 } })}
            {l('l_lbl_lot', 'Lot No.')}
            {f('l_lot_no', { style: { flex: 0.9 } })}
            {l('l_lbl_blk', 'Blk. No.')}
            {f('l_blk_no', { style: { flex: 0.8 } })}
          </div>
        </div>

        {/* Owner & TIN/Tel */}
        <div className="form-row form-row-2line">
          <div className="cell cell-col" style={{ width: '77%' }}>
            <div className="field-line">
              {l('l_lbl_owner', 'OWNER :')}
              {f('l_owner', { className: 'f-bold' })}
            </div>
            <div className="field-line">
              {l('l_lbl_addr', 'ADDRESS :')}
              {f('l_owner_address')}
            </div>
          </div>
          <div className="cell cell-col" style={{ width: '23%' }}>
            <div className="field-line">
              {l('l_lbl_tin1', 'TIN:')}
              {f('l_owner_tin')}
            </div>
            <div className="field-line">
              {l('l_lbl_tel1', 'Tel. No.:')}
              {f('l_owner_tel')}
            </div>
          </div>
        </div>

        {/* Administrator & TIN/Tel */}
        <div className="form-row form-row-2line">
          <div className="cell cell-col" style={{ width: '77%' }}>
            <div className="field-line">
              {l('l_lbl_admin', 'ADMINISTRATOR')}
              {f('l_admin')}
            </div>
            <div className="field-line">
              {l('l_lbl_admin_addr', 'ADDRESS :')}
              {f('l_admin_address')}
            </div>
          </div>
          <div className="cell cell-col" style={{ width: '23%' }}>
            <div className="field-line">
              {l('l_lbl_tin2', 'TIN:')}
              {f('l_admin_tin')}
            </div>
            <div className="field-line">
              {l('l_lbl_tel2', 'Tel. No.:')}
              {f('l_admin_tel')}
            </div>
          </div>
        </div>

        {/* Property Location + Boundaries (Left) | Land Sketch (Right) — Locked 258px */}
        <div className="split-section" style={{ height: 258 }}>
          <div className="split-left" style={{ width: '43%' }}>
            {l('l_sec_loc', 'PROPERTY LOCATION', 'section-bar', 'div')}
            <div className="sub-row" style={{ height: 44 }}>
              <div className="sub-cell cell-col" style={{ width: '100%', alignItems: 'stretch' }}>
                {l('l_lbl_street', 'No./STREET :')}
                {f('l_loc_street', { multiline: true, rows: 2 })}
              </div>
            </div>
            <div className="sub-row" style={{ height: 22 }}>
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('l_lbl_brgy', 'BARANGAY :')}
                {f('l_loc_barangay', { className: 'f-bold' })}
              </div>
            </div>
            <div className="sub-row" style={{ height: 22 }}>
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('l_lbl_city', 'CITY / MUN.:')}
                {f('l_loc_city', {
                  className: 'f-bold',
                  style: { paddingLeft: 14 },
                  preprinted: (doc.fields.l_loc_city || '').trim().toUpperCase() === 'PARAÑAQUE CITY'
                })}
              </div>
            </div>
            <div className="sub-row" style={{ height: 22 }}>
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('l_lbl_prov', 'PROVINCE:')}
                {f('l_loc_province', {
                  className: 'f-bold',
                  style: { paddingLeft: 24 },
                  preprinted: (doc.fields.l_loc_province || '').trim().toUpperCase() === 'METRO MANILA'
                })}
              </div>
            </div>

            {l('l_sec_bound', 'PROPERTY BOUNDARIES', 'section-bar', 'div')}
            {(
              [
                ['l_lbl_n', 'NORTH', 'l_bound_north'],
                ['l_lbl_e', 'EAST', 'l_bound_east'],
                ['l_lbl_s', 'SOUTH', 'l_bound_south'],
                ['l_lbl_w', 'WEST', 'l_bound_west']
              ] as const
            ).map(([lId, lTxt, fKey]) => (
              <div className="sub-row" style={{ height: 22 }} key={fKey}>
                <div className="sub-cell" style={{ width: '21%' }}>
                  {l(lId, lTxt)}
                </div>
                <div className="sub-cell" style={{ width: '79%' }}>
                  {f(fKey)}
                </div>
              </div>
            ))}

            {l('l_sec_appr', 'LAND APPRAISAL', 'section-bar', 'div', { borderBottom: 'none' })}
          </div>

          <div className="split-right" style={{ width: '57%' }}>
            <SketchPad
              sketchId="l_sketch"
              labelId="l_lbl_sketch"
              defaultLabel="LAND SKETCH"
              customLabel={doc.labels.l_lbl_sketch}
              editLabels={editLabels}
              onChangeLabel={onChangeLabel}
              sketch={doc.sketches.l_sketch}
              onChangeSketch={onChangeSketch}
              height={258}
            />
          </div>
        </div>

        {/* LAND APPRAISAL Table */}
        <div style={{ borderBottom: 'var(--form-border)' }}>
          <table className="faas-table">
            <colgroup>
              <col style={{ width: '22%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '19%' }} />
              <col style={{ width: '26%' }} />
            </colgroup>
            <thead>
              <tr>
                {l('l_th_class', 'CLASSIFICATION', '', 'th')}
                {l('l_th_sub', 'SUB CLASS', '', 'th')}
                {l('l_th_area', 'AREA (SQM.)', '', 'th')}
                {l('l_th_uval', 'UNIT VALUE / SQM.', '', 'th')}
                {l('l_th_bmv', 'BASE MARKET VALUE', '', 'th')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{f('l_la_class_1', { className: 'f-center f-bold' })}</td>
                <td>{f('l_la_sub_1', { className: 'f-center' })}</td>
                <td>{f('l_la_area_1', { className: 'f-right', calcTrigger: 'l_la_1' })}</td>
                <td>
                  <div className="currency-cell">
                    <span className="currency-sym">P</span>
                    {f('l_la_uval_1', { className: 'f-right', calcTrigger: 'l_la_1' })}
                  </div>
                </td>
                <td>
                  <div className="currency-cell">
                    <span className="currency-sym">P</span>
                    {f('l_la_bmv_1', { className: 'f-right f-bold', calcTrigger: 'l_bmv_sync' })}
                  </div>
                </td>
              </tr>
              <tr>
                <td>{f('l_la_class_2', { className: 'f-center' })}</td>
                <td>{f('l_la_sub_2', { className: 'f-center' })}</td>
                <td>{f('l_la_area_2', { className: 'f-right', calcTrigger: 'l_la_2' })}</td>
                <td>{f('l_la_uval_2', { className: 'f-right', calcTrigger: 'l_la_2' })}</td>
                <td>{f('l_la_bmv_2', { className: 'f-right f-bold' })}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* VALUE ADJUSTMENT FACTORS */}
        {l('l_sec_vaf', 'VALUE ADJUSTMENT FACTORS', 'section-bar', 'div')}
        <div style={{ borderBottom: 'var(--form-border)' }}>
          <table className="faas-table">
            <colgroup>
              <col style={{ width: '24%' }} />
              <col style={{ width: '21%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '19%' }} />
              <col style={{ width: '26%' }} />
            </colgroup>
            <thead>
              <tr>
                {l('l_th_vbmv', 'BASE MARKET VALUE', '', 'th')}
                {l('l_th_vfac', 'ADJ. FACTORS', '', 'th')}
                {l('l_th_vpct', '% ADJ.', '', 'th')}
                {l('l_th_vadj', 'VALUE ADJUSTMENT', '', 'th')}
                {l('l_th_vamv', 'ADJUSTED MARKET VALUE', '', 'th')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <div className="currency-cell">
                    <span className="currency-sym">P</span>
                    {f('l_va_bmv_1', { className: 'f-right', calcTrigger: 'l_va_1' })}
                  </div>
                </td>
                <td>{f('l_va_factor_1', { className: 'f-center' })}</td>
                <td>
                  <div className="currency-cell">
                    {f('l_va_pct_1', { className: 'f-right', calcTrigger: 'l_va_1' })}
                    <span className="pct-sym">%</span>
                  </div>
                </td>
                <td>
                  <div className="currency-cell">
                    <span className="currency-sym">P</span>
                    {f('l_va_adj_1', { className: 'f-right' })}
                  </div>
                </td>
                <td>
                  <div className="currency-cell">
                    <span className="currency-sym">P</span>
                    {f('l_va_amv_1', { className: 'f-right f-bold', calcTrigger: 'l_amv_sync' })}
                  </div>
                </td>
              </tr>
              <tr>
                <td>{f('l_va_bmv_2', { className: 'f-right', calcTrigger: 'l_va_2' })}</td>
                <td>{f('l_va_factor_2', { className: 'f-center' })}</td>
                <td>{f('l_va_pct_2', { className: 'f-right', calcTrigger: 'l_va_2' })}</td>
                <td>{f('l_va_adj_2', { className: 'f-right' })}</td>
                <td>{f('l_va_amv_2', { className: 'f-right f-bold' })}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* PROPERTY ASSESSMENT */}
        {l('l_sec_assess', 'PROPERTY ASSESSMENT', 'section-bar', 'div')}
        <div style={{ borderBottom: 'var(--form-border)' }}>
          <table className="faas-table">
            <colgroup>
              <col style={{ width: '24%' }} />
              <col style={{ width: '31%' }} />
              <col style={{ width: '19%' }} />
              <col style={{ width: '26%' }} />
            </colgroup>
            <thead>
              <tr>
                {l('l_th_use', 'ACTUAL USE', '', 'th')}
                {l('l_th_amv', 'ADJUSTED MARKET VALUE', '', 'th')}
                {l('l_th_lvl', 'ASSESSMENT LEVEL', '', 'th')}
                {l('l_th_av', 'ASSESSED VALUE', '', 'th')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{f('l_pa_use_1', { className: 'f-center f-bold' })}</td>
                <td>
                  <div className="currency-cell">
                    <span className="currency-sym">P</span>
                    {f('l_pa_amv_1', { className: 'f-right f-bold', calcTrigger: 'l_pa_1' })}
                  </div>
                </td>
                <td>
                  <div className="currency-cell">
                    {f('l_pa_lvl_1', { className: 'f-right f-bold', calcTrigger: 'l_pa_1' })}
                    <span className="pct-sym">%</span>
                  </div>
                </td>
                <td>
                  <div className="currency-cell">
                    <span className="currency-sym">P</span>
                    {f('l_pa_av_1', { className: 'f-right f-bold' })}
                  </div>
                </td>
              </tr>
              <tr>
                <td>{f('l_pa_use_2', { className: 'f-center' })}</td>
                <td>{f('l_pa_amv_2', { className: 'f-right', calcTrigger: 'l_pa_2' })}</td>
                <td>{f('l_pa_lvl_2', { className: 'f-right', calcTrigger: 'l_pa_2' })}</td>
                <td>{f('l_pa_av_2', { className: 'f-right' })}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Blank spacer row matching official Land FAAS */}
        <div className="form-row" style={{ height: 18 }}>
          <div className="cell" style={{ width: '100%' }}>
            {f('l_pa_note_row')}
          </div>
        </div>

        {/* Taxable / Exempt / Effectivity */}
        <div className="tax-row">
          {l('l_lbl_taxable', 'TAXABLE', 'tax-label', 'div', { width: '10.5%' })}
          <div
            className="tax-check"
            role="checkbox"
            tabIndex={0}
            aria-checked={Boolean(doc.checkboxes.l_taxable)}
            onClick={() => onToggleCheckbox('l_taxable')}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onToggleCheckbox('l_taxable');
              }
            }}
          >
            {doc.checkboxes.l_taxable ? '✓' : ''}
          </div>
          {l('l_lbl_exempt', 'EXEMPT', 'tax-label', 'div', {
            width: '21%',
            justifyContent: 'flex-end',
            paddingRight: 14
          })}
          <div
            className="tax-check"
            role="checkbox"
            tabIndex={0}
            aria-checked={Boolean(doc.checkboxes.l_exempt)}
            onClick={() => onToggleCheckbox('l_exempt')}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onToggleCheckbox('l_exempt');
              }
            }}
          >
            {doc.checkboxes.l_exempt ? '✓' : ''}
          </div>
          <div className="tax-effectivity">
            {l('l_lbl_eff', 'EFFECTIVITY of Assessment / Reassessment :', 'lbl', 'span', {
              marginLeft: '14%'
            })}
            {f('l_effectivity', { className: 'f-bold' })}
          </div>
        </div>

        {/* Signatories & Memoranda */}
        <div className="sig-block sig-block-land">
          <div className="sig-grid-2">
            <div>
              {l('l_sig_h1', 'APPRAISED / ASSESSED BY :', 'sig-heading', 'div')}
              <div className="sig-line-pair">
                <div className="sig-slot sig-slot-name">
                  {f('l_sig_lao_name', { className: 'sig-name-input' })}
                  {l('l_sig_lao_cap', 'L.A.O. Officer', 'sig-caption')}
                </div>
                <div className="sig-slot sig-slot-date">
                  {f('l_sig_lao_date', { className: 'sig-name-input' })}
                  {l('l_sig_lao_dcap', 'Date', 'sig-caption')}
                </div>
              </div>
            </div>
            <div>
              {l('l_sig_h2', 'RECOMMENDING APPROVAL :', 'sig-heading', 'div')}
              <div className="sig-line-pair">
                <div className="sig-slot sig-slot-name">
                  {f('l_sig_asst_name', { className: 'sig-name-input' })}
                  {l('l_sig_asst_cap', 'Asst. City Assessor', 'sig-caption')}
                </div>
                <div className="sig-slot sig-slot-date">
                  {f('l_sig_asst_date', { className: 'sig-name-input' })}
                  {l('l_sig_asst_dcap', 'Date', 'sig-caption')}
                </div>
              </div>
            </div>
          </div>

          <div className="sig-center-row">
            {l('l_sig_h3', 'APPROVED BY :', 'approved-by-label', 'div')}
            <div className="sig-center-pair">
              <div className="sig-slot sig-slot-name">
                {f('l_sig_city_name', { className: 'sig-name-input' })}
                {l('l_sig_city_cap', 'City Assessor', 'sig-caption')}
              </div>
              <div className="sig-slot sig-slot-date">
                {f('l_sig_city_date', { className: 'sig-name-input' })}
                {l('l_sig_city_dcap', 'Date', 'sig-caption')}
              </div>
            </div>
          </div>

          <div className="memoranda-row">
            {l('l_lbl_memo', 'MEMORANDA :', 'memoranda-label')}
            {f('l_memoranda', { className: 'f-underline', multiline: true, rows: 2 })}
          </div>
        </div>

        {/* RECORD OF SUPERSEDED ASSESSMENT */}
        {l('l_sec_sup', 'RECORD OF SUPERSEDED ASSESSMENT', 'section-bar', 'div')}
        <div className="form-row">
          <div className="cell" style={{ width: '55%' }}>
            {l('l_sup_td', 'TD / ARP NO.:')}
            {f('l_sup_td')}
          </div>
          <div className="cell" style={{ width: '45%' }}>
            {l('l_sup_pin', 'PIN :')}
            {f('l_sup_pin')}
          </div>
        </div>
        <div className="form-row">
          <div className="cell" style={{ width: '55%' }}>
            {l('l_sup_owner', 'PREVIOUS OWNER :')}
            {f('l_sup_prev_owner')}
          </div>
          <div className="cell" style={{ width: '45%' }}>
            {l('l_sup_av', 'PREV. ASSESSED VALUE :')}
            {f('l_sup_prev_av')}
          </div>
        </div>
        <div className="form-row">
          <div className="cell" style={{ width: '55%' }}>
            {l('l_sup_ar', 'AR PAGE NO.:')}
            {f('l_sup_ar_page')}
          </div>
          <div className="cell" style={{ width: '45%' }}>
            {l('l_sup_rec', 'RECORDED BY:')}
            {f('l_sup_recorded_by', { style: { flex: 1.3 } })}
            {l('l_sup_dt', 'Date:')}
            {f('l_sup_date', { style: { flex: 0.7 } })}
          </div>
        </div>
      </div>
    </section>
  );
}
