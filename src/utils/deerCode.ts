import { DeerRecord } from '../types/deer';

export function normalizeDeerCode(code?: string): string {
  return (code || '').trim().toUpperCase();
}

/**
 * 鹿只编号规则：LC(鹿场) + YYYY(年份) + MMDD(日期) + NN(本日序号，两位起)
 * 例如：LC2026122802 表示 2026年12月28日记录的第 2 只鹿
 */
export function formatDeerCodeDatePrefix(date: Date = new Date()): string {
  const yyyy = String(date.getFullYear());
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `LC${yyyy}${mm}${dd}`;
}

export function generateNextDeerCode(
  existingDeers: Pick<DeerRecord, 'deerCode'>[],
  offset = 0,
  extraCodes?: Iterable<string>,
  targetDate: Date = new Date()
): string {
  const prefix = formatDeerCodeDatePrefix(targetDate);
  const used = new Set<string>();
  let maxDailySeq = 0;

  const inspect = (raw?: string) => {
    const code = normalizeDeerCode(raw);
    if (!code) return;
    used.add(code);
    if (code.startsWith(prefix)) {
      const seqPart = code.slice(prefix.length);
      if (/^\d+$/.test(seqPart)) {
        const n = Number(seqPart);
        if (Number.isFinite(n) && n > maxDailySeq) {
          maxDailySeq = n;
        }
      }
    }
  };

  existingDeers.forEach((d) => inspect(d.deerCode));
  if (extraCodes) {
    for (const c of extraCodes) inspect(c);
  }

  let seq = maxDailySeq + 1 + Math.max(0, offset);
  let candidate = `${prefix}${String(seq).padStart(2, '0')}`;
  while (used.has(candidate)) {
    seq += 1;
    candidate = `${prefix}${String(seq).padStart(2, '0')}`;
  }
  return candidate;
}
