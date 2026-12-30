import React, { useMemo, useState } from 'react';
import {
  DeerRecord,
  DeviceInfo,
  HouseInfo,
  PdaModificationRecord,
  SensorDataRecord,
} from '../../types/deer';
import {
  Search,
  Plus,
  X,
  Check,
  Link2,
  Unlink,
  Download,
  Activity,
  Layers,
  RotateCcw,
  AlertTriangle,
  Trash2,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  Files,
  Sparkles,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { generateNextEarTagCode } from '../../utils/earTagCode';

interface EarTagManagerProps {
  devices: DeviceInfo[];
  deers: DeerRecord[];
  houses: HouseInfo[];
  tagSensorData: SensorDataRecord[];
  pdaModifications?: PdaModificationRecord[];
  onSaveDevice: (device: DeviceInfo, isNew: boolean) => void;
  onBatchSaveDevices?: (newDevices: DeviceInfo[], mode?: 'overwrite' | 'skip') => void;
  onDeleteDevice: (deviceId: string) => void;
  onBindEarTag: (deerId: string, earTagId: string) => void;
  onRecycleEarTag: (deerId: string) => void;
  onSelectDeer: (deer: DeerRecord) => void;
}

type KpiFilterKey = 'all' | 'used' | 'unused' | 'online';

interface TagFormState {
  id: string;
  code: string;
  bindDeerId: string;
}

export const EarTagManager: React.FC<EarTagManagerProps> = ({
  devices,
  deers,
  tagSensorData,
  pdaModifications = [],
  onSaveDevice,
  onBatchSaveDevices,
  onDeleteDevice,
  onBindEarTag,
  onRecycleEarTag,
  onSelectDeer,
}) => {
  const [viewMode, setViewMode] = useState<'devices' | 'data' | 'pda'>('devices');

  // 顶部 KPI 快捷筛选 + 三项筛选栏
  const [kpiFilter, setKpiFilter] = useState<KpiFilterKey>('all');
  const [codeQuery, setCodeQuery] = useState('');
  const [deerQuery, setDeerQuery] = useState('');
  // 监测数据独立筛选条件
  const [dataTagSearch, setDataTagSearch] = useState('');
  const [dataHouseSearch, setDataHouseSearch] = useState('');
  const [dataStationSearch, setDataStationSearch] = useState('');
  // PDA 改档台账独立筛选条件
  const [pdaModifyCodeSearch, setPdaModifyCodeSearch] = useState('');
  const [pdaTagSearch, setPdaTagSearch] = useState('');
  const [pdaOperatorSearch, setPdaOperatorSearch] = useState('');

  // 勾选与提示
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  // CRUD 弹窗状态
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<DeviceInfo | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formState, setFormState] = useState<TagFormState>({
    id: '',
    code: '',
    bindDeerId: '',
  });

  // 查看详情弹窗
  const [viewingDeviceId, setViewingDeviceId] = useState<string | null>(null);

  // 绑定 / 解绑 / 删除确认弹窗
  const [bindingDevice, setBindingDevice] = useState<DeviceInfo | null>(null);
  const [bindDeerFilter, setBindDeerFilter] = useState({
    name: '',
    houseName: '',
    earTagId: '',
  });
  const [selectedBindDeerId, setSelectedBindDeerId] = useState<string>('');
  const [unbindingTarget, setUnbindingTarget] = useState<{
    device: DeviceInfo;
    deer: DeerRecord;
  } | null>(null);
  const [deletingDevice, setDeletingDevice] = useState<DeviceInfo | null>(null);

  // 批量导入弹窗状态
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importError, setImportError] = useState('');
  const [importConflictMode, setImportConflictMode] = useState<'overwrite' | 'skip'>('overwrite');
  const [importDragging, setImportDragging] = useState(false);
  const [importRawRows, setImportRawRows] = useState<
    Array<{
      rowNum: number;
      code: string;
      deerCode: string;
    }>
  >([]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2800);
  };

  const earTagDevices = useMemo(
    () => devices.filter((d) => d.category === '耳标设备'),
    [devices]
  );

  // 通过 extraData.boundDeerId 或耳标编码关联鹿只档案
  const getBoundDeer = (dev: DeviceInfo): DeerRecord | undefined => {
    if (dev.extraData?.boundDeerId) {
      const byId = deers.find((d) => d.id === dev.extraData?.boundDeerId);
      if (byId && byId.earTagId === dev.code) return byId;
    }
    return deers.find((d) => d.earTagId === dev.code);
  };

  // 4 项核心统计指标
  const stats = useMemo(() => {
    let used = 0;
    let unused = 0;
    let online = 0;
    earTagDevices.forEach((dev) => {
      const isBound = Boolean(getBoundDeer(dev));
      if (isBound) used += 1;
      else unused += 1;
      if (dev.status === 'online') online += 1;
    });
    return {
      total: earTagDevices.length,
      used,
      unused,
      online,
    };
  }, [earTagDevices, deers]);

  // 列表筛选
  const filteredTags = useMemo(() => {
    const cq = codeQuery.trim().toLowerCase();
    const dq = deerQuery.trim().toLowerCase();

    return earTagDevices.filter((dev) => {
      const boundDeer = getBoundDeer(dev);
      const isBound = Boolean(boundDeer);

      // KPI 卡片筛选
      if (kpiFilter === 'used' && !isBound) return false;
      if (kpiFilter === 'unused' && isBound) return false;
      if (kpiFilter === 'online' && dev.status !== 'online') return false;

      // 耳标编号筛选
      if (cq && !dev.code.toLowerCase().includes(cq)) return false;

      // 鹿只名称筛选
      if (dq && (!boundDeer || !boundDeer.name.toLowerCase().includes(dq))) return false;

      return true;
    });
  }, [earTagDevices, deers, kpiFilter, codeQuery, deerQuery]);

  const viewingDevice = useMemo(
    () => (viewingDeviceId ? earTagDevices.find((d) => d.id === viewingDeviceId) || null : null),
    [viewingDeviceId, earTagDevices]
  );

  // 绑定弹窗可选鹿只列表（仅包含在栏鹿只，优先展示未绑定耳标的鹿只）
  const candidateDeers = useMemo(() => {
    const nameQ = bindDeerFilter.name.trim().toLowerCase();
    const houseQ = bindDeerFilter.houseName.trim().toLowerCase();
    const tagQ = bindDeerFilter.earTagId.trim().toLowerCase();
    const list = deers.filter((d) => {
      if (d.archiveStatus === '已售出') return false;
      if (nameQ && !d.name.toLowerCase().includes(nameQ)) return false;
      if (houseQ && !d.houseName.toLowerCase().includes(houseQ)) return false;
      if (tagQ && !d.earTagId.toLowerCase().includes(tagQ)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const aUnbound = !a.earTagId || a.earTagId === '未绑定' ? 0 : 1;
      const bUnbound = !b.earTagId || b.earTagId === '未绑定' ? 0 : 1;
      return aUnbound - bUnbound;
    });
  }, [deers, bindDeerFilter]);

  const filteredTagSensorData = useMemo(() => {
    const tagQ = dataTagSearch.trim().toLowerCase();
    const houseQ = dataHouseSearch.trim().toLowerCase();
    const stationQ = dataStationSearch.trim().toLowerCase();
    return tagSensorData.filter((row) => {
      if (tagQ && !row.deviceCode.toLowerCase().includes(tagQ)) return false;
      if (houseQ && !row.houseName.toLowerCase().includes(houseQ)) return false;
      if (stationQ && !(row.earTagLocation || '').toLowerCase().includes(stationQ)) return false;
      return true;
    });
  }, [tagSensorData, dataTagSearch, dataHouseSearch, dataStationSearch]);

  const filteredPdaLogs = useMemo(() => {
    const pdaOnly = pdaModifications.filter((rec) => rec.source !== 'system');
    const codeQ = pdaModifyCodeSearch.trim().toLowerCase();
    const tagQ = pdaTagSearch.trim().toLowerCase();
    const opQ = pdaOperatorSearch.trim().toLowerCase();
    if (!codeQ && !tagQ && !opQ) return pdaOnly;
    return pdaOnly.filter(
      (rec) =>
        (!codeQ || rec.modifyCode.toLowerCase().includes(codeQ)) &&
        (!tagQ || rec.earTagId.toLowerCase().includes(tagQ)) &&
        (!opQ || rec.operator.toLowerCase().includes(opQ))
    );
  }, [pdaModifications, pdaModifyCodeSearch, pdaTagSearch, pdaOperatorSearch]);

  const handleResetFilters = () => {
    setKpiFilter('all');
    setCodeQuery('');
    setDeerQuery('');
  };

  // 全选 / 单选
  const allFilteredSelected =
    filteredTags.length > 0 && filteredTags.every((d) => selectedIds.includes(d.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredTags.map((d) => d.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // 辅助生成下一个耳标编码（E{年份}-{4位本年度入库序号}）
  const getNextAutoEarTagCode = (excludeDeviceId?: string, offset = 0, extra: string[] = []) => {
    const existingList = excludeDeviceId
      ? earTagDevices.filter((d) => d.id !== excludeDeviceId)
      : earTagDevices;
    const deerTagCodes = deers
      .map((d) => d.earTagId)
      .filter((code) => Boolean(code && code !== '未绑定'));
    return generateNextEarTagCode(existingList, offset, [...deerTagCodes, ...extra]);
  };

  // 打开新增弹窗
  const openCreateModal = () => {
    setEditingDevice(null);
    setFormError(null);
    setFormState({
      id: `TAG-DEV-${Date.now()}`,
      code: getNextAutoEarTagCode(),
      bindDeerId: '',
    });
    setFormModalOpen(true);
  };

  // 打开编辑弹窗
  const openEditModal = (dev: DeviceInfo) => {
    const boundDeer = getBoundDeer(dev);
    setEditingDevice(dev);
    setFormError(null);
    setFormState({
      id: dev.id,
      code: dev.code,
      bindDeerId: boundDeer?.id || '',
    });
    setFormModalOpen(true);
  };

  // 提交新增 / 编辑（状态由设备上报自动维护，不提供手动修改）
  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = formState.code.trim();
    if (!cleanCode) {
      setFormError('请输入耳标编号');
      return;
    }

    const duplicate = earTagDevices.some(
      (d) => d.code.toLowerCase() === cleanCode.toLowerCase() && d.id !== editingDevice?.id
    );
    if (duplicate) {
      setFormError(`耳标编号「${cleanCode}」已存在，请使用唯一编码`);
      return;
    }

    const nowText = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
    const prevBoundDeer = editingDevice ? getBoundDeer(editingDevice) : undefined;
    const nextBindDeer = formState.bindDeerId
      ? deers.find((d) => d.id === formState.bindDeerId)
      : undefined;

    const payload: DeviceInfo = {
      ...(editingDevice || {
        category: '耳标设备' as const,
        baseName: '南平庭春鹿业',
        houseName: '',
        type: '皮下测温RFID耳标 (±0.1℃)',
        model: 'E501-R1',
        status: 'offline' as const,
        battery: 100,
        firmwareVersion: 'v1.2-BLE',
      }),
      id: editingDevice ? editingDevice.id : formState.id,
      code: cleanCode,
      name: editingDevice?.name || `定位耳标(${cleanCode.slice(-4)})`,
      category: '耳标设备',
      houseName: nextBindDeer ? nextBindDeer.houseName : '',
      status: editingDevice
        ? editingDevice.status === 'online'
          ? 'online'
          : 'offline'
        : nextBindDeer
        ? 'online'
        : 'offline',
      battery: editingDevice ? editingDevice.battery ?? 100 : 100,
      lastActive: editingDevice || nextBindDeer ? nowText : '',
      extraData: {
        ...(editingDevice?.extraData || {}),
        boundDeerId: nextBindDeer ? nextBindDeer.id : undefined,
      },
    };

    onSaveDevice(payload, !editingDevice);

    // 同步鹿只绑定关系变更
    if (prevBoundDeer && (!nextBindDeer || prevBoundDeer.id !== nextBindDeer.id)) {
      onRecycleEarTag(prevBoundDeer.id);
    }
    if (nextBindDeer && (!prevBoundDeer || prevBoundDeer.id !== nextBindDeer.id || editingDevice?.code !== cleanCode)) {
      onBindEarTag(nextBindDeer.id, cleanCode);
    }

    setFormModalOpen(false);
    setFormError(null);
    showNotice(editingDevice ? `已更新耳标「${cleanCode}」信息` : `已新增定位耳标「${cleanCode}」`);
  };

  // 打开绑定弹窗
  const openBindModal = (dev: DeviceInfo) => {
    setBindingDevice(dev);
    setBindDeerFilter({ name: '', houseName: '', earTagId: '' });
    const activeDeers = deers.filter((d) => d.archiveStatus !== '已售出');
    const firstUnbound = activeDeers.find((d) => !d.earTagId || d.earTagId === '未绑定');
    setSelectedBindDeerId(firstUnbound?.id || activeDeers[0]?.id || '');
  };

  // 确认绑定
  const handleConfirmBind = () => {
    if (!bindingDevice || !selectedBindDeerId) return;
    const targetDeer = deers.find((d) => d.id === selectedBindDeerId);
    onBindEarTag(selectedBindDeerId, bindingDevice.code);
    setBindingDevice(null);
    showNotice(
      `已将耳标「${bindingDevice.code}」成功绑定至鹿只「${targetDeer?.name || selectedBindDeerId}」`
    );
  };

  // 确认解绑
  const handleConfirmUnbind = () => {
    if (!unbindingTarget) return;
    onRecycleEarTag(unbindingTarget.deer.id);
    showNotice(
      `已将耳标「${unbindingTarget.device.code}」与鹿只「${unbindingTarget.deer.name}」解除绑定，耳标已释放为空闲状态`
    );
    setUnbindingTarget(null);
  };

  // 确认删除单个
  const handleConfirmDelete = () => {
    if (!deletingDevice) return;
    const boundDeer = getBoundDeer(deletingDevice);
    if (boundDeer) {
      onRecycleEarTag(boundDeer.id);
    }
    onDeleteDevice(deletingDevice.id);
    setSelectedIds((prev) => prev.filter((id) => id !== deletingDevice.id));
    if (viewingDeviceId === deletingDevice.id) setViewingDeviceId(null);
    showNotice(`已删除定位耳标「${deletingDevice.code}」`);
    setDeletingDevice(null);
  };

  // 批量删除
  const handleBatchDelete = () => {
    if (selectedIds.length === 0) return;
    selectedIds.forEach((id) => {
      const dev = earTagDevices.find((d) => d.id === id);
      if (dev) {
        const boundDeer = getBoundDeer(dev);
        if (boundDeer) onRecycleEarTag(boundDeer.id);
        onDeleteDevice(dev.id);
      }
    });
    const count = selectedIds.length;
    setSelectedIds([]);
    showNotice(`已批量删除 ${count} 枚定位耳标`);
  };

  const importRows = useMemo(() => {
    const existingCodes = new Set(earTagDevices.map((d) => d.code.trim().toLowerCase()));
    const deerByCodeMap = new Map<string, DeerRecord>();
    deers.forEach((d) => {
      if (d.deerCode?.trim()) {
        deerByCodeMap.set(d.deerCode.trim().toUpperCase(), d);
      }
    });

    const firstIndexByCode = new Map<string, number>();
    const lastIndexByCode = new Map<string, number>();
    importRawRows.forEach((row, idx) => {
      const lower = row.code.trim().toLowerCase();
      if (!lower) return;
      if (!firstIndexByCode.has(lower)) firstIndexByCode.set(lower, idx);
      lastIndexByCode.set(lower, idx);
    });

    // 第一轮：先判断耳标编号冲突与鹿只档案存在性校验（不允许在此新增鹿只）
    const preliminary = importRawRows.map((row, idx) => {
      const cleanCode = row.code.trim();
      const lower = cleanCode.toLowerCase();
      const cleanDeerCode = row.deerCode.trim();
      const deerCodeUpper = cleanDeerCode.toUpperCase();

      if (!lower) {
        return {
          ...row,
          code: cleanCode,
          deerCode: cleanDeerCode,
          matchedDeer: undefined as DeerRecord | undefined,
          action: 'error' as const,
          reason: '未填写耳标编号',
        };
      }

      const isDupInFile = firstIndexByCode.get(lower) !== lastIndexByCode.get(lower);
      const existsInDb = existingCodes.has(lower);

      if (importConflictMode === 'overwrite' && isDupInFile && idx !== lastIndexByCode.get(lower)) {
        return {
          ...row,
          code: cleanCode,
          deerCode: cleanDeerCode,
          matchedDeer: deerCodeUpper ? deerByCodeMap.get(deerCodeUpper) : undefined,
          action: 'superseded' as const,
          reason: `文件内重复，将以最后一条（第 #${importRawRows[lastIndexByCode.get(lower)!].rowNum} 行）为准`,
        };
      }

      if (importConflictMode === 'skip') {
        if (existsInDb) {
          return {
            ...row,
            code: cleanCode,
            deerCode: cleanDeerCode,
            matchedDeer: deerCodeUpper ? deerByCodeMap.get(deerCodeUpper) : undefined,
            action: 'skip' as const,
            reason: '台账已存在，跳过忽略不更新',
          };
        }
        if (isDupInFile && idx !== firstIndexByCode.get(lower)) {
          return {
            ...row,
            code: cleanCode,
            deerCode: cleanDeerCode,
            matchedDeer: deerCodeUpper ? deerByCodeMap.get(deerCodeUpper) : undefined,
            action: 'skip' as const,
            reason: '文件内重复，跳过忽略不更新',
          };
        }
      }

      // 校验填写的鹿只编号：必须在鹿只档案中已存在且未售出，严禁此处新增鹿只
      let matchedDeer: DeerRecord | undefined;
      if (cleanDeerCode) {
        matchedDeer = deerByCodeMap.get(deerCodeUpper);
        if (!matchedDeer) {
          return {
            ...row,
            code: cleanCode,
            deerCode: cleanDeerCode,
            matchedDeer: undefined,
            action: 'error' as const,
            reason: `鹿只档案中不存在编号「${cleanDeerCode}」，仅允许关联已有鹿只，不可在此新增鹿只`,
          };
        }
        if (matchedDeer.archiveStatus === '已售出') {
          return {
            ...row,
            code: cleanCode,
            deerCode: cleanDeerCode,
            matchedDeer,
            action: 'error' as const,
            reason: `鹿只「${matchedDeer.name}」(${matchedDeer.deerCode}) 已售出，无法绑定耳标`,
          };
        }
      }

      const bindHint = matchedDeer
        ? matchedDeer.earTagId &&
          matchedDeer.earTagId !== '未绑定' &&
          matchedDeer.earTagId.toLowerCase() !== lower
          ? `，并绑定至「${matchedDeer.name}」（原耳标 ${matchedDeer.earTagId} 将自动解绑）`
          : `，并绑定至已有鹿只「${matchedDeer.name}」(${matchedDeer.houseName})`
        : '';

      if (importConflictMode === 'overwrite' && existsInDb) {
        return {
          ...row,
          code: cleanCode,
          deerCode: cleanDeerCode,
          matchedDeer,
          action: 'overwrite' as const,
          reason:
            (isDupInFile
              ? '文件内重复取最后一条，覆盖更新台账记录'
              : '台账已存在，将覆盖更新属性信息') + bindHint,
        };
      }

      return {
        ...row,
        code: cleanCode,
        deerCode: cleanDeerCode,
        matchedDeer,
        action: 'add' as const,
        reason:
          (isDupInFile ? '文件内重复取最后一条，作为新增入库' : '校验通过，新增入库') +
          (bindHint || '（未填鹿只编号，入库为空闲耳标）'),
      };
    });

    // 第二轮：防呆校验——同一鹿只编号不可在文件内被多枚不同耳标重复绑定
    const deerIdCount = new Map<string, number>();
    preliminary.forEach((r) => {
      if ((r.action === 'add' || r.action === 'overwrite') && r.matchedDeer) {
        deerIdCount.set(r.matchedDeer.id, (deerIdCount.get(r.matchedDeer.id) || 0) + 1);
      }
    });

    return preliminary.map((r) => {
      if (
        (r.action === 'add' || r.action === 'overwrite') &&
        r.matchedDeer &&
        (deerIdCount.get(r.matchedDeer.id) || 0) > 1
      ) {
        return {
          ...r,
          action: 'error' as const,
          reason: `文件内鹿只编号「${r.matchedDeer.deerCode}」重复绑定了多枚耳标，每头鹿仅允许绑定 1 枚耳标`,
        };
      }
      return r;
    });
  }, [importRawRows, earTagDevices, deers, importConflictMode]);

  const importStats = useMemo(() => {
    let add = 0;
    let overwrite = 0;
    let skip = 0;
    let superseded = 0;
    let error = 0;
    let bindCount = 0;
    importRows.forEach((r) => {
      if (r.action === 'add') {
        add += 1;
        if (r.matchedDeer) bindCount += 1;
      } else if (r.action === 'overwrite') {
        overwrite += 1;
        if (r.matchedDeer) bindCount += 1;
      } else if (r.action === 'skip') {
        skip += 1;
      } else if (r.action === 'superseded') {
        superseded += 1;
      } else {
        error += 1;
      }
    });
    return {
      total: importRows.length,
      add,
      overwrite,
      skip,
      superseded,
      error,
      bindCount,
      executable: add + overwrite,
    };
  }, [importRows]);

  const handleDownloadImportTemplate = () => {
    const sample1 = getNextAutoEarTagCode(undefined, 0);
    const sample2 = getNextAutoEarTagCode(undefined, 0, [sample1]);
    const inPenDeers = deers.filter((d) => d.archiveStatus !== '已售出' && d.deerCode);
    const sampleUnboundDeer =
      inPenDeers.find((d) => !d.earTagId || d.earTagId === '未绑定') || inPenDeers[0];
    const rows = [
      {
        耳标编号: sample1,
        鹿只编号: sampleUnboundDeer?.deerCode || 'LC2026122801',
      },
      {
        耳标编号: sample2,
        鹿只编号: '',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 22 }, { wch: 24 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '定位耳标导入模板');
    XLSX.writeFile(wb, '定位耳标批量导入模板.xlsx');
  };

  const parseEarTagImportFile = (file: File) => {
    setImportError('');
    setImportFileName(file.name);

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const workbook = XLSX.read(ev.target?.result, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          setImportError('未读取到有效工作表');
          setImportRawRows([]);
          return;
        }
        const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
          workbook.Sheets[sheetName],
          { defval: '' }
        );
        if (rawRows.length === 0) {
          setImportError('文件内容为空，请按模板填写后重新上传');
          setImportRawRows([]);
          return;
        }

        const getField = (row: Record<string, unknown>, keys: string[]) => {
          for (const k of keys) {
            if (row[k] !== undefined && String(row[k]).trim() !== '') {
              return String(row[k]).trim();
            }
          }
          return '';
        };

        const parsed = rawRows.map((row, idx) => {
          let code = getField(row, ['耳标编号', '耳标号', '耳标编码', '设备编号', 'code']);
          const deerCode = getField(row, [
            '鹿只编号',
            '鹿只识别编码',
            '鹿编号',
            '识别编码',
            'deerCode',
          ]);
          if (!code && !deerCode) {
            const keys = Object.keys(row);
            if (keys.length === 1 && row[keys[0]] !== undefined) {
              code = String(row[keys[0]]).trim();
            }
          }
          return { rowNum: idx + 2, code, deerCode };
        });

        setImportRawRows(parsed);
      } catch {
        setImportError('文件解析失败，请确认上传的是标准 .xlsx / .xls / .csv 文件');
        setImportRawRows([]);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    parseEarTagImportFile(file);
  };

  const handleConfirmBatchImport = () => {
    const executableRows = importRows.filter((r) => r.action === 'add' || r.action === 'overwrite');
    if (executableRows.length === 0) return;
    const baseTs = Date.now();
    const nowText = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
    const newDevices: DeviceInfo[] = executableRows.map((r, idx) => ({
      id: `TAG-DEV-IMP-${baseTs}-${idx}`,
      code: r.code,
      name: `定位耳标(${r.code.slice(-4)})`,
      category: '耳标设备',
      baseName: '',
      houseName: r.matchedDeer ? r.matchedDeer.houseName : '',
      type: '皮下测温RFID耳标 (±0.1℃)',
      model: '',
      status: r.matchedDeer ? 'online' : 'offline',
      battery: 100,
      firmwareVersion: '',
      lastActive: r.matchedDeer ? nowText : '',
      extraData: r.matchedDeer ? { boundDeerId: r.matchedDeer.id } : undefined,
    }));

    if (onBatchSaveDevices) {
      onBatchSaveDevices(newDevices, importConflictMode);
    } else {
      newDevices.forEach((dev) => onSaveDevice(dev, true));
      executableRows.forEach((r) => {
        if (r.matchedDeer) {
          onBindEarTag(r.matchedDeer.id, r.code);
        }
      });
    }

    const parts: string[] = [];
    if (importStats.add > 0) parts.push(`新增 ${importStats.add} 枚`);
    if (importStats.overwrite > 0) parts.push(`覆盖更新 ${importStats.overwrite} 枚`);
    if (importStats.bindCount > 0) parts.push(`同步绑定已有鹿只 ${importStats.bindCount} 头`);
    const ignoredCount = importStats.skip + importStats.superseded + importStats.error;
    if (ignoredCount > 0) {
      parts.push(
        importConflictMode === 'overwrite'
          ? `忽略被覆盖/异常 ${ignoredCount} 条`
          : `跳过重复/异常 ${ignoredCount} 条`
      );
    }

    setImportModalOpen(false);
    setImportRawRows([]);
    setImportFileName('');
    showNotice(`批量导入完成：${parts.join('，')}`);
  };

  return (
    <div className="space-y-4">
      {/* ===================== 顶部标题栏 ===================== */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-base font-bold text-slate-900">定位耳标管理</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-600 text-xs font-semibold font-mono tabular-nums">
              总耳标数: {stats.total}
            </span>
          </div>
        </div>

        {/* 视图切换：耳标管理 / 监测数据 */}
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100/90 border border-slate-200/70">
          <button
            onClick={() => setViewMode('devices')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'devices'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>耳标台账</span>
          </button>
          <button
            onClick={() => {
              setViewMode('data');
              setDataTagSearch('');
              setDataHouseSearch('');
              setDataStationSearch('');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'data'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>监测数据</span>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              ({tagSensorData.length})
            </span>
          </button>
        </div>
      </div>

      {/* 操作反馈提示 */}
      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* ===================== 视图 1：定位耳标台账（参考图标准布局） ===================== */}
      {viewMode === 'devices' && (
        <>
          {/* 4 张 KPI 快捷筛选卡片 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setKpiFilter('all')}
              className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
                kpiFilter === 'all'
                  ? 'bg-blue-50/70 border-blue-400 ring-1 ring-blue-200 shadow-xs'
                  : 'bg-white border-slate-200/80 hover:border-blue-300 shadow-xs'
              }`}
            >
              <div className="text-xs text-slate-500 font-medium">总耳标总数</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-2">
                {stats.total}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setKpiFilter('used')}
              className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
                kpiFilter === 'used'
                  ? 'bg-blue-50/70 border-blue-400 ring-1 ring-blue-200 shadow-xs'
                  : 'bg-white border-slate-200/80 hover:border-blue-300 shadow-xs'
              }`}
            >
              <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                <span>已使用 (已绑定鹿只)</span>
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-blue-600 mt-2">
                {stats.used}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setKpiFilter('unused')}
              className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
                kpiFilter === 'unused'
                  ? 'bg-blue-50/70 border-blue-400 ring-1 ring-blue-200 shadow-xs'
                  : 'bg-white border-slate-200/80 hover:border-rose-300 shadow-xs'
              }`}
            >
              <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                <span>未使用 (库存空闲)</span>
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-rose-500 mt-2">
                {stats.unused}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setKpiFilter('online')}
              className={`text-left rounded-xl p-4 border transition-all cursor-pointer ${
                kpiFilter === 'online'
                  ? 'bg-blue-50/70 border-blue-400 ring-1 ring-blue-200 shadow-xs'
                  : 'bg-white border-slate-200/80 hover:border-emerald-300 shadow-xs'
              }`}
            >
              <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>设备在线</span>
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 mt-2">
                {stats.online}
              </div>
            </button>
          </div>

          {/* 筛选条件栏 */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs px-5 py-3.5 flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <label className="text-slate-600 font-medium whitespace-nowrap">耳标编号</label>
              <input
                type="text"
                value={codeQuery}
                onChange={(e) => setCodeQuery(e.target.value)}
                placeholder="搜索编码，如 E2026-0001"
                className="w-52 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="text-slate-600 font-medium whitespace-nowrap">鹿只名称</label>
              <input
                type="text"
                value={deerQuery}
                onChange={(e) => setDeerQuery(e.target.value)}
                placeholder="搜索鹿只名称"
                className="w-44 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none transition-colors"
              />
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>重置筛选</span>
            </button>
          </div>

          {/* 表格区域 */}
          <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
            {/* 操作工具栏 */}
            <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>新增标签</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setImportError('');
                    setImportFileName('');
                    setImportRawRows([]);
                    setImportDragging(false);
                    setImportModalOpen(true);
                  }}
                  className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>批量导入</span>
                </button>

                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleBatchDelete}
                    className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>批量删除 ({selectedIds.length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* 数据表（严格单列单一业务信息） */}
            <div className="overflow-x-auto">
              <table className="w-full text-center text-xs text-slate-700">
                <thead className="bg-slate-50/90 text-[12px] text-slate-600 font-semibold border-b border-slate-200/80">
                  <tr>
                    <th className="px-4 py-3 w-10">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAll}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        aria-label="全选"
                      />
                    </th>
                    <th className="px-3 py-3 whitespace-nowrap">序号</th>
                    <th className="px-4 py-3 whitespace-nowrap">耳标编号</th>
                    <th className="px-4 py-3 whitespace-nowrap">标签状态</th>
                    <th className="px-4 py-3 whitespace-nowrap">鹿只名称</th>
                    <th className="px-4 py-3 whitespace-nowrap">所属鹿舍</th>
                    <th className="px-4 py-3 whitespace-nowrap">设备状态</th>
                    <th className="px-4 py-3 whitespace-nowrap">最后更新时间</th>
                    <th className="px-4 py-3 whitespace-nowrap">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTags.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-slate-400">
                        暂无匹配的定位耳标记录，请调整筛选条件或点击左上角「+ 新增标签」。
                      </td>
                    </tr>
                  ) : (
                    filteredTags.map((dev, idx) => {
                      const boundDeer = getBoundDeer(dev);
                      const isBound = Boolean(boundDeer);
                      const isOnline = dev.status === 'online';
                      const isChecked = selectedIds.includes(dev.id);

                      return (
                        <tr
                          key={dev.id}
                          className={`transition-colors ${
                            isChecked ? 'bg-blue-50/40' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleSelectRow(dev.id)}
                              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-3 py-3 font-mono tabular-nums text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-800 font-medium whitespace-nowrap">
                            {dev.code}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {isBound ? (
                              <span className="text-blue-600 font-medium">已使用</span>
                            ) : (
                              <span className="text-rose-500 font-medium">未使用</span>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {boundDeer ? (
                              <button
                                type="button"
                                onClick={() => onSelectDeer(boundDeer)}
                                className="text-left group cursor-pointer"
                              >
                                <div className="text-slate-900 group-hover:text-blue-600 font-medium group-hover:underline underline-offset-2">
                                  {boundDeer.name}
                                </div>
                                <div className="text-[10px] font-mono text-slate-500">
                                  {boundDeer.deerCode}
                                </div>
                              </button>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                            {boundDeer ? boundDeer.houseName : <span className="text-slate-400">-</span>}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${
                                isOnline ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                                }`}
                              />
                              {isOnline ? '在线' : '离线'}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            {dev.lastActive || <span className="text-slate-300">-</span>}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="inline-flex items-center gap-3 font-medium">
                              <button
                                type="button"
                                onClick={() => setViewingDeviceId(dev.id)}
                                className="text-blue-600 hover:text-blue-800 cursor-pointer"
                              >
                                查看
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(dev)}
                                className="text-slate-600 hover:text-blue-700 cursor-pointer"
                              >
                                编辑
                              </button>
                              {isBound && boundDeer ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setUnbindingTarget({ device: dev, deer: boundDeer })
                                  }
                                  className="text-amber-600 hover:text-amber-800 cursor-pointer"
                                >
                                  解绑
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openBindModal(dev)}
                                  className="text-blue-600 hover:text-blue-800 cursor-pointer"
                                >
                                  绑定
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeletingDevice(dev)}
                                className="text-rose-500 hover:text-rose-700 cursor-pointer"
                              >
                                删除
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ===================== 视图 2：耳标监测数据 ===================== */}
      {viewMode === 'data' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-3.5 border-b border-slate-100 flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">耳标编号</label>
                <input
                  type="text"
                  placeholder="如: E2026-0001"
                  value={dataTagSearch}
                  onChange={(e) => setDataTagSearch(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-xs text-slate-800 px-3 py-1.5 rounded-lg w-40 focus:border-blue-500 focus:bg-white focus:outline-none transition-colors font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">所属圈舍</label>
                <input
                  type="text"
                  placeholder="请输入圈舍名称"
                  value={dataHouseSearch}
                  onChange={(e) => setDataHouseSearch(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-xs text-slate-800 px-3 py-1.5 rounded-lg w-40 focus:border-blue-500 focus:bg-white focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">最近感知基站</label>
                <input
                  type="text"
                  placeholder="请输入感知基站"
                  value={dataStationSearch}
                  onChange={(e) => setDataStationSearch(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-xs text-slate-800 px-3 py-1.5 rounded-lg w-44 focus:border-blue-500 focus:bg-white focus:outline-none transition-colors"
                />
              </div>
              {(dataTagSearch || dataHouseSearch || dataStationSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setDataTagSearch('');
                    setDataHouseSearch('');
                    setDataStationSearch('');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>重置</span>
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">序号</th>
                  <th className="px-4 py-3 whitespace-nowrap">所属圈舍</th>
                  <th className="px-4 py-3 whitespace-nowrap">耳标编号</th>
                  <th className="px-4 py-3 whitespace-nowrap">关联鹿只</th>
                  <th className="px-4 py-3 whitespace-nowrap">皮下测温</th>
                  <th className="px-4 py-3 whitespace-nowrap">今日计步</th>
                  <th className="px-4 py-3 whitespace-nowrap">最近感知基站</th>
                  <th className="px-4 py-3 whitespace-nowrap">上报时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {filteredTagSensorData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center font-sans text-slate-400">
                      暂无匹配的耳标监测数据。
                    </td>
                  </tr>
                ) : (
                  filteredTagSensorData.map((row) => {
                    const boundDeer = deers.find((d) => d.earTagId === row.deviceCode);
                    return (
                      <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-slate-400 font-sans">{row.seq}</td>
                        <td className="px-4 py-3 font-sans font-medium text-slate-900">
                          {row.houseName}
                        </td>
                        <td className="px-4 py-3 font-bold text-blue-700">{row.deviceCode}</td>
                        <td className="px-4 py-3 font-sans">
                          {boundDeer ? (
                            <button
                              type="button"
                              onClick={() => onSelectDeer(boundDeer)}
                              className="text-blue-600 hover:text-blue-800 font-medium inline-flex items-center gap-1 cursor-pointer hover:underline underline-offset-2"
                            >
                              {boundDeer.name}
                            </button>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`font-bold ${
                              (row.earTagTemp || 0) >= 39.8 ? 'text-rose-600' : 'text-emerald-700'
                            }`}
                          >
                            {row.earTagTemp} ℃
                          </span>
                        </td>
                        <td className="px-4 py-3 text-blue-700 font-bold">
                          {(row.earTagSteps ?? 0).toLocaleString()} 步
                        </td>
                        <td className="px-4 py-3 font-sans text-slate-600">
                          {row.earTagLocation}
                        </td>
                        <td className="px-4 py-3 text-slate-400">{row.timestamp}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================== 视图 3：PDA 改档同步台账 ===================== */}
      {viewMode === 'pda' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-3.5 border-b border-slate-100 flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">后台修改编号</label>
                <input
                  type="text"
                  placeholder="请输入修改编号"
                  value={pdaModifyCodeSearch}
                  onChange={(e) => setPdaModifyCodeSearch(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-xs text-slate-800 px-3 py-1.5 rounded-lg w-40 focus:border-blue-500 focus:bg-white focus:outline-none transition-colors font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">耳标编号</label>
                <input
                  type="text"
                  placeholder="如: E2026-0001"
                  value={pdaTagSearch}
                  onChange={(e) => setPdaTagSearch(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-xs text-slate-800 px-3 py-1.5 rounded-lg w-40 focus:border-blue-500 focus:bg-white focus:outline-none transition-colors font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">经办人</label>
                <input
                  type="text"
                  placeholder="请输入经办人姓名"
                  value={pdaOperatorSearch}
                  onChange={(e) => setPdaOperatorSearch(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-xs text-slate-800 px-3 py-1.5 rounded-lg w-36 focus:border-blue-500 focus:bg-white focus:outline-none transition-colors"
                />
              </div>
              {(pdaModifyCodeSearch || pdaTagSearch || pdaOperatorSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setPdaModifyCodeSearch('');
                    setPdaTagSearch('');
                    setPdaOperatorSearch('');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>重置</span>
                </button>
              )}
              <span className="text-xs text-slate-500 pb-1">
                共{' '}
                <strong className="font-mono tabular-nums text-blue-600">
                  {filteredPdaLogs.length}
                </strong>{' '}
                条修改同步记录
              </span>
            </div>
            <span className="text-xs text-slate-500">
              PDA 液晶屏提交耳标档案变更后自动生成唯一后台修改编号
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">后台修改编号</th>
                  <th className="px-4 py-3 whitespace-nowrap">耳标编号</th>
                  <th className="px-4 py-3 whitespace-nowrap">鹿只名称</th>
                  <th className="px-4 py-3 whitespace-nowrap">操作经办人</th>
                  <th className="px-4 py-3 whitespace-nowrap">字段变更明细</th>
                  <th className="px-4 py-3 whitespace-nowrap">同步时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredPdaLogs.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-emerald-700">{rec.modifyCode}</td>
                    <td className="px-4 py-3 font-bold text-blue-700">{rec.earTagId}</td>
                    <td className="px-4 py-3 font-sans font-medium text-slate-900">
                      {rec.deerName}
                    </td>
                    <td className="px-4 py-3 font-sans text-slate-700">{rec.operator}</td>
                    <td className="px-4 py-3 font-sans text-slate-800">
                      <div className="space-y-0.5">
                        {rec.changes.map((c, idx) => (
                          <div key={idx} className="text-[11px]">
                            <span className="text-slate-500">{c.field}:</span>{' '}
                            <span className="line-through text-slate-400">{c.before}</span> →{' '}
                            <strong className="text-emerald-700">{c.after}</strong>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-400 tabular-nums">{rec.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================== 弹窗 1：新增 / 编辑定位耳标 ===================== */}
      {formModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setFormModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {editingDevice ? '编辑定位耳标' : '新增定位耳标'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-5 space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-slate-700 font-semibold">
                    耳标编号 <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const generated = getNextAutoEarTagCode(editingDevice?.id);
                      setFormState((prev) => ({ ...prev, code: generated }));
                      setFormError(null);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-[11px] font-semibold transition-colors cursor-pointer"
                    title="按规则 E{入库年份}-{4位本年度入库序号} 自动生成耳标编码"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>自动生成</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={formState.code}
                  onChange={(e) => {
                    setFormState({ ...formState, code: e.target.value });
                    setFormError(null);
                  }}
                  placeholder="如 E2026-0101（支持自动生成或手动输入）"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                  编码规则：<span className="font-mono text-slate-600">E</span>（耳标）+ 入库年份 + 4位本年度入库序号（如 <span className="font-mono text-slate-600">E2026-0101</span> 代表 2026 年第 101 个入库耳标），可自动生成或手动修改。
                </p>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  绑定鹿只 <span className="font-normal text-slate-400">（可选，也可后续在列表操作）</span>
                </label>
                <select
                  value={formState.bindDeerId}
                  onChange={(e) => setFormState({ ...formState, bindDeerId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="">暂不绑定（未使用 · 库存空闲）</option>
                  {deers
                    .filter((d) => d.archiveStatus !== '已售出')
                    .slice(0, 80)
                    .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} · {d.houseName}
                      {d.earTagId && d.earTagId !== '未绑定' && d.earTagId !== formState.code
                        ? ` [当前已绑 ${d.earTagId}]`
                        : ' [待绑]'}
                    </option>
                  ))}
                </select>
              </div>

              {formError && <p className="text-xs text-rose-600 font-medium">{formError}</p>}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
                >
                  {editingDevice ? '保存修改' : '确认新增'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== 弹窗 2：查看耳标详情 ===================== */}
      {viewingDevice && (() => {
        const boundDeer = getBoundDeer(viewingDevice);
        const isBound = Boolean(boundDeer);
        const isOnline = viewingDevice.status === 'online';
        return (
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
            onClick={() => setViewingDeviceId(null)}
          >
            <div
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">定位耳标详情</h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      isBound
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-rose-50 text-rose-600 border border-rose-200'
                    }`}
                  >
                    {isBound ? '已使用' : '未使用'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingDeviceId(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 rounded-lg p-3">
                  <div className="text-slate-400 mb-1">耳标编号</div>
                  <div className="font-mono font-bold text-slate-900">{viewingDevice.code}</div>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <div className="text-slate-400 mb-1">标签状态</div>
                  <div className={`font-semibold ${isBound ? 'text-blue-600' : 'text-rose-500'}`}>
                    {isBound ? '已使用 (已绑定鹿只)' : '未使用 (库存空闲)'}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <div className="text-slate-400 mb-1">鹿只名称</div>
                  <div className="font-medium text-slate-900">
                    {boundDeer ? boundDeer.name : '-'}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <div className="text-slate-400 mb-1">所属鹿舍</div>
                  <div className="font-medium text-slate-900">
                    {boundDeer ? boundDeer.houseName : '-'}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <div className="text-slate-400 mb-1">设备状态</div>
                  <div className={`font-medium ${isOnline ? 'text-emerald-600' : 'text-slate-500'}`}>
                    {isOnline ? '在线' : '离线'}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-lg p-3">
                  <div className="text-slate-400 mb-1">最后更新时间</div>
                  <div className="font-mono text-slate-700">{viewingDevice.lastActive || '-'}</div>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewingDevice;
                      setViewingDeviceId(null);
                      openEditModal(target);
                    }}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
                  >
                    编辑标签
                  </button>
                  {isBound && boundDeer ? (
                    <button
                      type="button"
                      onClick={() => {
                        const target = viewingDevice;
                        setViewingDeviceId(null);
                        setUnbindingTarget({ device: target, deer: boundDeer });
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>解绑鹿只</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const target = viewingDevice;
                        setViewingDeviceId(null);
                        openBindModal(target);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>绑定鹿只</span>
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setViewingDeviceId(null)}
                  className="px-4 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ===================== 弹窗 3：绑定鹿只 ===================== */}
      {bindingDevice && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setBindingDevice(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">绑定定位耳标至鹿只</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  当前耳标编号：<span className="font-mono font-bold text-blue-600">{bindingDevice.code}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBindingDevice(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={bindDeerFilter.name}
                  onChange={(e) =>
                    setBindDeerFilter((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="鹿只名称"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 focus:bg-white focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={bindDeerFilter.houseName}
                  onChange={(e) =>
                    setBindDeerFilter((prev) => ({ ...prev, houseName: e.target.value }))
                  }
                  placeholder="所属鹿舍"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 focus:bg-white focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={bindDeerFilter.earTagId}
                  onChange={(e) =>
                    setBindDeerFilter((prev) => ({ ...prev, earTagId: e.target.value }))
                  }
                  placeholder="原耳标编号"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-800 focus:bg-white focus:border-blue-500 focus:outline-none font-mono"
                />
              </div>

              <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                {candidateDeers.slice(0, 60).map((deer) => {
                  const isUnbound = !deer.earTagId || deer.earTagId === '未绑定';
                  const isSelected = selectedBindDeerId === deer.id;
                  return (
                    <label
                      key={deer.id}
                      onClick={() => setSelectedBindDeerId(deer.id)}
                      className={`px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="radio"
                          name="bind-deer-select"
                          checked={isSelected}
                          onChange={() => setSelectedBindDeerId(deer.id)}
                          className="text-blue-600 focus:ring-blue-500 cursor-pointer"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">{deer.name}</div>
                          <div className="text-[11px] text-slate-500 truncate">{deer.houseName}</div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full shrink-0 ${
                          isUnbound
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium'
                            : 'bg-amber-50 text-amber-700 border border-amber-200 font-mono'
                        }`}
                      >
                        {isUnbound ? '未绑定' : `原绑 ${deer.earTagId}`}
                      </span>
                    </label>
                  );
                })}
                {candidateDeers.length === 0 && (
                  <div className="py-8 text-center text-slate-400">未找到匹配的鹿只档案</div>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setBindingDevice(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                disabled={!selectedBindDeerId}
                onClick={handleConfirmBind}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold cursor-pointer"
              >
                确认绑定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== 弹窗 4：解绑确认 ===================== */}
      {unbindingTarget && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setUnbindingTarget(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 space-y-3 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                  <Unlink className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">确认解除耳标绑定？</h3>
                  <p className="text-slate-600 mt-1 leading-relaxed">
                    解除后，耳标 <strong className="font-mono text-slate-900">{unbindingTarget.device.code}</strong> 将恢复为
                    <span className="text-rose-500 font-medium">「未使用 (库存空闲)」</span>状态，鹿只{' '}
                    <strong className="text-slate-900">{unbindingTarget.deer.name}</strong>（{unbindingTarget.deer.houseName}）将置为未绑定耳标。
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setUnbindingTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmUnbind}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
              >
                确认解绑
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== 弹窗 5：删除确认 ===================== */}
      {deletingDevice && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setDeletingDevice(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 space-y-3 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">确认删除该定位耳标？</h3>
                  <p className="text-slate-600 mt-1 leading-relaxed">
                    即将删除耳标 <strong className="font-mono text-slate-900">{deletingDevice.code}</strong>。
                    {getBoundDeer(deletingDevice)
                      ? `该耳标当前已绑定鹿只「${getBoundDeer(deletingDevice)?.name}」，删除将同时自动解除绑定关系。`
                      : '删除后该耳标记录将从库存台账中移除。'}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setDeletingDevice(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================== 弹窗 6：批量导入定位耳标 ===================== */}
      {importModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setImportModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 顶部标题区 */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">定位耳标资产批量导入</h3>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                      Excel 专属格式 (xlsx / xls / csv)
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleDownloadImportTemplate}
                  className="px-3.5 py-2 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下载导入模板</span>
                </button>
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  aria-label="关闭"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs flex-1 overflow-y-auto flex flex-col">
              {/* 文件提示栏 */}
              <div className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4" />
                  </span>
                  <span className="font-semibold text-slate-800 truncate">
                    {importFileName
                      ? `已选择文件：${importFileName}`
                      : '选择或拖拽 Excel 文件（支持 .xlsx、.xls、.csv 格式）'}
                  </span>
                </div>
                {importRawRows.length > 0 && (
                  <label className="px-3 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 font-medium cursor-pointer shrink-0">
                    <span>重新选择</span>
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleImportFileChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {importError && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {/* 拖拽上传区域 / 预览表格 */}
              {importRows.length === 0 ? (
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setImportDragging(true);
                  }}
                  onDragLeave={() => setImportDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setImportDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) parseEarTagImportFile(file);
                  }}
                  className={`flex flex-col items-center justify-center py-12 px-6 rounded-2xl border-2 border-dashed cursor-pointer transition-colors ${
                    importDragging
                      ? 'border-emerald-500 bg-emerald-50/70'
                      : 'border-emerald-400/90 bg-emerald-50/20 hover:bg-emerald-50/40'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100/80 text-emerald-600 flex items-center justify-center mb-3">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    点击选择或拖拽定位耳标 Excel 数据至此处
                  </div>
                  <div className="text-xs text-slate-400 mt-1 text-center leading-relaxed">
                    支持标准 Excel 工作簿（xlsx / xls / csv），包含「耳标编号」（必填，如 E2026-0101）与「鹿只编号」（选填，仅支持鹿只档案中已有在栏鹿只，不可在此新增鹿只）
                  </div>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleImportFileChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="space-y-2.5 flex flex-col">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-mono">
                      共 {importStats.total} 条
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono">
                      新增 {importStats.add} 枚
                    </span>
                    {importStats.overwrite > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 font-mono">
                        覆盖更新 {importStats.overwrite} 枚
                      </span>
                    )}
                    {importStats.bindCount > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono">
                        同步绑定鹿只 {importStats.bindCount} 头
                      </span>
                    )}
                    {importStats.superseded > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-500 font-mono">
                        被后续行覆盖 {importStats.superseded} 条
                      </span>
                    )}
                    {importStats.skip > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 font-mono">
                        跳过忽略 {importStats.skip} 条
                      </span>
                    )}
                    {importStats.error > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 font-mono">
                        异常拦截 {importStats.error} 条
                      </span>
                    )}
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-auto max-h-60">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-600 font-semibold sticky top-0 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2 whitespace-nowrap">行号</th>
                          <th className="px-3 py-2 whitespace-nowrap">处理策略</th>
                          <th className="px-3 py-2 whitespace-nowrap">耳标编号</th>
                          <th className="px-3 py-2 whitespace-nowrap">鹿只编号（选填）</th>
                          <th className="px-3 py-2 whitespace-nowrap">说明</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {importRows.map((row) => (
                          <tr
                            key={`${row.rowNum}-${row.code}-${row.deerCode}`}
                            className={
                              row.action === 'error'
                                ? 'bg-rose-50/50'
                                : row.action === 'overwrite'
                                ? 'bg-blue-50/40'
                                : row.action === 'skip'
                                ? 'bg-amber-50/40'
                                : row.action === 'superseded'
                                ? 'bg-slate-50/80 text-slate-400'
                                : 'hover:bg-slate-50'
                            }
                          >
                            <td className="px-3 py-2 font-mono text-slate-400">#{row.rowNum}</td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {row.action === 'add' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-semibold">
                                  新增
                                </span>
                              )}
                              {row.action === 'overwrite' && (
                                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-700 font-semibold">
                                  覆盖更新
                                </span>
                              )}
                              {row.action === 'superseded' && (
                                <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 font-medium">
                                  已覆盖
                                </span>
                              )}
                              {row.action === 'skip' && (
                                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-700 font-semibold">
                                  跳过忽略
                                </span>
                              )}
                              {row.action === 'error' && (
                                <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-semibold">
                                  异常拦截
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 font-mono font-semibold text-slate-800 whitespace-nowrap">
                              {row.code || <span className="text-rose-500">（空）</span>}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap">
                              {row.deerCode ? (
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`font-mono font-semibold ${
                                      row.matchedDeer && row.action !== 'error'
                                        ? 'text-indigo-700'
                                        : 'text-rose-600'
                                    }`}
                                  >
                                    {row.deerCode}
                                  </span>
                                  {row.matchedDeer && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                      {row.matchedDeer.name}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td
                              className={`px-3 py-2 ${
                                row.action === 'error'
                                  ? 'text-rose-600 font-medium'
                                  : row.action === 'overwrite'
                                  ? 'text-blue-700'
                                  : row.action === 'skip'
                                  ? 'text-amber-700'
                                  : row.action === 'superseded'
                                  ? 'text-slate-400'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {row.reason}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 重复冲突策略卡片（参照参考图样式） */}
              <div className="px-4 py-3 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Files className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">耳标编码重复冲突策略</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {importConflictMode === 'overwrite'
                        ? '当耳标编码在文件内或台账中重复时，覆盖更新并以最后一条记录为准'
                        : '当耳标编码在文件内或台账中重复时，跳过忽略，不更新已有信息'}
                    </div>
                  </div>
                </div>
                <div className="inline-flex items-center p-1 rounded-lg border border-slate-200 bg-slate-50 shrink-0">
                  <button
                    type="button"
                    onClick={() => setImportConflictMode('overwrite')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                      importConflictMode === 'overwrite'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    覆盖更新
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportConflictMode('skip')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                      importConflictMode === 'skip'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    跳过忽略
                  </button>
                </div>
              </div>
            </div>

            {/* 底部操作栏 */}
            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-slate-400">
                {importRows.length === 0
                  ? '请先选择或拖拽 Excel 文件（xlsx / xls / csv）'
                  : `待执行：新增 ${importStats.add} · 覆盖更新 ${importStats.overwrite} · 跳过/忽略 ${
                      importStats.skip + importStats.superseded + importStats.error
                    }`}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  disabled={importStats.executable === 0}
                  onClick={handleConfirmBatchImport}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:cursor-not-allowed text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>确认批量导入 ({importStats.executable} 个标签)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
