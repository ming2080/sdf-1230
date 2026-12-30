import { DeviceInfo, PassageReadRecord, PassageTimeConfig } from '../types/deer';

/**
 * 将 HH:mm 或 HH:mm:ss 转换为从 00:00:00 起的秒数，用于精确时段过滤
 */
export function timeToSeconds(timeStr: string): number {
  const parts = timeStr.split(':').map((p) => Number(p) || 0);
  const h = parts[0] || 0;
  const m = parts[1] || 0;
  const s = parts[2] || 0;
  return h * 3600 + m * 60 + s;
}

/**
 * 判断设备是否为通道读卡器 / 通道识别器
 */
export function isPassageReaderDevice(dev: DeviceInfo): boolean {
  return (
    dev.category === '其他设备' &&
    (dev.id.startsWith('CHANNEL') || dev.type.includes('通道') || dev.name.includes('通道'))
  );
}

export interface PassageReaderDeviceStats {
  readerCode: string;
  morningRawCount: number;
  morningUniqueCount: number;
  morningUniqueTags: string[];
  eveningRawCount: number;
  eveningUniqueCount: number;
  eveningUniqueTags: string[];
}

export interface PassageDailyStats {
  morningRawCount: number;
  morningUniqueCount: number;
  morningUniqueTags: string[];
  morningLogs: PassageReadRecord[];
  eveningRawCount: number;
  eveningUniqueCount: number;
  eveningUniqueTags: string[];
  eveningLogs: PassageReadRecord[];
  notYetReturnedTags: string[];
  notYetReturnedCount: number;
  returnRate: number;
  enabledReaderCodes: string[];
  perReaderStats: PassageReaderDeviceStats[];
}

/**
 * 依据后台配置的上午/傍晚时间段，按每个已启用的通道读卡器分别去重统计外出/回栏数量后汇总
 */
export function computePassageStats(
  logs: PassageReadRecord[],
  config: PassageTimeConfig,
  devices?: DeviceInfo[]
): PassageDailyStats {
  const amStart = timeToSeconds(config.morningStart);
  const amEnd = timeToSeconds(config.morningEnd) + 59; // 包含结束分钟整分
  const pmStart = timeToSeconds(config.eveningStart);
  const pmEnd = timeToSeconds(config.eveningEnd) + 59;

  // 若传入设备列表，则仅统计「已启用 (enabled !== false)」的通道读卡器
  let enabledCodeSet: Set<string> | null = null;
  const readerBuckets = new Map<
    string,
    {
      readerCode: string;
      morningRawCount: number;
      morningSet: Set<string>;
      eveningRawCount: number;
      eveningSet: Set<string>;
    }
  >();

  if (devices) {
    const enabledReaders = devices.filter((d) => isPassageReaderDevice(d) && d.enabled !== false);
    enabledCodeSet = new Set<string>();
    for (const reader of enabledReaders) {
      const key = reader.code.trim().toUpperCase();
      if (!key) continue;
      enabledCodeSet.add(key);
      if (!readerBuckets.has(key)) {
        readerBuckets.set(key, {
          readerCode: reader.code.trim(),
          morningRawCount: 0,
          morningSet: new Set<string>(),
          eveningRawCount: 0,
          eveningSet: new Set<string>(),
        });
      }
    }
  }

  const morningLogs: PassageReadRecord[] = [];
  const eveningLogs: PassageReadRecord[] = [];
  const globalMorningTags = new Set<string>();
  const globalEveningTags = new Set<string>();

  for (const log of logs) {
    const readerKey = (log.readerCode || '').trim().toUpperCase();
    if (enabledCodeSet !== null && !enabledCodeSet.has(readerKey)) {
      continue;
    }

    let bucket = readerBuckets.get(readerKey);
    if (!bucket) {
      bucket = {
        readerCode: (log.readerCode || '').trim() || 'UNKNOWN',
        morningRawCount: 0,
        morningSet: new Set<string>(),
        eveningRawCount: 0,
        eveningSet: new Set<string>(),
      };
      readerBuckets.set(readerKey, bucket);
    }

    const sec = timeToSeconds(log.readTime);
    if (sec >= amStart && sec <= amEnd) {
      morningLogs.push(log);
      bucket.morningRawCount += 1;
      bucket.morningSet.add(log.earTagId);
      globalMorningTags.add(log.earTagId);
    }
    if (sec >= pmStart && sec <= pmEnd) {
      eveningLogs.push(log);
      bucket.eveningRawCount += 1;
      bucket.eveningSet.add(log.earTagId);
      globalEveningTags.add(log.earTagId);
    }
  }

  const perReaderStats: PassageReaderDeviceStats[] = Array.from(readerBuckets.values()).map(
    (b) => ({
      readerCode: b.readerCode,
      morningRawCount: b.morningRawCount,
      morningUniqueCount: b.morningSet.size,
      morningUniqueTags: Array.from(b.morningSet),
      eveningRawCount: b.eveningRawCount,
      eveningUniqueCount: b.eveningSet.size,
      eveningUniqueTags: Array.from(b.eveningSet),
    })
  );

  // 基于每个已启用通道读卡器的外出、回栏去重数量求和
  const morningUniqueCount = perReaderStats.reduce((sum, r) => sum + r.morningUniqueCount, 0);
  const eveningUniqueCount = perReaderStats.reduce((sum, r) => sum + r.eveningUniqueCount, 0);

  const morningUniqueTags = Array.from(globalMorningTags);
  const eveningUniqueTags = Array.from(globalEveningTags);
  const notYetReturnedTags = morningUniqueTags.filter((tag) => !globalEveningTags.has(tag));
  const notYetReturnedCount = Math.max(0, morningUniqueCount - eveningUniqueCount);
  const returnRate =
    morningUniqueCount > 0 ? Math.round((eveningUniqueCount / morningUniqueCount) * 100) : 0;

  return {
    morningRawCount: morningLogs.length,
    morningUniqueCount,
    morningUniqueTags,
    morningLogs,
    eveningRawCount: eveningLogs.length,
    eveningUniqueCount,
    eveningUniqueTags,
    eveningLogs,
    notYetReturnedTags,
    notYetReturnedCount,
    returnRate: Math.min(100, returnRate),
    enabledReaderCodes: perReaderStats.map((r) => r.readerCode),
    perReaderStats,
  };
}
