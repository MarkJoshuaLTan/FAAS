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

const STRUCTURAL_ROWS: Array<[string, string, string, string, string, string]> = [
  ['b_sc_found', 'Foundations :', 'b_sc_foundations', 'b_sc_roof', 'Roof :', 'b_sc_roof'],
  ['b_sc_col', 'Columns :', 'b_sc_columns', 'b_sc_ext', 'Exterior Wall :', 'b_sc_ext_wall'],
  ['b_sc_beam', 'Beams :', 'b_sc_beams', 'b_sc_flr', 'Flooring :', 'b_sc_flooring'],
  ['b_sc_truss', 'Truss Framing :', 'b_sc_truss', 'b_sc_joist', 'Floor Joist :', 'b_sc_joist'],
  ['b_sc_ceil', 'Ceiling :', 'b_sc_ceiling', 'b_sc_wfin', 'Wall Finish :', 'b_sc_wall_finish'],
  ['b_sc_win', 'Windows :', 'b_sc_windows', 'b_sc_elec', 'Electrical :', 'b_sc_electrical'],
  ['b_sc_stair', 'Stairs :', 'b_sc_stairs', 'b_sc_tb', 'Toilet & Bath :', 'b_sc_toilet_bath'],
  ['b_sc_door', 'Doors :', 'b_sc_doors', 'b_sc_plumb', 'Plumbing/Sewer :', 'b_sc_plumbing'],
  ['b_sc_part', 'Partition :', 'b_sc_partition', 'b_sc_fix', 'Fixtures :', 'b_sc_fixtures']
];

export function BuildingForm({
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
      className="faas-sheet"
      aria-label="Real Property Field Appraisal and Assessment Sheet - Building"
    >
      <div className="form-frame form-frame-building">
        {/* Title */}
        {l(
          'b_title',
          'REAL PROPERTY FIELD APPRAISAL & ASSESSMENT SHEET - BUILDING',
          'form-title-bar',
          'div'
        )}

        {/* TD / ARP No. & PIN */}
        <div className="form-row form-row-td">
          <div className="cell" style={{ width: '51%' }}>
            {l('b_lbl_td', 'TD / ARP No.')}
            {f('b_td_arp_no', { className: 'f-bold' })}
          </div>
          <div className="cell" style={{ width: '49%' }}>
            {l('b_lbl_pin', 'PIN:')}
            {f('b_pin', { className: 'f-bold' })}
          </div>
        </div>

        {/* Owner & TIN/Tel (72% / 28% matching physical paper) */}
        <div className="form-row form-row-2line">
          <div className="cell cell-col" style={{ width: '72%' }}>
            <div className="field-line">
              {l('b_lbl_owner', 'OWNER:')}
              {f('b_owner', { className: 'f-bold' })}
            </div>
            <div className="field-line">
              {l('b_lbl_addr', 'ADDRESS:')}
              {f('b_owner_address')}
            </div>
          </div>
          <div className="cell cell-col" style={{ width: '28%' }}>
            <div className="field-line">
              {l('b_lbl_tin1', 'TIN:', 'lbl', 'span', { minWidth: 38 })}
              {f('b_owner_tin')}
            </div>
            <div className="field-line">
              {l('b_lbl_tel1', 'Tel. No.:', 'lbl', 'span', { minWidth: 38 })}
              {f('b_owner_tel')}
            </div>
          </div>
        </div>

        {/* Administrator & TIN/Tel */}
        <div className="form-row form-row-2line-sm">
          <div className="cell cell-col" style={{ width: '72%' }}>
            <div className="field-line">
              {l('b_lbl_admin', 'Administrator :')}
              {f('b_admin')}
            </div>
            <div className="field-line">
              {l('b_lbl_admin_addr', 'Address :')}
              {f('b_admin_address')}
            </div>
          </div>
          <div className="cell cell-col" style={{ width: '28%' }}>
            <div className="field-line">
              {l('b_lbl_tin2', 'TIN:', 'lbl', 'span', { minWidth: 38 })}
              {f('b_admin_tin')}
            </div>
            <div className="field-line">
              {l('b_lbl_tel2', 'Tel. No.:', 'lbl', 'span', { minWidth: 38 })}
              {f('b_admin_tel')}
            </div>
          </div>
        </div>

        {/* Section Header: BUILDING LOCATION | LAND REFERENCE */}
        <div className="section-bar-split">
          {l('b_sec_loc', 'BUILDING LOCATION', '', 'div', { width: '44%', paddingLeft: 24 })}
          {l('b_sec_landref', 'LAND REFERENCE', '', 'div', { width: '56%', paddingLeft: 20 })}
        </div>

        {/* Building Location & Land Reference (Locked 88px height on both sides) */}
        <div className="split-section" style={{ height: 88 }}>
          <div className="split-left" style={{ width: '44%' }}>
            <div className="sub-row" style={{ height: 18 }}>
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_lbl_street', 'No. / STREET')}
                {f('b_loc_street')}
              </div>
            </div>
            <div className="sub-row" style={{ height: 17 }}>
              <div className="sub-cell" style={{ width: '100%' }}>
                {f('b_loc_street_2')}
              </div>
            </div>
            <div className="sub-row" style={{ height: 17 }}>
              <div className="sub-cell" style={{ width: '25%' }}>
                {l('b_lbl_brgy', 'BARANGAY')}
              </div>
              <div className="sub-cell" style={{ width: '75%' }}>
                {f('b_loc_barangay', { className: 'f-bold f-center' })}
              </div>
            </div>
            <div className="sub-row" style={{ height: 18 }}>
              <div className="sub-cell" style={{ width: '25%' }}>
                {l('b_lbl_city', 'CITY / MUN.')}
              </div>
              <div className="sub-cell" style={{ width: '75%' }}>
                {f('b_loc_city', {
                  className: 'f-bold f-center',
                  preprinted: (doc.fields.b_loc_city || '').trim().toUpperCase() === 'PARAÑAQUE CITY'
                })}
              </div>
            </div>
            <div className="sub-row" style={{ height: 18 }}>
              <div className="sub-cell" style={{ width: '25%' }}>
                {l('b_lbl_prov', 'PROVINCE')}
              </div>
              <div className="sub-cell" style={{ width: '75%' }}>
                {f('b_loc_province', {
                  className: 'f-bold f-center',
                  preprinted: (doc.fields.b_loc_province || '').trim().toUpperCase() === 'METRO MANILA'
                })}
              </div>
            </div>
          </div>

          <div className="split-right" style={{ width: '56%' }}>
            <div className="sub-row" style={{ height: 18 }}>
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_lbl_lr_owner', 'OWNER :')}
                {f('b_lr_owner')}
              </div>
            </div>
            <div className="sub-row" style={{ height: 34 }}>
              <div className="sub-cell cell-col" style={{ width: '100%' }}>
                <div className="field-line" style={{ height: 15 }}>
                  {l('b_lbl_tct', 'TCT No. :', 'lbl', 'span', { minWidth: 46 })}
                  {f('b_lr_tct', { style: { flex: 1.35 } })}
                  {l('b_lbl_survey', 'Survey No.:', 'lbl', 'span', { minWidth: 54 })}
                  {f('b_lr_survey', { style: { flex: 0.75 } })}
                </div>
                <div className="field-line" style={{ height: 15 }}>
                  {l('b_lbl_lot', 'Lot No. :', 'lbl', 'span', { minWidth: 46 })}
                  {f('b_lr_lot', { style: { flex: 1.35 } })}
                  {l('b_lbl_blk', 'Blk. No.:', 'lbl', 'span', { minWidth: 54 })}
                  {f('b_lr_blk', { style: { flex: 0.75 } })}
                </div>
              </div>
            </div>
            <div className="sub-row" style={{ height: 18 }}>
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_lbl_lr_tdn', 'TDN / ARP No.')}
                {f('b_lr_tdn')}
              </div>
            </div>
            <div className="sub-row" style={{ height: 18 }}>
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_lbl_lr_area', 'Area :')}
                {f('b_lr_area', { className: 'f-right', style: { maxWidth: 140 } })}
                {l('b_lbl_sqm', 'Sq. m.')}
              </div>
            </div>
          </div>
        </div>

        {/* Section Header: GENERAL DESCRIPTION | PROPERTY APPRAISAL */}
        <div className="section-bar-split">
          {l('b_sec_desc', 'GENERAL DESCRIPTION', '', 'div', {
            width: '44%',
            borderRight: 'var(--form-border)',
            paddingLeft: 12
          })}
          {l('b_sec_appr', 'PROPERTY APPRAISAL', '', 'div', { width: '56%', paddingLeft: 10 })}
        </div>

        {/* General Description & Property Appraisal */}
        <div className="split-section">
          {/* Left: General Description + Structural Characteristics */}
          <div className="split-left" style={{ width: '44%' }}>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_gd_kind', 'Kind of Bldg. :', 'lbl lbl-sm')}
                {f('b_kind_bldg')}
              </div>
            </div>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_gd_struct', 'Structural Type :', 'lbl lbl-sm')}
                {f('b_structural_type')}
              </div>
            </div>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_gd_permit', 'Bldg. Permit No. :', 'lbl lbl-sm')}
                {f('b_permit_no', { style: { flex: 1 } })}
                {l('b_gd_permit_dt', 'Date Issued:', 'lbl lbl-sm')}
                {f('b_permit_date', { style: { flex: 0.85 } })}
              </div>
            </div>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_gd_cct', 'Condominium Certificate of Title (TCT):', 'lbl lbl-sm')}
                {f('b_cct_no')}
              </div>
            </div>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_gd_comp', 'Certificate of Completion issued on :', 'lbl lbl-sm')}
                {f('b_cert_completion')}
              </div>
            </div>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_gd_occ', 'Certificate of Occupancy issued on :', 'lbl lbl-sm')}
                {f('b_cert_occupancy')}
              </div>
            </div>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_gd_const', 'Date Constructed / Completed :', 'lbl lbl-sm')}
                {f('b_date_constructed')}
              </div>
            </div>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_gd_dtocc', 'Date Occupied :', 'lbl lbl-sm')}
                {f('b_date_occupied')}
              </div>
            </div>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '100%' }}>
                {l('b_gd_age', 'Building Age :', 'lbl lbl-sm')}
                {f('b_age')}
              </div>
            </div>

            {/* Storeys & Floor Areas */}
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '50%' }}>
                {l('b_gd_storeys', 'No. of Storeys :', 'lbl lbl-sm')}
                {f('b_storeys', { className: 'f-center' })}
              </div>
              <div className="sub-cell" style={{ width: '50%' }}>
                {l('b_gd_flr3', 'Area of 3rd Flr. :', 'lbl lbl-sm')}
                {f('b_area_3rd', { className: 'f-right', calcTrigger: 'b_floor' })}
              </div>
            </div>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '50%' }}>
                {l('b_gd_flr1', 'Area of 1st Flr. :', 'lbl lbl-sm')}
                {f('b_area_1st', { className: 'f-center', calcTrigger: 'b_floor' })}
              </div>
              <div className="sub-cell" style={{ width: '50%' }}>
                {l('b_gd_flr4', 'Area of 4th Flr. :', 'lbl lbl-sm')}
                {f('b_area_4th', { className: 'f-right', calcTrigger: 'b_floor' })}
              </div>
            </div>
            <div className="sub-row">
              <div className="sub-cell" style={{ width: '50%' }}>
                {l('b_gd_flr2', 'Area of 2nd Flr. :', 'lbl lbl-sm')}
                {f('b_area_2nd', { className: 'f-center', calcTrigger: 'b_floor' })}
              </div>
              <div className="sub-cell" style={{ width: '50%' }}>
                {l('b_gd_totflr', 'Total Floor Area :', 'lbl lbl-sm')}
                {f('b_total_floor_area', { className: 'f-bold f-right', calcTrigger: 'b_appraisal' })}
              </div>
            </div>

            {/* STRUCTURAL CHARACTERISTICS */}
            {l('b_sec_struct', 'STRUCTURAL CHARACTERISTICS', 'section-bar', 'div', {
              paddingLeft: 12
            })}

            {STRUCTURAL_ROWS.map(([lId1, lTxt1, fKey1, lId2, lTxt2, fKey2]) => (
              <div className="sub-row sub-row-sc" key={fKey1}>
                <div className="sub-cell" style={{ width: '50%' }}>
                  {l(lId1, lTxt1, 'lbl lbl-sc')}
                  {f(fKey1)}
                </div>
                <div className="sub-cell" style={{ width: '50%' }}>
                  {l(lId2, lTxt2, 'lbl lbl-sc')}
                  {f(fKey2)}
                </div>
              </div>
            ))}
          </div>

          {/* Right: Building Floor Plan (locked 212px) + Unit Cost & Depreciation (locked 149px) */}
          <div className="split-right" style={{ width: '56%' }}>
            <SketchPad
              sketchId="b_floorplan"
              labelId="b_lbl_floorplan"
              defaultLabel="BUILDING FLOOR PLAN :"
              customLabel={doc.labels.b_lbl_floorplan}
              editLabels={editLabels}
              onChangeLabel={onChangeLabel}
              sketch={doc.sketches.b_floorplan}
              onChangeSketch={onChangeSketch}
              borderBottom
              height={212}
              footerNote={{
                labelId: 'b_lbl_attach',
                defaultText: 'Attached additional sheets and photograph if necessary',
                customText: doc.labels.b_lbl_attach
              }}
            />

            <div style={{ display: 'flex', flexDirection: 'column', height: 149 }}>
              <div className="sub-row" style={{ height: 115 }}>
                <div
                  className="sub-cell cell-col"
                  style={{ width: '51%', justifyContent: 'space-between', padding: '3px 5px' }}
                >
                  <div className="field-line">
                    {l('b_lbl_ucc', "Unit Cons's Cost - P", 'lbl lbl-sm')}
                    {f('b_unit_cons_cost', {
                      className: 'f-underline f-right',
                      style: { flex: 1 },
                      calcTrigger: 'b_appraisal'
                    })}
                    {l('b_lbl_persqm', '/Sqm.', 'lbl lbl-sm')}
                  </div>
                  {f('b_cons_cost_notes', {
                    multiline: true,
                    rows: 4,
                    placeholder: 'Floor breakdown / notes'
                  })}
                  <div className="field-line">
                    {l('b_lbl_sub1', 'Sub Total : P', 'lbl lbl-sm')}
                    {f('b_subtotal_base', {
                      className: 'f-bold f-right',
                      calcTrigger: 'b_appraisal_sub'
                    })}
                  </div>
                </div>

                <div
                  className="sub-cell cell-col"
                  style={{ width: '49%', justifyContent: 'space-between', padding: '3px 5px' }}
                >
                  {l('b_lbl_additems', 'Cost of Additional Items', 'lbl lbl-sm')}
                  {f('b_add_items_notes', {
                    multiline: true,
                    rows: 4,
                    placeholder: 'Additional items...'
                  })}
                  <div>
                    <div className="field-line">
                      {l('b_lbl_sub2', 'Sub Total : P', 'lbl lbl-sm')}
                      {f('b_subtotal_add', {
                        className: 'f-right',
                        calcTrigger: 'b_appraisal_sub'
                      })}
                    </div>
                    <div className="field-line">
                      {l('b_lbl_totcons', "Total Cons'n Cost : P", 'lbl lbl-sm')}
                      {f('b_total_cons_cost', {
                        className: 'f-bold f-right',
                        calcTrigger: 'b_appraisal_dep'
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="sub-row" style={{ height: 17 }}>
                <div className="sub-cell" style={{ width: '51%' }}>
                  {l('b_lbl_deprate', 'Depreciation Rate:', 'lbl lbl-sm')}
                  {f('b_dep_rate', { className: 'f-right' })}
                </div>
                <div className="sub-cell" style={{ width: '49%' }}>
                  {l('b_lbl_totdep', 'Total % Depreciation:', 'lbl lbl-sm')}
                  {f('b_total_dep_pct', { className: 'f-right', calcTrigger: 'b_appraisal_dep' })}
                </div>
              </div>

              <div className="sub-row" style={{ height: 17 }}>
                <div className="sub-cell" style={{ width: '51%' }}>
                  {l('b_lbl_depcost', 'Depreciation Cost : P', 'lbl lbl-sm')}
                  {f('b_dep_cost', { className: 'f-right' })}
                </div>
                <div className="sub-cell" style={{ width: '49%' }}>
                  {l('b_lbl_mv', 'Market Value : P', 'lbl lbl-sm')}
                  {f('b_market_value', { className: 'f-bold f-right', calcTrigger: 'b_mv_sync' })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* PROPERTY ASSESSMENT */}
        {l('b_sec_assess', 'PROPERTY ASSESSMENT', 'section-bar', 'div', {
          paddingLeft: 12,
          height: 18,
          lineHeight: '18px'
        })}
        <div style={{ borderBottom: 'var(--form-border)' }}>
          <table className="faas-table">
            <colgroup>
              <col style={{ width: '24%' }} />
              <col style={{ width: '27%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '27%' }} />
            </colgroup>
            <thead>
              <tr>
                {l('b_th_use', 'ACTUAL USE', '', 'th')}
                {l('b_th_mv', 'MARKET VALUE', '', 'th')}
                {l('b_th_lvl', 'ASSESSMENT LEVEL', '', 'th')}
                {l('b_th_av', 'ASSESSED VALUE', '', 'th')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{f('b_pa_use_1', { className: 'f-center f-bold' })}</td>
                <td>
                  <div className="currency-cell">
                    <span className="currency-sym">₱</span>
                    {f('b_pa_mv_1', { className: 'f-right f-bold', calcTrigger: 'b_pa_1' })}
                  </div>
                </td>
                <td>
                  <div className="currency-cell">
                    {f('b_pa_lvl_1', { className: 'f-right f-bold', calcTrigger: 'b_pa_1' })}
                    <span className="pct-sym">%</span>
                  </div>
                </td>
                <td>
                  <div className="currency-cell">
                    <span className="currency-sym">₱</span>
                    {f('b_pa_av_1', { className: 'f-right f-bold' })}
                  </div>
                </td>
              </tr>
              <tr>
                <td>{f('b_pa_use_2', { className: 'f-center' })}</td>
                <td>{f('b_pa_mv_2', { className: 'f-right', calcTrigger: 'b_pa_2' })}</td>
                <td>{f('b_pa_lvl_2', { className: 'f-right', calcTrigger: 'b_pa_2' })}</td>
                <td>{f('b_pa_av_2', { className: 'f-right' })}</td>
              </tr>
              <tr>
                <td>{f('b_pa_use_3', { className: 'f-center f-bold' })}</td>
                <td>{f('b_pa_mv_3', { className: 'f-right f-bold' })}</td>
                <td>{f('b_pa_lvl_3', { className: 'f-right f-bold' })}</td>
                <td>{f('b_pa_av_3', { className: 'f-right f-bold' })}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Taxable / Exempt / Effectivity */}
        <div className="tax-row">
          {l('b_lbl_taxable', 'TAXABLE', 'tax-label', 'div', { width: '10.5%' })}
          <div
            className="tax-check"
            role="checkbox"
            tabIndex={0}
            aria-checked={Boolean(doc.checkboxes.b_taxable)}
            onClick={() => onToggleCheckbox('b_taxable')}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onToggleCheckbox('b_taxable');
              }
            }}
          >
            {doc.checkboxes.b_taxable ? '✓' : ''}
          </div>
          {l('b_lbl_exempt', 'EXEMPT', 'tax-label', 'div', {
            width: '18%',
            justifyContent: 'flex-end',
            paddingRight: 10
          })}
          <div
            className="tax-check"
            role="checkbox"
            tabIndex={0}
            aria-checked={Boolean(doc.checkboxes.b_exempt)}
            onClick={() => onToggleCheckbox('b_exempt')}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onToggleCheckbox('b_exempt');
              }
            }}
          >
            {doc.checkboxes.b_exempt ? '✓' : ''}
          </div>
          <div className="tax-effectivity">
            {l('b_lbl_eff', 'EFFECTIVITY of Assessment / Reassessment :', 'lbl', 'span', {
              marginLeft: '17%'
            })}
            {f('b_effectivity', { className: 'f-bold' })}
          </div>
        </div>

        {/* Signatories & Memoranda */}
        <div className="sig-block">
          <div className="sig-grid-2">
            <div>
              {l('b_sig_h1', 'APPRAISED / ASSESSED BY :', 'sig-heading', 'div')}
              <div className="sig-line-pair">
                <div className="sig-slot sig-slot-name">
                  {f('b_sig_lao_name', { className: 'sig-name-input' })}
                  {l('b_sig_lao_cap', 'L. A. O. Officer', 'sig-caption')}
                </div>
                <div className="sig-slot sig-slot-date">
                  {f('b_sig_lao_date', { className: 'sig-name-input' })}
                  {l('b_sig_lao_dcap', 'Date', 'sig-caption')}
                </div>
              </div>
            </div>
            <div>
              {l('b_sig_h2', 'RECOMMENDING APPROVAL :', 'sig-heading', 'div')}
              <div className="sig-line-pair">
                <div className="sig-slot sig-slot-name">
                  {f('b_sig_asst_name', { className: 'sig-name-input' })}
                  {l('b_sig_asst_cap', 'Asst. City Assessor', 'sig-caption')}
                </div>
                <div className="sig-slot sig-slot-date">
                  {f('b_sig_asst_date', { className: 'sig-name-input' })}
                  {l('b_sig_asst_dcap', 'Date', 'sig-caption')}
                </div>
              </div>
            </div>
          </div>

          <div className="sig-center-row" style={{ marginTop: 18 }}>
            <div className="sig-center-pair">
              <div className="sig-slot sig-slot-name">
                {f('b_sig_city_name', { className: 'sig-name-input' })}
                {l('b_sig_city_cap', 'City Assessor', 'sig-caption')}
              </div>
              <div className="sig-slot sig-slot-date">
                {f('b_sig_city_date', { className: 'sig-name-input' })}
                {l('b_sig_city_dcap', 'Date', 'sig-caption')}
              </div>
            </div>
          </div>

          <div className="memoranda-row">
            {l('b_lbl_memo', 'MEMORANDA :', 'memoranda-label')}
            {f('b_memoranda', { multiline: true, rows: 1 })}
          </div>
        </div>

        {/* RECORD OF SUPERSEDED ASSESSMENT */}
        {l('b_sec_sup', 'RECORD OF SUPERSEDED ASSESSMENT', 'section-bar', 'div', {
          paddingLeft: 12
        })}
        <div className="form-row">
          <div className="cell" style={{ width: '51%' }}>
            {l('b_sup_td', 'TD / ARP NO.:')}
            {f('b_sup_td')}
          </div>
          <div className="cell" style={{ width: '49%' }}>
            {l('b_sup_pin', 'PIN:')}
            {f('b_sup_pin')}
          </div>
        </div>
        <div className="form-row">
          <div className="cell" style={{ width: '51%' }}>
            {l('b_sup_owner', 'PREVIOUS OWNER:')}
            {f('b_sup_prev_owner')}
          </div>
          <div className="cell" style={{ width: '49%' }}>
            {l('b_sup_av', 'PREV, ASSESSED VALUE:')}
            {f('b_sup_prev_av')}
          </div>
        </div>
        <div className="form-row">
          <div className="cell" style={{ width: '51%' }}>
            {l('b_sup_ar', 'AR PAGE NO.:')}
            {f('b_sup_ar_page')}
          </div>
          <div className="cell" style={{ width: '49%' }}>
            {l('b_sup_rec', 'RECORDED BY:', 'lbl', 'span', { minWidth: 74 })}
            {f('b_sup_recorded_by', { style: { flex: 1.1 } })}
            {l('b_sup_dt', 'Date :', 'lbl', 'span', { minWidth: 32 })}
            {f('b_sup_date', { style: { flex: 0.75 } })}
          </div>
        </div>
      </div>
    </section>
  );
}
