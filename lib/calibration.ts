/*
  Calibration: the grader's numbers moved onto the manager's scale.

  From the answer key (calls the manager graded by hand) we know, call by call,
  what the grader read and what the manager gave. If the grader runs steadily
  low or high on a score -- a scale that always reads 5 lbs light -- a straight
  line (manager ~= a + b x grader) moves every new grade onto the manager's
  scale. With fewer than 6 calls it's a plain shift (b = 1). It's only used when
  it beats the raw grader on calls it didn't learn from (leave-one-out), and it's
  re-learned whenever the Insights page loads, so every new answer-key call
  sharpens it. The raw reading is kept; the line is stored on each grade, so a
  change to how the raw reading is counted still reaches old calls.
*/

export type CalLine = { a: number; b: number };
export type Cal = CalLine & { n: number; err_raw: number; err_cal: number };
export type DeptCalibration = { script?: Cal; app?: Cal; at: string };

const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
export const applyCal = (v: number, cal: CalLine | null | undefined) => (cal ? clamp(cal.a + cal.b * v) : v);

function line(p: [number, number][]): CalLine {
  const n = p.length;
  const mr = p.reduce((s, [r]) => s + r, 0) / n;
  const mm = p.reduce((s, [, m]) => s + m, 0) / n;
  let b = 1;
  if (n >= 6) {
    const sxx = p.reduce((s, [r]) => s + (r - mr) ** 2, 0);
    const sxy = p.reduce((s, [r, m]) => s + (r - mr) * (m - mm), 0);
    b = sxx > 0 ? Math.max(0.6, Math.min(1.4, sxy / sxx)) : 1;
  }
  const a = Math.max(-40, Math.min(40, mm - b * mr));
  return { a: Math.round(a * 10) / 10, b: Math.round(b * 100) / 100 };
}

/** pairs: [grader's raw score, manager's score]. Null when there's too little to go on or it doesn't help. */
export function fitCal(pairs: [number, number][]): Cal | null {
  if (pairs.length < 3) return null;
  let raw = 0;
  let cal = 0;
  for (let i = 0; i < pairs.length; i++) {
    const rest = pairs.filter((_, j) => j !== i);
    const [r, m] = pairs[i];
    raw += Math.abs(m - r);
    cal += Math.abs(m - applyCal(r, line(rest)));
  }
  const n = pairs.length;
  const err_raw = Math.round(raw / n);
  const err_cal = Math.round(cal / n);
  if (err_cal >= err_raw) return null;
  return { ...line(pairs), n, err_raw, err_cal };
}
