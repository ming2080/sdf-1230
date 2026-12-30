import React, { useMemo, useState } from 'react';
import {
  DeerRecord,
  TransferRecord,
  HouseInfo,
  HouseModelBounds,
  DeviceInfo,
  CameraPoint,
  BaseStationZone,
  DeerBreedRecord,
} from '../../types/deer';
import { generateNextDeerCode, normalizeDeerCode } from '../../utils/deerCode';
import { generateNextEarTagCode } from '../../utils/earTagCode';
import {
  extractHouseCodeSeq,
  generateNextHouseCode,
  normalizeHouseCode,
} from '../../utils/houseCode';
import { HouseBuildingPickerModal } from './HouseBuildingPickerModal';
import {
  Plus,
  Search,
  ArrowRightLeft,
  Check,
  FileSpreadsheet,
  Building2,
  MapPin,
  Pencil,
  Link2,
  RotateCcw,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Users,
  X,
  Eye,
  Radio,
  Video,
  Thermometer,
  Lock,
  Sparkles,
} from 'lucide-react';

interface BasicInfoManagerProps {
  subTab: 'entry' | 'transfer' | 'house';
  deers: DeerRecord[];
  houses: HouseInfo[];
  breeds?: DeerBreedRecord[];
  devices: DeviceInfo[];
  cameras?: CameraPoint[];
  baseStations?: BaseStationZone[];
  transfers: TransferRecord[];
  onAddDeer: (deer: Partial<DeerRecord>) => void;
  onBatchAddDeers: (count: number, breed: string, houseId: string) => void;
  onBatchImportDeers?: (items: Array<Partial<DeerRecord>>, mode?: 'overwrite' | 'skip') => void;
  onUpdateDeer: (deerId: string, updates: Partial<DeerRecord>) => void;
  onBindEarTag: (deerId: string, earTagId: string) => void;
  onRecycleEarTag: (deerId: string) => void;
  onAddTransfer: (transfer: Omit<TransferRecord, 'id'>) => void;
  onBatchAddTransfers?: (
    items: Array<{ transfer: Omit<TransferRecord, 'id'>; deerId?: string }>
  ) => void;
  onSelectDeer: (deer: DeerRecord) => void;
  onSaveHouse?: (house: HouseInfo, isNew: boolean) => void;
  onDeleteHouse?: (houseId: string) => void;
  onNavigateToTransfers?: () => void;
}

const formatDateTimeSeconds = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

export const BasicInfoManager: React.FC<BasicInfoManagerProps> = ({
  subTab,
  deers,
  houses,
  breeds = [],
  devices,
  cameras = [],
  baseStations = [],
  transfers,
  onAddDeer,
  onBatchAddDeers,
  onUpdateDeer,
  onBindEarTag,
  onRecycleEarTag,
  onAddTransfer,
  onBatchAddTransfers,
  onSelectDeer,
  onSaveHouse,
  onDeleteHouse,
  onNavigateToTransfers: _onNavigateToTransfers,
}) => {
  const activeHouses = houses;

  // 单个录入弹窗状态
  const [showSingleModal, setShowSingleModal] = useState(false);
  const [singleFormError, setSingleFormError] = useState('');
  const [editFormError, setEditFormError] = useState('');
  const [singleTagSearch, setSingleTagSearch] = useState('');
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [batchFormError, setBatchFormError] = useState('');
  const [batchImportNotice, setBatchImportNotice] = useState<string | null>(null);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferFromHouseId, setTransferFromHouseId] = useState<string>('');
  const [selectedTransferDeerIds, setSelectedTransferDeerIds] = useState<string[]>([]);
  const [transferNotice, setTransferNotice] = useState<string | null>(null);
  const [transferDeerFilter, setTransferDeerFilter] = useState({
    deerCode: '',
    earTagId: '',
    name: '',
  });
  const resetTransferDeerFilter = () =>
    setTransferDeerFilter({ deerCode: '', earTagId: '', name: '' });
  const [editingDeer, setEditingDeer] = useState<DeerRecord | null>(null);
  const [bindingDeer, setBindingDeer] = useState<DeerRecord | null>(null);
  const [bindTagInput, setBindTagInput] = useState('');
  const [bindError, setBindError] = useState('');
  const [recyclingDeer, setRecyclingDeer] = useState<DeerRecord | null>(null);

  // 鹿舍管理状态（新增、编辑、删除、查看关联鹿只）
  const [houseCodeSearch, setHouseCodeSearch] = useState('');
  const [houseNameSearch, setHouseNameSearch] = useState('');
  const [houseHostSearch, setHouseHostSearch] = useState('');
  const [houseManagerSearch, setHouseManagerSearch] = useState('');
  const [houseTypeFilter, setHouseTypeFilter] = useState<'ALL' | HouseInfo['type']>('ALL');
  const [houseNotice, setHouseNotice] = useState<string | null>(null);
  const [showHouseModal, setShowHouseModal] = useState(false);
  const [showHouseBuildingPicker, setShowHouseBuildingPicker] = useState(false);
  const [editingHouse, setEditingHouse] = useState<HouseInfo | null>(null);
  const [houseFormError, setHouseFormError] = useState('');
  const [houseForm, setHouseForm] = useState<{
    id: string;
    name: string;
    type: HouseInfo['type'];
    capacity: number;
    penCount: number;
    manager: string;
    note: string;
    buildingId: string;
    buildingName: string;
    modelBounds?: HouseModelBounds;
    modelX?: number;
    modelY?: number;
    modelZ?: number;
    mapX?: number;
    mapY?: number;
  }>({
    id: '',
    name: '',
    type: '公鹿舍',
    capacity: 50,
    penCount: 10,
    manager: '张班长',
    note: '',
    buildingId: '',
    buildingName: '',
    modelBounds: undefined,
    modelX: undefined,
    modelY: undefined,
    modelZ: undefined,
    mapX: undefined,
    mapY: undefined,
  });
  const [deletingHouse, setDeletingHouse] = useState<HouseInfo | null>(null);
  const [viewingHouse, setViewingHouse] = useState<HouseInfo | null>(null);

  // 搜索与过滤
  const [nameSearch, setNameSearch] = useState('');
  const [deerCodeSearch, setDeerCodeSearch] = useState('');
  const [earTagSearch, setEarTagSearch] = useState('');
  const [selectedHouseFilter, setSelectedHouseFilter] = useState('ALL');
  const [selectedBreedFilter, setSelectedBreedFilter] = useState('ALL');
  const [selectedArchiveStatusFilter, setSelectedArchiveStatusFilter] = useState<
    'ALL' | '在栏' | '已售出'
  >('ALL');

  // 转舍记录筛选条件（拆分为各自独立条件框）
  const [transferIdSearch, setTransferIdSearch] = useState('');
  const [transferTagSearch, setTransferTagSearch] = useState('');
  const [transferDeerNameSearch, setTransferDeerNameSearch] = useState('');
  const [transferOperatorSearch, setTransferOperatorSearch] = useState('');
  const [transferReasonSearch, setTransferReasonSearch] = useState('');
  const [transferTypeFilter, setTransferTypeFilter] = useState('ALL');
  const [transferFromFilter, setTransferFromFilter] = useState('ALL');
  const [transferToFilter, setTransferToFilter] = useState('ALL');
  const [transferStatusFilter, setTransferStatusFilter] = useState('ALL');
  const [transferStartDate, setTransferStartDate] = useState('');
  const [transferEndDate, setTransferEndDate] = useState('');

  const transferHouseOptions = useMemo(() => {
    const fromSet = new Set<string>();
    const toSet = new Set<string>();
    transfers.forEach((tr) => {
      if (tr.fromHouse) fromSet.add(tr.fromHouse);
      if (tr.toHouse) toSet.add(tr.toHouse);
    });
    return {
      from: Array.from(fromSet),
      to: Array.from(toSet),
    };
  }, [transfers]);

  const deerCodeByTagOrName = useMemo(() => {
    const byTag = new Map<string, string>();
    const byName = new Map<string, string>();
    deers.forEach((d) => {
      if (d.earTagId && d.earTagId !== '未绑定') {
        byTag.set(d.earTagId.trim().toLowerCase(), d.deerCode);
      }
      if (d.name) {
        byName.set(d.name.trim(), d.deerCode);
      }
    });
    return {
      get: (tagId: string, deerName: string) =>
        byTag.get((tagId || '').trim().toLowerCase()) || byName.get((deerName || '').trim()) || '-',
    };
  }, [deers]);

  const filteredTransfers = useMemo(() => {
    const idQ = transferIdSearch.trim().toLowerCase();
    const tagQ = transferTagSearch.trim().toLowerCase();
    const deerQ = transferDeerNameSearch.trim().toLowerCase();
    const opQ = transferOperatorSearch.trim().toLowerCase();
    const reasonQ = transferReasonSearch.trim().toLowerCase();
    return transfers.filter((tr) => {
      if (idQ && !tr.id.toLowerCase().includes(idQ)) return false;
      if (tagQ && !tr.tagId.toLowerCase().includes(tagQ)) return false;
      if (deerQ && !tr.deerName.toLowerCase().includes(deerQ)) return false;
      if (opQ && !tr.operator.toLowerCase().includes(opQ)) return false;
      if (reasonQ && !tr.reason.toLowerCase().includes(reasonQ)) return false;
      if (transferTypeFilter !== 'ALL' && tr.transferType !== transferTypeFilter) return false;
      if (transferFromFilter !== 'ALL' && tr.fromHouse !== transferFromFilter) return false;
      if (transferToFilter !== 'ALL' && tr.toHouse !== transferToFilter) return false;
      if (transferStatusFilter !== 'ALL' && tr.status !== transferStatusFilter) return false;
      const dateStr = (tr.transferTime || '').slice(0, 10);
      if (transferStartDate && dateStr && dateStr < transferStartDate) return false;
      if (transferEndDate && dateStr && dateStr > transferEndDate) return false;
      return true;
    });
  }, [
    transfers,
    transferIdSearch,
    transferTagSearch,
    transferDeerNameSearch,
    transferOperatorSearch,
    transferReasonSearch,
    transferTypeFilter,
    transferFromFilter,
    transferToFilter,
    transferStatusFilter,
    transferStartDate,
    transferEndDate,
  ]);

  const hasTransferFilters =
    Boolean(transferIdSearch.trim()) ||
    Boolean(transferTagSearch.trim()) ||
    Boolean(transferDeerNameSearch.trim()) ||
    Boolean(transferOperatorSearch.trim()) ||
    Boolean(transferReasonSearch.trim()) ||
    transferTypeFilter !== 'ALL' ||
    transferFromFilter !== 'ALL' ||
    transferToFilter !== 'ALL' ||
    transferStatusFilter !== 'ALL' ||
    Boolean(transferStartDate) ||
    Boolean(transferEndDate);

  const resetTransferFilters = () => {
    setTransferIdSearch('');
    setTransferTagSearch('');
    setTransferDeerNameSearch('');
    setTransferOperatorSearch('');
    setTransferReasonSearch('');
    setTransferTypeFilter('ALL');
    setTransferFromFilter('ALL');
    setTransferToFilter('ALL');
    setTransferStatusFilter('ALL');
    setTransferStartDate('');
    setTransferEndDate('');
  };

  // 实时计算各鹿舍当前在栏鹿只数
  const liveHouseDeerCountMap = useMemo(() => {
    const map = new Map<string, number>();
    deers.forEach((d) => {
      if (d.archiveStatus === '已售出') return;
      map.set(d.houseId, (map.get(d.houseId) || 0) + 1);
    });
    return map;
  }, [deers]);

  // 选定调出鹿舍后的在栏鹿只名单
  const sourceHouseDeers = useMemo(() => {
    if (!transferFromHouseId) return [];
    return deers.filter(
      (d) => d.archiveStatus !== '已售出' && d.houseId === transferFromHouseId
    );
  }, [deers, transferFromHouseId]);

  const filteredSourceHouseDeers = useMemo(() => {
    const codeQ = transferDeerFilter.deerCode.trim().toLowerCase();
    const tagQ = transferDeerFilter.earTagId.trim().toLowerCase();
    const nameQ = transferDeerFilter.name.trim().toLowerCase();
    if (!codeQ && !tagQ && !nameQ) return sourceHouseDeers;
    return sourceHouseDeers.filter(
      (d) =>
        (!codeQ || (d.deerCode || '').toLowerCase().includes(codeQ)) &&
        (!tagQ || (d.earTagId || '').toLowerCase().includes(tagQ)) &&
        (!nameQ || d.name.toLowerCase().includes(nameQ))
    );
  }, [sourceHouseDeers, transferDeerFilter]);

  const hasTransferDeerFilter = Boolean(
    transferDeerFilter.deerCode.trim() ||
      transferDeerFilter.earTagId.trim() ||
      transferDeerFilter.name.trim()
  );

  const transferTargetHouseOptions = useMemo(
    () => activeHouses.filter((h) => h.id !== transferFromHouseId),
    [activeHouses, transferFromHouseId]
  );

  // 根据月龄/出生年月互转辅助函数
  const getBirthMonthFromAgeMonths = (ageMonths: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() - Math.max(0, Math.round(ageMonths || 0)));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  const getAgeMonthsFromBirthMonth = (ym: string) => {
    const ymMatch = /^(\d{4})-(\d{2})$/.exec(ym.trim());
    if (!ymMatch) return 0;
    const now = new Date();
    return Math.max(
      0,
      (now.getFullYear() - Number(ymMatch[1])) * 12 + (now.getMonth() + 1 - Number(ymMatch[2]))
    );
  };
  const currentYearMonth = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();

  // 编辑鹿只表单
  const [editForm, setEditForm] = useState({
    deerCode: '',
    name: '',
    earTagId: '',
    breed: (breeds[0]?.name || '梅花鹿') as string,
    gender: '' as '' | '公' | '母',
    birthMonth: '',
    ageMonths: '',
    weightKg: '',
    houseId: houses[0]?.id || 'H202601',
    temperature: '',
    creator: '',
    healthNote: '',
    archiveStatus: '在栏' as '在栏' | '已售出',
  });

  // 新增单个鹿只表单
  const [newDeerForm, setNewDeerForm] = useState({
    deerCode: generateNextDeerCode(deers),
    name: '',
    breed: '' as string,
    gender: '' as '' | '公' | '母',
    birthMonth: '',
    weightKg: '',
    houseId: '',
    earTagId: generateNextEarTagCode(
      devices.filter((d) => d.category === '耳标设备'),
      0,
      deers.map((d) => d.earTagId)
    ),
    rfidUid: `RFID-900M-${(deers.length + 1).toString(16).toUpperCase().padStart(8, '0')}`,
    batchNo: 'B202609-NEW',
    archiveStatus: '在栏' as '在栏' | '已售出',
  });

  // 批量入库表单
  const [batchForm, setBatchForm] = useState({
    count: 10,
    breed: '' as string,
    houseId: '',
  });

  // 转舍调群表单
  const [transferForm, setTransferForm] = useState({
    toHouse: houses[3]?.id || houses[0]?.id || 'H202604',
    transferType: '病患隔离' as TransferRecord['transferType'],
    operator: '李兽医 (驻场)',
    reason: '',
  });

  const showHouseFeedback = (msg: string) => {
    setHouseNotice(msg);
    setTimeout(() => {
      setHouseNotice((prev) => (prev === msg ? null : prev));
    }, 5000);
  };

  const getNextHouseCode = () => generateNextHouseCode(houses);

  // 查询指定鹿舍名下挂载的鹿只及各类物联设备（关联关系由设备管理端统一维护）
  const getHouseMountedInfo = (house: HouseInfo) => {
    const mountedDeers = deers.filter(
      (d) => d.houseId === house.id && d.archiveStatus !== '已售出'
    );
    const mountedStations = baseStations.filter((bs) => bs.houseId === house.id);
    const mountedEnvDevices = devices.filter(
      (d) =>
        d.category === '环境设备' &&
        (d.houseId === house.id || (!d.houseId && d.houseName === house.name))
    );
    const mountedCameras = cameras.filter((c) => c.houseId === house.id);
    const mountedOtherDevices = devices.filter(
      (d) =>
        d.category !== '耳标设备' &&
        d.category !== '环境设备' &&
        d.category !== '可视化设备' &&
        !d.id.startsWith('BS-') &&
        d.houseId === house.id
    );
    const totalDevices =
      mountedStations.length +
      mountedEnvDevices.length +
      mountedCameras.length +
      mountedOtherDevices.length;
    return {
      mountedDeers,
      mountedStations,
      mountedEnvDevices,
      mountedCameras,
      mountedOtherDevices,
      totalDevices,
    };
  };

  const openCreateHouseModal = () => {
    const nextCode = getNextHouseCode();
    const seqNum = extractHouseCodeSeq(nextCode) ?? houses.length + 1;
    setEditingHouse(null);
    setHouseFormError('');
    setShowHouseBuildingPicker(false);
    setHouseForm({
      id: nextCode,
      name: `${seqNum}号新建鹿舍`,
      type: '综合鹿舍',
      capacity: 50,
      penCount: 10,
      manager: '张班长',
      note: '',
      buildingId: '',
      buildingName: '',
      modelBounds: undefined,
      modelX: undefined,
      modelY: undefined,
      modelZ: undefined,
      mapX: undefined,
      mapY: undefined,
    });
    setShowHouseModal(true);
  };

  const openEditHouseModal = (house: HouseInfo) => {
    setEditingHouse(house);
    setHouseFormError('');
    setShowHouseBuildingPicker(false);
    setHouseForm({
      id: house.id,
      name: house.name,
      type: house.type,
      capacity: house.capacity,
      penCount: house.penCount ?? 10,
      manager: house.manager || '',
      note: house.note || '',
      buildingId: house.buildingId || '',
      buildingName: house.buildingName || '',
      modelBounds: house.modelBounds ? { ...house.modelBounds } : undefined,
      modelX: house.modelX,
      modelY: house.modelY,
      modelZ: house.modelZ,
      mapX: house.mapX,
      mapY: house.mapY,
    });
    setShowHouseModal(true);
  };

  const handleHouseFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = normalizeHouseCode(houseForm.id);
    const cleanName = houseForm.name.trim();
    if (!cleanId) {
      setHouseFormError('请输入鹿舍编号（如 H202605）');
      return;
    }
    if (!cleanName) {
      setHouseFormError('请输入鹿舍名称');
      return;
    }
    if (!editingHouse && houses.some((h) => h.id.toUpperCase() === cleanId)) {
      setHouseFormError(`鹿舍编号 ${cleanId} 已存在，请更换其他编号`);
      return;
    }
    if (houses.some((h) => h.name === cleanName && h.id !== editingHouse?.id)) {
      setHouseFormError(`鹿舍名称「${cleanName}」已存在，请使用唯一名称`);
      return;
    }
    if (Number(houseForm.capacity) < 1) {
      setHouseFormError('参考容量至少为 1 头');
      return;
    }
    if (!houseForm.buildingId || !houseForm.modelBounds) {
      setHouseFormError('请先在三维地图中选择该鹿舍对应的主体建筑位置');
      return;
    }

    const locationFields = {
      buildingId: houseForm.buildingId,
      buildingName: houseForm.buildingName,
      modelBounds: { ...houseForm.modelBounds },
      modelX: houseForm.modelX,
      modelY: houseForm.modelY,
      modelZ: houseForm.modelZ,
      mapX: houseForm.mapX,
      mapY: houseForm.mapY,
    };

    const payload: HouseInfo = editingHouse
      ? {
          ...editingHouse,
          name: cleanName,
          type: houseForm.type,
          capacity: Number(houseForm.capacity),
          penCount: Number(houseForm.penCount) || undefined,
          manager: houseForm.manager.trim() || undefined,
          note: houseForm.note.trim() || undefined,
          ...locationFields,
        }
      : {
          id: cleanId,
          name: cleanName,
          type: houseForm.type,
          capacity: Number(houseForm.capacity),
          currentCount: 0,
          penCount: Number(houseForm.penCount) || 10,
          manager: houseForm.manager.trim() || '张班长',
          hostId: '未绑定',
          hostIds: [],
          tempSensorId: '未绑定',
          cameraIds: [],
          temperature: 19.5,
          humidity: 58,
          nh3: 7.5,
          h2s: 1.0,
          co2: 640,
          n2: 78.1,
          ch4: 11.5,
          pm25: 20,
          status: 'normal',
          note: houseForm.note.trim() || undefined,
          archived: false,
          ...locationFields,
        };

    onSaveHouse?.(payload, !editingHouse);
    setShowHouseModal(false);
    if (editingHouse) {
      const nameChanged = editingHouse.name !== cleanName;
      showHouseFeedback(
        nameChanged
          ? `已保存【${cleanName}】信息修改，并同步更新关联鹿只与设备的鹿舍名称。`
          : `已更新鹿舍【${cleanName}】(${cleanId}) 配置信息与地图建筑定位。`
      );
    } else {
      showHouseFeedback(
        `已新增鹿舍【${cleanName}】(${cleanId})，已定位至「${payload.buildingName}」。`
      );
    }
  };

  const handleConfirmDeleteHouse = () => {
    if (!deletingHouse) return;
    const mounted = getHouseMountedInfo(deletingHouse);
    if (mounted.mountedDeers.length > 0 || mounted.totalDevices > 0) {
      return;
    }
    const targetName = deletingHouse.name;
    const targetId = deletingHouse.id;
    onDeleteHouse?.(targetId);
    setDeletingHouse(null);
    showHouseFeedback(`已删除空置鹿舍【${targetName}】(${targetId})。`);
  };

  const filteredHouses = useMemo(() => {
    const codeQ = houseCodeSearch.trim().toLowerCase();
    const nameQ = houseNameSearch.trim().toLowerCase();
    const hostQ = houseHostSearch.trim().toLowerCase();
    const managerQ = houseManagerSearch.trim().toLowerCase();
    return houses.filter((h) => {
      if (codeQ && !h.id.toLowerCase().includes(codeQ)) return false;
      if (nameQ && !h.name.toLowerCase().includes(nameQ)) return false;
      if (hostQ) {
        const linkedStations = baseStations.filter((bs) => bs.houseId === h.id);
        const matchStation = linkedStations.some(
          (bs) =>
            bs.id.toLowerCase().includes(hostQ) ||
            bs.code.toLowerCase().includes(hostQ) ||
            bs.name.toLowerCase().includes(hostQ)
        );
        if (!matchStation) return false;
      }
      if (managerQ && !(h.manager || '').toLowerCase().includes(managerQ)) return false;
      const matchType = houseTypeFilter === 'ALL' || h.type === houseTypeFilter;
      return matchType;
    });
  }, [
    houses,
    baseStations,
    houseCodeSearch,
    houseNameSearch,
    houseHostSearch,
    houseManagerSearch,
    houseTypeFilter,
  ]);

  const filteredDeers = deers.filter((d) => {
    const nameQ = nameSearch.trim().toLowerCase();
    const codeQ = deerCodeSearch.trim().toLowerCase();
    const matchName = !nameQ || d.name.toLowerCase().includes(nameQ);
    const matchDeerCode = !codeQ || (d.deerCode || '').toLowerCase().includes(codeQ);
    const matchEarTag =
      !earTagSearch.trim() ||
      d.earTagId.toLowerCase().includes(earTagSearch.trim().toLowerCase()) ||
      d.rfidUid.toLowerCase().includes(earTagSearch.trim().toLowerCase());
    const matchHouse = selectedHouseFilter === 'ALL' || d.houseId === selectedHouseFilter;
    const matchBreed = selectedBreedFilter === 'ALL' || d.breed === selectedBreedFilter;
    const rowArchiveStatus = d.archiveStatus || '在栏';
    const matchArchiveStatus =
      selectedArchiveStatusFilter === 'ALL' || rowArchiveStatus === selectedArchiveStatusFilter;
    return matchName && matchDeerCode && matchEarTag && matchHouse && matchBreed && matchArchiveStatus;
  });

  const inPenDeerCount = useMemo(
    () => deers.filter((d) => d.archiveStatus !== '已售出').length,
    [deers]
  );
  const soldDeerCount = useMemo(
    () => deers.filter((d) => d.archiveStatus === '已售出').length,
    [deers]
  );

  const availableEarTags = useMemo(() => {
    const boundCodes = new Set(
      deers.map((d) => d.earTagId).filter((code) => Boolean(code && code !== '未绑定'))
    );
    return devices.filter(
      (dev) =>
        dev.category === '耳标设备' &&
        !boundCodes.has(dev.code) &&
        !dev.extraData?.boundDeerId
    );
  }, [devices, deers]);

  const filteredSingleEarTags = useMemo(() => {
    const q = singleTagSearch.trim().toLowerCase();
    if (!q) return availableEarTags;
    return availableEarTags.filter(
      (t) => t.code.toLowerCase().includes(q) || t.name.toLowerCase().includes(q)
    );
  }, [availableEarTags, singleTagSearch]);

  const openBindModal = (deer: DeerRecord) => {
    setBindingDeer(deer);
    setBindTagInput(availableEarTags[0]?.code || '');
    setBindError('');
  };

  const handleBindSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bindingDeer) return;
    const cleanTag = bindTagInput.trim();
    if (!cleanTag) {
      setBindError('请选择或输入要绑定的耳标编码');
      return;
    }
    const conflictDeer = deers.find((d) => d.id !== bindingDeer.id && d.earTagId === cleanTag);
    if (conflictDeer) {
      setBindError(`耳标 ${cleanTag} 已绑定鹿只「${conflictDeer.name}」，请先回收后再绑定`);
      return;
    }
    onBindEarTag(bindingDeer.id, cleanTag);
    setBindingDeer(null);
    setBindTagInput('');
    setBindError('');
  };

  const handleRecycleConfirm = () => {
    if (!recyclingDeer) return;
    onRecycleEarTag(recyclingDeer.id);
    setRecyclingDeer(null);
  };

  const openEditModal = (deer: DeerRecord) => {
    setEditFormError('');
    setEditingDeer(deer);
    const initBirthMonth =
      deer.birthMonth ||
      (deer.ageMonths !== undefined ? getBirthMonthFromAgeMonths(deer.ageMonths) : '');
    setEditForm({
      deerCode: deer.deerCode || '',
      name: deer.name,
      earTagId: deer.earTagId === '未绑定' ? '未绑定' : deer.earTagId,
      breed: deer.breed || '',
      gender: deer.gender || '',
      birthMonth: initBirthMonth,
      ageMonths: initBirthMonth ? String(getAgeMonthsFromBirthMonth(initBirthMonth)) : '',
      weightKg: deer.weightKg !== undefined ? String(deer.weightKg) : '',
      houseId: deer.houseId,
      temperature: deer.temperature !== undefined ? String(deer.temperature) : '',
      creator: deer.creator || '',
      healthNote: deer.healthNote || '',
      archiveStatus: deer.archiveStatus === '已售出' ? '已售出' : '在栏',
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeer) return;
    const cleanName = editForm.name.trim();
    if (cleanName) {
      const dupNameDeer = deers.find(
        (d) =>
          d.id !== editingDeer.id &&
          (d.name || '').trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (dupNameDeer) {
        setEditFormError(
          `鹿只名称「${cleanName}」已存在（识别编码：${dupNameDeer.deerCode}），请更换其他名称`
        );
        return;
      }
    }
    if (!editForm.breed.trim()) {
      setEditFormError('请选择鹿只品种类型');
      return;
    }
    const cleanCode = normalizeDeerCode(editingDeer.deerCode) || generateNextDeerCode(deers);
    setEditFormError('');
    const parsedWeight =
      editForm.weightKg.trim() !== '' && Number.isFinite(Number(editForm.weightKg))
        ? Number(editForm.weightKg)
        : undefined;
    const parsedTemp =
      editForm.temperature.trim() !== '' && Number.isFinite(Number(editForm.temperature))
        ? Number(editForm.temperature)
        : undefined;
    const cleanBirthMonth = editForm.birthMonth.trim();
    const computedAgeMonths = cleanBirthMonth
      ? getAgeMonthsFromBirthMonth(cleanBirthMonth)
      : undefined;
    onUpdateDeer(editingDeer.id, {
      deerCode: cleanCode,
      name: cleanName,
      earTagId: editingDeer.earTagId || '未绑定',
      breed: editForm.breed.trim(),
      gender: editForm.gender,
      birthMonth: cleanBirthMonth || undefined,
      ageMonths: computedAgeMonths,
      weightKg: parsedWeight,
      temperature: parsedTemp,
      creator: editForm.creator.trim() || editingDeer.creator,
      healthNote: editForm.healthNote.trim(),
      archiveStatus: editForm.archiveStatus,
    });
    setEditingDeer(null);
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newDeerForm.name.trim();
    if (cleanName) {
      const dupNameDeer = deers.find(
        (d) => (d.name || '').trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (dupNameDeer) {
        setSingleFormError(
          `鹿只名称「${cleanName}」已存在（识别编码：${dupNameDeer.deerCode}），请更换其他名称`
        );
        return;
      }
    }
    const preferredCode = normalizeDeerCode(newDeerForm.deerCode);
    const hasConflict = preferredCode
      ? deers.some((d) => normalizeDeerCode(d.deerCode) === preferredCode)
      : true;
    const cleanDeerCode = hasConflict ? generateNextDeerCode(deers) : preferredCode;
    const isSoldEntry = newDeerForm.archiveStatus === '已售出';
    const chosenTag = isSoldEntry ? '' : newDeerForm.earTagId.trim();
    if (!isSoldEntry) {
      if (!chosenTag) {
        setSingleFormError('请选择一个未绑定的耳标编号');
        return;
      }
      const isAvailable = availableEarTags.some((t) => t.code === chosenTag);
      if (!isAvailable) {
        setSingleFormError(`耳标「${chosenTag}」不是可用的未绑定耳标，请重新选择`);
        return;
      }
    }
    if (!newDeerForm.breed.trim()) {
      setSingleFormError('请选择鹿只品种类型');
      return;
    }
    const house = activeHouses.find((h) => h.id === newDeerForm.houseId);
    if (!house) {
      setSingleFormError('请选择分配的初始圈舍');
      return;
    }
    setSingleFormError('');
    const { birthMonth, gender, weightKg, archiveStatus, ...restNewDeerForm } = newDeerForm;
    const cleanBirthMonth = birthMonth.trim();
    const computedAgeMonths = cleanBirthMonth
      ? getAgeMonthsFromBirthMonth(cleanBirthMonth)
      : undefined;
    const parsedWeightKg =
      weightKg.trim() !== '' && Number.isFinite(Number(weightKg)) && Number(weightKg) > 0
        ? Number(weightKg)
        : undefined;
    onAddDeer({
      ...restNewDeerForm,
      name: cleanName,
      gender,
      birthMonth: cleanBirthMonth || undefined,
      ageMonths: computedAgeMonths,
      weightKg: parsedWeightKg,
      deerCode: cleanDeerCode,
      earTagId: isSoldEntry ? '未绑定' : chosenTag,
      houseId: house.id,
      houseName: house.name,
      status: 'healthy',
      archiveStatus,
      temperature: isSoldEntry ? undefined : 38.6,
      dailySteps: isSoldEntry ? 0 : 5400,
      activeHours: isSoldEntry ? 0 : 8.2,
      batteryLevel: isSoldEntry ? 0 : 100,
      signalDbm: isSoldEntry ? 0 : -52,
      lastReportTime: isSoldEntry ? '' : '刚刚',
      posX: 25 + Math.random() * 20,
      posY: 25 + Math.random() * 20,
      inSafeZone: true,
      entryDate: formatDateTimeSeconds(new Date()),
      estrusScore: isSoldEntry ? 0 : 10,
    });
    setShowSingleModal(false);
  };

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanBreed = batchForm.breed.trim();
    if (!cleanBreed) {
      setBatchFormError('请选择鹿只品种');
      return;
    }
    const house = activeHouses.find((h) => h.id === batchForm.houseId);
    if (!house) {
      setBatchFormError('请选择目标圈舍');
      return;
    }
    setBatchFormError('');
    const safeCount = Math.max(1, Math.min(100, Math.floor(Number(batchForm.count) || 1)));
    onBatchAddDeers(safeCount, cleanBreed, house.id);
    setNameSearch('');
    setDeerCodeSearch('');
    setEarTagSearch('');
    setSelectedHouseFilter('ALL');
    setSelectedBreedFilter('ALL');
    setSelectedArchiveStatusFilter('ALL');
    setBatchImportNotice(`批量导入完成：已按数量入库 ${safeCount} 头「在栏」鹿只至【${house.name}】。`);
    setTimeout(() => setBatchImportNotice(null), 5000);
    setShowBatchModal(false);
  };

  const openTransferModal = () => {
    setTransferFromHouseId('');
    setSelectedTransferDeerIds([]);
    resetTransferDeerFilter();
    setTransferForm((prev) => ({
      ...prev,
      toHouse:
        activeHouses.some((h) => h.id === prev.toHouse)
          ? prev.toHouse
          : activeHouses[0]?.id || '',
      reason: '',
    }));
    setShowTransferModal(true);
  };

  const handleSelectTransferFromHouse = (houseId: string) => {
    setTransferFromHouseId(houseId);
    setSelectedTransferDeerIds([]);
    resetTransferDeerFilter();
    setTransferForm((prev) => {
      if (!houseId) return prev;
      if (prev.toHouse !== houseId && activeHouses.some((h) => h.id === prev.toHouse)) {
        return prev;
      }
      const nextTarget = activeHouses.find((h) => h.id !== houseId);
      return { ...prev, toHouse: nextTarget?.id || '' };
    });
  };

  const handleToggleTransferDeer = (deerId: string) => {
    setSelectedTransferDeerIds((prev) =>
      prev.includes(deerId) ? prev.filter((id) => id !== deerId) : [...prev, deerId]
    );
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sourceHouse = activeHouses.find((h) => h.id === transferFromHouseId);
    const targetHouse = activeHouses.find(
      (h) => h.id === transferForm.toHouse && h.id !== transferFromHouseId
    );
    const selectedDeers = sourceHouseDeers.filter((d) =>
      selectedTransferDeerIds.includes(d.id)
    );
    if (!sourceHouse || !targetHouse || selectedDeers.length === 0) return;

    const nowStr = formatDateTimeSeconds(new Date());
    const transferItems = selectedDeers.map((d) => ({
      deerId: d.id,
      transfer: {
        tagId: d.earTagId || '未绑定',
        deerName: d.name,
        fromHouse: sourceHouse.name,
        toHouse: targetHouse.name,
        transferTime: nowStr,
        transferType: transferForm.transferType,
        operator: transferForm.operator.trim() || '系统管理员',
        reason: transferForm.reason.trim(),
        status: '已生效' as const,
      },
    }));

    if (onBatchAddTransfers) {
      onBatchAddTransfers(transferItems);
    } else {
      transferItems.forEach((item) => onAddTransfer(item.transfer));
    }

    const msg =
      selectedDeers.length === 1
        ? `已完成转舍：鹿只「${selectedDeers[0].name}」已从【${sourceHouse.name}】调入【${targetHouse.name}】。`
        : `已完成转舍：共 ${selectedDeers.length} 头鹿只已从【${sourceHouse.name}】调入【${targetHouse.name}】。`;
    setTransferNotice(msg);
    setTimeout(() => {
      setTransferNotice((prev) => (prev === msg ? null : prev));
    }, 5000);

    setShowTransferModal(false);
    setTransferFromHouseId('');
    setSelectedTransferDeerIds([]);
    resetTransferDeerFilter();
  };

  return (
    <div className="space-y-4">
      {/* 1. 鹿只入库管理 */}
      {subTab === 'entry' && (
        <div className="space-y-3.5">
          {/* ===================== 顶部搜索与多维筛选卡片 (生态畜牧养殖主题) ===================== */}
          <div className="bg-white rounded-xl shadow-xs border border-[#d6e4db] p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3 items-end">
              {/* 字段 1: 鹿只名称 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  鹿只名称
                </label>
                <input
                  type="text"
                  placeholder="请输入鹿只名称"
                  value={nameSearch}
                  onChange={(e) => setNameSearch(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors"
                />
              </div>

              {/* 字段 2: 鹿只识别编码 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  鹿只识别编码
                </label>
                <input
                  type="text"
                  placeholder="如: LC2026122801"
                  value={deerCodeSearch}
                  onChange={(e) => setDeerCodeSearch(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors font-mono"
                />
              </div>

              {/* 字段 2: 耳标编码 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  耳标编码
                </label>
                <input
                  type="text"
                  placeholder="如: E2026-0001"
                  value={earTagSearch}
                  onChange={(e) => setEarTagSearch(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors font-mono"
                />
              </div>

              {/* 字段 3: 鹿只品种 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  品种类型
                </label>
                <select
                  value={selectedBreedFilter}
                  onChange={(e) => setSelectedBreedFilter(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="ALL">全部品种类型</option>
                  {breeds.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                  {breeds.length === 0 && (
                    <>
                      <option value="梅花鹿">梅花鹿</option>
                      <option value="马鹿">马鹿</option>
                      <option value="白鹿">白鹿</option>
                    </>
                  )}
                </select>
              </div>

              {/* 字段 4: 圈舍区域 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  养殖圈舍区域
                </label>
                <select
                  value={selectedHouseFilter}
                  onChange={(e) => setSelectedHouseFilter(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="ALL">全部圈舍区域</option>
                  {houses.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                  {deers.some((d) => d.houseId === 'UNASSIGNED') && (
                    <option value="UNASSIGNED">待分群/已出栏暂存</option>
                  )}
                </select>
              </div>

              {/* 字段 5: 档案状态（在栏 / 已售出） */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  状态
                </label>
                <select
                  value={selectedArchiveStatusFilter}
                  onChange={(e) =>
                    setSelectedArchiveStatusFilter(e.target.value as 'ALL' | '在栏' | '已售出')
                  }
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="ALL">全部状态</option>
                  <option value="在栏">在栏 ({inPenDeerCount})</option>
                  <option value="已售出">已售出 ({soldDeerCount})</option>
                </select>
              </div>

              {/* 按钮组: 查询与重置 */}
              <div className="flex items-end space-x-2 pt-4 sm:pt-0">
                <button
                  onClick={() => {}}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>查询</span>
                </button>
                <button
                  onClick={() => {
                    setNameSearch('');
                    setDeerCodeSearch('');
                    setEarTagSearch('');
                    setSelectedHouseFilter('ALL');
                    setSelectedBreedFilter('ALL');
                    setSelectedArchiveStatusFilter('ALL');
                  }}
                  className="px-3.5 py-2 border border-[#d6e4db] hover:bg-[#f2f7f4] text-slate-600 rounded-lg text-xs font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <span>重置</span>
                </button>
              </div>
            </div>
          </div>

          {/* ===================== 主数据台账卡片 (生态畜牧风格) ===================== */}
          <div className="bg-white rounded-xl shadow-xs border border-[#d6e4db] overflow-hidden">
            {/* 卡片顶栏操作区 */}
            <div className="p-4 border-b border-[#e8f1eb] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1">
                <span className="text-xs font-bold text-slate-900">鹿只个体档案台账</span>
              </div>

              <div className="flex items-center space-x-2.5">
                <button
                  id="batch-entry-btn"
                  onClick={() => {
                    setBatchFormError('');
                    setBatchForm({
                      count: 10,
                      breed: '',
                      houseId: '',
                    });
                    setShowBatchModal(true);
                  }}
                  className="px-3.5 py-1.5 bg-[#f0f6f2] hover:bg-[#e2ede6] text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-[#d6e4db]"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                  <span>批量导入</span>
                </button>

                <button
                  id="single-entry-btn"
                  onClick={() => {
                    setSingleFormError('');
                    setSingleTagSearch('');
                    setNewDeerForm((prev) => ({
                      ...prev,
                      deerCode: generateNextDeerCode(deers),
                      name: '',
                      earTagId: availableEarTags[0]?.code || '',
                      breed: '',
                      gender: '',
                      birthMonth: '',
                      weightKg: '',
                      houseId: '',
                      archiveStatus: '在栏',
                    }));
                    setShowSingleModal(true);
                  }}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>新建鹿只档案</span>
                </button>
              </div>
            </div>

            {batchImportNotice && (
              <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{batchImportNotice}</span>
              </div>
            )}

            {/* 表格区 */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 border-collapse">
                <thead className="bg-[#f6faf7] text-[11px] text-slate-500 font-semibold border-b border-[#e8f1eb]">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">鹿只识别编码</th>
                    <th className="px-4 py-3 whitespace-nowrap">耳标编码</th>
                    <th className="px-4 py-3 whitespace-nowrap">鹿只名称</th>
                    <th className="px-4 py-3 whitespace-nowrap">状态</th>
                    <th className="px-4 py-3 whitespace-nowrap">品种类型</th>
                    <th className="px-4 py-3 whitespace-nowrap">当前体征</th>
                    <th className="px-4 py-3 whitespace-nowrap">养殖所在圈舍区域</th>
                    <th className="px-4 py-3 whitespace-nowrap">建档人</th>
                    <th className="px-4 py-3 whitespace-nowrap">建档时间</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef4f0] font-sans">
                  {filteredDeers.map((deer, idx) => {
                    const hasBoundEarTag = Boolean(deer.earTagId && deer.earTagId !== '未绑定');
                    const isSold = deer.archiveStatus === '已售出';
                    return (
                      <tr
                        key={deer.id}
                        className={`transition-colors ${
                          isSold ? 'bg-slate-50/60 hover:bg-slate-100/70' : 'hover:bg-[#f6faf7]'
                        }`}
                      >
                        {/* 唯一鹿只识别编码 */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="font-mono text-xs font-semibold text-slate-800 bg-slate-100/90 border border-slate-200 px-2 py-0.5 rounded-md">
                            {deer.deerCode}
                          </span>
                        </td>

                        {/* 耳标编码 (生态翡翠绿框胶囊) */}
                        <td className="px-4 py-3.5">
                          {hasBoundEarTag ? (
                            <span className="inline-block px-2.5 py-1 bg-emerald-50/90 border border-emerald-200/90 text-emerald-800 font-mono font-bold rounded-lg text-xs shadow-2xs">
                              {deer.earTagId}
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-500 rounded-lg text-xs">
                              未绑定
                            </span>
                          )}
                        </td>

                        {/* 鹿只名称 */}
                        <td className="px-4 py-3.5">
                          {deer.name ? (
                            <div
                              className={`font-extrabold text-xs tracking-tight ${
                                isSold ? 'text-slate-600' : 'text-slate-900'
                              }`}
                            >
                              {deer.name}
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        {/* 档案状态（在栏 / 已售出） */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                              isSold
                                ? 'bg-slate-100 text-slate-600 border-slate-300'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {deer.archiveStatus || '在栏'}
                          </span>
                        </td>

                        {/* 品种类型 */}
                        <td className="px-4 py-3.5">
                          <div className="text-slate-800 font-medium">
                            {deer.breed}
                            {deer.gender ? ` (${deer.gender})` : ''}
                          </div>
                        </td>

                        {/* 当前体征 */}
                        <td className="px-4 py-3.5">
                          {deer.temperature !== undefined ? (
                            <span className="font-mono text-xs font-bold text-slate-700">
                              {deer.temperature}℃
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        {/* 养殖所在圈舍区域 (暖草木微胶囊) */}
                        <td className="px-4 py-3.5">
                          {deer.houseId === 'UNASSIGNED' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                              <span>待分群/已出栏暂存</span>
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                                isSold
                                  ? 'bg-slate-100 text-slate-600 border-slate-200'
                                  : 'bg-amber-50/80 text-amber-800 border-amber-200/80'
                              }`}
                            >
                              <span>📍</span>
                              <span>{deer.houseName}</span>
                            </span>
                          )}
                        </td>

                        {/* 建档人 */}
                        <td className="px-4 py-3.5 text-xs text-slate-700">
                          {deer.creator || (idx % 2 === 0 ? '王建国' : '李海波')}
                        </td>

                        {/* 建档时间 */}
                        <td className="px-4 py-3.5 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                          {deer.entryDate || '2026-03-01 09:00:00'}
                        </td>

                        {/* 操作 */}
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center space-x-1">
                            <button
                              onClick={() => onSelectDeer(deer)}
                              className="px-2 py-1 rounded-md text-[11px] text-emerald-700 hover:bg-emerald-50 border border-emerald-200 transition-colors cursor-pointer"
                            >
                              详情
                            </button>
                            <button
                              onClick={() => openEditModal(deer)}
                              className="px-2 py-1 rounded-md text-[11px] text-sky-700 hover:bg-sky-50 border border-sky-200 transition-colors cursor-pointer"
                            >
                              编辑
                            </button>
                            {hasBoundEarTag ? (
                              <button
                                onClick={() => setRecyclingDeer(deer)}
                                className="px-2 py-1 rounded-md text-[11px] text-rose-700 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                              >
                                回收
                              </button>
                            ) : !isSold ? (
                              <button
                                onClick={() => openBindModal(deer)}
                                className="px-2 py-1 rounded-md text-[11px] text-teal-700 hover:bg-teal-50 border border-teal-200 transition-colors cursor-pointer"
                              >
                                绑定
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. 转舍 / 调群管理 */}
      {subTab === 'transfer' && (
        <div className="space-y-3.5">
          <div className="bg-white p-4 rounded-xl border border-[#d6e4db] shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">转舍调群记录与通道自动更新</h4>
            </div>
            <button
              id="new-transfer-btn"
              onClick={openTransferModal}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>登记调群 / 转舍</span>
            </button>
          </div>

          {transferNotice && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{transferNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setTransferNotice(null)}
                className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 转舍记录多条件筛选栏 */}
          <div className="bg-white p-4 rounded-xl border border-[#d6e4db] shadow-xs space-y-3">
            {/* 第一行：5 个独立文本检索条件 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  流转单号
                </label>
                <input
                  type="text"
                  placeholder="请输入流转单号"
                  value={transferIdSearch}
                  onChange={(e) => setTransferIdSearch(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  耳标编号
                </label>
                <input
                  type="text"
                  placeholder="如: E2026-0001"
                  value={transferTagSearch}
                  onChange={(e) => setTransferTagSearch(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  鹿只名称
                </label>
                <input
                  type="text"
                  placeholder="请输入鹿只名称"
                  value={transferDeerNameSearch}
                  onChange={(e) => setTransferDeerNameSearch(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  经办人
                </label>
                <input
                  type="text"
                  placeholder="请输入经办人"
                  value={transferOperatorSearch}
                  onChange={(e) => setTransferOperatorSearch(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  转舍原因
                </label>
                <input
                  type="text"
                  placeholder="请输入转舍原因"
                  value={transferReasonSearch}
                  onChange={(e) => setTransferReasonSearch(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-800 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* 第二行：下拉筛选与重置 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
              {/* 转群类型 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  转群类型
                </label>
                <select
                  value={transferTypeFilter}
                  onChange={(e) => setTransferTypeFilter(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="ALL">全部类型</option>
                  <option value="常规调群">常规调群</option>
                  <option value="发情配种">发情配种</option>
                  <option value="病患隔离">病患隔离</option>
                  <option value="断奶分群">断奶分群</option>
                </select>
              </div>

              {/* 调出圈舍 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  调出圈舍
                </label>
                <select
                  value={transferFromFilter}
                  onChange={(e) => setTransferFromFilter(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="ALL">全部调出圈舍</option>
                  {transferHouseOptions.from.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* 调入目标圈舍 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  调入目标圈舍
                </label>
                <select
                  value={transferToFilter}
                  onChange={(e) => setTransferToFilter(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="ALL">全部调入圈舍</option>
                  {transferHouseOptions.to.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* 状态 */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  状态
                </label>
                <select
                  value={transferStatusFilter}
                  onChange={(e) => setTransferStatusFilter(e.target.value)}
                  className="w-full bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-3 py-2 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors cursor-pointer"
                >
                  <option value="ALL">全部状态</option>
                  <option value="已生效">已生效</option>
                  <option value="待确认">待确认</option>
                </select>
              </div>

              {/* 重置按钮 */}
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={resetTransferFilters}
                  disabled={!hasTransferFilters}
                  className="w-full py-2 px-3 border border-[#d6e4db] hover:bg-[#f2f7f4] disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>重置筛选</span>
                </button>
              </div>
            </div>

            {/* 第二行：日期范围筛选 */}
            <div className="mt-3 pt-3 border-t border-[#eef4f0] flex flex-wrap items-center gap-3 text-xs">
              <span className="text-[11px] font-semibold text-slate-600">操作日期范围</span>
              <input
                type="date"
                value={transferStartDate}
                onChange={(e) => setTransferStartDate(e.target.value)}
                className="bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-2.5 py-1.5 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors font-mono"
                aria-label="开始日期"
              />
              <span className="text-slate-400">至</span>
              <input
                type="date"
                value={transferEndDate}
                onChange={(e) => setTransferEndDate(e.target.value)}
                className="bg-[#f6faf7] hover:bg-[#ebf3ee] focus:bg-white border border-[#d6e4db] text-xs text-slate-700 px-2.5 py-1.5 rounded-lg focus:border-emerald-600 focus:outline-none transition-colors font-mono"
                aria-label="结束日期"
              />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#d6e4db] shadow-xs overflow-hidden">
            <div className="p-3.5 border-b border-[#e8f1eb] flex flex-wrap justify-between items-center gap-2 text-xs">
              <span className="font-bold text-slate-800">鹿只流转履历台账</span>
              <span className="text-[11px] text-emerald-700 font-medium">所有转舍数据即时同步至云端与PDA终端</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50/80 text-[11px] text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 whitespace-nowrap">流转单号</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">鹿只识别编码</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">耳标编号 (RFID)</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">鹿只名称</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">调出圈舍</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">调入目标圈舍</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">转群类型</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">转舍原因</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">经办人</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">操作时间</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {filteredTransfers.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-4 py-10 text-center font-sans text-slate-400">
                        暂无符合筛选条件的转舍记录
                        {hasTransferFilters && (
                          <button
                            type="button"
                            onClick={resetTransferFilters}
                            className="ml-2 text-emerald-700 hover:underline font-medium cursor-pointer"
                          >
                            清空筛选条件
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    filteredTransfers.map((tr) => (
                      <tr key={tr.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-2 text-emerald-700 whitespace-nowrap">{tr.id}</td>
                        <td className="px-4 py-2 text-slate-700 font-semibold whitespace-nowrap">
                          {deerCodeByTagOrName.get(tr.tagId, tr.deerName)}
                        </td>
                        <td className="px-4 py-2 font-bold text-slate-900 whitespace-nowrap">{tr.tagId}</td>
                        <td className="px-4 py-2 font-sans font-medium whitespace-nowrap">{tr.deerName}</td>
                        <td className="px-4 py-2 font-sans text-slate-600 whitespace-nowrap">{tr.fromHouse}</td>
                        <td className="px-4 py-2 font-sans text-emerald-700 font-semibold whitespace-nowrap">{tr.toHouse}</td>
                        <td className="px-4 py-2 font-sans whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] text-slate-700">
                            {tr.transferType}
                          </span>
                        </td>
                        <td className="px-4 py-2 font-sans text-slate-600">{tr.reason}</td>
                        <td className="px-4 py-2 font-sans text-slate-500 whitespace-nowrap">{tr.operator}</td>
                        <td className="px-4 py-2 text-slate-500 whitespace-nowrap">{tr.transferTime}</td>
                        <td className="px-4 py-2 font-sans whitespace-nowrap">
                          <span className="text-emerald-700 flex items-center gap-1 font-bold text-[11px]">
                            <Check className="w-3.5 h-3.5" /> {tr.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. 鹿舍管理 */}
      {subTab === 'house' && (
        <div className="space-y-4">
          {/* 顶部页面标题与操作栏 */}
          <div className="bg-white p-4 rounded-xl border border-[#d6e4db] shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">鹿舍管理</h4>
              </div>
            </div>
            <button
              id="add-house-btn"
              onClick={openCreateHouseModal}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>新增鹿舍</span>
            </button>
          </div>

          {/* 操作回执提示 */}
          {houseNotice && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2 font-medium flex-wrap">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{houseNotice}</span>
              </div>
              <button
                onClick={() => setHouseNotice(null)}
                className="text-emerald-600 hover:text-emerald-900 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 搜索与类型筛选栏 */}
          <div className="bg-white rounded-xl border border-[#d6e4db] p-3.5 shadow-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  鹿舍编号
                </label>
                <input
                  type="text"
                  placeholder="如: H202601"
                  value={houseCodeSearch}
                  onChange={(e) => setHouseCodeSearch(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#f6faf7] border border-[#d6e4db] rounded-lg text-xs text-slate-800 focus:bg-white focus:border-emerald-600 focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  鹿舍名称
                </label>
                <input
                  type="text"
                  placeholder="请输入鹿舍名称"
                  value={houseNameSearch}
                  onChange={(e) => setHouseNameSearch(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#f6faf7] border border-[#d6e4db] rounded-lg text-xs text-slate-800 focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  关联基站
                </label>
                <input
                  type="text"
                  placeholder="请输入基站编号"
                  value={houseHostSearch}
                  onChange={(e) => setHouseHostSearch(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#f6faf7] border border-[#d6e4db] rounded-lg text-xs text-slate-800 focus:bg-white focus:border-emerald-600 focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  负责人
                </label>
                <input
                  type="text"
                  placeholder="请输入负责人姓名"
                  value={houseManagerSearch}
                  onChange={(e) => setHouseManagerSearch(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#f6faf7] border border-[#d6e4db] rounded-lg text-xs text-slate-800 focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  鹿舍类型
                </label>
                <select
                  value={houseTypeFilter}
                  onChange={(e) => setHouseTypeFilter(e.target.value as any)}
                  className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-emerald-600 focus:outline-none cursor-pointer"
                >
                  <option value="ALL">全部鹿舍类型</option>
                  <option value="公鹿舍">公鹿舍</option>
                  <option value="母鹿舍">母鹿舍</option>
                  <option value="育成鹿舍">育成鹿舍</option>
                  <option value="隔离/产房">隔离/产房</option>
                  <option value="综合鹿舍">综合鹿舍</option>
                </select>
              </div>
            </div>

            {(houseCodeSearch ||
              houseNameSearch ||
              houseHostSearch ||
              houseManagerSearch ||
              houseTypeFilter !== 'ALL') && (
              <div className="flex justify-end pt-2 border-t border-[#eef4f0]">
                <button
                  type="button"
                  onClick={() => {
                    setHouseCodeSearch('');
                    setHouseNameSearch('');
                    setHouseHostSearch('');
                    setHouseManagerSearch('');
                    setHouseTypeFilter('ALL');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#d6e4db] hover:bg-[#f2f7f4] text-slate-600 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>重置筛选</span>
                </button>
              </div>
            )}
          </div>

          {/* 鹿舍卡片列表 */}
          {filteredHouses.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#d6e4db] p-10 text-center text-xs text-slate-500">
              未找到符合筛选条件的鹿舍记录，可调整筛选条件或点击右上角「新增鹿舍」。
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {filteredHouses.map((house) => {
                const mounted = getHouseMountedInfo(house);
                const linkedCount = mounted.mountedDeers.length;
                const occupancy =
                  house.capacity > 0 ? Math.round((linkedCount / house.capacity) * 100) : 0;
                return (
                  <div
                    key={house.id}
                    className="rounded-2xl border shadow-xs p-4 flex flex-col justify-between space-y-3 transition-all bg-white border-[#d6e4db] hover:border-emerald-400"
                  >
                    <div className="space-y-3">
                      {/* 顶部编号与名称 */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700">
                            {house.id}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                            {house.type}
                          </span>
                        </div>
                        <h4
                          className="text-sm font-bold mt-1.5 truncate text-slate-900"
                          title={house.name}
                        >
                          {house.name}
                        </h4>
                        <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                          <span>负责人: {house.manager || '未指定'}</span>
                          <span>·</span>
                          <span>{house.penCount ?? 12} 个栏位</span>
                        </div>
                      </div>

                      {/* 在栏容量进度 */}
                      <div className="space-y-1 text-xs text-slate-600">
                        <div className="flex justify-between">
                          <span>在栏 / 容量:</span>
                          <strong className="font-mono text-slate-900">
                            {linkedCount} / {house.capacity} 只 ({occupancy}%)
                          </strong>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              occupancy >= 95 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, occupancy)}%` }}
                          />
                        </div>
                      </div>

                      {/* 已挂载物联设备摘要（由设备管理端统一关联） */}
                      <div className="pt-2 border-t border-slate-100 text-[11px] space-y-1 text-slate-500 font-mono">
                        <div className="flex items-start justify-between gap-2">
                          <span className="flex items-center gap-1 font-sans shrink-0">
                            <MapPin className="w-3 h-3 text-emerald-600" /> 地图建筑:
                          </span>
                          {house.buildingName ? (
                            <span
                              className="text-slate-800 font-sans font-semibold text-right leading-tight truncate"
                              title={
                                house.modelBounds
                                  ? `${house.buildingName} (${house.buildingId}) | X: ${house.modelBounds.minX.toFixed(1)}~${house.modelBounds.maxX.toFixed(1)}, Z: ${house.modelBounds.minZ.toFixed(1)}~${house.modelBounds.maxZ.toFixed(1)}, Y: ${house.modelBounds.minY.toFixed(1)}~${house.modelBounds.maxY.toFixed(1)}`
                                  : house.buildingName
                              }
                            >
                              {house.buildingName}
                            </span>
                          ) : (
                            <span className="text-amber-600 font-sans">未定位</span>
                          )}
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="flex items-center gap-1 font-sans shrink-0">
                            <Radio className="w-3 h-3 text-emerald-600" /> 定位基站:
                          </span>
                          {mounted.mountedStations.length === 0 ? (
                            <span className="text-slate-400 font-sans">未关联</span>
                          ) : (
                            <span
                              className="text-emerald-700 font-bold text-right leading-tight break-all"
                              title={mounted.mountedStations.map((s) => `${s.code} (${s.name})`).join('、')}
                            >
                              {mounted.mountedStations.map((s) => s.code).join('、')}
                            </span>
                          )}
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="flex items-center gap-1 font-sans shrink-0">
                            <Thermometer className="w-3 h-3 text-sky-600" /> 环境采集箱:
                          </span>
                          {mounted.mountedEnvDevices.length === 0 ? (
                            <span className="text-slate-400 font-sans">未关联</span>
                          ) : (
                            <span
                              className="text-slate-700 text-right leading-tight break-all"
                              title={mounted.mountedEnvDevices.map((d) => `${d.code} (${d.name})`).join('、')}
                            >
                              {mounted.mountedEnvDevices.map((d) => d.code).join('、')}
                            </span>
                          )}
                        </div>
                        <div className="flex justify-between">
                          <span className="flex items-center gap-1 font-sans">
                            <Video className="w-3 h-3 text-indigo-600" /> AI摄像机:
                          </span>
                          <span className={mounted.mountedCameras.length > 0 ? 'text-slate-800' : 'text-slate-400 font-sans'}>
                            {mounted.mountedCameras.length > 0
                              ? `${mounted.mountedCameras.length} 路`
                              : '未关联'}
                          </span>
                        </div>
                      </div>

                      {house.note && (
                        <p className="text-[11px] text-slate-400 line-clamp-1" title={house.note}>
                          备注：{house.note}
                        </p>
                      )}
                    </div>

                    {/* 底部操作按钮组 */}
                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1.5 text-[11px]">
                      <button
                        onClick={() => setViewingHouse(house)}
                        className="px-2.5 py-1 rounded-lg border border-[#d6e4db] text-slate-700 hover:bg-[#f3f7f4] font-medium flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Eye className="w-3 h-3 text-emerald-700" />
                        <span>鹿只 ({linkedCount})</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openEditHouseModal(house)}
                          className="px-2.5 py-1 rounded-lg border border-sky-200 text-sky-700 hover:bg-sky-50 font-medium flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>编辑</span>
                        </button>

                        <button
                          onClick={() => setDeletingHouse(house)}
                          className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-medium flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>删除</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 单个录入建档弹窗 */}
      {showSingleModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-lg w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-600" /> 单个鹿只入库与耳标绑定
              </h3>
              <button onClick={() => setShowSingleModal(false)} className="text-slate-400 hover:text-slate-700">
                ✕
              </button>
            </div>

            <form onSubmit={handleSingleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 flex items-center justify-between">
                    <span>唯一鹿只识别编码</span>
                    <span className="text-[10px] text-slate-400">系统自动生成</span>
                  </label>
                  <input
                    type="text"
                    disabled
                    value={newDeerForm.deerCode}
                    placeholder="系统自动生成"
                    className="w-full bg-slate-100/85 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-500 placeholder:text-slate-400 font-mono cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">鹿只名称</label>
                  <input
                    type="text"
                    placeholder="选填（不可重名）"
                    value={newDeerForm.name}
                    onChange={(e) => {
                      setSingleFormError('');
                      setNewDeerForm({ ...newDeerForm, name: e.target.value });
                    }}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">
                    状态 <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={newDeerForm.archiveStatus}
                    onChange={(e) => {
                      const nextStatus = e.target.value as '在栏' | '已售出';
                      setSingleFormError('');
                      setNewDeerForm((prev) => ({
                        ...prev,
                        archiveStatus: nextStatus,
                        earTagId:
                          nextStatus === '已售出'
                            ? ''
                            : prev.earTagId || availableEarTags[0]?.code || '',
                      }));
                    }}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  >
                    <option value="在栏">在栏</option>
                    <option value="已售出">已售出</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-600 mb-1">
                    选择未绑定耳标
                  </label>
                  {newDeerForm.archiveStatus === '已售出' ? (
                    <div className="w-full bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl text-[11px] text-slate-500">
                      已售出历史档案无需绑定耳标，耳标保留在库中可供复用
                    </div>
                  ) : availableEarTags.length === 0 ? (
                    <div className="w-full bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl text-[11px] text-amber-700">
                      暂无空闲未绑定耳标，请先在「定位耳标管理」新增或批量导入
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={singleTagSearch}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSingleTagSearch(val);
                            const q = val.trim().toLowerCase();
                            if (!q) return;
                            const hit = availableEarTags.find(
                              (t) =>
                                t.code.toLowerCase().includes(q) ||
                                t.name.toLowerCase().includes(q)
                            );
                            if (hit) {
                              setSingleFormError('');
                              setNewDeerForm((prev) => ({ ...prev, earTagId: hit.code }));
                            }
                          }}
                          placeholder="搜索空闲耳标编号..."
                          className="w-full bg-white border border-slate-200 pl-8 pr-7 py-1.5 rounded-xl text-[11px] text-slate-700 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
                        />
                        {singleTagSearch && (
                          <button
                            type="button"
                            onClick={() => setSingleTagSearch('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            title="清空搜索"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <select
                        required
                        value={newDeerForm.earTagId}
                        onChange={(e) => {
                          setSingleFormError('');
                          setNewDeerForm({ ...newDeerForm, earTagId: e.target.value });
                        }}
                        className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-emerald-700 font-mono focus:border-emerald-500 focus:bg-white focus:outline-none"
                      >
                        <option value="">请选择未绑定耳标编号</option>
                        {filteredSingleEarTags.length === 0 ? (
                          <option value="" disabled>
                            未找到匹配「{singleTagSearch.trim()}」的空闲耳标
                          </option>
                        ) : (
                          filteredSingleEarTags.map((tag) => (
                            <option key={tag.id} value={tag.code}>
                              {tag.code}（空闲未绑定）
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  )}
                </div>
              </div>
              {singleFormError && (
                <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-[11px]">
                  {singleFormError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">
                    品种类型 <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={newDeerForm.breed}
                    onChange={(e) => {
                      setSingleFormError('');
                      setNewDeerForm({ ...newDeerForm, breed: e.target.value });
                    }}
                    className={`w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl focus:border-emerald-500 focus:bg-white focus:outline-none ${
                      newDeerForm.breed ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    <option value="">请选择品种类型</option>
                    {breeds.map((b) => (
                      <option key={b.id} value={b.name} className="text-slate-800">
                        {b.name}
                      </option>
                    ))}
                    {breeds.length === 0 && newDeerForm.breed && (
                      <option value={newDeerForm.breed} className="text-slate-800">
                        {newDeerForm.breed}
                      </option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">性别</label>
                  <select
                    value={newDeerForm.gender}
                    onChange={(e) => {
                      setSingleFormError('');
                      setNewDeerForm({
                        ...newDeerForm,
                        gender: e.target.value as '' | '公' | '母',
                      });
                    }}
                    className={`w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl focus:border-emerald-500 focus:bg-white focus:outline-none ${
                      newDeerForm.gender ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    <option value="">请选择性别（选填）</option>
                    <option value="公" className="text-slate-800">公 (雄性)</option>
                    <option value="母" className="text-slate-800">母 (雌性)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">出生年月</label>
                  <input
                    type="month"
                    max={currentYearMonth}
                    value={newDeerForm.birthMonth}
                    onChange={(e) => {
                      setSingleFormError('');
                      setNewDeerForm({ ...newDeerForm, birthMonth: e.target.value });
                    }}
                    className={`w-full min-w-0 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none ${
                      newDeerForm.birthMonth ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-slate-600 mb-1">
                    <span>月龄</span>
                    <span className="text-[10px] text-slate-400">自动计算，不可更改</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    placeholder="选择出生年月后自动计算"
                    value={
                      newDeerForm.birthMonth
                        ? `${getAgeMonthsFromBirthMonth(newDeerForm.birthMonth)}个月`
                        : ''
                    }
                    className="w-full bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-500 tabular-nums cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">
                    分配初始圈舍 <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={newDeerForm.houseId}
                    onChange={(e) => {
                      setSingleFormError('');
                      setNewDeerForm({ ...newDeerForm, houseId: e.target.value });
                    }}
                    className={`w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl focus:border-emerald-500 focus:bg-white focus:outline-none ${
                      newDeerForm.houseId ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    <option value="">请选择初始圈舍</option>
                    {activeHouses.map((h) => (
                      <option key={h.id} value={h.id} className="text-slate-800">
                        {h.name} (在栏 {h.currentCount}/{h.capacity})
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[10px] text-slate-400">
                    仅建档时分配，后续换舍请使用「转舍调群」功能
                  </p>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">体重 (kg)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    placeholder="选填"
                    value={newDeerForm.weightKg}
                    onChange={(e) => setNewDeerForm({ ...newDeerForm, weightKg: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowSingleModal(false)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={
                    newDeerForm.archiveStatus !== '已售出' &&
                    (availableEarTags.length === 0 || !newDeerForm.earTagId)
                  }
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs shadow-sm"
                >
                  确认录入建档
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 批量导入（按数量入库）弹窗 */}
      {showBatchModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-md w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95 flex flex-col">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> 批量导入（按数量）
              </h3>
              <button
                onClick={() => setShowBatchModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleBatchSubmit} className="space-y-3 text-xs">
              <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                按数量导入的新鹿默认状态为「在栏」、初始为「未绑定」耳标状态，后续请在鹿只列表中逐一绑定空闲耳标。
              </div>

              <div>
                <label className="block text-slate-600 mb-1">批量导入数量 (只)</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={batchForm.count}
                  onChange={(e) => setBatchForm({ ...batchForm, count: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-600 mb-1">
                  品种 <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={batchForm.breed}
                  onChange={(e) => {
                    setBatchFormError('');
                    setBatchForm({ ...batchForm, breed: e.target.value });
                  }}
                  className={`w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl focus:border-emerald-500 focus:bg-white focus:outline-none ${
                    batchForm.breed ? 'text-slate-800' : 'text-slate-400'
                  }`}
                >
                  <option value="">请选择品种</option>
                  {breeds.map((b) => (
                    <option key={b.id} value={b.name} className="text-slate-800">
                      {b.name}
                    </option>
                  ))}
                  {breeds.length === 0 && batchForm.breed && (
                    <option value={batchForm.breed} className="text-slate-800">
                      {batchForm.breed}
                    </option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-slate-600 mb-1">
                  目标圈舍 <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={batchForm.houseId}
                  onChange={(e) => {
                    setBatchFormError('');
                    setBatchForm({ ...batchForm, houseId: e.target.value });
                  }}
                  className={`w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl focus:border-emerald-500 focus:bg-white focus:outline-none ${
                    batchForm.houseId ? 'text-slate-800' : 'text-slate-400'
                  }`}
                >
                  <option value="">请选择目标圈舍</option>
                  {activeHouses.map((h) => (
                    <option key={h.id} value={h.id} className="text-slate-800">
                      {h.name} (在栏 {h.currentCount}/{h.capacity})
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[10px] text-slate-400">
                  仅建档时分配，后续换舍请使用「转舍调群」功能
                </p>
              </div>

              <div>
                <label className="block text-slate-600 mb-1">默认状态</label>
                <div className="w-full bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl text-emerald-700 font-semibold flex items-center justify-between">
                  <span>在栏</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-normal text-slate-400">
                    <Lock className="w-3 h-3" />
                    默认在栏
                  </span>
                </div>
              </div>

              {batchFormError && (
                <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-[11px]">
                  {batchFormError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  确认批量导入
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 登记转舍调群弹窗（先选鹿舍 -> 弹出对应鹿只名单 -> 支持单只/批量转舍） */}
      {showTransferModal && (() => {
        const selectedSourceHouse = activeHouses.find((h) => h.id === transferFromHouseId);
        const selectedTargetHouse = transferTargetHouseOptions.find(
          (h) => h.id === transferForm.toHouse
        );
        const selectedIdSet = new Set(selectedTransferDeerIds);
        const filteredIds = filteredSourceHouseDeers.map((d) => d.id);
        const allFilteredSelected =
          filteredIds.length > 0 && filteredIds.every((id) => selectedIdSet.has(id));
        const canSubmit =
          Boolean(selectedSourceHouse) &&
          Boolean(selectedTargetHouse) &&
          selectedTransferDeerIds.length > 0;

        return (
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
            onClick={() => {
              setShowTransferModal(false);
              resetTransferDeerFilter();
            }}
          >
            <div
              className="bg-white border border-slate-200/80 rounded-2xl max-w-2xl w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-emerald-600" /> 登记鹿只调群 / 转舍
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowTransferModal(false);
                    resetTransferDeerFilter();
                  }}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleTransferSubmit} className="space-y-4 text-xs">
                {/* 第一步：选择调出鹿舍 */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold inline-flex items-center justify-center">
                        1
                      </span>
                      选择调出鹿舍 <span className="text-rose-500">*</span>
                    </label>
                    {selectedSourceHouse && (
                      <span className="text-[11px] text-emerald-700 font-semibold">
                        当前选中：{selectedSourceHouse.name}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {activeHouses.map((h) => {
                      const inPenCount = liveHouseDeerCountMap.get(h.id) || 0;
                      const isSelected = transferFromHouseId === h.id;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => handleSelectTransferFromHouse(h.id)}
                          className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                              : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                isSelected
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {h.id}
                            </span>
                            <span
                              className={`text-[10px] font-mono font-bold ${
                                inPenCount > 0 ? 'text-emerald-700' : 'text-slate-400'
                              }`}
                            >
                              {inPenCount} 头
                            </span>
                          </div>
                          <div className="font-bold text-slate-900 mt-1.5 truncate" title={h.name}>
                            {h.name}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{h.type}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 第二步：弹出对应鹿舍的鹿只名单 */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <span
                        className={`w-5 h-5 rounded-full text-[10px] font-bold inline-flex items-center justify-center ${
                          selectedSourceHouse
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        2
                      </span>
                      {selectedSourceHouse
                        ? `选择【${selectedSourceHouse.name}】调出鹿只名单`
                        : '对应鹿只名单'}
                    </label>

                    {selectedSourceHouse && (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                          已选 {selectedTransferDeerIds.length} / {sourceHouseDeers.length} 头
                        </span>
                        {filteredSourceHouseDeers.length > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (allFilteredSelected) {
                                  const filteredSet = new Set(filteredIds);
                                  setSelectedTransferDeerIds((prev) =>
                                    prev.filter((id) => !filteredSet.has(id))
                                  );
                                } else {
                                  setSelectedTransferDeerIds((prev) =>
                                    Array.from(new Set([...prev, ...filteredIds]))
                                  );
                                }
                              }}
                              className="px-2 py-0.5 rounded-md border border-emerald-200 bg-white hover:bg-emerald-50 text-emerald-700 text-[11px] font-semibold cursor-pointer"
                            >
                              {allFilteredSelected ? '取消全选当前' : '全选当前'}
                            </button>
                            {selectedTransferDeerIds.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setSelectedTransferDeerIds([])}
                                className="px-2 py-0.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[11px] cursor-pointer"
                              >
                                清空已选
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {!selectedSourceHouse ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-8 px-4 text-center text-slate-500">
                      <Building2 className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                      <div>请先在上方选择调出鹿舍，选择后将自动展开该鹿舍下的在栏鹿只名单</div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-emerald-200/90 bg-white overflow-hidden animate-in fade-in duration-150">
                      {/* 名单内独立搜索框 */}
                      <div className="p-2.5 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          placeholder="识别编码，如 LC20261228..."
                          value={transferDeerFilter.deerCode}
                          onChange={(e) =>
                            setTransferDeerFilter((prev) => ({
                              ...prev,
                              deerCode: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[130px] bg-white border border-slate-200 focus:border-emerald-600 px-2.5 py-1.5 rounded-lg text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none font-mono"
                        />
                        <input
                          type="text"
                          placeholder="耳标编号，如 E2026-..."
                          value={transferDeerFilter.earTagId}
                          onChange={(e) =>
                            setTransferDeerFilter((prev) => ({
                              ...prev,
                              earTagId: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[130px] bg-white border border-slate-200 focus:border-emerald-600 px-2.5 py-1.5 rounded-lg text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none font-mono"
                        />
                        <input
                          type="text"
                          placeholder="鹿只名称"
                          value={transferDeerFilter.name}
                          onChange={(e) =>
                            setTransferDeerFilter((prev) => ({
                              ...prev,
                              name: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[110px] bg-white border border-slate-200 focus:border-emerald-600 px-2.5 py-1.5 rounded-lg text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
                        />
                        {hasTransferDeerFilter && (
                          <button
                            type="button"
                            onClick={resetTransferDeerFilter}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] text-slate-600 cursor-pointer shrink-0"
                          >
                            重置
                          </button>
                        )}
                      </div>

                      {sourceHouseDeers.length === 0 ? (
                        <div className="py-8 text-center text-slate-400 text-xs">
                          该鹿舍当前无在栏鹿只，请选择其他鹿舍。
                        </div>
                      ) : filteredSourceHouseDeers.length === 0 ? (
                        <div className="py-6 text-center text-amber-700 bg-amber-50/50 text-[11px]">
                          未筛选到符合条件的鹿只，请调整搜索条件。
                        </div>
                      ) : (
                        <div className="max-h-56 overflow-y-auto">
                          <table className="w-full text-left text-[11px]">
                            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0 z-10">
                              <tr>
                                <th className="px-3 py-2 w-10 text-center">选择</th>
                                <th className="px-2.5 py-2">鹿只名称</th>
                                <th className="px-2.5 py-2">识别编码</th>
                                <th className="px-2.5 py-2">耳标编号</th>
                                <th className="px-2.5 py-2">品种 / 性别</th>
                                <th className="px-2.5 py-2">栏位</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filteredSourceHouseDeers.map((d) => {
                                const isChecked = selectedIdSet.has(d.id);
                                return (
                                  <tr
                                    key={d.id}
                                    onClick={() => handleToggleTransferDeer(d.id)}
                                    className={`cursor-pointer transition-colors ${
                                      isChecked
                                        ? 'bg-emerald-50/90 hover:bg-emerald-50'
                                        : 'hover:bg-slate-50'
                                    }`}
                                  >
                                    <td className="px-3 py-2 text-center">
                                      <span
                                        className={`w-4 h-4 rounded inline-flex items-center justify-center border transition-colors ${
                                          isChecked
                                            ? 'bg-emerald-600 border-emerald-600 text-white'
                                            : 'bg-white border-slate-300'
                                        }`}
                                      >
                                        {isChecked && <Check className="w-3 h-3" />}
                                      </span>
                                    </td>
                                    <td className="px-2.5 py-2 font-semibold text-slate-900 whitespace-nowrap">
                                      {d.name}
                                    </td>
                                    <td className="px-2.5 py-2 font-mono text-slate-600 whitespace-nowrap">
                                      {d.deerCode || '-'}
                                    </td>
                                    <td className="px-2.5 py-2 font-mono font-semibold text-emerald-700 whitespace-nowrap">
                                      {d.earTagId || '未绑定'}
                                    </td>
                                    <td className="px-2.5 py-2 text-slate-600 whitespace-nowrap">
                                      {d.breed} · {d.gender || '-'}
                                    </td>
                                    <td className="px-2.5 py-2 font-mono text-slate-500 whitespace-nowrap">
                                      {d.penNo || '-'}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 第三步：目标调入圈舍与流转信息 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      目标调入圈舍 <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={transferForm.toHouse}
                      onChange={(e) => setTransferForm({ ...transferForm, toHouse: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    >
                      {transferTargetHouseOptions.length === 0 ? (
                        <option value="">暂无其他可选鹿舍</option>
                      ) : (
                        transferTargetHouseOptions.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name} (在栏 {liveHouseDeerCountMap.get(h.id) || 0}/{h.capacity})
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">转群类型</label>
                    <select
                      value={transferForm.transferType}
                      onChange={(e) =>
                        setTransferForm({
                          ...transferForm,
                          transferType: e.target.value as TransferRecord['transferType'],
                        })
                      }
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    >
                      <option value="发情配种">发情配种转舍</option>
                      <option value="病患隔离">病患隔离特护</option>
                      <option value="断奶分群">育成断奶分栏</option>
                      <option value="常规调群">常规舍位调配</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">经办人</label>
                    <input
                      type="text"
                      value={transferForm.operator}
                      onChange={(e) =>
                        setTransferForm({ ...transferForm, operator: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">转舍原因说明</label>
                    <input
                      type="text"
                      value={transferForm.reason}
                      onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })}
                      placeholder="请输入转舍原因说明"
                      className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-slate-500">
                    {canSubmit && selectedSourceHouse && selectedTargetHouse ? (
                      <span>
                        将把 <strong className="text-emerald-700 font-mono">{selectedTransferDeerIds.length}</strong>{' '}
                        头鹿只从 <strong className="text-slate-800">{selectedSourceHouse.name}</strong> 调入{' '}
                        <strong className="text-slate-800">{selectedTargetHouse.name}</strong>
                      </span>
                    ) : (
                      <span>请先选择调出鹿舍并勾选至少 1 头鹿只</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowTransferModal(false);
                        resetTransferDeerFilter();
                      }}
                      className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      disabled={!canSubmit}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                    >
                      确认转舍 ({selectedTransferDeerIds.length} 头)
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* 编辑鹿只信息弹窗 */}
      {editingDeer && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-lg w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Pencil className="w-4 h-4 text-sky-600" /> 编辑鹿只档案信息
              </h3>
              <button
                onClick={() => setEditingDeer(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 flex items-center justify-between">
                    <span>唯一鹿只识别编码</span>
                    <span className="text-[10px] text-slate-400">系统自动生成</span>
                  </label>
                  <input
                    type="text"
                    disabled
                    value={editForm.deerCode}
                    placeholder="系统自动生成"
                    className="w-full bg-slate-100/85 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-500 placeholder:text-slate-400 font-mono cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">鹿只名称</label>
                  <input
                    type="text"
                    placeholder="选填（不可重名）"
                    value={editForm.name}
                    onChange={(e) => {
                      setEditFormError('');
                      setEditForm({ ...editForm, name: e.target.value });
                    }}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              {editFormError && (
                <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-[11px]">
                  {editFormError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <span>耳标编码</span>
                      <Lock className="w-3 h-3 text-slate-400" />
                    </span>
                    <span className="text-[10px] text-slate-400">不可更改</span>
                  </label>
                  <input
                    type="text"
                    disabled
                    value={editForm.earTagId || '未绑定'}
                    className="w-full bg-slate-100/85 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-500 font-mono cursor-not-allowed"
                    title="编辑档案时不允许更改耳标，如需更换请使用「绑定/回收耳标」功能"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">
                    状态 <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editForm.archiveStatus}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        archiveStatus: e.target.value as '在栏' | '已售出',
                      })
                    }
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  >
                    <option value="在栏">在栏</option>
                    <option value="已售出">已售出</option>
                  </select>
                </div>
              </div>
              {editForm.archiveStatus === '已售出' &&
                editingDeer.archiveStatus !== '已售出' &&
                editingDeer.earTagId &&
                editingDeer.earTagId !== '未绑定' && (
                  <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      保存为「已售出」后，当前绑定的耳标{' '}
                      <strong className="font-mono">{editingDeer.earTagId}</strong>{' '}
                      将自动解绑并退回耳标库供继续使用。
                    </span>
                  </div>
                )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">
                    品种类型 <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={editForm.breed}
                    onChange={(e) => {
                      setEditFormError('');
                      setEditForm({ ...editForm, breed: e.target.value });
                    }}
                    className={`w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl focus:border-emerald-500 focus:bg-white focus:outline-none ${
                      editForm.breed ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    <option value="">请选择品种类型</option>
                    {breeds.map((b) => (
                      <option key={b.id} value={b.name} className="text-slate-800">
                        {b.name}
                      </option>
                    ))}
                    {editForm.breed && !breeds.some((b) => b.name === editForm.breed) && (
                      <option value={editForm.breed} className="text-slate-800">
                        {editForm.breed}（已删除鹿种）
                      </option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">性别</label>
                  <select
                    value={editForm.gender}
                    onChange={(e) =>
                      setEditForm({ ...editForm, gender: e.target.value as '' | '公' | '母' })
                    }
                    className={`w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl focus:border-emerald-500 focus:bg-white focus:outline-none ${
                      editForm.gender ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    <option value="">未填写</option>
                    <option value="公" className="text-slate-800">
                      公
                    </option>
                    <option value="母" className="text-slate-800">
                      母
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">当前体征 (℃)</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="选填"
                    value={editForm.temperature}
                    onChange={(e) =>
                      setEditForm({ ...editForm, temperature: e.target.value })
                    }
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 placeholder:text-slate-400 font-mono focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">出生年月</label>
                  <input
                    type="month"
                    max={currentYearMonth}
                    value={editForm.birthMonth}
                    onChange={(e) => {
                      const ym = e.target.value;
                      setEditForm({
                        ...editForm,
                        birthMonth: ym,
                        ageMonths: ym ? String(getAgeMonthsFromBirthMonth(ym)) : '',
                      });
                    }}
                    className={`w-full min-w-0 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none ${
                      editForm.birthMonth ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-slate-600 mb-1">
                    <span>月龄</span>
                    <span className="text-[10px] text-slate-400">自动计算，不可更改</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    placeholder="选择出生年月后自动计算"
                    value={
                      editForm.birthMonth
                        ? `${getAgeMonthsFromBirthMonth(editForm.birthMonth)}个月`
                        : ''
                    }
                    className="w-full bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-500 tabular-nums cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 flex items-center gap-1">
                    <span>养殖所在圈舍区域</span>
                    <Lock className="w-3 h-3 text-slate-400" />
                  </label>
                  <div
                    className="w-full bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-600 flex items-center justify-between gap-2 cursor-not-allowed"
                    title="建档完成后不可在档案中直接更改圈舍，请使用转舍调群功能"
                  >
                    <span className="truncate font-medium">
                      {editingDeer.houseName}
                      {editingDeer.houseId === 'UNASSIGNED'
                        ? ' (待分群)'
                        : !activeHouses.some((h) => h.id === editingDeer.houseId)
                        ? ' (已归档)'
                        : ''}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">已锁定</span>
                  </div>
                  <p className="mt-1 text-[10px] text-amber-600">
                    建档后不可修改，变换圈舍请使用「转舍调群」功能
                  </p>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">体重 (kg)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    placeholder="选填"
                    value={editForm.weightKg}
                    onChange={(e) => setEditForm({ ...editForm, weightKg: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">建档人</label>
                  <input
                    type="text"
                    value={editForm.creator}
                    onChange={(e) => setEditForm({ ...editForm, creator: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">健康与巡检备注</label>
                  <input
                    type="text"
                    value={editForm.healthNote}
                    onChange={(e) => setEditForm({ ...editForm, healthNote: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingDeer(null)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  保存修改
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 绑定耳标弹窗 */}
      {bindingDeer && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-md w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-teal-600" /> 绑定测温耳标
              </h3>
              <button
                onClick={() => setBindingDeer(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleBindSubmit} className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1">
                <div>
                  <span className="text-slate-400">绑定鹿只：</span>
                  <strong className="text-slate-900">{bindingDeer.name}</strong>
                </div>
                <div>
                  <span className="text-slate-400">所属圈舍：</span>
                  <span className="text-slate-700">{bindingDeer.houseName}</span>
                </div>
              </div>

              {availableEarTags.length > 0 && (
                <div>
                  <label className="block text-slate-600 mb-1">选择待领用/已回收耳标</label>
                  <select
                    value={availableEarTags.some((t) => t.code === bindTagInput) ? bindTagInput : ''}
                    onChange={(e) => {
                      setBindTagInput(e.target.value);
                      setBindError('');
                    }}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 font-mono"
                  >
                    <option value="">-- 请选择空闲耳标或下方手动输入 --</option>
                    {availableEarTags.map((tag) => (
                      <option key={tag.id} value={tag.code}>
                        {tag.code} · {tag.name} ({tag.lastActive})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-slate-600">耳标编码</label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextCode = generateNextEarTagCode(
                        devices.filter((d) => d.category === '耳标设备'),
                        0,
                        deers.map((d) => d.earTagId)
                      );
                      setBindTagInput(nextCode);
                      setBindError('');
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11px] font-semibold transition-colors cursor-pointer"
                    title="按规则 E{入库年份}-{4位本年度入库序号} 自动生成新耳标编码"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>自动生成</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="请输入或自动生成耳标编码，如 E2026-0101"
                  value={bindTagInput}
                  onChange={(e) => {
                    setBindTagInput(e.target.value);
                    setBindError('');
                  }}
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-emerald-700 font-mono font-bold focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
                <p className="mt-1 text-[10px] text-slate-400">
                  编码规则：E + 入库年份 + 4位本年度入库序号（如 E2026-0101），可自动生成或手动修改
                </p>
              </div>

              {bindError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-xl text-[11px]">
                  {bindError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setBindingDeer(null)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  确认绑定
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 回收耳标确认弹窗 */}
      {recyclingDeer && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200/80 rounded-2xl max-w-md w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-rose-600" /> 确认回收耳标
              </h3>
              <button
                onClick={() => setRecyclingDeer(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-rose-50/70 border border-rose-200/80 p-3 rounded-xl space-y-1.5">
                <div>
                  <span className="text-slate-500">目标鹿只：</span>
                  <strong className="text-slate-900">{recyclingDeer.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500">当前绑定耳标：</span>
                  <strong className="font-mono text-rose-700">{recyclingDeer.earTagId}</strong>
                </div>
              </div>

              <p className="text-slate-600 leading-relaxed">
                回收后，该鹿只耳标状态将变更为「未绑定」，原耳标将释放为空闲状态并可重新绑定给其他鹿只使用。
              </p>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setRecyclingDeer(null)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleRecycleConfirm}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  确认回收
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 新增 / 编辑鹿舍弹窗 */}
      {showHouseModal && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
          onClick={() => setShowHouseModal(false)}
        >
          <div
            className="bg-white border border-slate-200/80 rounded-2xl max-w-xl w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  {editingHouse ? `编辑鹿舍信息 · ${editingHouse.id}` : '新增鹿舍档案'}
                </h3>
              </div>
              <button
                onClick={() => setShowHouseModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleHouseFormSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    鹿舍编号 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingHouse)}
                    value={houseForm.id}
                    onChange={(e) => {
                      setHouseForm({ ...houseForm, id: e.target.value });
                      setHouseFormError('');
                    }}
                    placeholder="如 H202605"
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-mono text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none disabled:opacity-60"
                  />
                  <p className="mt-1 text-[10px] text-slate-400">
                    规则：H（鹿舍）+ 年份 + 两位序号，如 H202603
                  </p>
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    鹿舍名称 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={houseForm.name}
                    onChange={(e) => {
                      setHouseForm({ ...houseForm, name: e.target.value });
                      setHouseFormError('');
                    }}
                    placeholder="如 5号生态繁育鹿舍"
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">鹿舍类型</label>
                  <select
                    value={houseForm.type}
                    onChange={(e) =>
                      setHouseForm({ ...houseForm, type: e.target.value as HouseInfo['type'] })
                    }
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                  >
                    <option value="公鹿舍">公鹿舍</option>
                    <option value="母鹿舍">母鹿舍</option>
                    <option value="育成鹿舍">育成鹿舍</option>
                    <option value="隔离/产房">隔离/产房</option>
                    <option value="综合鹿舍">综合鹿舍</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">
                    参考容量 (头) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    required
                    value={houseForm.capacity}
                    onChange={(e) => setHouseForm({ ...houseForm, capacity: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-mono text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 font-semibold mb-1">栏位数量 (个)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={houseForm.penCount}
                    onChange={(e) => setHouseForm({ ...houseForm, penCount: Number(e.target.value) })}
                    className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl font-mono text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">责任饲养员 / 管理员</label>
                <input
                  type="text"
                  value={houseForm.manager}
                  onChange={(e) => setHouseForm({ ...houseForm, manager: e.target.value })}
                  placeholder="如 张班长"
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                />
              </div>

              {/* 三维地图主体建筑选址与范围坐标 */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-600 font-semibold">
                    地图主体建筑与范围坐标 <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowHouseBuildingPicker(true)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{houseForm.buildingId ? '点击地图更新建筑' : '点击地图选择建筑'}</span>
                  </button>
                </div>

                {houseForm.buildingId && houseForm.modelBounds ? (
                  <div className="bg-[#f6faf7] border border-[#d6e4db] rounded-xl p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-mono text-[10px] font-bold shrink-0">
                          {houseForm.buildingId}
                        </span>
                        <span className="font-bold text-slate-900 truncate">
                          {houseForm.buildingName}
                        </span>
                      </div>
                      {typeof houseForm.modelX === 'number' &&
                        typeof houseForm.modelZ === 'number' && (
                          <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                            中心: ({houseForm.modelX.toFixed(1)},{' '}
                            {(houseForm.modelY ?? 0).toFixed(1)}, {houseForm.modelZ.toFixed(1)})
                          </span>
                        )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
                      <div className="bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5">
                        <div className="text-[10px] font-sans text-slate-400">X 范围坐标</div>
                        <div className="text-xs font-bold text-slate-900 mt-0.5">
                          {houseForm.modelBounds.minX.toFixed(1)} ~{' '}
                          {houseForm.modelBounds.maxX.toFixed(1)}
                        </div>
                      </div>
                      <div className="bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5">
                        <div className="text-[10px] font-sans text-slate-400">Z 范围坐标</div>
                        <div className="text-xs font-bold text-slate-900 mt-0.5">
                          {houseForm.modelBounds.minZ.toFixed(1)} ~{' '}
                          {houseForm.modelBounds.maxZ.toFixed(1)}
                        </div>
                      </div>
                      <div className="bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5">
                        <div className="text-[10px] font-sans text-slate-400">Y 高度范围</div>
                        <div className="text-xs font-bold text-slate-900 mt-0.5">
                          {houseForm.modelBounds.minY.toFixed(1)} ~{' '}
                          {houseForm.modelBounds.maxY.toFixed(1)}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowHouseBuildingPicker(true)}
                    className="w-full py-3.5 px-4 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-800 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    <span className="font-medium">
                      尚未选择地图主体建筑，点击打开三维地图选取建筑并带出范围坐标
                    </span>
                  </button>
                )}
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">鹿舍功能与管理备注</label>
                <textarea
                  rows={2}
                  value={houseForm.note}
                  onChange={(e) => setHouseForm({ ...houseForm, note: e.target.value })}
                  placeholder="记录该鹿舍的饲养定位、通风消毒规范或特殊设施说明..."
                  className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-slate-800"
                />
              </div>

              {editingHouse &&
                Number(houseForm.capacity) <
                  deers.filter((d) => d.houseId === editingHouse.id).length && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-xl text-[11px] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      提示：当前在栏鹿只为{' '}
                      {deers.filter((d) => d.houseId === editingHouse.id).length} 头，高于您设置的参考容量{' '}
                      {houseForm.capacity} 头，保存后该鹿舍将显示超容状态。
                    </span>
                  </div>
                )}

              {houseFormError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-xl text-[11px]">
                  {houseFormError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowHouseModal(false)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
                >
                  {editingHouse ? '保存鹿舍修改' : '确认新增鹿舍'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 删除鹿舍校验与确认弹窗 */}
      {deletingHouse && (() => {
        const mounted = getHouseMountedInfo(deletingHouse);
        const hasMountedDeers = mounted.mountedDeers.length > 0;
        const hasMountedDevices = mounted.totalDevices > 0;
        const isBlocked = hasMountedDeers || hasMountedDevices;

        return (
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
            onClick={() => setDeletingHouse(null)}
          >
            <div
              className="bg-white border border-slate-200/80 rounded-2xl max-w-lg w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  {isBlocked ? (
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                  ) : (
                    <Trash2 className="w-4 h-4 text-rose-600" />
                  )}
                  {isBlocked ? '无法删除该鹿舍' : '确认删除鹿舍'}
                </h3>
                <button
                  onClick={() => setDeletingHouse(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                        {deletingHouse.id}
                      </span>
                      <strong className="text-slate-900 text-sm">{deletingHouse.name}</strong>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      类型：{deletingHouse.type} · 参考容量：{deletingHouse.capacity} 头 · 负责人：
                      {deletingHouse.manager || '未指定'}
                    </div>
                  </div>
                </div>

                {isBlocked ? (
                  <div className="space-y-3">
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 px-3.5 py-2.5 rounded-xl flex items-start gap-2 leading-relaxed">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>
                        该鹿舍名下仍存在挂载的
                        {hasMountedDeers && hasMountedDevices
                          ? '鹿只与物联设备'
                          : hasMountedDeers
                          ? '在栏鹿只'
                          : '物联设备'}
                        ，不允许删除。请先将鹿只转出并在「设备管理」中解除设备关联后再执行删除。
                      </span>
                    </div>

                    {hasMountedDeers && (
                      <div className="border border-amber-200/80 bg-amber-50/50 rounded-xl p-3 space-y-1.5">
                        <div className="font-bold text-amber-900 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-amber-600" />
                            挂载鹿只 ({mounted.mountedDeers.length} 头)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const target = deletingHouse;
                              setDeletingHouse(null);
                              setViewingHouse(target);
                            }}
                            className="text-[11px] text-emerald-700 hover:underline font-medium cursor-pointer"
                          >
                            查看名单 →
                          </button>
                        </div>
                        <p className="text-[11px] text-amber-800">
                          当前仍有 {mounted.mountedDeers.length} 头在栏鹿只归属于该鹿舍，请先通过「转舍调群」迁移至其他鹿舍。
                        </p>
                      </div>
                    )}

                    {hasMountedDevices && (
                      <div className="border border-slate-200 rounded-xl p-3 space-y-2 bg-white">
                        <div className="font-bold text-slate-800">
                          挂载物联设备 ({mounted.totalDevices} 台)
                        </div>
                        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                          {mounted.mountedStations.map((bs) => (
                            <div
                              key={bs.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100"
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <Radio className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold shrink-0">
                                  定位基站
                                </span>
                                <span className="text-slate-800 font-medium truncate">{bs.name}</span>
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                {bs.code}
                              </span>
                            </div>
                          ))}
                          {mounted.mountedEnvDevices.map((dev) => (
                            <div
                              key={dev.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100"
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <Thermometer className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 font-semibold shrink-0">
                                  环境采集箱
                                </span>
                                <span className="text-slate-800 font-medium truncate">{dev.name}</span>
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                {dev.code}
                              </span>
                            </div>
                          ))}
                          {mounted.mountedCameras.map((cam) => (
                            <div
                              key={cam.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100"
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <Video className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold shrink-0">
                                  AI摄像机
                                </span>
                                <span className="text-slate-800 font-medium truncate">{cam.name}</span>
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                {cam.code}
                              </span>
                            </div>
                          ))}
                          {mounted.mountedOtherDevices.map((dev) => (
                            <div
                              key={dev.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100"
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-semibold shrink-0">
                                  物联设备
                                </span>
                                <span className="text-slate-800 font-medium truncate">{dev.name}</span>
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                {dev.code}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-2 flex justify-end border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setDeletingHouse(null)}
                        className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-xl text-xs cursor-pointer"
                      >
                        我知道了
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="bg-emerald-50 border border-emerald-200/80 text-emerald-800 px-3.5 py-2.5 rounded-xl flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>检测通过：该鹿舍名下无挂载鹿只与物联设备，允许删除。</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      删除后鹿舍【{deletingHouse.name}】({deletingHouse.id}) 将从鹿舍列表中永久移除，确认继续删除？
                    </p>
                    <div className="pt-2 flex justify-end space-x-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setDeletingHouse(null)}
                        className="px-3.5 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmDeleteHouse}
                        className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>确认删除鹿舍</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 查看鹿舍详情与关联鹿只弹窗 */}
      {viewingHouse && (() => {
        const houseDeers = deers.filter(
          (d) => d.houseId === viewingHouse.id && d.archiveStatus !== '已售出'
        );
        return (
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
            onClick={() => setViewingHouse(null)}
          >
            <div
              className="bg-white border border-slate-200/80 rounded-2xl max-w-2xl w-full p-5 text-slate-800 shadow-2xl animate-in zoom-in-95 max-h-[85vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-3 shrink-0">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    {viewingHouse.name} ({viewingHouse.id}) · 关联鹿只台账
                  </h3>
                </div>
                <button
                  onClick={() => setViewingHouse(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto border border-slate-100 rounded-xl">
                {houseDeers.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500">
                    该鹿舍当前暂无关联在栏鹿只。
                  </div>
                ) : (
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-[#f6faf7] text-[11px] text-slate-500 font-semibold border-b border-slate-100 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 whitespace-nowrap">鹿只识别编码</th>
                        <th className="px-3 py-2 whitespace-nowrap">耳标编码</th>
                        <th className="px-3 py-2 whitespace-nowrap">鹿只名称</th>
                        <th className="px-3 py-2 whitespace-nowrap">品种/性别</th>
                        <th className="px-3 py-2 whitespace-nowrap">栏位</th>
                        <th className="px-3 py-2 whitespace-nowrap">体温</th>
                        <th className="px-3 py-2 text-right whitespace-nowrap">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {houseDeers.map((d) => (
                        <tr key={d.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2 font-mono text-slate-700 font-semibold whitespace-nowrap">
                            {d.deerCode}
                          </td>
                          <td className="px-3 py-2 font-mono text-emerald-700 font-bold whitespace-nowrap">
                            {d.earTagId}
                          </td>
                          <td className="px-3 py-2 font-semibold text-slate-900 whitespace-nowrap">
                            {d.name || <span className="text-slate-400 font-normal">-</span>}
                          </td>
                          <td className="px-3 py-2">
                            {d.breed}
                            {d.gender ? ` (${d.gender})` : ''}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-500">{d.penNo || '-'}</td>
                          <td className="px-3 py-2 font-mono">
                            {d.temperature !== undefined ? `${d.temperature}℃` : '-'}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              onClick={() => {
                                setViewingHouse(null);
                                onSelectDeer(d);
                              }}
                              className="text-emerald-700 hover:underline font-medium cursor-pointer"
                            >
                              档案详情
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="pt-3 mt-3 border-t border-slate-100 flex justify-end items-center text-xs shrink-0">
                <button
                  onClick={() => setViewingHouse(null)}
                  className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 鹿舍三维地图主体建筑选址弹窗 */}
      <HouseBuildingPickerModal
        open={showHouseBuildingPicker}
        baseStations={baseStations}
        cameras={cameras}
        houses={houses}
        editingHouseId={editingHouse?.id || null}
        initialBuildingId={houseForm.buildingId || null}
        houseLabel={houseForm.name || houseForm.id}
        onCancel={() => setShowHouseBuildingPicker(false)}
        onConfirm={(building) => {
          setHouseForm((prev) => ({
            ...prev,
            buildingId: building.buildingId,
            buildingName: building.buildingName,
            modelBounds: { ...building.bounds },
            modelX: building.center.x,
            modelY: building.center.y,
            modelZ: building.center.z,
            mapX: building.mapX,
            mapY: building.mapY,
          }));
          setHouseFormError('');
          setShowHouseBuildingPicker(false);
        }}
      />
    </div>
  );
};
