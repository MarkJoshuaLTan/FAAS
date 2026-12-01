export function parseNum(val: string | undefined): number {
  if (!val) return NaN;
  const cleaned = val.replace(/[₱P,\s%]/g, '').trim();
  if (!cleaned) return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

export function formatMoney(n: number): string {
  if (!Number.isFinite(n)) return '';
  return n.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export function formatArea(n: number): string {
  if (!Number.isFinite(n)) return '';
  return Number.isInteger(n)
    ? n.toLocaleString('en-PH')
    : n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export type CalcTrigger =
  | 'b_floor'
  | 'b_appraisal'
  | 'b_appraisal_sub'
  | 'b_appraisal_dep'
  | 'b_mv_sync'
  | 'b_pa_1'
  | 'b_pa_2'
  | 'l_la_1'
  | 'l_la_2'
  | 'l_bmv_sync'
  | 'l_va_1'
  | 'l_va_2'
  | 'l_amv_sync'
  | 'l_pa_1'
  | 'l_pa_2';

/**
 * Pure function that computes dependent FAAS fields when a trigger field changes.
 * Returns a new fields object with updated values.
 */
export function applyAutoCalculations(
  fields: Record<string, string>,
  trigger: CalcTrigger
): Record<string, string> {
  const next = { ...fields };

  const run = (t: CalcTrigger) => {
    // --- BUILDING FORM ---
    if (t === 'b_floor') {
      const flrs = ['b_area_1st', 'b_area_2nd', 'b_area_3rd', 'b_area_4th']
        .map((f) => parseNum(next[f]))
        .filter((n) => Number.isFinite(n));
      if (flrs.length > 0) {
        next.b_total_floor_area = formatArea(flrs.reduce((a, b) => a + b, 0));
        run('b_appraisal');
      }
    }

    if (t === 'b_appraisal') {
      const area = parseNum(next.b_total_floor_area);
      const ucc = parseNum(next.b_unit_cons_cost);
      if (Number.isFinite(area) && Number.isFinite(ucc)) {
        next.b_subtotal_base = formatMoney(area * ucc);
        run('b_appraisal_sub');
      }
    }

    if (t === 'b_appraisal_sub') {
      const subBase = parseNum(next.b_subtotal_base);
      const subAdd = parseNum(next.b_subtotal_add);
      if (Number.isFinite(subBase) || Number.isFinite(subAdd)) {
        const total = (Number.isFinite(subBase) ? subBase : 0) + (Number.isFinite(subAdd) ? subAdd : 0);
        next.b_total_cons_cost = formatMoney(total);
        run('b_appraisal_dep');
      }
    }

    if (t === 'b_appraisal_dep') {
      const totalCons = parseNum(next.b_total_cons_cost);
      const depPct = parseNum(next.b_total_dep_pct);
      if (Number.isFinite(totalCons)) {
        const pct = Number.isFinite(depPct) ? depPct : 0;
        const depCost = totalCons * (pct / 100);
        const mv = totalCons - depCost;
        if (Number.isFinite(depPct)) {
          next.b_dep_cost = formatMoney(depCost);
        }
        next.b_market_value = formatMoney(mv);
        run('b_mv_sync');
      }
    }

    if (t === 'b_mv_sync') {
      if (next.b_market_value) {
        next.b_pa_mv_1 = next.b_market_value;
        run('b_pa_1');
      }
    }

    if (t === 'b_pa_1') {
      const mv = parseNum(next.b_pa_mv_1);
      const lvl = parseNum(next.b_pa_lvl_1);
      if (Number.isFinite(mv) && Number.isFinite(lvl)) {
        next.b_pa_av_1 = formatMoney(mv * (lvl / 100));
      }
    }

    if (t === 'b_pa_2') {
      const mv = parseNum(next.b_pa_mv_2);
      const lvl = parseNum(next.b_pa_lvl_2);
      if (Number.isFinite(mv) && Number.isFinite(lvl)) {
        next.b_pa_av_2 = formatMoney(mv * (lvl / 100));
      }
    }

    // --- LAND FORM ---
    if (t === 'l_la_1') {
      const area = parseNum(next.l_la_area_1);
      const uval = parseNum(next.l_la_uval_1);
      if (Number.isFinite(area) && Number.isFinite(uval)) {
        next.l_la_bmv_1 = formatMoney(area * uval);
        run('l_bmv_sync');
      }
    }

    if (t === 'l_la_2') {
      const area = parseNum(next.l_la_area_2);
      const uval = parseNum(next.l_la_uval_2);
      if (Number.isFinite(area) && Number.isFinite(uval)) {
        next.l_la_bmv_2 = formatMoney(area * uval);
      }
    }

    if (t === 'l_bmv_sync') {
      if (next.l_la_bmv_1) {
        next.l_va_bmv_1 = next.l_la_bmv_1;
        run('l_va_1');
      }
    }

    if (t === 'l_va_1') {
      const bmv = parseNum(next.l_va_bmv_1);
      const pct = parseNum(next.l_va_pct_1);
      if (Number.isFinite(bmv)) {
        const adjPct = Number.isFinite(pct) ? pct : 0;
        const adjVal = bmv * (adjPct / 100);
        const amv = bmv + adjVal;
        if (Number.isFinite(pct)) {
          next.l_va_adj_1 = formatMoney(adjVal);
        }
        next.l_va_amv_1 = formatMoney(amv);
        run('l_amv_sync');
      }
    }

    if (t === 'l_va_2') {
      const bmv = parseNum(next.l_va_bmv_2);
      const pct = parseNum(next.l_va_pct_2);
      if (Number.isFinite(bmv) && Number.isFinite(pct)) {
        const adjVal = bmv * (pct / 100);
        next.l_va_adj_2 = formatMoney(adjVal);
        next.l_va_amv_2 = formatMoney(bmv + adjVal);
      }
    }

    if (t === 'l_amv_sync') {
      if (next.l_va_amv_1) {
        next.l_pa_amv_1 = next.l_va_amv_1;
        run('l_pa_1');
      }
    }

    if (t === 'l_pa_1') {
      const amv = parseNum(next.l_pa_amv_1);
      const lvl = parseNum(next.l_pa_lvl_1);
      if (Number.isFinite(amv) && Number.isFinite(lvl)) {
        next.l_pa_av_1 = formatMoney(amv * (lvl / 100));
      }
    }

    if (t === 'l_pa_2') {
      const amv = parseNum(next.l_pa_amv_2);
      const lvl = parseNum(next.l_pa_lvl_2);
      if (Number.isFinite(amv) && Number.isFinite(lvl)) {
        next.l_pa_av_2 = formatMoney(amv * (lvl / 100));
      }
    }
  };

  run(trigger);
  return next;
}
