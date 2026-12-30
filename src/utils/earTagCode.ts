import { DeviceInfo } from '../types/deer';

export function normalizeEarTagCode(code?: string): string {
  return (code || '').trim().toUpperCase();
}

/**
 * 按规则辅助生成下一个定位耳标编码：E{YYYY}-{NNNN}
 * - E：代表耳标
 * - YYYY：入库年份（默认当前年份，如 2026）
 * - NNNN：本年度当前入库耳标序号（4位补零，如 0101 代表本年度第 101 个入库耳标）
 */
export function generateNextEarTagCode(
  existingTags: Array<string | Pick<DeviceInfo, 'code'>>,
  offset = 0,
  extraCodes?: Iterable<string>,
  year: number = new Date().getFullYear()
): string {
  const used = new Set<string>();
  let maxSeqForYear = 0;
  const yearPattern = new RegExp(`^E${year}-(\\d+)$`, 'i');

  const inspect = (raw?: string) => {
    const normalized = normalizeEarTagCode(raw);
    if (!normalized || normalized === '未绑定') return;
    used.add(normalized);
    const match = yearPattern.exec(normalized);
    if (match) {
      const seq = Number.parseInt(match[1], 10);
      if (Number.isFinite(seq) && seq > maxSeqForYear) {
        maxSeqForYear = seq;
      }
    }
  };

  existingTags.forEach((item) => {
    inspect(typeof item === 'string' ? item : item.code);
  });

  if (extraCodes) {
    for (const c of extraCodes) {
      inspect(c);
    }
  }

  let seq = maxSeqForYear + 1 + Math.max(0, offset);
  let candidate = `E${year}-${String(seq).padStart(4, '0')}`;
  while (used.has(candidate)) {
    seq += 1;
    candidate = `E${year}-${String(seq).padStart(4, '0')}`;
  }
  return candidate;
}
