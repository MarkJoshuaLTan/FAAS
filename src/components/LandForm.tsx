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

// Photogrammetrically mapped from the actual pre-printed Land FAAS sheet in a
// 1000 x 1427 isotropic coordinate space (0.1815 mm per unit).
// Physical internal border: 18.15 cm x 25.9 cm (181.5 mm x 259.0 mm).
// Fixed coordinates eliminate flexbox/table height drift across printed rows.
const WIDTH = 1000;
const HEIGHT = 1427;

const area = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: `${(x / WIDTH) * 100}%`,
  top: `${(y / HEIGHT) * 100}%`,
  width: `${(w / WIDTH) * 100}%`,
  height: `${(h / HEIGHT) * 100}%`
});

type GridLine = [number, number, number, number];
const grid: GridLine[] = [
  // Full-width horizontal lines
  ...[
    31.5, 70.5, 104.5, 169, 225.5,
    658, 685, 719, 753,
    781.5, 809.5, 843, 876.5,
    904.5, 932, 965.5, 999.5,
    1027.5, 1056.5,
    1294, 1321.5, 1357, 1392
  ].map((y): GridLine => [0, y, WIDTH, y]),
  // Left-column horizontal lines (Property Location & Property Boundaries)
  ...[252, 320.5, 359.5, 398.5, 438, 470.5, 509.5, 549.5, 589, 629]
    .map((y): GridLine => [0, y, 426, y]),
  // Vertical dividers
  [503, 31.5, 503, 104.5],
  [766, 104.5, 766, 225.5],
  [426, 225.5, 426, 658],
  [82, 470.5, 82, 629],
  ...[218, 374, 555.5, 739.5].map((x): GridLine => [x, 658, x, 753]),
  ...[244, 454.5, 555.5, 739.5].map((x): GridLine => [x, 781.5, x, 876.5]),
  ...[242.5, 556, 739.5].map((x): GridLine => [x, 904.5, x, 999.5]),
  ...[111, 138, 348, 374].map((x): GridLine => [x, 1027.5, x, 1056.5]),
  [558, 1321.5, 558, HEIGHT],
  // Signature & memoranda rules
  [32, 1126, 322, 1126],
  [348, 1126, 481, 1126],
  [532, 1126, 820, 1126],
  [845, 1126, 974, 1126],
  [269, 1209, 559, 1209],
  [584, 1209, 715, 1209],
  [165, 1266, 995, 1266]
];

interface FieldOptions {
  className?: string;
  calcTrigger?: CalcTrigger;
  multiline?: boolean;
  preprinted?: boolean;
  style?: CSSProperties;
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
  const f = (key: string, name: string, x: number, y: number, w: number, h = 26, options: FieldOptions = {}) => (
    <div className="building-field" style={area(x, y, w, h)} key={key}>
      <EditableField
        fieldKey={key}
        ariaLabel={name}
        value={doc.fields[key] ?? ''}
        onChange={onChangeField}
        onFocusField={onFocusField}
        fieldStyle={doc.fieldStyles[key]}
        isActive={activeField === key}
        {...options}
      />
    </div>
  );

  const l = (
    id: string,
    text: string,
    x: number,
    y: number,
    w: number,
    h = 26,
    className = '',
    style?: CSSProperties
  ) => (
    <EditableLabel
      key={id}
      labelId={id}
      defaultText={text}
      customText={doc.labels[id]}
      editMode={editLabels}
      onChangeLabel={onChangeLabel}
      as="div"
      className={`building-label ${className}`}
      style={{ ...area(x, y, w, h), ...style }}
    />
  );

  const row = (
    id: string,
    text: string,
    key: string,
    x: number,
    y: number,
    fieldX: number,
    end: number,
    h = 26,
    options: FieldOptions = {},
    labelClass = ''
  ) => (
    <Fragment key={key}>
      {l(id, text, x, y, fieldX - x - 3, h, labelClass)}
      {f(key, text, fieldX, y, end - fieldX, h, options)}
    </Fragment>
  );

  const right = { className: 'f-right' };
  const small = { style: { fontSize: 9.5 } };

  const check = (key: string, name: string, x: number, w: number) => (
    <div
      className="building-check tax-check"
      style={area(x, 1029.5, w, 25)}
      role="checkbox"
      aria-label={name}
      aria-checked={Boolean(doc.checkboxes[key])}
      tabIndex={0}
      onClick={() => onToggleCheckbox(key)}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onToggleCheckbox(key);
        }
      }}
    >
      {doc.checkboxes[key] && (
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <polyline
            points="3.5,10 8,14.5 16.5,5.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );

  return (
    <section
      className="faas-sheet faas-sheet-land"
      aria-label="Real Property Field Appraisal and Assessment Sheet - Land"
    >
      <div className="form-frame form-frame-land">
        <svg
          className="building-grid"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect x="1" y="1" width={WIDTH - 2} height={HEIGHT - 2} className="building-outer-grid" />
          {grid.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
          ))}
        </svg>

        {/* Title */}
        {l('l_title', 'REAL PROPERTY FIELD APPRAISAL & ASSESSMENT SHEET - LAND', 8, 2, 984, 28, 'building-title')}

        {/* TD / ARP No. & PIN */}
        {row('l_lbl_td', 'TD / ARP No.', 'l_td_arp_no', 12, 36, 106, 496, 29, { className: 'f-bold' })}
        {row('l_lbl_pin', 'PIN :', 'l_pin', 512, 36, 556, 992, 29, { className: 'f-bold' })}

        {/* OCT/TCT No. & Survey / Lot / Blk */}
        {row('l_lbl_oct', 'OCT/TCT No.', 'l_oct_tct', 12, 74, 108, 496, 26)}
        {row('l_lbl_survey', 'Survey No.', 'l_survey_no', 512, 74, 594, 725, 26, small)}
        {row('l_lbl_lot', 'Lot No.', 'l_lot_no', 730, 74, 790, 882, 26, small)}
        {row('l_lbl_blk', 'Blk. No.', 'l_blk_no', 886, 74, 949, 993, 26, small)}

        {/* Owner & TIN/Tel */}
        {row('l_lbl_owner', 'OWNER :', 'l_owner', 12, 108, 84, 758, 27, { className: 'f-bold' })}
        {row('l_lbl_addr', 'ADDRESS :', 'l_owner_address', 12, 138, 100, 758, 27)}
        {row('l_lbl_tin1', 'TIN:', 'l_owner_tin', 775, 108, 816, 993, 27, small)}
        {row('l_lbl_tel1', 'Tel. No.:', 'l_owner_tel', 775, 138, 844, 993, 27, small)}

        {/* Administrator & TIN/Tel */}
        {row('l_lbl_admin', 'ADMINISTRATOR', 'l_admin', 12, 172, 142, 758, 24)}
        {row('l_lbl_admin_addr', 'ADDRESS :', 'l_admin_address', 12, 199, 100, 758, 24)}
        {row('l_lbl_tin2', 'TIN:', 'l_admin_tin', 775, 172, 816, 993, 24, small)}
        {row('l_lbl_tel2', 'Tel. No.:', 'l_admin_tel', 775, 199, 844, 993, 24, small)}

        {/* Property Location (Left) */}
        {l('l_sec_loc', 'PROPERTY LOCATION', 12, 228, 408, 22, 'building-section')}
        {l('l_lbl_street', 'No./STREET :', 12, 255, 130, 22)}
        {f('l_loc_street', 'No. / Street', 12, 279, 406, 38, { multiline: true, style: { fontSize: 9.5 } })}
        {row('l_lbl_brgy', 'BARANGAY :', 'l_loc_barangay', 12, 325, 108, 418, 30, { className: 'f-bold' })}
        {row('l_lbl_city', 'CITY / MUN.:', 'l_loc_city', 12, 364, 148, 418, 30, {
          className: 'f-bold',
          preprinted: (doc.fields.l_loc_city || '').trim().toUpperCase() === 'PARAÑAQUE CITY'
        })}
        {row('l_lbl_prov', 'PROVINCE:', 'l_loc_province', 12, 403, 148, 418, 30, {
          className: 'f-bold',
          preprinted: (doc.fields.l_loc_province || '').trim().toUpperCase() === 'METRO MANILA'
        })}

        {/* Property Boundaries (Left) */}
        {l('l_sec_bound', 'PROPERTY BOUNDARIES', 12, 442, 408, 25, 'building-section')}
        {(
          [
            ['l_lbl_n', 'NORTH', 'l_bound_north', 475],
            ['l_lbl_e', 'EAST', 'l_bound_east', 514],
            ['l_lbl_s', 'SOUTH', 'l_bound_south', 554],
            ['l_lbl_w', 'WEST', 'l_bound_west', 594]
          ] as const
        ).map(([lId, lTxt, fKey, y]) => (
          <Fragment key={fKey}>
            {l(lId, lTxt, 12, y, 66, 30)}
            {f(fKey, `${lTxt} boundary`, 88, y, 330, 30)}
          </Fragment>
        ))}

        {/* Land Sketch (Right) */}
        <div className="land-sketch" style={area(428, 227, 570, 429)}>
          <SketchPad
            sketchId="l_sketch"
            labelId="l_lbl_sketch"
            defaultLabel="LAND SKETCH"
            customLabel={doc.labels.l_lbl_sketch}
            editLabels={editLabels}
            onChangeLabel={onChangeLabel}
            sketch={doc.sketches.l_sketch}
            onChangeSketch={onChangeSketch}
          />
        </div>

        {/* LAND APPRAISAL */}
        {l('l_sec_appr', 'LAND APPRAISAL', 12, 632, 408, 24, 'building-section')}
        {l('l_th_class', 'CLASSIFICATION', 4, 660, 210, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_sub', 'SUB CLASS', 222, 660, 148, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_area', 'AREA (SQM.)', 378, 660, 174, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_uval', 'UNIT VALUE / SQM.', 560, 660, 176, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_bmv', 'BASE MARKET VALUE', 744, 660, 252, 23, 'building-centered', { fontSize: 9.5 })}

        {[689, 723].map((y, i) => {
          const n = i + 1;
          return (
            <Fragment key={y}>
              {f(`l_la_class_${n}`, `Classification row ${n}`, 6, y, 206, 26, {
                className: i === 0 ? 'f-center f-bold' : 'f-center'
              })}
              {f(`l_la_sub_${n}`, `Sub class row ${n}`, 224, y, 144, 26, { className: 'f-center' })}
              {f(`l_la_area_${n}`, `Area row ${n}`, 380, y, 169, 26, {
                ...right,
                calcTrigger: `l_la_${n}` as CalcTrigger
              })}
              {i === 0 && <span className="building-label currency-sym" style={area(565, y, 16, 26)}>P</span>}
              {f(`l_la_uval_${n}`, `Unit value row ${n}`, i === 0 ? 582 : 562, y, i === 0 ? 151 : 171, 26, {
                ...right,
                calcTrigger: `l_la_${n}` as CalcTrigger
              })}
              {i === 0 && <span className="building-label currency-sym" style={area(749, y, 16, 26)}>P</span>}
              {f(`l_la_bmv_${n}`, `Base market value row ${n}`, i === 0 ? 766 : 746, y, i === 0 ? 226 : 246, 26, {
                className: 'f-right f-bold',
                calcTrigger: i === 0 ? 'l_bmv_sync' : undefined
              })}
            </Fragment>
          );
        })}

        {/* VALUE ADJUSTMENT FACTORS */}
        {l('l_sec_vaf', 'VALUE ADJUSTMENT FACTORS', 12, 756, 976, 24, 'building-section')}
        {l('l_th_vbmv', 'BASE MARKET VALUE', 4, 784, 236, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_vfac', 'ADJ. FACTORS', 248, 784, 202, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_vpct', '% ADJ.', 458, 784, 94, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_vadj', 'VALUE ADJUSTMENT', 560, 784, 176, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_vamv', 'ADJUSTED MARKET VALUE', 744, 784, 252, 23, 'building-centered', { fontSize: 9.5 })}

        {[813, 847].map((y, i) => {
          const n = i + 1;
          return (
            <Fragment key={y}>
              {i === 0 && <span className="building-label currency-sym" style={area(11, y, 16, 26)}>P</span>}
              {f(`l_va_bmv_${n}`, `Adjustment base market value row ${n}`, i === 0 ? 28 : 6, y, i === 0 ? 210 : 232, 26, {
                ...right,
                calcTrigger: `l_va_${n}` as CalcTrigger
              })}
              {f(`l_va_factor_${n}`, `Adjustment factor row ${n}`, 250, y, 198, 26, { className: 'f-center' })}
              {f(`l_va_pct_${n}`, `Percent adjustment row ${n}`, 460, y, i === 0 ? 68 : 89, 26, {
                ...right,
                calcTrigger: `l_va_${n}` as CalcTrigger
              })}
              {i === 0 && <span className="building-label pct-sym" style={area(531, y, 20, 26)}>%</span>}
              {i === 0 && <span className="building-label currency-sym" style={area(565, y, 16, 26)}>P</span>}
              {f(`l_va_adj_${n}`, `Value adjustment row ${n}`, i === 0 ? 582 : 562, y, i === 0 ? 151 : 171, 26, right)}
              {i === 0 && <span className="building-label currency-sym" style={area(749, y, 16, 26)}>P</span>}
              {f(`l_va_amv_${n}`, `Adjusted market value row ${n}`, i === 0 ? 766 : 746, y, i === 0 ? 226 : 246, 26, {
                className: 'f-right f-bold',
                calcTrigger: i === 0 ? 'l_amv_sync' : undefined
              })}
            </Fragment>
          );
        })}

        {/* PROPERTY ASSESSMENT */}
        {l('l_sec_assess', 'PROPERTY ASSESSMENT', 12, 879, 976, 24, 'building-section')}
        {l('l_th_use', 'ACTUAL USE', 4, 907, 234, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_amv', 'ADJUSTED MARKET VALUE', 246, 907, 306, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_lvl', 'ASSESSMENT LEVEL', 560, 907, 176, 23, 'building-centered', { fontSize: 9.5 })}
        {l('l_th_av', 'ASSESSED VALUE', 744, 907, 252, 23, 'building-centered', { fontSize: 9.5 })}

        {[936, 970].map((y, i) => {
          const n = i + 1;
          return (
            <Fragment key={y}>
              {f(`l_pa_use_${n}`, `Actual use row ${n}`, 6, y, 230, 26, {
                className: i === 0 ? 'f-center f-bold' : 'f-center'
              })}
              {i === 0 && <span className="building-label currency-sym" style={area(252, y, 16, 26)}>P</span>}
              {f(`l_pa_amv_${n}`, `Assessment adjusted market value row ${n}`, i === 0 ? 270 : 249, y, i === 0 ? 280 : 301, 26, {
                className: i === 0 ? 'f-right f-bold' : 'f-right',
                calcTrigger: `l_pa_${n}` as CalcTrigger
              })}
              {f(`l_pa_lvl_${n}`, `Assessment level row ${n}`, 562, y, i === 0 ? 140 : 171, 26, {
                className: i === 0 ? 'f-right f-bold' : 'f-right',
                calcTrigger: `l_pa_${n}` as CalcTrigger
              })}
              {i === 0 && <span className="building-label pct-sym" style={area(706, y, 22, 26)}>%</span>}
              {i === 0 && <span className="building-label currency-sym" style={area(749, y, 16, 26)}>P</span>}
              {f(`l_pa_av_${n}`, `Assessed value row ${n}`, i === 0 ? 766 : 746, y, i === 0 ? 226 : 246, 26, {
                className: i === 0 ? 'f-right f-bold' : 'f-right'
              })}
            </Fragment>
          );
        })}

        {/* Blank spacer row matching official Land FAAS */}
        {f('l_pa_note_row', 'Assessment note row', 8, 1002, 984, 23)}

        {/* Taxable / Exempt / Effectivity */}
        {l('l_lbl_taxable', 'TAXABLE', 12, 1030, 95, 24)}
        {check('l_taxable', 'Taxable', 112, 25)}
        {l('l_lbl_exempt', 'EXEMPT', 265, 1030, 78, 24)}
        {check('l_exempt', 'Exempt', 349, 24)}
        {row(
          'l_lbl_eff',
          'EFFECTIVITY of Assessment / Reassessment :',
          'l_effectivity',
          510,
          1030,
          820,
          992,
          24,
          { className: 'f-bold' },
          'building-small'
        )}

        {/* Signatories & Memoranda */}
        {l('l_sig_h1', 'APPRAISED / ASSESSED BY :', 18, 1061, 470, 24)}
        {l('l_sig_h2', 'RECOMMENDING APPROVAL :', 528, 1061, 460, 24)}
        {f('l_sig_lao_name', 'Appraised / assessed by', 34, 1098, 286, 25, { className: 'f-center f-bold' })}
        {f('l_sig_lao_date', 'Appraisal date', 350, 1098, 129, 25, { className: 'f-center' })}
        {f('l_sig_asst_name', 'Recommending approval', 534, 1098, 284, 25, { className: 'f-center f-bold' })}
        {f('l_sig_asst_date', 'Recommending approval date', 847, 1098, 125, 25, { className: 'f-center' })}
        {l('l_sig_lao_cap', 'L.A.O. Officer', 34, 1128, 286, 24, 'building-centered')}
        {l('l_sig_lao_dcap', 'Date', 350, 1128, 129, 24, 'building-centered')}
        {l('l_sig_asst_cap', 'Asst. City Assessor', 534, 1128, 284, 24, 'building-centered')}
        {l('l_sig_asst_dcap', 'Date', 847, 1128, 125, 24, 'building-centered')}

        {l('l_sig_h3', 'APPROVED BY :', 120, 1154, 145, 24)}
        {f('l_sig_city_name', 'City assessor', 271, 1181, 286, 25, { className: 'f-center f-bold' })}
        {f('l_sig_city_date', 'City assessor approval date', 586, 1181, 127, 25, { className: 'f-center' })}
        {l('l_sig_city_cap', 'City Assessor', 271, 1211, 286, 24, 'building-centered')}
        {l('l_sig_city_dcap', 'Date', 586, 1211, 127, 24, 'building-centered')}

        {l('l_lbl_memo', 'MEMORANDA :', 14, 1244, 148, 24, 'building-section', { fontSize: 11 })}
        {f('l_memoranda', 'Memoranda', 166, 1242, 826, 48, { multiline: true, style: { lineHeight: 1.55 } })}

        {/* RECORD OF SUPERSEDED ASSESSMENT */}
        {l('l_sec_sup', 'RECORD OF SUPERSEDED ASSESSMENT', 12, 1296, 976, 24, 'building-section')}
        {row('l_sup_td', 'TD / ARP NO.:', 'l_sup_td', 12, 1326, 120, 552, 27)}
        {row('l_sup_pin', 'PIN :', 'l_sup_pin', 568, 1326, 608, 992, 27)}
        {row('l_sup_owner', 'PREVIOUS OWNER :', 'l_sup_prev_owner', 12, 1361, 164, 552, 27)}
        {row('l_sup_av', 'PREV. ASSESSED VALUE :', 'l_sup_prev_av', 568, 1361, 756, 992, 27, right)}
        {row('l_sup_ar', 'AR PAGE NO.:', 'l_sup_ar_page', 12, 1396, 120, 552, 27)}
        {row('l_sup_rec', 'RECORDED BY:', 'l_sup_recorded_by', 568, 1396, 684, 816, 27)}
        {row('l_sup_dt', 'Date:', 'l_sup_date', 820, 1396, 860, 992, 27, small)}
      </div>
    </section>
  );
}
