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

// Calibrated from two physical printed Land FAAS sheets (internal border:
// 18.15 cm x 25.9 cm = 181.5 mm x 259.0 mm) in an isotropic 1000 x 1427
// coordinate space (1 unit = 0.1815 mm). Fixed percentage coordinates prevent
// font metrics, tables, or sketches from shifting any field on preprinted paper.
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
  // Full-width horizontal grid lines (refined from closed-loop print #2 metrology)
  ...[
    31, 70, 108, 171, 230, 659, 683, 716.5, 750.5, 780, 807.5, 840.5, 874.5,
    902.5, 929.5, 962.5, 996.5, 1024, 1052.5, 1292, 1321, 1358, 1393.5
  ].map((y): GridLine => [0, y, WIDTH, y]),
  // Left-column horizontal grid lines (Property Location & Property Boundaries)
  ...[255, 324.5, 362, 402.5, 442, 473, 512.5, 552, 590.5, 630].map(
    (y): GridLine => [0, y, 426, y]
  ),
  // Vertical section dividers
  [503, 31, 503, 108],
  [766, 108, 766, 230],
  [426, 230, 426, 659],
  [82, 473, 82, 630],
  // Land Appraisal vertical columns
  ...[218, 374, 555.5, 739.5].map((x): GridLine => [x, 659, x, 750.5]),
  // Value Adjustment Factors vertical columns
  ...[244, 454.5, 555.5, 739.5].map((x): GridLine => [x, 780, x, 874.5]),
  // Property Assessment vertical columns
  ...[242.5, 556, 739.5].map((x): GridLine => [x, 902.5, x, 996.5]),
  // Taxable & Exempt checkbox borders
  ...[108, 135, 345.5, 371.5].map((x): GridLine => [x, 1024, x, 1052.5]),
  // Record of Superseded Assessment divider
  [558, 1321, 558, HEIGHT],
  // Signatory & Memoranda rules
  [32, 1122, 322, 1122],
  [348, 1122, 481, 1122],
  [532, 1122, 820, 1122],
  [845, 1122, 974, 1122],
  [269, 1197.5, 559, 1197.5],
  [584, 1197.5, 715, 1197.5],
  [165, 1259, 995, 1259]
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
  const f = (
    key: string,
    name: string,
    x: number,
    y: number,
    w: number,
    h = 26,
    options: FieldOptions = {}
  ) => (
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
    h = 25,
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
      {l(id, text, x, y, Math.max(20, fieldX - x - 4), h, labelClass)}
      {f(key, text, fieldX, y, end - fieldX, h, options)}
    </Fragment>
  );

  const right = { className: 'f-right' };
  const small = { style: { fontSize: 9.5 } };

  const check = (key: string, name: string, x: number, w: number) => (
    <div
      className="building-check tax-check"
      style={area(x, 1026, w, 24)}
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
        {l(
          'l_title',
          'REAL PROPERTY FIELD APPRAISAL & ASSESSMENT SHEET - LAND',
          8,
          2,
          984,
          27,
          'building-title'
        )}

        {/* TD / ARP No. & PIN */}
        {row('l_lbl_td', 'TD / ARP No.', 'l_td_arp_no', 12, 36, 106, 496, 29, { className: 'f-bold' })}
        {row('l_lbl_pin', 'PIN :', 'l_pin', 512, 36, 556, 992, 29, { className: 'f-bold' })}

        {/* OCT/TCT No. & Survey / Lot / Blk */}
        {row('l_lbl_oct', 'OCT/TCT No.', 'l_oct_tct', 12, 75, 108, 496, 28)}
        {row('l_lbl_survey', 'Survey No.', 'l_survey_no', 512, 75, 594, 726, 28, small)}
        {row('l_lbl_lot', 'Lot No.', 'l_lot_no', 730, 75, 790, 882, 28, small)}
        {row('l_lbl_blk', 'Blk. No.', 'l_blk_no', 886, 75, 949, 994, 28, small)}

        {/* Owner & TIN / Tel */}
        {row('l_lbl_owner', 'OWNER :', 'l_owner', 12, 112, 84, 758, 27, { className: 'f-bold' })}
        {row('l_lbl_addr', 'ADDRESS :', 'l_owner_address', 12, 141, 100, 758, 27)}
        {row('l_lbl_tin1', 'TIN:', 'l_owner_tin', 774, 112, 816, 992, 27, small)}
        {row('l_lbl_tel1', 'Tel. No.:', 'l_owner_tel', 774, 141, 844, 992, 27, small)}

        {/* Administrator & TIN / Tel */}
        {row('l_lbl_admin', 'ADMINISTRATOR', 'l_admin', 12, 175, 142, 758, 25)}
        {row('l_lbl_admin_addr', 'ADDRESS :', 'l_admin_address', 12, 202, 100, 758, 25)}
        {row('l_lbl_tin2', 'TIN:', 'l_admin_tin', 774, 175, 816, 992, 25, small)}
        {row('l_lbl_tel2', 'Tel. No.:', 'l_admin_tel', 774, 202, 844, 992, 25, small)}

        {/* Property Location (Left) */}
        {l('l_sec_loc', 'PROPERTY LOCATION', 12, 231, 408, 23, 'building-section')}
        {l('l_lbl_street', 'No./STREET :', 12, 258, 110, 22)}
        {f('l_loc_street', 'No. / Street', 12, 282, 406, 39, {
          multiline: true,
          style: { fontSize: 9.5 }
        })}
        {row('l_lbl_brgy', 'BARANGAY :', 'l_loc_barangay', 12, 329, 108, 418, 29, {
          className: 'f-bold'
        })}
        {row('l_lbl_city', 'CITY / MUN.:', 'l_loc_city', 12, 367, 148, 418, 30, {
          className: 'f-bold',
          preprinted: (doc.fields.l_loc_city || '').trim().toUpperCase() === 'PARAÑAQUE CITY'
        })}
        {row('l_lbl_prov', 'PROVINCE:', 'l_loc_province', 12, 407, 148, 418, 30, {
          className: 'f-bold',
          preprinted: (doc.fields.l_loc_province || '').trim().toUpperCase() === 'METRO MANILA'
        })}

        {/* Property Boundaries (Left) */}
        {l('l_sec_bound', 'PROPERTY BOUNDARIES', 12, 444, 408, 27, 'building-section')}
        {(
          [
            ['l_lbl_n', 'NORTH', 'l_bound_north', 478],
            ['l_lbl_e', 'EAST', 'l_bound_east', 517],
            ['l_lbl_s', 'SOUTH', 'l_bound_south', 556],
            ['l_lbl_w', 'WEST', 'l_bound_west', 595]
          ] as const
        ).map(([lId, lTxt, fKey, y]) => (
          <Fragment key={fKey}>
            {l(lId, lTxt, 12, y, 66, 30)}
            {f(fKey, lTxt, 88, y, 330, 30)}
          </Fragment>
        ))}

        {/* Land Sketch (Right) */}
        <div className="land-sketch" style={area(427, 231, 572, 427)}>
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
        {l('l_sec_appr', 'LAND APPRAISAL', 12, 632, 408, 25, 'building-section')}
        {l('l_th_class', 'CLASSIFICATION', 4, 660, 210, 22, 'building-centered')}
        {l('l_th_sub', 'SUB CLASS', 222, 660, 148, 22, 'building-centered')}
        {l('l_th_area', 'AREA (SQM.)', 378, 660, 174, 22, 'building-centered')}
        {l('l_th_uval', 'UNIT VALUE / SQM.', 559, 660, 176, 22, 'building-centered')}
        {l('l_th_bmv', 'BASE MARKET VALUE', 743, 660, 252, 22, 'building-centered')}

        {/* Land Appraisal Row 1 (cell 683..716.5) */}
        {f('l_la_class_1', 'Classification row 1', 6, 687, 206, 25, { className: 'f-center f-bold' })}
        {f('l_la_sub_1', 'Sub class row 1', 224, 687, 144, 25, { className: 'f-center' })}
        {f('l_la_area_1', 'Area row 1', 380, 687, 169, 25, {
          ...right,
          calcTrigger: 'l_la_1'
        })}
        <span className="building-label currency-sym" style={area(562, 687, 18, 25)}>
          P
        </span>
        {f('l_la_uval_1', 'Unit value row 1', 582, 687, 151, 25, {
          ...right,
          calcTrigger: 'l_la_1'
        })}
        <span className="building-label currency-sym" style={area(746, 687, 18, 25)}>
          P
        </span>
        {f('l_la_bmv_1', 'Base market value row 1', 766, 687, 226, 25, {
          className: 'f-right f-bold',
          calcTrigger: 'l_bmv_sync'
        })}

        {/* Land Appraisal Row 2 (cell 716.5..750.5) */}
        {f('l_la_class_2', 'Classification row 2', 6, 721, 206, 25, { className: 'f-center' })}
        {f('l_la_sub_2', 'Sub class row 2', 224, 721, 144, 25, { className: 'f-center' })}
        {f('l_la_area_2', 'Area row 2', 380, 721, 169, 25, {
          ...right,
          calcTrigger: 'l_la_2'
        })}
        {f('l_la_uval_2', 'Unit value row 2', 562, 721, 171, 25, {
          ...right,
          calcTrigger: 'l_la_2'
        })}
        {f('l_la_bmv_2', 'Base market value row 2', 746, 721, 246, 25, {
          className: 'f-right f-bold'
        })}

        {/* VALUE ADJUSTMENT FACTORS */}
        {l('l_sec_vaf', 'VALUE ADJUSTMENT FACTORS', 12, 753, 976, 25, 'building-section')}
        {l('l_th_vbmv', 'BASE MARKET VALUE', 4, 782, 236, 24, 'building-centered')}
        {l('l_th_vfac', 'ADJ. FACTORS', 248, 782, 202, 24, 'building-centered')}
        {l('l_th_vpct', '% ADJ.', 458, 782, 94, 24, 'building-centered')}
        {l('l_th_vadj', 'VALUE ADJUSTMENT', 559, 782, 176, 24, 'building-centered')}
        {l('l_th_vamv', 'ADJUSTED MARKET VALUE', 743, 782, 252, 24, 'building-centered')}

        {/* Value Adjustment Row 1 (cell 807.5..840.5) */}
        <span className="building-label currency-sym" style={area(10, 811, 18, 25)}>
          P
        </span>
        {f('l_va_bmv_1', 'Value adjustment base market value row 1', 28, 811, 210, 25, {
          ...right,
          calcTrigger: 'l_va_1'
        })}
        {f('l_va_factor_1', 'Adjustment factors row 1', 250, 811, 198, 25, {
          className: 'f-center'
        })}
        {f('l_va_pct_1', 'Percent adjustment row 1', 460, 811, 62, 25, {
          ...right,
          calcTrigger: 'l_va_1'
        })}
        <span className="building-label pct-sym" style={area(528, 811, 22, 25)}>
          %
        </span>
        <span className="building-label currency-sym" style={area(562, 811, 18, 25)}>
          P
        </span>
        {f('l_va_adj_1', 'Value adjustment row 1', 582, 811, 151, 25, right)}
        <span className="building-label currency-sym" style={area(746, 811, 18, 25)}>
          P
        </span>
        {f('l_va_amv_1', 'Adjusted market value row 1', 766, 811, 226, 25, {
          className: 'f-right f-bold',
          calcTrigger: 'l_amv_sync'
        })}

        {/* Value Adjustment Row 2 (cell 840.5..874.5) */}
        {f('l_va_bmv_2', 'Value adjustment base market value row 2', 6, 845, 232, 25, {
          ...right,
          calcTrigger: 'l_va_2'
        })}
        {f('l_va_factor_2', 'Adjustment factors row 2', 250, 845, 198, 25, {
          className: 'f-center'
        })}
        {f('l_va_pct_2', 'Percent adjustment row 2', 460, 845, 89, 25, {
          ...right,
          calcTrigger: 'l_va_2'
        })}
        {f('l_va_adj_2', 'Value adjustment row 2', 562, 845, 171, 25, right)}
        {f('l_va_amv_2', 'Adjusted market value row 2', 746, 845, 246, 25, {
          className: 'f-right f-bold'
        })}

        {/* PROPERTY ASSESSMENT */}
        {l('l_sec_assess', 'PROPERTY ASSESSMENT', 12, 876, 976, 25, 'building-section')}
        {l('l_th_use', 'ACTUAL USE', 4, 904, 234, 24, 'building-centered')}
        {l('l_th_amv', 'ADJUSTED MARKET VALUE', 246, 904, 306, 24, 'building-centered')}
        {l('l_th_lvl', 'ASSESSMENT LEVEL', 560, 904, 176, 24, 'building-centered')}
        {l('l_th_av', 'ASSESSED VALUE', 743, 904, 252, 24, 'building-centered')}

        {/* Property Assessment Row 1 (cell 929.5..962.5) */}
        {f('l_pa_use_1', 'Actual use row 1', 6, 933, 230, 25, { className: 'f-center f-bold' })}
        <span className="building-label currency-sym" style={area(250, 933, 18, 25)}>
          P
        </span>
        {f('l_pa_amv_1', 'Adjusted market value assessment row 1', 270, 933, 280, 25, {
          className: 'f-right f-bold',
          calcTrigger: 'l_pa_1'
        })}
        {f('l_pa_lvl_1', 'Assessment level row 1', 562, 933, 134, 25, {
          className: 'f-right f-bold',
          calcTrigger: 'l_pa_1'
        })}
        <span className="building-label pct-sym" style={area(702, 933, 24, 25)}>
          %
        </span>
        <span className="building-label currency-sym" style={area(746, 933, 18, 25)}>
          P
        </span>
        {f('l_pa_av_1', 'Assessed value row 1', 766, 933, 226, 25, {
          className: 'f-right f-bold'
        })}

        {/* Property Assessment Row 2 (cell 962.5..996.5) */}
        {f('l_pa_use_2', 'Actual use row 2', 6, 967, 230, 25, { className: 'f-center' })}
        {f('l_pa_amv_2', 'Adjusted market value assessment row 2', 249, 967, 301, 25, {
          ...right,
          calcTrigger: 'l_pa_2'
        })}
        {f('l_pa_lvl_2', 'Assessment level row 2', 562, 967, 171, 25, {
          ...right,
          calcTrigger: 'l_pa_2'
        })}
        {f('l_pa_av_2', 'Assessed value row 2', 746, 967, 246, 25, right)}

        {/* Blank spacer row matching official Land FAAS (cell 996.5..1024) */}
        {f('l_pa_note_row', 'Assessment note row', 8, 999, 984, 22)}

        {/* Taxable / Exempt / Effectivity (cell 1024..1052.5) */}
        {l('l_lbl_taxable', 'TAXABLE', 12, 1026, 92, 24)}
        {check('l_taxable', 'Taxable', 109, 25)}
        {l('l_lbl_exempt', 'EXEMPT', 265, 1026, 76, 24)}
        {check('l_exempt', 'Exempt', 346.5, 24)}
        {row(
          'l_lbl_eff',
          'EFFECTIVITY of Assessment / Reassessment :',
          'l_effectivity',
          506,
          1026,
          820,
          992,
          24,
          { className: 'f-bold' },
          'building-small'
        )}

        {/* Signatories & Memoranda */}
        {l('l_sig_h1', 'APPRAISED / ASSESSED BY :', 22, 1057, 460, 22)}
        {l('l_sig_h2', 'RECOMMENDING APPROVAL :', 526, 1057, 460, 22)}

        {f('l_sig_lao_name', 'Appraised / assessed by', 34, 1094, 286, 24, {
          className: 'f-center f-bold'
        })}
        {f('l_sig_lao_date', 'Appraisal date', 350, 1094, 129, 24, { className: 'f-center' })}
        {f('l_sig_asst_name', 'Recommending approval', 534, 1094, 284, 24, {
          className: 'f-center f-bold'
        })}
        {f('l_sig_asst_date', 'Recommending approval date', 847, 1094, 125, 24, {
          className: 'f-center'
        })}

        {l('l_sig_lao_cap', 'L.A.O. Officer', 34, 1125, 286, 22, 'building-centered')}
        {l('l_sig_lao_dcap', 'Date', 350, 1125, 129, 22, 'building-centered')}
        {l('l_sig_asst_cap', 'Asst. City Assessor', 534, 1125, 284, 22, 'building-centered')}
        {l('l_sig_asst_dcap', 'Date', 847, 1125, 125, 22, 'building-centered')}

        {l('l_sig_h3', 'APPROVED BY :', 120, 1152, 200, 22, 'building-small')}
        {f('l_sig_city_name', 'City Assessor', 271, 1170, 286, 24, {
          className: 'f-center f-bold'
        })}
        {f('l_sig_city_date', 'City Assessor date', 586, 1170, 127, 24, { className: 'f-center' })}
        {l('l_sig_city_cap', 'City Assessor', 271, 1201, 286, 22, 'building-centered')}
        {l('l_sig_city_dcap', 'Date', 586, 1201, 127, 22, 'building-centered')}

        {l('l_lbl_memo', 'MEMORANDA :', 16, 1236, 146, 24, 'building-section', { fontSize: 11 })}
        {f('l_memoranda', 'Memoranda', 166, 1234, 826, 46, {
          multiline: true,
          style: { lineHeight: 1.4 }
        })}

        {/* RECORD OF SUPERSEDED ASSESSMENT */}
        {l('l_sec_sup', 'RECORD OF SUPERSEDED ASSESSMENT', 12, 1294, 976, 25, 'building-section')}
        {row('l_sup_td', 'TD / ARP NO.:', 'l_sup_td', 12, 1326, 120, 552, 27)}
        {row('l_sup_pin', 'PIN :', 'l_sup_pin', 566, 1326, 608, 992, 27)}
        {row('l_sup_owner', 'PREVIOUS OWNER :', 'l_sup_prev_owner', 12, 1362, 164, 552, 27)}
        {row('l_sup_av', 'PREV. ASSESSED VALUE :', 'l_sup_prev_av', 566, 1362, 756, 992, 27, right)}
        {row('l_sup_ar', 'AR PAGE NO.:', 'l_sup_ar_page', 12, 1396, 120, 552, 27)}
        {row('l_sup_rec', 'RECORDED BY:', 'l_sup_recorded_by', 566, 1396, 684, 816, 27)}
        {row('l_sup_dt', 'Date:', 'l_sup_date', 822, 1396, 860, 992, 27, small)}
      </div>
    </section>
  );
}
