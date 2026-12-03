import { Fragment, type CSSProperties } from 'react';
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

// Traced from the original blank Building grid, in a 1000 x 1362 coordinate
// space. Physical bounds: 7.25 x 10.185 inches. Fixed positions prevent text,
// font changes, or a sketch from shifting any other field on preprinted paper.
const WIDTH = 1000;
const HEIGHT = 1362;
// The second physical print confirms that the structural rows have a slightly
// larger pitch than the scanned reference. Add 10 reference units (1.90mm)
// gradually across those rows, then carry that correction through the lower
// sections. Taper only the final record row so the measured frame stays fixed.
const alignedY = (y: number): number => {
  if (y <= 655.5) return y;
  if (y < 862) return y + (y - 655.5) / (862 - 655.5) * 10;
  if (y <= 1335.5) return y + 10;
  return y + (HEIGHT - y) / (HEIGHT - 1335.5) * 10;
};
const area = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: `${x / WIDTH * 100}%`, top: `${alignedY(y) / HEIGHT * 100}%`,
  width: `${w / WIDTH * 100}%`, height: `${h / HEIGHT * 100}%`
});
type GridLine = [number, number, number, number];
const grid: GridLine[] = [
  ...[35.5, 72.5, 128.5, 180, 206, 326, 350, 862, 888.5, 915, 943, 971, 998, 1025, 1228, 1260.5, 1293, 1325.5]
    .map((y): GridLine => [0, y, WIDTH, y]),
  ...[231.5, 254, 277, 302, 374, 399, 424, 446.5, 470, 492, 514.5, 538, 560, 584, 608.5, 631.5, 655.5, 678, 702, 724, 747, 770.5, 792.5, 815, 837]
    .map((y): GridLine => [0, y, 438, y]),
  ...[231.5, 278, 302, 656.5, 815, 837.5].map((y): GridLine => [438, y, WIDTH, y]),
  [511, 35.5, 511, 72.5], [750, 72.5, 750, 180], [438, 206, 438, 862],
  [132, 254, 132, 326], [220, 560, 220, 631.5], [220, 655.5, 220, 862], [722, 656.5, 722, 862],
  ...[241, 511, 729].map((x): GridLine => [x, 888.5, x, 998]),
  ...[105, 133, 335, 363].map((x): GridLine => [x, 998, x, 1025]),
  [511, 1260.5, 511, HEIGHT],
  [51, 1092, 319, 1092], [346, 1092, 487, 1092], [536, 1092, 806, 1092], [832, 1092, 979, 1092],
  [257, 1174, 519, 1174], [564, 1174, 718, 1174]
];

interface FieldOptions {
  className?: string;
  calcTrigger?: CalcTrigger;
  multiline?: boolean;
  preprinted?: boolean;
  style?: CSSProperties;
}

export function BuildingForm({ doc, editLabels, activeField, onFocusField, onChangeField,
  onToggleCheckbox, onChangeLabel, onChangeSketch }: FormProps) {
  const f = (key: string, name: string, x: number, y: number, w: number, h = 21, options: FieldOptions = {}) => (
    <div className="building-field" style={area(x, y, w, h)} key={key}>
      <EditableField fieldKey={key} ariaLabel={name} value={doc.fields[key] ?? ''}
        onChange={onChangeField} onFocusField={onFocusField} fieldStyle={doc.fieldStyles[key]}
        isActive={activeField === key} {...options} />
    </div>
  );
  const l = (id: string, text: string, x: number, y: number, w: number, h = 23, className = '', style?: CSSProperties) => (
    <EditableLabel key={id} labelId={id} defaultText={text} customText={doc.labels[id]}
      editMode={editLabels} onChangeLabel={onChangeLabel} as="div"
      className={`building-label ${className}`} style={{ ...area(x, y, w, h), ...style }} />
  );
  // A label and its blank area have independent, fixed bounds.
  const row = (id: string, text: string, key: string, x: number, y: number, fieldX: number, end: number, h = 21, options: FieldOptions = {}, labelClass = '') => (
    <Fragment key={key}>
      {l(id, text, x, y, fieldX - x - 3, h, labelClass)}
      {f(key, text, fieldX, y, end - fieldX, h, options)}
    </Fragment>
  );
  const right = { className: 'f-right' };
  const small = { style: { fontSize: 9 } };
  // Two physical prints put the marks left and low: move their centers
  // 18 reference units right (3.31mm) and 4.5 units up (0.85mm).
  const check = (key: string, name: string, x: number) => (
    <div className="building-check tax-check" style={area(x, 996, 26, 22)} role="checkbox"
      aria-label={name} aria-checked={Boolean(doc.checkboxes[key])} tabIndex={0}
      onClick={() => onToggleCheckbox(key)} onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggleCheckbox(key); }
      }}>{doc.checkboxes[key] && (
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <polyline points="3.5,10 8,14.5 16.5,5.5" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}</div>
  );

  return (
    <section className="faas-sheet faas-sheet-building" aria-label="Real Property Field Appraisal and Assessment Sheet - Building">
      <div className="form-frame form-frame-building">
        <svg className="building-grid" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          <rect x="1" y="1" width={WIDTH - 2} height={HEIGHT - 2} className="building-outer-grid" />
          {grid.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={alignedY(y1)} x2={x2} y2={alignedY(y2)} />)}
        </svg>
        {l('b_title', 'REAL PROPERTY FIELD APPRAISAL & ASSESSMENT SHEET - BUILDING', 8, 2, 984, 32, 'building-title')}
        {row('b_lbl_td', 'TD / ARP No.', 'b_td_arp_no', 9, 43, 123, 505, 23, { className: 'f-bold' })}
        {row('b_lbl_pin', 'PIN:', 'b_pin', 518, 43, 563, 993, 23, { className: 'f-bold' })}
        {row('b_lbl_owner', 'OWNER:', 'b_owner', 9, 78, 92, 743, 23, { className: 'f-bold' })}
        {row('b_lbl_addr', 'ADDRESS:', 'b_owner_address', 9, 104, 102, 743, 23)}
        {row('b_lbl_tin1', 'TIN:', 'b_owner_tin', 761, 78, 805, 993, 23, { style: { fontSize: 9.5 } })}
        {row('b_lbl_tel1', 'Tel. No.:', 'b_owner_tel', 761, 104, 831, 993, 23, { style: { fontSize: 9.5 } })}
        {row('b_lbl_admin', 'Administrator :', 'b_admin', 9, 131, 148, 743, 22)}
        {row('b_lbl_admin_addr', 'Address :', 'b_admin_address', 9, 155, 100, 743, 22)}
        {row('b_lbl_tin2', 'TIN:', 'b_admin_tin', 761, 131, 805, 993, 22, { style: { fontSize: 9.5 } })}
        {row('b_lbl_tel2', 'Tel. No.:', 'b_admin_tel', 761, 155, 831, 993, 22, { style: { fontSize: 9.5 } })}

        {l('b_sec_loc', 'BUILDING LOCATION', 35, 181, 395, 24, 'building-section')}
        {l('b_sec_landref', 'LAND REFERENCE', 468, 181, 520, 24, 'building-section')}
        {row('b_lbl_street', 'No. / STREET', 'b_loc_street', 9, 208, 122, 420, 21, { style: { fontSize: 9.5 } })}
        {f('b_loc_street_2', 'Street continuation', 8, 233, 412, 19, { style: { fontSize: 9.5 } })}
        {row('b_lbl_brgy', 'BARANGAY', 'b_loc_barangay', 9, 255, 137, 420, 21, { className: 'f-bold f-center' })}
        {row('b_lbl_city', 'CITY / MUN.', 'b_loc_city', 9, 279, 137, 420, 21, { className: 'f-bold f-center', preprinted: (doc.fields.b_loc_city || '').trim().toUpperCase() === 'PARAÑAQUE CITY' })}
        {row('b_lbl_prov', 'PROVINCE', 'b_loc_province', 9, 303, 137, 420, 21, { className: 'f-bold f-center', preprinted: (doc.fields.b_loc_province || '').trim().toUpperCase() === 'METRO MANILA' })}
        {row('b_lbl_lr_owner', 'OWNER :', 'b_lr_owner', 446, 208, 532, 993)}
        {row('b_lbl_tct', 'TCT No. :', 'b_lr_tct', 446, 233, 527, 719, 21, { style: { fontSize: 9.5 } })}
        {row('b_lbl_survey', 'Survey No.:', 'b_lr_survey', 726, 233, 832, 993, 21, { style: { fontSize: 9.5 } })}
        {row('b_lbl_lot', 'Lot No. :', 'b_lr_lot', 446, 256, 527, 719, 20)}
        {row('b_lbl_blk', 'Blk. No.:', 'b_lr_blk', 748, 256, 832, 993, 20)}
        {row('b_lbl_lr_tdn', 'TDN / ARP No.', 'b_lr_tdn', 446, 279, 582, 993)}
        {row('b_lbl_lr_area', 'Area :', 'b_lr_area', 446, 303, 520, 669, 21, right)}
        {l('b_lbl_sqm', 'Sq. m.', 686, 303, 80, 21)}

        {l('b_sec_desc', 'GENERAL DESCRIPTION', 20, 327, 414, 22, 'building-section')}
        {l('b_sec_appr', 'PROPERTY APPRAISAL', 449, 327, 544, 22, 'building-section')}
        {row('b_gd_kind', 'Kind of Bldg. :', 'b_kind_bldg', 9, 351, 134, 420, 22)}
        {row('b_gd_struct', 'Structural Type :', 'b_structural_type', 9, 376, 156, 420, 21, small)}
        {/* Extend these value regions 8 reference units (1.47mm) left; keep their right edges fixed. */}
        {row('b_gd_permit', 'Bldg. Permit No. :', 'b_permit_no', 9, 400, 134, 227, 22, { style: { fontSize: 8.5 } }, 'building-small')}
        {row('b_gd_permit_dt', 'Date Issued:', 'b_permit_date', 246, 400, 328, 420, 22, small, 'building-small')}
        {row('b_gd_cct', 'Condominium Certificate of Title (TCT):', 'b_cct_no', 9, 425, 262, 420, 20, {}, 'building-small')}
        {row('b_gd_comp', 'Certificate of Completion issued on :', 'b_cert_completion', 9, 448, 256, 420, 20, {}, 'building-small')}
        {row('b_gd_occ', 'Certificate of Occupancy issued on :', 'b_cert_occupancy', 9, 471, 256, 420, 19, {}, 'building-small')}
        {row('b_gd_const', 'Date Constructed / Completed :', 'b_date_constructed', 9, 493, 236, 420, 20, {}, 'building-small')}
        {row('b_gd_dtocc', 'Date Occupied :', 'b_date_occupied', 9, 516, 148, 420, 20)}
        {row('b_gd_age', 'Building Age :', 'b_age', 9, 539, 135, 420, 19)}
        {[
          ['b_gd_storeys', 'No. of Storeys :', 'b_storeys', 'b_gd_flr3', 'Area of 3rd Flr. :', 'b_area_3rd', 562],
          ['b_gd_flr1', 'Area of 1st Flr. :', 'b_area_1st', 'b_gd_flr4', 'Area of 4th Flr. :', 'b_area_4th', 586],
          ['b_gd_flr2', 'Area of 2nd Flr. :', 'b_area_2nd', 'b_gd_totflr', 'Total Floor Area :', 'b_total_floor_area', 610]
        ].map(([id1, text1, field1, id2, text2, field2, y], i) => <Fragment key={String(field1)}>
          {row(String(id1), String(text1), String(field1), 9, Number(y), 133, 206, 20, { className: 'f-center', calcTrigger: i ? 'b_floor' : undefined }, 'building-small')}
          {row(String(id2), String(text2), String(field2), 227, Number(y), 352, 420, 20, { ...right, calcTrigger: i === 2 ? 'b_appraisal' : 'b_floor' }, 'building-small')}
        </Fragment>)}
        {l('b_sec_struct', 'STRUCTURAL CHARACTERISTICS', 20, 633, 412, 21, 'building-section', { fontSize: 12 })}
        {/* Keep value regions inset from the physical column dividers. */}
        {[
          ['b_sc_found', 'Foundations :', 'b_sc_foundations', 'b_sc_roof', 'Roof :', 'b_sc_roof'],
          ['b_sc_col', 'Columns :', 'b_sc_columns', 'b_sc_ext', 'Exterior Wall :', 'b_sc_ext_wall'],
          ['b_sc_beam', 'Beams :', 'b_sc_beams', 'b_sc_flr', 'Flooring :', 'b_sc_flooring'],
          ['b_sc_truss', 'Truss Framing :', 'b_sc_truss', 'b_sc_joist', 'Floor Joist :', 'b_sc_joist'],
          ['b_sc_ceil', 'Ceiling :', 'b_sc_ceiling', 'b_sc_wfin', 'Wall Finish :', 'b_sc_wall_finish'],
          ['b_sc_win', 'Windows :', 'b_sc_windows', 'b_sc_elec', 'Electrical :', 'b_sc_electrical'],
          ['b_sc_stair', 'Stairs :', 'b_sc_stairs', 'b_sc_tb', 'Toilet & Bath :', 'b_sc_toilet_bath'],
          ['b_sc_door', 'Doors :', 'b_sc_doors', 'b_sc_plumb', 'Plumbing/Sewer :', 'b_sc_plumbing'],
          ['b_sc_part', 'Partition :', 'b_sc_partition', 'b_sc_fix', 'Fixtures :', 'b_sc_fixtures']
        ].map(([id1, text1, field1, id2, text2, field2], i) => {
          const y = [657, 680, 703, 726, 749, 772, 794, 817, 839][i];
          const rightFieldX = field2 === 'b_sc_roof' || field2 === 'b_sc_ext_wall' ? 315 : field2 === 'b_sc_flooring' ? 320 : 326;
          return <Fragment key={field1}>
            {row(id1, text1, field1, 9, y, 104, 207, 20, { style: { fontSize: 8.2 } }, 'building-structural-label')}
            {row(id2, text2, field2, 227, y, rightFieldX, 420, 20, { style: { fontSize: 8.2 } }, 'building-structural-label')}
          </Fragment>;
        })}

        <div className="building-sketch" style={area(439, 351, 560, 305)}>
          <SketchPad sketchId="b_floorplan" labelId="b_lbl_floorplan" defaultLabel="BUILDING FLOOR PLAN :"
            customLabel={doc.labels.b_lbl_floorplan} editLabels={editLabels} onChangeLabel={onChangeLabel}
            sketch={doc.sketches.b_floorplan} onChangeSketch={onChangeSketch}
            footerNote={{ labelId: 'b_lbl_attach', defaultText: 'Attached additional sheets and photograph if necessary', customText: doc.labels.b_lbl_attach }} />
        </div>
        {row('b_lbl_ucc', "Unit Cons's Cost - P", 'b_unit_cons_cost', 447, 658, 572, 661, 21, { ...small, ...right, calcTrigger: 'b_appraisal' }, 'building-small')}
        {l('b_lbl_persqm', '/Sqm.', 674, 658, 44, 21, 'building-small')}
        {f('b_cons_cost_notes', 'Construction cost notes', 447, 685, 251, 104, { multiline: true })}
        {row('b_lbl_sub1', 'Sub Total : P', 'b_subtotal_base', 447, 793, 555, 698, 20, { className: 'f-bold f-right', calcTrigger: 'b_appraisal_sub' }, 'building-small')}
        {l('b_lbl_additems', 'Cost of Additional Items', 730, 658, 263, 21, 'building-small')}
        {f('b_add_items_notes', 'Additional items notes', 730, 685, 252, 87, { multiline: true })}
        {row('b_lbl_sub2', 'Sub Total : P', 'b_subtotal_add', 730, 775, 839, 982, 18, { ...right, calcTrigger: 'b_appraisal_sub' }, 'building-small')}
        {row('b_lbl_totcons', "Total Cons'n Cost : P", 'b_total_cons_cost', 730, 795, 872, 982, 18, { ...small, className: 'f-bold f-right', calcTrigger: 'b_appraisal_dep' }, 'building-small')}
        {row('b_lbl_deprate', 'Depreciation Rate:', 'b_dep_rate', 447, 816, 592, 698, 20, right, 'building-small')}
        {row('b_lbl_totdep', 'Total % Depreciation:', 'b_total_dep_pct', 730, 816, 903, 982, 20, { ...right, calcTrigger: 'b_appraisal_dep' }, 'building-small')}
        {row('b_lbl_depcost', 'Depreciation Cost : P', 'b_dep_cost', 447, 839, 606, 698, 21, { ...right, ...small }, 'building-small')}
        {row('b_lbl_mv', 'Market Value : P', 'b_market_value', 730, 839, 859, 982, 21, { ...small, className: 'f-bold f-right', calcTrigger: 'b_mv_sync' }, 'building-small')}

        {l('b_sec_assess', 'PROPERTY ASSESSMENT', 20, 864, 970, 23, 'building-section')}
        {l('b_th_use', 'ACTUAL USE', 4, 890, 233, 23, 'building-centered')}
        {l('b_th_mv', 'MARKET VALUE', 245, 890, 262, 23, 'building-centered')}
        {l('b_th_lvl', 'ASSESSMENT LEVEL', 515, 890, 210, 23, 'building-centered')}
        {l('b_th_av', 'ASSESSED VALUE', 733, 890, 262, 23, 'building-centered')}
        {[917, 945, 973].map((y, i) => <Fragment key={y}>
          {f(`b_pa_use_${i + 1}`, `Actual use row ${i + 1}`, 5, y, 219, 22, { className: 'f-center' })}
          {i === 0 && <span className="building-label currency-sym" style={area(247, y, 21, 22)}>₱</span>}
          {f(`b_pa_mv_${i + 1}`, `Market value row ${i + 1}`, i ? 247 : 270, y, i ? 246 : 223, 22, { ...right, calcTrigger: i < 2 ? `b_pa_${i + 1}` as CalcTrigger : undefined })}
          {f(`b_pa_lvl_${i + 1}`, `Assessment level row ${i + 1}`, 517, y, 138, 22, { ...right, calcTrigger: i < 2 ? `b_pa_${i + 1}` as CalcTrigger : undefined })}
          {i === 0 && <span className="building-label pct-sym" style={area(699, y, 25, 22)}>%</span>}
          {i === 0 && <span className="building-label currency-sym" style={area(735, y, 21, 22)}>₱</span>}
          {f(`b_pa_av_${i + 1}`, `Assessed value row ${i + 1}`, i ? 735 : 759, y, i ? 247 : 223, 22, right)}
        </Fragment>)}
        {l('b_lbl_taxable', 'TAXABLE', 9, 1000, 93, 22)}
        {check('b_taxable', 'Taxable', 106)}
        {l('b_lbl_exempt', 'EXEMPT', 248, 1000, 84, 22)}
        {check('b_exempt', 'Exempt', 336)}
        {row('b_lbl_eff', 'EFFECTIVITY of Assessment / Reassessment :', 'b_effectivity', 487, 1000, 822, 982, 22, { className: 'f-bold' }, 'building-small')}

        {l('b_sig_h1', 'APPRAISED / ASSESSED BY :', 13, 1030, 485, 24)}
        {l('b_sig_h2', 'RECOMMENDING APPROVAL :', 531, 1030, 461, 24)}
        {f('b_sig_lao_name', 'Appraised / assessed by', 51, 1068, 268, 23, { className: 'f-center f-bold' })}
        {f('b_sig_lao_date', 'Appraisal date', 346, 1068, 141, 23, { className: 'f-center' })}
        {f('b_sig_asst_name', 'Recommending approval', 536, 1068, 270, 23, { className: 'f-center f-bold' })}
        {f('b_sig_asst_date', 'Recommending approval date', 832, 1068, 147, 23, { className: 'f-center' })}
        {l('b_sig_lao_cap', 'L. A. O. Officer', 51, 1094, 268, 24, 'building-centered')}
        {l('b_sig_lao_dcap', 'Date', 346, 1094, 141, 24, 'building-centered')}
        {l('b_sig_asst_cap', 'Asst. City Assessor', 536, 1094, 270, 24, 'building-centered')}
        {l('b_sig_asst_dcap', 'Date', 832, 1094, 147, 24, 'building-centered')}
        {f('b_sig_city_name', 'City assessor', 257, 1150, 262, 23, { className: 'f-center f-bold' })}
        {f('b_sig_city_date', 'City assessor approval date', 564, 1150, 154, 23, { className: 'f-center' })}
        {l('b_sig_city_cap', 'City Assessor', 257, 1176, 262, 24, 'building-centered')}
        {l('b_sig_city_dcap', 'Date', 564, 1176, 154, 24, 'building-centered')}
        {l('b_lbl_memo', 'MEMORANDA :', 9, 1203, 133, 23, 'building-section', { fontSize: 11 })}
        {f('b_memoranda', 'Memoranda', 146, 1204, 836, 22, { multiline: true })}
        {l('b_sec_sup', 'RECORD OF SUPERSEDED ASSESSMENT', 20, 1230, 970, 28, 'building-section')}
        {row('b_sup_td', 'TD / ARP NO.:', 'b_sup_td', 9, 1267, 132, 493, 22)}
        {row('b_sup_pin', 'PIN:', 'b_sup_pin', 521, 1267, 565, 982, 22)}
        {row('b_sup_owner', 'PREVIOUS OWNER:', 'b_sup_prev_owner', 9, 1299, 191, 493, 22)}
        {row('b_sup_av', 'PREV. ASSESSED VALUE:', 'b_sup_prev_av', 521, 1299, 749, 982, 22, right)}
        {row('b_sup_ar', 'AR PAGE NO.:', 'b_sup_ar_page', 9, 1333, 133, 493, 18)}
        {row('b_sup_rec', 'RECORDED BY:', 'b_sup_recorded_by', 521, 1333, 658, 782, 18)}
        {row('b_sup_dt', 'Date :', 'b_sup_date', 800, 1333, 856, 982, 18, { style: { fontSize: 9.5 } })}
      </div>
    </section>
  );
}
