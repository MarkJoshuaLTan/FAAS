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

// Calibrated directly from perspective-rectified physical Building FAAS print
// in a 1000 x 1362 coordinate space (physical bounds: 184.2mm x 260.3mm,
// margins: 10.9mm top, 16.5mm left on US Letter). Direct 1:1 mapping with no
// nonlinear warp keeps every field locked to preprinted paper.
const WIDTH = 1000;
const HEIGHT = 1362;
const area = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%`,
  width: `${(w / WIDTH) * 100}%`, height: `${(h / HEIGHT) * 100}%`
});
type GridLine = [number, number, number, number];
const grid: GridLine[] = [
  ...[36, 76, 132.5, 181.5, 206.5, 323, 346.5, 868.5, 894.5, 920.5, 949, 976, 1003, 1029.5, 1234, 1266.5, 1298, 1329.5]
    .map((y): GridLine => [0, y, WIDTH, y]),
  ...[231.5, 254, 275, 299, 370, 395, 419.5, 442.5, 465, 487.5, 512.5, 535.5, 557.5, 581.5, 605.5, 629, 653, 677, 701, 725, 748.5, 772.5, 796, 819.5, 843]
    .map((y): GridLine => [0, y, 431.5, y]),
  ...[230.5, 274.5, 299, 653, 818, 842.5].map((y): GridLine => [431.5, y, WIDTH, y]),
  [505, 36, 505, 76], [754, 76, 754, 181.5], [431.5, 206.5, 431.5, 868.5],
  [128, 254, 128, 323], [213.5, 557.5, 213.5, 629], [214, 653, 214, 868.5], [713, 653, 713, 868.5],
  ...[234, 504, 722].map((x): GridLine => [x, 894.5, x, 1003]),
  ...[97.5, 128.5, 327, 356.5].map((x): GridLine => [x, 1003, x, 1029.5]),
  [505, 1266.5, 505, HEIGHT],
  [51, 1097.5, 319, 1097.5], [346, 1097.5, 487, 1097.5], [536, 1097.5, 806, 1097.5], [832, 1097.5, 979, 1097.5],
  [257, 1180.5, 519, 1180.5], [564, 1180.5, 718, 1180.5]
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
  const check = (key: string, name: string, x: number, w = 28) => (
    <div className="building-check tax-check" style={area(x, 1005, w, 22)} role="checkbox"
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
          {grid.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />)}
        </svg>
        {l('b_title', 'REAL PROPERTY FIELD APPRAISAL & ASSESSMENT SHEET - BUILDING', 8, 2, 984, 32, 'building-title')}
        {row('b_lbl_td', 'TD / ARP No.', 'b_td_arp_no', 9, 44, 120, 500, 24, { className: 'f-bold' })}
        {row('b_lbl_pin', 'PIN:', 'b_pin', 512, 44, 558, 992, 24, { className: 'f-bold' })}
        {row('b_lbl_owner', 'OWNER:', 'b_owner', 9, 81, 92, 746, 22, { className: 'f-bold' })}
        {row('b_lbl_addr', 'ADDRESS:', 'b_owner_address', 9, 106, 106, 746, 22)}
        {row('b_lbl_tin1', 'TIN:', 'b_owner_tin', 761, 81, 802, 992, 22, { style: { fontSize: 9.5 } })}
        {row('b_lbl_tel1', 'Tel. No.:', 'b_owner_tel', 761, 106, 834, 992, 22, { style: { fontSize: 9.5 } })}
        {row('b_lbl_admin', 'Administrator :', 'b_admin', 9, 136, 150, 746, 21)}
        {row('b_lbl_admin_addr', 'Address :', 'b_admin_address', 9, 159, 104, 746, 21)}
        {row('b_lbl_tin2', 'TIN:', 'b_admin_tin', 761, 136, 802, 992, 21, { style: { fontSize: 9.5 } })}
        {row('b_lbl_tel2', 'Tel. No.:', 'b_admin_tel', 761, 159, 834, 992, 21, { style: { fontSize: 9.5 } })}

        {l('b_sec_loc', 'BUILDING LOCATION', 35, 183, 390, 23, 'building-section')}
        {l('b_sec_landref', 'LAND REFERENCE', 462, 183, 520, 23, 'building-section')}
        {row('b_lbl_street', 'No. / STREET', 'b_loc_street', 9, 209, 125, 424, 20, { style: { fontSize: 9.5 } })}
        {f('b_loc_street_2', 'Street continuation', 8, 234, 416, 18, { style: { fontSize: 9.5 } })}
        {row('b_lbl_brgy', 'BARANGAY', 'b_loc_barangay', 9, 256, 134, 424, 18, { className: 'f-bold f-center' })}
        {row('b_lbl_city', 'CITY / MUN.', 'b_loc_city', 9, 277, 134, 424, 20, { className: 'f-bold f-center', preprinted: (doc.fields.b_loc_city || '').trim().toUpperCase() === 'PARAÑAQUE CITY' })}
        {row('b_lbl_prov', 'PROVINCE', 'b_loc_province', 9, 301, 134, 424, 20, { className: 'f-bold f-center', preprinted: (doc.fields.b_loc_province || '').trim().toUpperCase() === 'METRO MANILA' })}
        {row('b_lbl_lr_owner', 'OWNER :', 'b_lr_owner', 440, 209, 522, 992, 20)}
        {row('b_lbl_tct', 'TCT No. :', 'b_lr_tct', 440, 233, 520, 714, 19, { style: { fontSize: 9.5 } })}
        {row('b_lbl_survey', 'Survey No.:', 'b_lr_survey', 722, 233, 828, 992, 19, { style: { fontSize: 9.5 } })}
        {row('b_lbl_lot', 'Lot No. :', 'b_lr_lot', 440, 254, 520, 714, 19)}
        {row('b_lbl_blk', 'Blk. No.:', 'b_lr_blk', 744, 254, 828, 992, 19)}
        {row('b_lbl_lr_tdn', 'TDN / ARP No.', 'b_lr_tdn', 440, 277, 576, 992, 20)}
        {row('b_lbl_lr_area', 'Area :', 'b_lr_area', 440, 301, 512, 664, 20, right)}
        {l('b_lbl_sqm', 'Sq. m.', 678, 301, 80, 20)}

        {l('b_sec_desc', 'GENERAL DESCRIPTION', 20, 324, 405, 22, 'building-section')}
        {l('b_sec_appr', 'PROPERTY APPRAISAL', 444, 324, 544, 22, 'building-section')}
        {row('b_gd_kind', 'Kind of Bldg. :', 'b_kind_bldg', 9, 349, 134, 424, 20)}
        {row('b_gd_struct', 'Structural Type :', 'b_structural_type', 9, 373, 154, 424, 20, small)}
        {row('b_gd_permit', 'Bldg. Permit No. :', 'b_permit_no', 9, 397, 142, 234, 21, { style: { fontSize: 8.5 } }, 'building-small')}
        {row('b_gd_permit_dt', 'Date Issued:', 'b_permit_date', 244, 397, 340, 424, 21, small, 'building-small')}
        {row('b_gd_cct', 'Condominium Certificate of Title (TCT):', 'b_cct_no', 9, 422, 268, 424, 19, {}, 'building-small')}
        {row('b_gd_comp', 'Certificate of Completion issued on :', 'b_cert_completion', 9, 445, 256, 424, 19, {}, 'building-small')}
        {row('b_gd_occ', 'Certificate of Occupancy issued on :', 'b_cert_occupancy', 9, 467, 256, 424, 19, {}, 'building-small')}
        {row('b_gd_const', 'Date Constructed / Completed :', 'b_date_constructed', 9, 490, 236, 424, 20, {}, 'building-small')}
        {row('b_gd_dtocc', 'Date Occupied :', 'b_date_occupied', 9, 515, 148, 424, 19)}
        {row('b_gd_age', 'Building Age :', 'b_age', 9, 537, 136, 424, 19)}
        {[
          ['b_gd_storeys', 'No. of Storeys :', 'b_storeys', 'b_gd_flr3', 'Area of 3rd Flr. :', 'b_area_3rd', 560],
          ['b_gd_flr1', 'Area of 1st Flr. :', 'b_area_1st', 'b_gd_flr4', 'Area of 4th Flr. :', 'b_area_4th', 584],
          ['b_gd_flr2', 'Area of 2nd Flr. :', 'b_area_2nd', 'b_gd_totflr', 'Total Floor Area :', 'b_total_floor_area', 608]
        ].map(([id1, text1, field1, id2, text2, field2, y], i) => <Fragment key={String(field1)}>
          {row(String(id1), String(text1), String(field1), 9, Number(y), 130, 208, 19, { className: 'f-center', calcTrigger: i ? 'b_floor' : undefined }, 'building-small')}
          {row(String(id2), String(text2), String(field2), 221, Number(y), 344, 424, 19, { ...right, calcTrigger: i === 2 ? 'b_appraisal' : 'b_floor' }, 'building-small')}
        </Fragment>)}
        {l('b_sec_struct', 'STRUCTURAL CHARACTERISTICS', 20, 631, 405, 21, 'building-section', { fontSize: 12 })}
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
          const y = [655, 679, 703, 727, 751, 775, 798, 822, 845][i];
          const rightFieldX =
            field2 === 'b_sc_roof' ? 312
              : field2 === 'b_sc_ext_wall' || field2 === 'b_sc_flooring' ? 318
                : field2 === 'b_sc_plumbing' ? 329
                  : 320;
          const rightFont = field2 === 'b_sc_plumbing' ? 8.0 : 8.2;
          return <Fragment key={field1}>
            {row(id1, text1, field1, 9, y, 106, 210, 20, { style: { fontSize: 8.2 } }, 'building-structural-label')}
            {row(id2, text2, field2, 221, y, rightFieldX, 426, 20, { style: { fontSize: rightFont } }, 'building-structural-label')}
          </Fragment>;
        })}

        <div className="building-sketch" style={area(432, 347, 567, 305)}>
          <SketchPad sketchId="b_floorplan" labelId="b_lbl_floorplan" defaultLabel="BUILDING FLOOR PLAN :"
            customLabel={doc.labels.b_lbl_floorplan} editLabels={editLabels} onChangeLabel={onChangeLabel}
            sketch={doc.sketches.b_floorplan} onChangeSketch={onChangeSketch}
            footerNote={{ labelId: 'b_lbl_attach', defaultText: 'Attached additional sheets and photograph if necessary', customText: doc.labels.b_lbl_attach }} />
        </div>
        {row('b_lbl_ucc', "Unit Cons's Cost - P", 'b_unit_cons_cost', 440, 656, 570, 666, 21, { ...small, ...right, calcTrigger: 'b_appraisal' }, 'building-small')}
        {l('b_lbl_persqm', '/Sqm.', 671, 656, 40, 21, 'building-small')}
        {f('b_cons_cost_notes', 'Construction cost notes', 440, 682, 260, 108, { multiline: true })}
        {row('b_lbl_sub1', 'Sub Total : P', 'b_subtotal_base', 440, 795, 550, 704, 20, { className: 'f-bold f-right', calcTrigger: 'b_appraisal_sub' }, 'building-small')}
        {l('b_lbl_additems', 'Cost of Additional Items', 721, 656, 268, 21, 'building-small')}
        {f('b_add_items_notes', 'Additional items notes', 721, 682, 268, 92, { multiline: true })}
        {row('b_lbl_sub2', 'Sub Total : P', 'b_subtotal_add', 721, 780, 830, 988, 18, { ...right, calcTrigger: 'b_appraisal_sub' }, 'building-small')}
        {row('b_lbl_totcons', "Total Cons'n Cost : P", 'b_total_cons_cost', 721, 799, 866, 988, 18, { ...small, className: 'f-bold f-right', calcTrigger: 'b_appraisal_dep' }, 'building-small')}
        {row('b_lbl_deprate', 'Depreciation Rate:', 'b_dep_rate', 440, 820, 586, 704, 20, right, 'building-small')}
        {row('b_lbl_totdep', 'Total % Depreciation:', 'b_total_dep_pct', 721, 820, 894, 988, 20, { ...right, calcTrigger: 'b_appraisal_dep' }, 'building-small')}
        {row('b_lbl_depcost', 'Depreciation Cost : P', 'b_dep_cost', 440, 845, 600, 704, 21, { ...right, ...small }, 'building-small')}
        {row('b_lbl_mv', 'Market Value : P', 'b_market_value', 721, 845, 850, 988, 21, { ...small, className: 'f-bold f-right', calcTrigger: 'b_mv_sync' }, 'building-small')}

        {l('b_sec_assess', 'PROPERTY ASSESSMENT', 20, 870, 970, 23, 'building-section')}
        {l('b_th_use', 'ACTUAL USE', 4, 896, 226, 23, 'building-centered')}
        {l('b_th_mv', 'MARKET VALUE', 238, 896, 262, 23, 'building-centered')}
        {l('b_th_lvl', 'ASSESSMENT LEVEL', 508, 896, 210, 23, 'building-centered')}
        {l('b_th_av', 'ASSESSED VALUE', 726, 896, 266, 23, 'building-centered')}
        {[923, 951, 978].map((y, i) => <Fragment key={y}>
          {f(`b_pa_use_${i + 1}`, `Actual use row ${i + 1}`, 6, y, 222, 22, { className: 'f-center' })}
          {i === 0 && <span className="building-label currency-sym" style={area(240, y, 21, 22)}>₱</span>}
          {f(`b_pa_mv_${i + 1}`, `Market value row ${i + 1}`, i ? 240 : 264, y, i ? 256 : 232, 22, { ...right, calcTrigger: i < 2 ? `b_pa_${i + 1}` as CalcTrigger : undefined })}
          {f(`b_pa_lvl_${i + 1}`, `Assessment level row ${i + 1}`, 510, y, 168, 22, { ...right, calcTrigger: i < 2 ? `b_pa_${i + 1}` as CalcTrigger : undefined })}
          {i === 0 && <span className="building-label pct-sym" style={area(693, y, 24, 22)}>%</span>}
          {i === 0 && <span className="building-label currency-sym" style={area(728, y, 21, 22)}>₱</span>}
          {f(`b_pa_av_${i + 1}`, `Assessed value row ${i + 1}`, i ? 728 : 752, y, i ? 260 : 236, 22, right)}
        </Fragment>)}
        {l('b_lbl_taxable', 'TAXABLE', 9, 1005, 86, 22)}
        {check('b_taxable', 'Taxable', 99, 28)}
        {l('b_lbl_exempt', 'EXEMPT', 240, 1005, 84, 22)}
        {check('b_exempt', 'Exempt', 328, 27)}
        {row('b_lbl_eff', 'EFFECTIVITY of Assessment / Reassessment :', 'b_effectivity', 478, 1005, 814, 988, 22, { className: 'f-bold' }, 'building-small')}

        {l('b_sig_h1', 'APPRAISED / ASSESSED BY :', 13, 1035, 485, 24)}
        {l('b_sig_h2', 'RECOMMENDING APPROVAL :', 531, 1035, 461, 24)}
        {f('b_sig_lao_name', 'Appraised / assessed by', 51, 1072, 268, 23, { className: 'f-center f-bold' })}
        {f('b_sig_lao_date', 'Appraisal date', 346, 1072, 141, 23, { className: 'f-center' })}
        {f('b_sig_asst_name', 'Recommending approval', 536, 1072, 270, 23, { className: 'f-center f-bold' })}
        {f('b_sig_asst_date', 'Recommending approval date', 832, 1072, 147, 23, { className: 'f-center' })}
        {l('b_sig_lao_cap', 'L. A. O. Officer', 51, 1100, 268, 24, 'building-centered')}
        {l('b_sig_lao_dcap', 'Date', 346, 1100, 141, 24, 'building-centered')}
        {l('b_sig_asst_cap', 'Asst. City Assessor', 536, 1100, 270, 24, 'building-centered')}
        {l('b_sig_asst_dcap', 'Date', 832, 1100, 147, 24, 'building-centered')}
        {f('b_sig_city_name', 'City assessor', 257, 1155, 262, 23, { className: 'f-center f-bold' })}
        {f('b_sig_city_date', 'City assessor approval date', 564, 1155, 154, 23, { className: 'f-center' })}
        {l('b_sig_city_cap', 'City Assessor', 257, 1183, 262, 24, 'building-centered')}
        {l('b_sig_city_dcap', 'Date', 564, 1183, 154, 24, 'building-centered')}
        {l('b_lbl_memo', 'MEMORANDA :', 9, 1208, 134, 23, 'building-section', { fontSize: 11 })}
        {f('b_memoranda', 'Memoranda', 148, 1209, 838, 22, { multiline: true })}
        {l('b_sec_sup', 'RECORD OF SUPERSEDED ASSESSMENT', 20, 1236, 970, 28, 'building-section')}
        {row('b_sup_td', 'TD / ARP NO.:', 'b_sup_td', 9, 1271, 130, 498, 23)}
        {row('b_sup_pin', 'PIN:', 'b_sup_pin', 515, 1271, 560, 988, 23)}
        {row('b_sup_owner', 'PREVIOUS OWNER:', 'b_sup_prev_owner', 9, 1303, 188, 498, 23)}
        {row('b_sup_av', 'PREV. ASSESSED VALUE:', 'b_sup_prev_av', 515, 1303, 744, 988, 23, right)}
        {row('b_sup_ar', 'AR PAGE NO.:', 'b_sup_ar_page', 9, 1335, 130, 498, 22)}
        {row('b_sup_rec', 'RECORDED BY:', 'b_sup_recorded_by', 515, 1335, 652, 782, 22)}
        {row('b_sup_dt', 'Date :', 'b_sup_date', 794, 1335, 848, 988, 22, { style: { fontSize: 9.5 } })}
      </div>
    </section>
  );
}
