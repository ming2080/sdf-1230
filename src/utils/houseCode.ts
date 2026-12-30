import { HouseInfo } from '../types/deer';

export function normalizeHouseCode(code?: string): string {
  return (code || '').trim().toUpperCase();
}

/**
 * 鹿舍编号规则：H(鹿舍) + YYYY(年份) + NN(当前数量序号，两位起)
 * 例如：H202603 表示 2026 年第 3 个鹿舍
 */
export function generateNextHouseCode(
  existingHouses: Pick<HouseInfo, 'id'>[],
  targetDate: Date = new Date()
): string {
  const yyyy = String(targetDate.getFullYear());
  const prefix = `H${yyyy}`;
  const used = new Set<string>();
  let maxYearSeq = 0;

  existingHouses.forEach((h) => {
    const code = normalizeHouseCode(h.id);
    if (!code) return;
    used.add(code);
    if (code.startsWith(prefix)) {
      const seqPart = code.slice(prefix.length);
      if (/^\d+$/.test(seqPart)) {
        const n = Number(seqPart);
        if (Number.isFinite(n) && n > maxYearSeq) {
          maxYearSeq = n;
        }
      }
    }
  });

  let seq = maxYearSeq + 1;
  let candidate = `${prefix}${String(seq).padStart(2, '0')}`;
  while (used.has(candidate)) {
    seq += 1;
    candidate = `${prefix}${String(seq).padStart(2, '0')}`;
  }
  return candidate;
}

/**
 * 从鹿舍编号（如 H202605）中提取序号数字（如 5）
 */
export function extractHouseCodeSeq(code?: string): number | null {
  const clean = normalizeHouseCode(code);
  const yearRuleMatch = clean.match(/^H\d{4}(\d+)$/);
  if (yearRuleMatch) {
    return Number(yearRuleMatch[1]);
  }
  const fallbackMatch = clean.match(/(\d+)$/);
  return fallbackMatch ? Number(fallbackMatch[1]) : null;
}
