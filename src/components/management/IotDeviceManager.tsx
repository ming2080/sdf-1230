import React, { useState, useMemo } from 'react';
import {
  DeviceInfo,
  HouseInfo,
  CameraPoint,
  QuadVideoConfig,
  PassageTimeConfig,
  PassageReadRecord,
  BaseStationZone,
  SensorDataRecord,
} from '../../types/deer';
import { CAMERA_FEED_IMAGES } from '../../data/mockDeerData';
import { computePassageStats, isPassageReaderDevice, timeToSeconds } from '../../utils/passageStats';
import {
  getEntityModelCoords,
  PickedModelCoordinate,
} from '../dashboard/DeerFarm3DScene';
import { ModelCoordinatePickerModal } from './ModelCoordinatePickerModal';
import { PassageTimeConfigManager } from './PassageTimeConfigManager';
import {
  RotateCcw,
  Radio,
  Monitor,
  Check,
  Activity,
  Video,
  Plus,
  Pencil,
  Trash2,
  X,
  ScanLine,
  Database,
  Layers,
  MapPin,
  Clock,
  Power,
} from 'lucide-react';

export type DeviceManagerTabKey = 'base_station' | 'passage_reader' | 'env' | 'video';

interface IotDeviceManagerProps {
  activeTab: DeviceManagerTabKey;
  onChangeTab: (tab: DeviceManagerTabKey) => void;
  devices: DeviceInfo[];
  houses: HouseInfo[];
  cameras: CameraPoint[];
  quadConfig: QuadVideoConfig;
  passageConfig: PassageTimeConfig;
  passageLogs: PassageReadRecord[];
  baseStations: BaseStationZone[];
  sensorData: {
    env: SensorDataRecord[];
    video: SensorDataRecord[];
    other: SensorDataRecord[];
  };
  onSaveBaseStation: (station: BaseStationZone, isNew: boolean) => void;
  onDeleteBaseStation: (stationId: string) => void;
  onSaveDevice: (device: DeviceInfo, isNew: boolean) => void;
  onDeleteDevice: (deviceId: string) => void;
  onSaveCamera: (camera: CameraPoint, isNew: boolean) => void;
  onDeleteCamera: (cameraId: string) => void;
  onUpdateQuadConfig: (next: QuadVideoConfig) => void;
  onUpdatePassageConfig?: (next: PassageTimeConfig) => void;
  onSimulatePassageRead: (period: 'morning' | 'evening', duplicate?: boolean) => void;
  onGoToCockpit: () => void;
}

export const IotDeviceManager: React.FC<IotDeviceManagerProps> = ({
  activeTab,
  onChangeTab,
  devices,
  houses,
  cameras,
  quadConfig: _quadConfig,
  passageConfig,
  passageLogs,
  baseStations,
  sensorData,
  onSaveBaseStation,
  onDeleteBaseStation,
  onSaveDevice,
  onDeleteDevice,
  onSaveCamera,
  onDeleteCamera,
  onUpdateQuadConfig: _onUpdateQuadConfig,
  onUpdatePassageConfig,
  onSimulatePassageRead,
  onGoToCockpit,
}) => {
  // 设备台账独立筛选条件
  const [deviceCodeSearch, setDeviceCodeSearch] = useState('');
  const [deviceNameSearch, setDeviceNameSearch] = useState('');
  const [deviceAreaSearch, setDeviceAreaSearch] = useState('');
  // 通道去重数据独立筛选条件
  const [passageTagSearch, setPassageTagSearch] = useState('');
  const [passageDeerSearch, setPassageDeerSearch] = useState('');
  // 环境监测数据独立筛选条件
  const [envHouseSearch, setEnvHouseSearch] = useState('');
  const [envDeviceCodeSearch, setEnvDeviceCodeSearch] = useState('');
  const resetAllSearchFilters = () => {
    setDeviceCodeSearch('');
    setDeviceNameSearch('');
    setDeviceAreaSearch('');
    setPassageTagSearch('');
    setPassageDeerSearch('');
    setEnvHouseSearch('');
    setEnvDeviceCodeSearch('');
  };
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [subViewByTab, setSubViewByTab] = useState<Record<DeviceManagerTabKey, 'devices' | 'data'>>({
    base_station: 'devices',
    passage_reader: 'devices',
    env: 'devices',
    video: 'devices',
  });
  const [passagePeriodFilter, setPassagePeriodFilter] = useState<'all' | 'morning' | 'evening'>('all');
  const [configuringReader, setConfiguringReader] = useState<DeviceInfo | null>(null);

  // 4类设备各自独立的弹窗表单状态
  const [activeModal, setActiveModal] = useState<DeviceManagerTabKey | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // 1. 定位基站独立表单状态（核心业务字段：基站编码、基站名称、基站安装位置、设备状态、三维模型坐标）
  const [bsForm, setBsForm] = useState<BaseStationZone>({
    id: '',
    code: '',
    name: '',
    installLocation: '',
    modelX: undefined,
    modelY: undefined,
    modelZ: undefined,
    shortLabel: '',
    zoneType: 'house',
    houseId: undefined,
    x: 50,
    y: 46,
    perceivedCount: 0,
    statusColor: 'emerald',
    lastSyncHour: '10:00',
    sampleTagIds: [],
    status: 'online',
  });

  // 2. 通道识别器独立表单状态（与定位基站保持一致：设备编码、设备名称、安装位置、设备状态、三维模型坐标）
  const [readerForm, setReaderForm] = useState({
    id: '',
    code: '',
    name: '',
    installLocation: '',
    status: 'online' as 'online' | 'offline' | 'alert',
    modelX: undefined as number | undefined,
    modelY: undefined as number | undefined,
    modelZ: undefined as number | undefined,
    mapX: 46,
    mapY: 26,
    baseDevice: null as DeviceInfo | null,
  });

  // 3. 环境监控设备独立表单状态（设备 SN、设备名称、关联鹿舍、三维模型坐标）
  const [envForm, setEnvForm] = useState({
    id: '',
    code: '',
    name: '',
    houseId: '',
    modelX: undefined as number | undefined,
    modelY: undefined as number | undefined,
    modelZ: undefined as number | undefined,
    mapX: 45,
    mapY: 42,
    baseDevice: null as DeviceInfo | null,
  });
  const [envHouseError, setEnvHouseError] = useState<string | null>(null);

  // 4. 视频摄像头独立表单状态（设备编码、设备名称、IP地址、登录名、登录密码、关联鹿舍、安装位置、三维模型坐标）
  const [camForm, setCamForm] = useState<CameraPoint>({
    id: '',
    code: '',
    name: '',
    houseId: undefined,
    zone: '',
    locationDesc: '',
    installLocation: '',
    x: 48,
    y: 38,
    modelX: undefined,
    modelY: undefined,
    modelZ: undefined,
    status: 'online',
    username: 'admin',
    password: '',
    apiUrl: '',
    streamUrl: '',
    outputStreamUrl: '',
    playUrl: '',
    snapshotImage: CAMERA_FEED_IMAGES.house1,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '鹿群采食/行为AI识别',
    ip: '',
  });

  // 统一三维地图选点弹窗状态
  const [coordPickerTarget, setCoordPickerTarget] = useState<DeviceManagerTabKey | null>(null);
  const [coordError, setCoordError] = useState<string | null>(null);

  const showSavedNotice = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(null), 2800);
  };

  // 按四类硬件分别归类数据
  const passageReaderDevices = useMemo(
    () => devices.filter((d) => isPassageReaderDevice(d)),
    [devices]
  );

  const enabledReaderCodeSet = useMemo(
    () =>
      new Set(
        passageReaderDevices
          .filter((d) => d.enabled !== false)
          .map((d) => d.code.trim().toUpperCase())
      ),
    [passageReaderDevices]
  );

  // 按每台通道读卡器分别计算当日外出 / 回栏去重数量（用于设备清单行展示）
  const perReaderCountMap = useMemo(() => {
    const stats = computePassageStats(passageLogs, passageConfig);
    const map = new Map<string, { outCount: number; inCount: number }>();
    stats.perReaderStats.forEach((item) => {
      map.set(item.readerCode.trim().toUpperCase(), {
        outCount: item.morningUniqueCount,
        inCount: item.eveningUniqueCount,
      });
    });
    return map;
  }, [passageLogs, passageConfig]);

  const envDevices = useMemo(
    () => devices.filter((d) => d.category === '环境设备'),
    [devices]
  );

  // 环境监控设备与鹿舍一一对应映射（houseId -> 已绑定的环境设备）
  const envBoundHouseMap = useMemo(() => {
    const map = new Map<string, DeviceInfo>();
    envDevices.forEach((dev) => {
      const hid = dev.houseId || houses.find((h) => h.name === dev.houseName)?.id;
      if (hid) {
        map.set(hid, dev);
      }
    });
    return map;
  }, [envDevices, houses]);

  const tabs: Array<{
    key: DeviceManagerTabKey;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
    createLabel: string;
  }> = [
    {
      key: 'base_station',
      label: '定位基站',
      count: baseStations.length,
      icon: Radio,
      createLabel: '新增定位基站',
    },
    {
      key: 'passage_reader',
      label: '通道读卡器',
      count: passageReaderDevices.length,
      icon: ScanLine,
      createLabel: '新增通道读卡器',
    },
    {
      key: 'env',
      label: '环境监控设备',
      count: envDevices.length,
      icon: Activity,
      createLabel: '新增环境监控设备',
    },
    {
      key: 'video',
      label: '视频摄像头',
      count: cameras.length,
      icon: Video,
      createLabel: '新增视频摄像头',
    },
  ];

  const activeTabMeta = tabs.find((t) => t.key === activeTab) || tabs[0];

  const codeQ = deviceCodeSearch.trim().toLowerCase();
  const nameQ = deviceNameSearch.trim().toLowerCase();
  const areaQ = deviceAreaSearch.trim().toLowerCase();

  const houseMap = useMemo(() => {
    const map = new Map<string, HouseInfo>();
    houses.forEach((h) => map.set(h.id, h));
    return map;
  }, [houses]);

  const getLinkedHouseName = (houseId?: string) => {
    if (!houseId) return '';
    return houseMap.get(houseId)?.name || '';
  };

  const filteredBaseStations = useMemo(
    () =>
      baseStations.filter((bs) => {
        const linkedHouseName = getLinkedHouseName(bs.houseId);
        return (
          (!codeQ || bs.code.toLowerCase().includes(codeQ)) &&
          (!nameQ || bs.name.toLowerCase().includes(nameQ)) &&
          (!areaQ ||
            (bs.installLocation || bs.shortLabel || '').toLowerCase().includes(areaQ) ||
            linkedHouseName.toLowerCase().includes(areaQ))
        );
      }),
    [baseStations, houseMap, codeQ, nameQ, areaQ]
  );

  const filteredReaders = useMemo(
    () =>
      passageReaderDevices.filter(
        (d) =>
          (!codeQ || d.code.toLowerCase().includes(codeQ)) &&
          (!nameQ || d.name.toLowerCase().includes(nameQ)) &&
          (!areaQ || (d.installLocation || d.houseName || '').toLowerCase().includes(areaQ))
      ),
    [passageReaderDevices, codeQ, nameQ, areaQ]
  );

  const filteredEnvDevices = useMemo(
    () =>
      envDevices.filter((d) => {
        const linkedHouseName = getLinkedHouseName(d.houseId);
        return (
          (!codeQ || d.code.toLowerCase().includes(codeQ)) &&
          (!nameQ || d.name.toLowerCase().includes(nameQ)) &&
          (!areaQ || linkedHouseName.toLowerCase().includes(areaQ))
        );
      }),
    [envDevices, houseMap, codeQ, nameQ, areaQ]
  );

  const filteredCameras = useMemo(
    () =>
      cameras.filter((c) => {
        const linkedHouseName = getLinkedHouseName(c.houseId);
        return (
          (!codeQ || c.code.toLowerCase().includes(codeQ) || c.ip.toLowerCase().includes(codeQ)) &&
          (!nameQ || c.name.toLowerCase().includes(nameQ)) &&
          (!areaQ ||
            (c.installLocation || c.locationDesc || c.zone || '').toLowerCase().includes(areaQ) ||
            linkedHouseName.toLowerCase().includes(areaQ))
        );
      }),
    [cameras, houseMap, codeQ, nameQ, areaQ]
  );

  const currentSubView =
    activeTab === 'base_station' || activeTab === 'video' ? 'devices' : subViewByTab[activeTab];
  const setCurrentSubView = (view: 'devices' | 'data') => {
    setSubViewByTab((prev) => ({ ...prev, [activeTab]: view }));
    resetAllSearchFilters();
  };

  // 环境监测时序数据检索
  const filteredEnvSensorData = useMemo(() => {
    const list = sensorData.env || [];
    const houseQ = envHouseSearch.trim().toLowerCase();
    const devCodeQ = envDeviceCodeSearch.trim().toLowerCase();
    if (!houseQ && !devCodeQ) return list;
    return list.filter(
      (item) =>
        (!houseQ || item.houseName.toLowerCase().includes(houseQ)) &&
        (!devCodeQ || item.deviceCode.toLowerCase().includes(devCodeQ))
    );
  }, [sensorData.env, envHouseSearch, envDeviceCodeSearch]);

  // 通道读卡流水打标（归属上午/傍晚/非统计时段 + 是否为去重重复记录）
  const annotatedPassageLogs = useMemo(() => {
    const amStart = timeToSeconds(passageConfig.morningStart);
    const amEnd = timeToSeconds(passageConfig.morningEnd) + 59;
    const pmStart = timeToSeconds(passageConfig.eveningStart);
    const pmEnd = timeToSeconds(passageConfig.eveningEnd) + 59;

    const seenMorning = new Set<string>();
    const seenEvening = new Set<string>();

    const chronological = [...passageLogs].sort((a, b) => a.readTime.localeCompare(b.readTime));
    const result = chronological.map((log) => {
      const sec = timeToSeconds(log.readTime);
      const readerKey = (log.readerCode || '').trim().toUpperCase();
      const isReaderEnabled = enabledReaderCodeSet.has(readerKey);
      let period: 'morning' | 'evening' | 'outside' = 'outside';
      let isDuplicate = false;

      if (sec >= amStart && sec <= amEnd) {
        period = 'morning';
        if (isReaderEnabled) {
          const dedupKey = `${readerKey}::${log.earTagId}`;
          if (seenMorning.has(dedupKey)) isDuplicate = true;
          else seenMorning.add(dedupKey);
        }
      } else if (sec >= pmStart && sec <= pmEnd) {
        period = 'evening';
        if (isReaderEnabled) {
          const dedupKey = `${readerKey}::${log.earTagId}`;
          if (seenEvening.has(dedupKey)) isDuplicate = true;
          else seenEvening.add(dedupKey);
        }
      }
      return { ...log, period, isDuplicate, isReaderEnabled };
    });

    const tagQ = passageTagSearch.trim().toLowerCase();
    const deerQ = passageDeerSearch.trim().toLowerCase();

    return result.reverse().filter((r) => {
      const matchPeriod = passagePeriodFilter === 'all' ? true : r.period === passagePeriodFilter;
      const matchTag = !tagQ || r.earTagId.toLowerCase().includes(tagQ);
      const matchDeer = !deerQ || r.deerName.toLowerCase().includes(deerQ);
      return matchPeriod && matchTag && matchDeer;
    });
  }, [
    passageLogs,
    passageConfig,
    passagePeriodFilter,
    passageTagSearch,
    passageDeerSearch,
    enabledReaderCodeSet,
  ]);

  // ==================== 打开各自独立的新增/编辑表单 ====================
  const openCreateModal = () => {
    setIsEditing(false);
    setCoordError(null);
    if (activeTab === 'base_station') {
      const nextNum = String(baseStations.length + 1).padStart(2, '0');
      setBsForm({
        id: `BS-M${nextNum}-${Date.now().toString().slice(-4)}`,
        code: `HOST-4G-BT52-${nextNum}`,
        name: `定位基站#${nextNum}`,
        installLocation: '',
        modelX: undefined,
        modelY: undefined,
        modelZ: undefined,
        shortLabel: '',
        zoneType: 'mountain',
        houseId: undefined,
        x: 50,
        y: 46,
        perceivedCount: 0,
        statusColor: 'emerald',
        lastSyncHour: '10:00',
        sampleTagIds: [],
        status: 'online',
      });
    } else if (activeTab === 'passage_reader') {
      const nextNum = String(passageReaderDevices.length + 1).padStart(2, '0');
      setReaderForm({
        id: `CHANNEL-${Date.now()}`,
        code: `RFID-PASS-${nextNum}CH`,
        name: `通道识别器#${nextNum}`,
        installLocation: '',
        status: 'online',
        modelX: undefined,
        modelY: undefined,
        modelZ: undefined,
        mapX: 46,
        mapY: 26,
        baseDevice: null,
      });
    } else if (activeTab === 'env') {
      const nextNum = String(envDevices.length + 1).padStart(2, '0');
      setEnvHouseError(null);
      setEnvForm({
        id: `ENV-${Date.now()}`,
        code: `ENV-BOX-${nextNum}`,
        name: `${nextNum}号环境监控设备`,
        houseId: '',
        modelX: undefined,
        modelY: undefined,
        modelZ: undefined,
        mapX: 45,
        mapY: 42,
        baseDevice: null,
      });
    } else {
      const nextNum = String(cameras.length + 1).padStart(2, '0');
      const nextIp = `192.168.20.${101 + cameras.length}`;
      setCamForm({
        id: `CAM-${nextNum}`,
        code: `IPC-AI-4K-0${nextNum}`,
        name: `视频摄像头#${nextNum}`,
        houseId: undefined,
        zone: '',
        locationDesc: '',
        installLocation: '',
        x: 48,
        y: 36,
        modelX: undefined,
        modelY: undefined,
        modelZ: undefined,
        status: 'online',
        username: 'admin',
        password: '',
        apiUrl: `http://${nextIp}/ISAPI/System/deviceInfo`,
        streamUrl: `rtsp://${nextIp}/live/cam_${nextNum}.h265`,
        outputStreamUrl: `rtmp://192.168.20.10:1935/live/cam_${nextNum}`,
        playUrl: `https://stream.tingchun.cn/hls/cam_${nextNum}.m3u8`,
        snapshotImage: CAMERA_FEED_IMAGES.house1,
        fps: 30,
        resolution: '2560×1440',
        aiTag: '鹿群采食/活动行为AI识别',
        ip: nextIp,
      });
    }
    setActiveModal(activeTab);
  };

  const openEditBaseStation = (bs: BaseStationZone) => {
    setIsEditing(true);
    setCoordError(null);
    const coords = getEntityModelCoords(bs);
    setBsForm({
      ...bs,
      installLocation: bs.installLocation || bs.shortLabel || '',
      modelX: coords.x,
      modelY: coords.y,
      modelZ: coords.z,
      status: bs.status || 'online',
    });
    setActiveModal('base_station');
  };

  const openEditReader = (dev: DeviceInfo) => {
    setIsEditing(true);
    setCoordError(null);
    const coords = getEntityModelCoords(dev);
    setReaderForm({
      id: dev.id,
      code: dev.code,
      name: dev.name,
      installLocation: dev.installLocation || dev.houseName || '',
      status: dev.status,
      modelX: coords.x,
      modelY: coords.y,
      modelZ: coords.z,
      mapX: dev.mapX ?? 46,
      mapY: dev.mapY ?? 26,
      baseDevice: dev,
    });
    setActiveModal('passage_reader');
  };

  const openEditEnv = (dev: DeviceInfo) => {
    setIsEditing(true);
    setCoordError(null);
    setEnvHouseError(null);
    const coords = getEntityModelCoords(dev);
    const resolvedHouseId =
      dev.houseId || houses.find((h) => h.name === dev.houseName)?.id || '';
    setEnvForm({
      id: dev.id,
      code: dev.code,
      name: dev.name,
      houseId: resolvedHouseId,
      modelX: coords.x,
      modelY: coords.y,
      modelZ: coords.z,
      mapX: dev.mapX ?? 45,
      mapY: dev.mapY ?? 42,
      baseDevice: dev,
    });
    setActiveModal('env');
  };

  const openEditCamera = (cam: CameraPoint) => {
    setIsEditing(true);
    setCoordError(null);
    const coords = getEntityModelCoords(cam);
    const resolvedHouseId =
      cam.houseId || houses.find((h) => h.name === cam.zone)?.id || undefined;
    setCamForm({
      ...cam,
      houseId: resolvedHouseId,
      installLocation: cam.installLocation || cam.locationDesc || cam.zone || '',
      username: cam.username || 'admin',
      password: cam.password || '',
      apiUrl: cam.apiUrl || `http://${cam.ip}/ISAPI/System/deviceInfo`,
      outputStreamUrl: cam.outputStreamUrl || '',
      playUrl: cam.playUrl || '',
      modelX: coords.x,
      modelY: coords.y,
      modelZ: coords.z,
    });
    setActiveModal('video');
  };

  // ==================== 统一三维坐标拾取确认 ====================
  const handleConfirmPickedCoord = (coord: PickedModelCoordinate) => {
    if (coordPickerTarget === 'base_station') {
      setBsForm((prev) => ({
        ...prev,
        modelX: coord.x,
        modelY: coord.y,
        modelZ: coord.z,
        x: coord.mapX,
        y: coord.mapY,
      }));
    } else if (coordPickerTarget === 'passage_reader') {
      setReaderForm((prev) => ({
        ...prev,
        modelX: coord.x,
        modelY: coord.y,
        modelZ: coord.z,
        mapX: coord.mapX,
        mapY: coord.mapY,
      }));
    } else if (coordPickerTarget === 'env') {
      setEnvForm((prev) => ({
        ...prev,
        modelX: coord.x,
        modelY: coord.y,
        modelZ: coord.z,
        mapX: coord.mapX,
        mapY: coord.mapY,
      }));
    } else if (coordPickerTarget === 'video') {
      setCamForm((prev) => ({
        ...prev,
        modelX: coord.x,
        modelY: coord.y,
        modelZ: coord.z,
        x: coord.mapX,
        y: coord.mapY,
      }));
    }
    setCoordError(null);
    setCoordPickerTarget(null);
  };

  const activePickerInitialCoord: PickedModelCoordinate | null = (() => {
    if (coordPickerTarget === 'base_station') {
      return typeof bsForm.modelX === 'number' &&
        typeof bsForm.modelY === 'number' &&
        typeof bsForm.modelZ === 'number'
        ? { x: bsForm.modelX, y: bsForm.modelY, z: bsForm.modelZ, mapX: bsForm.x, mapY: bsForm.y }
        : null;
    }
    if (coordPickerTarget === 'passage_reader') {
      return typeof readerForm.modelX === 'number' &&
        typeof readerForm.modelY === 'number' &&
        typeof readerForm.modelZ === 'number'
        ? {
            x: readerForm.modelX,
            y: readerForm.modelY,
            z: readerForm.modelZ,
            mapX: readerForm.mapX,
            mapY: readerForm.mapY,
          }
        : null;
    }
    if (coordPickerTarget === 'env') {
      return typeof envForm.modelX === 'number' &&
        typeof envForm.modelY === 'number' &&
        typeof envForm.modelZ === 'number'
        ? {
            x: envForm.modelX,
            y: envForm.modelY,
            z: envForm.modelZ,
            mapX: envForm.mapX,
            mapY: envForm.mapY,
          }
        : null;
    }
    if (coordPickerTarget === 'video') {
      return typeof camForm.modelX === 'number' &&
        typeof camForm.modelY === 'number' &&
        typeof camForm.modelZ === 'number'
        ? {
            x: camForm.modelX,
            y: camForm.modelY,
            z: camForm.modelZ,
            mapX: camForm.x,
            mapY: camForm.y,
          }
        : null;
    }
    return null;
  })();

  const activePickerLabel =
    coordPickerTarget === 'base_station'
      ? bsForm.name || bsForm.code
      : coordPickerTarget === 'passage_reader'
      ? readerForm.name || readerForm.code
      : coordPickerTarget === 'env'
      ? envForm.name || envForm.code
      : coordPickerTarget === 'video'
      ? camForm.name || camForm.code
      : '';

  // ==================== 4类设备独立提交处理 ====================
  const handleSubmitBaseStation = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = bsForm.code.trim();
    const trimmedName = bsForm.name.trim();
    const trimmedLocation = (bsForm.installLocation || '').trim();
    if (!trimmedCode || !trimmedName || !trimmedLocation) return;
    if (
      typeof bsForm.modelX !== 'number' ||
      typeof bsForm.modelY !== 'number' ||
      typeof bsForm.modelZ !== 'number'
    ) {
      setCoordError('请先点击地图选择设备在三维模型上的安装坐标');
      return;
    }
    const selectedHouseId = (bsForm.houseId || '').trim() || undefined;
    onSaveBaseStation(
      {
        ...bsForm,
        code: trimmedCode,
        name: trimmedName,
        installLocation: trimmedLocation,
        shortLabel: trimmedLocation.slice(0, 8),
        zoneType: selectedHouseId ? 'house' : 'mountain',
        houseId: selectedHouseId,
        status: bsForm.status || 'online',
      },
      !isEditing
    );
    setActiveModal(null);
    setCoordError(null);
    showSavedNotice(
      isEditing
        ? `已更新定位基站「${trimmedCode}」信息并同步关联鹿舍与三维坐标`
        : `已新增定位基站「${trimmedCode}」并部署至大屏三维模型`
    );
  };

  const handleSubmitReader = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = readerForm.code.trim();
    const trimmedName = readerForm.name.trim();
    const trimmedLocation = readerForm.installLocation.trim();
    if (!trimmedCode || !trimmedName || !trimmedLocation) return;
    if (
      typeof readerForm.modelX !== 'number' ||
      typeof readerForm.modelY !== 'number' ||
      typeof readerForm.modelZ !== 'number'
    ) {
      setCoordError('请先点击地图选择设备在三维模型上的安装坐标');
      return;
    }
    const prev = readerForm.baseDevice;
    const payload: DeviceInfo = {
      ...(prev || {
        category: '其他设备' as const,
        baseName: '南平庭春鹿业',
        type: '通道识别读卡器',
        model: 'UHF-Reader-33dBm',
        signalStrength: -38,
        firmwareVersion: 'v5.2.0',
        lastActive: '实时去重统计中',
      }),
      id: readerForm.id,
      code: trimmedCode,
      name: trimmedName,
      category: '其他设备',
      houseName: trimmedLocation,
      installLocation: trimmedLocation,
      status: readerForm.status,
      enabled: prev ? prev.enabled ?? true : true,
      modelX: readerForm.modelX,
      modelY: readerForm.modelY,
      modelZ: readerForm.modelZ,
      mapX: readerForm.mapX,
      mapY: readerForm.mapY,
    };
    onSaveDevice(payload, !isEditing);
    setActiveModal(null);
    setCoordError(null);
    showSavedNotice(
      isEditing
        ? `已更新通道识别器「${payload.code}」信息并同步三维坐标`
        : `已新增通道识别器「${payload.code}」`
    );
  };

  const handleSubmitEnv = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = envForm.code.trim();
    const trimmedName = envForm.name.trim();
    if (!trimmedCode || !trimmedName) return;
    if (
      typeof envForm.modelX !== 'number' ||
      typeof envForm.modelY !== 'number' ||
      typeof envForm.modelZ !== 'number'
    ) {
      setCoordError('请先点击地图选择设备在三维模型上的安装坐标');
      return;
    }
    const prev = envForm.baseDevice;
    const selectedHouseId = envForm.houseId.trim() || undefined;
    if (selectedHouseId) {
      const occupiedBy = envBoundHouseMap.get(selectedHouseId);
      if (occupiedBy && (!isEditing || occupiedBy.id !== envForm.id)) {
        const occupiedHouseName = houseMap.get(selectedHouseId)?.name || selectedHouseId;
        setEnvHouseError(
          `鹿舍「${occupiedHouseName}」已绑定环境监控设备「${occupiedBy.name}」(${occupiedBy.code})，环境监控设备与鹿舍需一一对应，不可重复绑定。`
        );
        return;
      }
    }
    setEnvHouseError(null);
    const matchedHouse = selectedHouseId ? houseMap.get(selectedHouseId) : undefined;
    const payload: DeviceInfo = {
      ...(prev || {
        category: '环境设备' as const,
        baseName: '南平庭春鹿业',
        houseName: '未关联鹿舍',
        type: '多参数气体温湿度箱',
        model: 'ENV-ST-8PRO',
        status: 'online' as const,
        battery: 100,
        signalStrength: -50,
        firmwareVersion: 'v2.4.1',
        lastActive: '刚刚',
      }),
      id: envForm.id,
      code: trimmedCode,
      name: trimmedName,
      category: '环境设备',
      houseId: selectedHouseId,
      houseName: matchedHouse ? matchedHouse.name : '未关联鹿舍',
      modelX: envForm.modelX,
      modelY: envForm.modelY,
      modelZ: envForm.modelZ,
      mapX: envForm.mapX,
      mapY: envForm.mapY,
    };
    onSaveDevice(payload, !isEditing);
    setActiveModal(null);
    setCoordError(null);
    showSavedNotice(
      isEditing
        ? `已更新环境监控设备「${payload.code}」信息并同步关联鹿舍与三维坐标`
        : `已新增环境监控设备「${payload.code}」`
    );
  };

  const handleSubmitCamera = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = camForm.code.trim();
    const trimmedName = camForm.name.trim();
    const trimmedIp = camForm.ip.trim();
    const trimmedLocation = (camForm.installLocation || '').trim();
    if (!trimmedCode || !trimmedName || !trimmedIp || !trimmedLocation) return;
    if (
      typeof camForm.modelX !== 'number' ||
      typeof camForm.modelY !== 'number' ||
      typeof camForm.modelZ !== 'number'
    ) {
      setCoordError('请先点击地图选择设备在三维模型上的安装坐标');
      return;
    }
    const selectedHouseId = (camForm.houseId || '').trim() || undefined;
    const matchedHouse = selectedHouseId ? houseMap.get(selectedHouseId) : undefined;
    onSaveCamera(
      {
        ...camForm,
        id: camForm.id.trim() || `CAM-${String(cameras.length + 1).padStart(2, '0')}`,
        code: trimmedCode,
        name: trimmedName,
        ip: trimmedIp,
        houseId: selectedHouseId,
        username: (camForm.username || '').trim(),
        password: camForm.password || '',
        apiUrl: (camForm.apiUrl || '').trim(),
        streamUrl: camForm.streamUrl.trim(),
        outputStreamUrl: (camForm.outputStreamUrl || '').trim(),
        playUrl: (camForm.playUrl || '').trim(),
        installLocation: trimmedLocation,
        locationDesc: trimmedLocation,
        zone: matchedHouse ? matchedHouse.name : camForm.zone || trimmedLocation,
      },
      !isEditing
    );
    setActiveModal(null);
    setCoordError(null);
    showSavedNotice(
      isEditing
        ? `已更新视频摄像头「${trimmedCode}」信息并同步关联鹿舍与三维坐标`
        : `已新增视频摄像头「${trimmedCode}」并部署至大屏三维模型`
    );
  };

  const renderModelCoordField = (
    target: DeviceManagerTabKey,
    modelX?: number,
    modelY?: number,
    modelZ?: number
  ) => {
    const hasCoords =
      typeof modelX === 'number' && typeof modelY === 'number' && typeof modelZ === 'number';
    return (
      <div className="sm:col-span-2">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-slate-700 font-semibold">
            三维模型安装坐标 (X, Y, Z) <span className="text-rose-500">*</span>
          </label>
          <button
            type="button"
            onClick={() => setCoordPickerTarget(target)}
            className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-700" />
            <span>{hasCoords ? '点击地图更新坐标' : '点击地图添加坐标'}</span>
          </button>
        </div>

        {hasCoords ? (
          <div className="grid grid-cols-3 gap-2.5 bg-[#f6faf7] border border-[#d6e4db] rounded-xl p-3 font-mono tabular-nums">
            <div className="bg-white border border-slate-200/80 rounded-lg px-3 py-2">
              <div className="text-[10px] font-sans text-slate-400">X 坐标</div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">{modelX.toFixed(1)}</div>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-lg px-3 py-2">
              <div className="text-[10px] font-sans text-slate-400">Y 坐标 (高程)</div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">{modelY.toFixed(1)}</div>
            </div>
            <div className="bg-white border border-slate-200/80 rounded-lg px-3 py-2">
              <div className="text-[10px] font-sans text-slate-400">Z 坐标</div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">{modelZ.toFixed(1)}</div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setCoordPickerTarget(target)}
            className="w-full py-4 px-4 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-800 flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <MapPin className="w-4 h-4 text-emerald-600" />
            <span className="font-medium">尚未设置三维模型坐标，点击打开三维地图选取安装点位</span>
          </button>
        )}

        {coordError && <p className="text-[11px] text-rose-600 font-medium mt-1.5">{coordError}</p>}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* ===================== 顶部四类设备分类标签切换栏 ===================== */}
      <div className="bg-white rounded-xl border border-[#d6e4db] shadow-xs overflow-hidden">
        <div className="px-5 pt-4 pb-3.5 border-b border-[#e8f1eb] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">物联设备与监测数据融合管理</h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={onGoToCockpit}
              className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>前往大屏查看</span>
            </button>
          </div>
        </div>

        {/* 4个设备分类标签页（严格仅保留：定位基站 / 通道读卡器 / 环境监控设备 / 视频摄像头） */}
        <div className="px-5 py-2.5 bg-[#f6faf7] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => {
                    onChangeTab(tab.key);
                    resetAllSearchFilters();
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-[#dce8e0] hover:text-slate-900 hover:border-emerald-400'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-emerald-100' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? 'text-emerald-200' : 'text-slate-400'
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* 二级视图切换：设备台账与配置 vs 实时监测数据 */}
          {activeTab !== 'base_station' && activeTab !== 'video' && (
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white border border-[#d6e4db] shrink-0">
              <button
                onClick={() => setCurrentSubView('devices')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  currentSubView === 'devices'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>设备台账管理</span>
              </button>
              <button
                onClick={() => setCurrentSubView('data')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  currentSubView === 'data'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>
                  {activeTab === 'passage_reader' ? '通道去重数据' : '环境监测数据'}
                </span>
                <span className="font-mono text-[11px] text-emerald-700 tabular-nums">
                  ({activeTab === 'passage_reader' ? passageLogs.length : sensorData.env.length})
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 操作反馈横幅 */}
      {savedBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-medium flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            {savedBanner}
          </span>
          <button
            onClick={onGoToCockpit}
            className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Monitor className="w-3.5 h-3.5" />
            前往大屏核验
          </button>
        </div>
      )}

      {/* ===================== 合并视图 A：通道去重数据（归属通道读卡器） ===================== */}
      {activeTab === 'passage_reader' && currentSubView === 'data' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-[#d6e4db] overflow-hidden shadow-xs">
            <div className="p-3.5 border-b border-[#e8f1eb] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-end gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">耳标编号</label>
                  <input
                    type="text"
                    placeholder="如: E2026-0001"
                    value={passageTagSearch}
                    onChange={(e) => setPassageTagSearch(e.target.value)}
                    className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 px-3 py-1.5 rounded-lg w-40 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">关联鹿只</label>
                  <input
                    type="text"
                    placeholder="请输入鹿只名称"
                    value={passageDeerSearch}
                    onChange={(e) => setPassageDeerSearch(e.target.value)}
                    className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 px-3 py-1.5 rounded-lg w-40 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
                {(passageTagSearch || passageDeerSearch) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPassageTagSearch('');
                      setPassageDeerSearch('');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#d6e4db] bg-white hover:bg-[#f2f7f4] text-slate-600 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>重置</span>
                  </button>
                )}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  {(
                    [
                      { key: 'all', label: '全部流水' },
                      { key: 'morning', label: `上午外出 (${passageConfig.morningStart}-${passageConfig.morningEnd})` },
                      { key: 'evening', label: `傍晚回栏 (${passageConfig.eveningStart}-${passageConfig.eveningEnd})` },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.key}
                      onClick={() => setPassagePeriodFilter(t.key)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                        passagePeriodFilter === t.key
                          ? 'bg-white text-emerald-700 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[460px]">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">读卡时间</th>
                    <th className="px-4 py-3 whitespace-nowrap">通道读卡器</th>
                    <th className="px-4 py-3 whitespace-nowrap">耳标编号</th>
                    <th className="px-4 py-3 whitespace-nowrap">关联鹿只</th>
                    <th className="px-4 py-3 whitespace-nowrap">归属时段</th>
                    <th className="px-4 py-3 whitespace-nowrap">去重判定结果</th>
                    <th className="px-4 py-3 whitespace-nowrap">天线端口</th>
                    <th className="px-4 py-3 whitespace-nowrap">信号强度</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {annotatedPassageLogs.slice(0, 80).map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                        {row.date} {row.readTime}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 font-semibold whitespace-nowrap">
                        {row.readerCode}
                      </td>
                      <td className="px-4 py-2.5 font-bold text-blue-700 whitespace-nowrap">{row.earTagId}</td>
                      <td className="px-4 py-2.5 font-sans text-slate-900 whitespace-nowrap">{row.deerName}</td>
                      <td className="px-4 py-2.5 font-sans whitespace-nowrap">
                        {row.period === 'morning' ? (
                          <span className="text-cyan-700 font-medium">上午外出时段</span>
                        ) : row.period === 'evening' ? (
                          <span className="text-emerald-700 font-medium">傍晚回栏时段</span>
                        ) : (
                          <span className="text-slate-400">非统计时段</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-sans whitespace-nowrap">
                        {!row.isReaderEnabled ? (
                          <span className="text-slate-400">设备已停用 · 未计入统计</span>
                        ) : row.period === 'outside' ? (
                          <span className="text-slate-400">不计入外出/回栏</span>
                        ) : row.isDuplicate ? (
                          <span className="text-amber-700">同时间段重复读卡 · 已去重忽略</span>
                        ) : (
                          <span className="text-emerald-700 font-semibold">首次有效读卡 · 已计入</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">ANT-{row.antennaPort}</td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{row.rssi} dBm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================== 合并视图 B：环境监测数据（归属环境监控设备） ===================== */}
      {activeTab === 'env' && currentSubView === 'data' && (
        <div className="bg-white rounded-xl border border-[#d6e4db] overflow-hidden shadow-xs">
          <div className="p-3.5 border-b border-[#e8f1eb] flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">圈舍名称</label>
                <input
                  type="text"
                  placeholder="请输入圈舍名称"
                  value={envHouseSearch}
                  onChange={(e) => setEnvHouseSearch(e.target.value)}
                  className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 px-3 py-1.5 rounded-lg w-44 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">环境传感器编号</label>
                <input
                  type="text"
                  placeholder="如: ENV-BOX-01"
                  value={envDeviceCodeSearch}
                  onChange={(e) => setEnvDeviceCodeSearch(e.target.value)}
                  className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 px-3 py-1.5 rounded-lg w-44 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors font-mono"
                />
              </div>
              {(envHouseSearch || envDeviceCodeSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setEnvHouseSearch('');
                    setEnvDeviceCodeSearch('');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#d6e4db] bg-white hover:bg-[#f2f7f4] text-slate-600 text-xs inline-flex items-center gap-1 cursor-pointer"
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
                  <th className="px-4 py-3 whitespace-nowrap">基地名称</th>
                  <th className="px-4 py-3 whitespace-nowrap">圈舍名称</th>
                  <th className="px-4 py-3 whitespace-nowrap">设备编号</th>
                  <th className="px-4 py-3 whitespace-nowrap">温度 (℃)</th>
                  <th className="px-4 py-3 whitespace-nowrap">湿度 (%)</th>
                  <th className="px-4 py-3 whitespace-nowrap">氨气 (ppm)</th>
                  <th className="px-4 py-3 whitespace-nowrap">氮气 (%)</th>
                  <th className="px-4 py-3 whitespace-nowrap">硫化氢 (ppm)</th>
                  <th className="px-4 py-3 whitespace-nowrap">二氧化碳 (ppm)</th>
                  <th className="px-4 py-3 whitespace-nowrap">采集时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {filteredEnvSensorData.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 font-sans">{row.seq}</td>
                    <td className="px-4 py-3 font-sans text-slate-600">{row.baseName}</td>
                    <td className="px-4 py-3 font-sans font-medium text-slate-900">{row.houseName}</td>
                    <td className="px-4 py-3 font-bold text-blue-700">{row.deviceCode}</td>
                    <td className="px-4 py-3 text-emerald-700 font-bold">{row.temp} ℃</td>
                    <td className="px-4 py-3 text-blue-700">{row.humidity} %</td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${(row.nh3 || 0) > 15 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {row.nh3}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-bold ${(row.n2 || 0) > 80 ? 'text-rose-600' : 'text-slate-600'}`}>
                        {row.n2 ?? '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{row.h2s}</td>
                    <td className="px-4 py-3 text-slate-600">{row.co2}</td>
                    <td className="px-4 py-3 text-slate-400">{row.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================== 检索工具栏 + 当前分类设备台账 ===================== */}
      {currentSubView === 'devices' && (
      <div className="bg-white rounded-xl border border-[#d6e4db] overflow-hidden shadow-xs">
        <div className="p-3.5 border-b border-[#e8f1eb] flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {activeTabMeta.label}编号
              </label>
              <input
                type="text"
                placeholder={`请输入${activeTabMeta.label}编号`}
                value={deviceCodeSearch}
                onChange={(e) => setDeviceCodeSearch(e.target.value)}
                className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 px-3 py-1.5 rounded-lg w-40 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {activeTabMeta.label}名称
              </label>
              <input
                type="text"
                placeholder={`请输入${activeTabMeta.label}名称`}
                value={deviceNameSearch}
                onChange={(e) => setDeviceNameSearch(e.target.value)}
                className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 px-3 py-1.5 rounded-lg w-44 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {activeTab === 'env' ? '关联鹿舍' : '部署区域 / 关联鹿舍'}
              </label>
              <input
                type="text"
                placeholder={activeTab === 'env' ? '请输入关联鹿舍名称' : '请输入部署区域或鹿舍名称'}
                value={deviceAreaSearch}
                onChange={(e) => setDeviceAreaSearch(e.target.value)}
                className="bg-[#f6faf7] border border-[#d6e4db] text-xs text-slate-800 px-3 py-1.5 rounded-lg w-44 focus:border-emerald-600 focus:bg-white focus:outline-none transition-colors"
              />
            </div>
            {(deviceCodeSearch || deviceNameSearch || deviceAreaSearch) && (
              <button
                type="button"
                onClick={() => {
                  setDeviceCodeSearch('');
                  setDeviceNameSearch('');
                  setDeviceAreaSearch('');
                }}
                className="px-3 py-1.5 rounded-lg border border-[#d6e4db] bg-white hover:bg-[#f2f7f4] text-slate-600 text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>重置</span>
              </button>
            )}
          </div>

          <button
            onClick={openCreateModal}
            className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{activeTabMeta.createLabel}</span>
          </button>
        </div>

        {/* 1. 定位基站台账（每列仅展示单一业务信息） */}
        {activeTab === 'base_station' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">基站编码</th>
                  <th className="px-4 py-3 whitespace-nowrap">基站名称</th>
                  <th className="px-4 py-3 whitespace-nowrap">关联鹿舍</th>
                  <th className="px-4 py-3 whitespace-nowrap">基站安装位置</th>
                  <th className="px-4 py-3 whitespace-nowrap">三维模型坐标 (X, Y, Z)</th>
                  <th className="px-4 py-3 whitespace-nowrap">设备状态</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredBaseStations.map((bs) => {
                  const coords = getEntityModelCoords(bs);
                  const status = bs.status || 'online';
                  const linkedHouseName = getLinkedHouseName(bs.houseId);
                  return (
                    <tr key={bs.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-blue-700 whitespace-nowrap">{bs.code}</td>
                      <td className="px-4 py-3 font-sans text-slate-900 font-medium whitespace-nowrap">
                        {bs.name}
                      </td>
                      <td className="px-4 py-3 font-sans whitespace-nowrap">
                        {linkedHouseName ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[11px] font-medium">
                            {linkedHouseName}
                          </span>
                        ) : (
                          <span className="text-slate-400">未关联</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-700 whitespace-nowrap">
                        {bs.installLocation || bs.shortLabel || '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                        X: {coords.x.toFixed(1)}, Y: {coords.y.toFixed(1)}, Z: {coords.z.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 font-sans whitespace-nowrap">
                        <span
                          className={
                            status === 'online'
                              ? 'text-emerald-700 font-medium'
                              : status === 'alert'
                              ? 'text-amber-700 font-medium'
                              : 'text-rose-600 font-medium'
                          }
                        >
                          {status === 'online' ? '正常在线' : status === 'alert' ? '告警关注' : '离线'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-sans whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditBaseStation(bs)}
                            className="px-2.5 py-1 rounded-md text-[11px] text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            编辑
                          </button>
                          <button
                            onClick={() => {
                              onDeleteBaseStation(bs.id);
                              showSavedNotice(`已移除定位基站「${bs.code}」`);
                            }}
                            className="px-2 py-1 rounded-md text-[11px] text-rose-600 hover:bg-rose-50 border border-rose-200 inline-flex items-center cursor-pointer"
                            title="删除该基站"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. 通道识别器台账（与定位基站保持一致：设备编码、设备名称、安装位置、三维模型坐标、设备状态） */}
        {activeTab === 'passage_reader' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">设备编码</th>
                  <th className="px-4 py-3 whitespace-nowrap">设备名称</th>
                  <th className="px-4 py-3 whitespace-nowrap">安装位置</th>
                  <th className="px-4 py-3 whitespace-nowrap">三维模型坐标 (X, Y, Z)</th>
                  <th className="px-4 py-3 whitespace-nowrap">设备状态</th>
                  <th className="px-4 py-3 whitespace-nowrap">今日外出 / 回栏</th>
                  <th className="px-4 py-3 whitespace-nowrap">启用状态</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredReaders.map((dev) => {
                  const coords = getEntityModelCoords(dev);
                  const isEnabled = dev.enabled !== false;
                  const counts = perReaderCountMap.get(dev.code.trim().toUpperCase()) || {
                    outCount: 0,
                    inCount: 0,
                  };
                  return (
                    <tr key={dev.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-blue-700 whitespace-nowrap">{dev.code}</td>
                      <td className="px-4 py-3 font-sans text-slate-900 font-medium whitespace-nowrap">
                        {dev.name}
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-700 whitespace-nowrap">
                        {dev.installLocation || dev.houseName || '-'}
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                        X: {coords.x.toFixed(1)}, Y: {coords.y.toFixed(1)}, Z: {coords.z.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 font-sans whitespace-nowrap">
                        <span
                          className={
                            dev.status === 'online'
                              ? 'text-emerald-700 font-medium'
                              : dev.status === 'alert'
                              ? 'text-amber-700 font-medium'
                              : 'text-rose-600 font-medium'
                          }
                        >
                          {dev.status === 'online' ? '正常在线' : dev.status === 'alert' ? '告警关注' : '离线'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums whitespace-nowrap">
                        <span className={isEnabled ? 'text-amber-700 font-bold' : 'text-slate-400 line-through'}>
                          外出 {counts.outCount} 头
                        </span>
                        <span className="text-slate-300 mx-1.5">/</span>
                        <span className={isEnabled ? 'text-emerald-700 font-bold' : 'text-slate-400 line-through'}>
                          回栏 {counts.inCount} 头
                        </span>
                      </td>
                      <td className="px-4 py-3 font-sans whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${
                            isEnabled
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {isEnabled ? '已启用' : '已停用'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-sans whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const nextEnabled = !isEnabled;
                              onSaveDevice({ ...dev, enabled: nextEnabled }, false);
                              showSavedNotice(
                                `已${nextEnabled ? '启用' : '停用'}通道读卡器「${dev.code}」，外出/回栏统计已同步更新`
                              );
                            }}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium border inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              isEnabled
                                ? 'text-amber-700 hover:bg-amber-50 border-amber-200'
                                : 'text-emerald-700 hover:bg-emerald-50 border-emerald-200 bg-emerald-50/40'
                            }`}
                            title={isEnabled ? '停用后不参与外出/回栏统计' : '启用后计入外出/回栏统计'}
                          >
                            <Power className="w-3 h-3" />
                            {isEnabled ? '停用' : '启用'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfiguringReader(dev)}
                            className="px-2.5 py-1 rounded-md text-[11px] text-emerald-700 hover:bg-emerald-50 border border-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Clock className="w-3 h-3" />
                            通道时段配置
                          </button>
                          <button
                            onClick={() => openEditReader(dev)}
                            className="px-2.5 py-1 rounded-md text-[11px] text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            编辑
                          </button>
                          <button
                            onClick={() => {
                              onDeleteDevice(dev.id);
                              showSavedNotice(`已移除通道识别器「${dev.code}」`);
                            }}
                            className="px-2 py-1 rounded-md text-[11px] text-rose-600 hover:bg-rose-50 border border-rose-200 inline-flex items-center cursor-pointer"
                            title="删除该通道识别器"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. 环境监控设备台账（设备 SN、设备名称、关联鹿舍、三维模型坐标） */}
        {activeTab === 'env' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">设备 SN</th>
                  <th className="px-4 py-3 whitespace-nowrap">设备名称</th>
                  <th className="px-4 py-3 whitespace-nowrap">关联鹿舍</th>
                  <th className="px-4 py-3 whitespace-nowrap">三维模型坐标 (X, Y, Z)</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredEnvDevices.map((dev) => {
                  const coords = getEntityModelCoords(dev);
                  const linkedHouseName = getLinkedHouseName(dev.houseId);
                  return (
                    <tr key={dev.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-blue-700 whitespace-nowrap">{dev.code}</td>
                      <td className="px-4 py-3 font-sans text-slate-900 font-medium whitespace-nowrap">
                        {dev.name}
                      </td>
                      <td className="px-4 py-3 font-sans whitespace-nowrap">
                        {linkedHouseName ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[11px] font-medium">
                            {linkedHouseName}
                          </span>
                        ) : (
                          <span className="text-slate-400">未关联</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                        X: {coords.x.toFixed(1)}, Y: {coords.y.toFixed(1)}, Z: {coords.z.toFixed(1)}
                      </td>
                      <td className="px-4 py-3 text-right font-sans whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditEnv(dev)}
                            className="px-2.5 py-1 rounded-md text-[11px] text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            编辑
                          </button>
                          <button
                            onClick={() => {
                              onDeleteDevice(dev.id);
                              showSavedNotice(`已移除环境监控设备「${dev.code}」`);
                            }}
                            className="px-2 py-1 rounded-md text-[11px] text-rose-600 hover:bg-rose-50 border border-rose-200 inline-flex items-center cursor-pointer"
                            title="删除该设备"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. 视频摄像头台账（设备编码、设备名称、关联鹿舍、IP地址、API接口地址、安装位置、操作） */}
        {activeTab === 'video' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">设备编码</th>
                  <th className="px-4 py-3 whitespace-nowrap">设备名称</th>
                  <th className="px-4 py-3 whitespace-nowrap">关联鹿舍</th>
                  <th className="px-4 py-3 whitespace-nowrap">IP 地址</th>
                  <th className="px-4 py-3 whitespace-nowrap">API 接口地址</th>
                  <th className="px-4 py-3 whitespace-nowrap">安装位置</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredCameras.map((cam) => {
                  const linkedHouseName = getLinkedHouseName(cam.houseId);
                  return (
                    <tr key={cam.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-indigo-700 whitespace-nowrap">{cam.code}</td>
                      <td className="px-4 py-3 font-sans text-slate-900 font-medium whitespace-nowrap">
                        {cam.name}
                      </td>
                      <td className="px-4 py-3 font-sans whitespace-nowrap">
                        {linkedHouseName ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[11px] font-medium">
                            {linkedHouseName}
                          </span>
                        ) : (
                          <span className="text-slate-400">未关联</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{cam.ip}</td>
                      <td className="px-4 py-3 text-slate-500 max-w-[260px] truncate" title={cam.apiUrl || ''}>
                        {cam.apiUrl || '-'}
                      </td>
                      <td className="px-4 py-3 font-sans text-slate-700 whitespace-nowrap">
                        {cam.installLocation || cam.locationDesc || cam.zone || '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-sans whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCamera(cam)}
                            className="px-2.5 py-1 rounded-md text-[11px] text-slate-700 hover:text-emerald-800 hover:bg-emerald-50 border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            编辑
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteCamera(cam.id);
                              showSavedNotice(`已移除视频摄像头「${cam.code}」`);
                            }}
                            className="px-2 py-1 rounded-md text-[11px] text-rose-600 hover:bg-rose-50 border border-rose-200 inline-flex items-center cursor-pointer"
                            title="删除该摄像头"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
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

      {/* ===================== 独立表单 1：定位基站表单弹窗 ===================== */}
      {activeModal === 'base_station' && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#d6e4db] shadow-2xl w-full max-w-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isEditing ? '编辑定位基站信息' : '新增定位基站设备'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitBaseStation} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    基站编码 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bsForm.code}
                    onChange={(e) => setBsForm({ ...bsForm, code: e.target.value })}
                    placeholder="如 HOST-4G-BT52-11"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    基站名称 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bsForm.name}
                    onChange={(e) => setBsForm({ ...bsForm, name: e.target.value })}
                    placeholder="如 后山南坡林缘定位基站"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    基站安装位置 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={bsForm.installLocation || ''}
                    onChange={(e) => setBsForm({ ...bsForm, installLocation: e.target.value })}
                    placeholder="如 1号特级种公鹿舍 或 后山西坡林缘"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    设备状态 <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={bsForm.status || 'online'}
                    onChange={(e) =>
                      setBsForm({
                        ...bsForm,
                        status: e.target.value as 'online' | 'offline' | 'alert',
                      })
                    }
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="online">正常在线</option>
                    <option value="alert">告警关注</option>
                    <option value="offline">离线</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">关联鹿舍</label>
                  <select
                    value={bsForm.houseId || ''}
                    onChange={(e) =>
                      setBsForm({
                        ...bsForm,
                        houseId: e.target.value || undefined,
                        zoneType: e.target.value ? 'house' : 'mountain',
                      })
                    }
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="">暂不关联鹿舍（外围/公共区域）</option>
                    {houses.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.id})
                      </option>
                    ))}
                  </select>
                </div>

                {/* 三维模型坐标：通过点击地图添加/更新自动返回 */}
                {renderModelCoordField('base_station', bsForm.modelX, bsForm.modelY, bsForm.modelZ)}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                >
                  {isEditing ? '保存基站信息' : '确认新增基站'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== 独立表单 2：通道识别器表单弹窗（与定位基站一致） ===================== */}
      {activeModal === 'passage_reader' && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#d6e4db] shadow-2xl w-full max-w-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isEditing ? '编辑通道识别器信息' : '新增通道识别器设备'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReader} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    设备编码 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={readerForm.code}
                    onChange={(e) => setReaderForm({ ...readerForm, code: e.target.value })}
                    placeholder="如 RFID-PASS-4CH"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    设备名称 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={readerForm.name}
                    onChange={(e) => setReaderForm({ ...readerForm, name: e.target.value })}
                    placeholder="如 主走道通道识别读卡器"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    安装位置 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={readerForm.installLocation}
                    onChange={(e) => setReaderForm({ ...readerForm, installLocation: e.target.value })}
                    placeholder="如 鹿舍-后山主走道通道口"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    设备状态 <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={readerForm.status}
                    onChange={(e) =>
                      setReaderForm({
                        ...readerForm,
                        status: e.target.value as 'online' | 'offline' | 'alert',
                      })
                    }
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="online">正常在线</option>
                    <option value="alert">告警关注</option>
                    <option value="offline">离线</option>
                  </select>
                </div>

                {renderModelCoordField(
                  'passage_reader',
                  readerForm.modelX,
                  readerForm.modelY,
                  readerForm.modelZ
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                >
                  {isEditing ? '保存通道识别器' : '确认新增通道识别器'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== 独立表单 3：环境监控设备表单弹窗 ===================== */}
      {activeModal === 'env' && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#d6e4db] shadow-2xl w-full max-w-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isEditing ? '编辑环境监控设备信息' : '新增环境监控设备'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitEnv} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    设备 SN <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={envForm.code}
                    onChange={(e) => setEnvForm({ ...envForm, code: e.target.value })}
                    placeholder="如 ENV-BOX-05"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    设备名称 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={envForm.name}
                    onChange={(e) => setEnvForm({ ...envForm, name: e.target.value })}
                    placeholder="如 1号舍环境中央综合采集箱"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 font-semibold">关联鹿舍</label>
                    <span className="text-[11px] text-slate-400">
                      一一对应（已绑定的鹿舍不可重复绑定）
                    </span>
                  </div>
                  <select
                    value={envForm.houseId}
                    onChange={(e) => {
                      setEnvForm({ ...envForm, houseId: e.target.value });
                      setEnvHouseError(null);
                    }}
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="">暂不关联鹿舍</option>
                    {houses.map((h) => {
                      const boundDev = envBoundHouseMap.get(h.id);
                      const isOccupiedByOther = Boolean(
                        boundDev && (!isEditing || boundDev.id !== envForm.id)
                      );
                      return (
                        <option key={h.id} value={h.id} disabled={isOccupiedByOther}>
                          {h.name} ({h.id})
                          {isOccupiedByOther && boundDev
                            ? ` — 已绑定 ${boundDev.name} (${boundDev.code})`
                            : ''}
                        </option>
                      );
                    })}
                  </select>
                  {houses.length > 0 &&
                    houses.every((h) => {
                      const boundDev = envBoundHouseMap.get(h.id);
                      return Boolean(boundDev && (!isEditing || boundDev.id !== envForm.id));
                    }) && (
                      <p className="mt-1 text-[11px] text-amber-600">
                        当前全部鹿舍均已绑定环境监控设备，如需更换请先解除原设备的鹿舍绑定。
                      </p>
                    )}
                  {envHouseError && (
                    <p className="mt-1 text-[11px] text-rose-600 font-medium">{envHouseError}</p>
                  )}
                </div>

                {renderModelCoordField('env', envForm.modelX, envForm.modelY, envForm.modelZ)}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                >
                  {isEditing ? '保存环境设备' : '确认新增环境设备'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== 独立表单 4：视频摄像头表单弹窗 ===================== */}
      {activeModal === 'video' && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#d6e4db] shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {isEditing ? '编辑视频摄像头信息' : '新增视频摄像头设备'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCamera} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    设备编码 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={camForm.code}
                    onChange={(e) => setCamForm({ ...camForm, code: e.target.value })}
                    placeholder="如 IPC-AI-4K-013"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    设备名称 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={camForm.name}
                    onChange={(e) => setCamForm({ ...camForm, name: e.target.value })}
                    placeholder="如 1号种公鹿舍·北侧采食槽球机"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    IP 地址 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={camForm.ip}
                    onChange={(e) => setCamForm({ ...camForm, ip: e.target.value })}
                    placeholder="如 192.168.20.113"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    安装位置 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={camForm.installLocation || ''}
                    onChange={(e) => setCamForm({ ...camForm, installLocation: e.target.value })}
                    placeholder="如 1号舍东侧屋梁 3.8m 高位"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    登录名 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={camForm.username || ''}
                    onChange={(e) => setCamForm({ ...camForm, username: e.target.value })}
                    placeholder="如 admin"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    登录密码 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={camForm.password || ''}
                    onChange={(e) => setCamForm({ ...camForm, password: e.target.value })}
                    placeholder="请输入设备登录密码"
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">关联鹿舍</label>
                  <select
                    value={camForm.houseId || ''}
                    onChange={(e) =>
                      setCamForm({
                        ...camForm,
                        houseId: e.target.value || undefined,
                      })
                    }
                    className="w-full bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-2 text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="">暂不关联鹿舍（通道/外围/公区）</option>
                    {houses.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.id})
                      </option>
                    ))}
                  </select>
                </div>

                {renderModelCoordField('video', camForm.modelX, camForm.modelY, camForm.modelZ)}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold cursor-pointer"
                >
                  {isEditing ? '保存摄像头信息' : '确认新增摄像头'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 通道时段配置弹窗（由每台通道读卡器操作列直接进入） */}
      {configuringReader && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4"
          onClick={() => setConfiguringReader(null)}
        >
          <div
            className="w-full max-w-5xl max-h-[90vh] bg-white rounded-2xl border border-[#d6e4db] shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#f6faf7] border-b border-[#d6e4db] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    通道时段配置 · {configuringReader.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono truncate">
                    设备编码：{configuringReader.code}
                    {configuringReader.installLocation || configuringReader.houseName
                      ? ` · 安装位置：${configuringReader.installLocation || configuringReader.houseName}`
                      : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfiguringReader(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
                title="关闭"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 bg-slate-50/40">
              <PassageTimeConfigManager
                passageConfig={passageConfig}
                passageLogs={passageLogs}
                onUpdatePassageConfig={(next) => {
                  onUpdatePassageConfig?.(next);
                  showSavedNotice(
                    `通道时段已保存：上午 ${next.morningStart}-${next.morningEnd} / 傍晚 ${next.eveningStart}-${next.eveningEnd}`
                  );
                }}
                onSimulatePassageRead={onSimulatePassageRead}
                onGoToCockpit={() => {
                  setConfiguringReader(null);
                  onGoToCockpit();
                }}
              />
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end text-[11px] text-slate-500 shrink-0">
              <button
                type="button"
                onClick={() => setConfiguringReader(null)}
                className="px-4 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 text-xs font-medium cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 统一三维模型地图坐标拾取弹窗（支持 4 类设备共用） */}
      <ModelCoordinatePickerModal
        open={coordPickerTarget !== null}
        baseStations={baseStations}
        cameras={cameras}
        deviceLabel={activePickerLabel}
        initialCoord={activePickerInitialCoord}
        onCancel={() => setCoordPickerTarget(null)}
        onConfirm={handleConfirmPickedCoord}
      />
    </div>
  );
};
