/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { generateNextDeerCode, normalizeDeerCode } from './utils/deerCode';
import { formatRuleConditionsText, getRuleConditions } from './utils/alarmConditions';
import {
  MOCK_DEERS,
  MOCK_HOUSES,
  MOCK_DEER_BREEDS,
  MOCK_ELECTRONIC_FENCES,
  MOCK_DEVICES,
  MOCK_ENV_DATA,
  MOCK_VIDEO_DATA,
  MOCK_PDA_DATA,
  MOCK_TAG_DATA,
  MOCK_OTHER_DATA,
  MOCK_ALARMS,
  MOCK_ALARM_RULES,
  MOCK_TRANSFER_RECORDS,
  MOCK_CAMERAS,
  MOCK_QUAD_VIDEO_CONFIG,
  MOCK_PASSAGE_TIME_CONFIG,
  MOCK_PASSAGE_LOGS,
  MOCK_BASE_STATION_ZONES,
  MOCK_DAYTIME_PASSAGE_LOGS,
  MOCK_DAYTIME_BASE_STATION_ZONES,
  applyDaytimeGrazingToDeers,
  MOCK_PDA_MODIFICATIONS,
} from './data/mockDeerData';
import {
  DeerRecord,
  HouseInfo,
  DeviceInfo,
  SensorDataRecord,
  AlarmItem,
  AlarmRule,
  TransferRecord,
  CameraPoint,
  QuadVideoConfig,
  PassageTimeConfig,
  PassageReadRecord,
  BaseStationZone,
  PdaModificationRecord,
  DeerBreedRecord,
  ElectronicFenceRecord,
} from './types/deer';
import { TopNavKey } from './components/common/TechHeader';
import { CockpitDashboard, CockpitUserInfo } from './components/dashboard/CockpitDashboard';
import { LoginView } from './components/auth/LoginView';
import { ManagementPlatform, ManagementTopNavKey } from './components/management/ManagementPlatform';
import { DeviceManagerTabKey } from './components/management/IotDeviceManager';
import { MobileAppSimulator } from './components/mobile/MobileAppSimulator';
import { ProductSpecs } from './components/spec/ProductSpecs';
import { SystemLayout } from './components/layout/SystemLayout';
import { Thermometer, Footprints, X, Clock } from 'lucide-react';

const formatDateTimeSeconds = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

export default function App() {
  // 一级顶部导航状态
  const [currentTopNav, setCurrentTopNav] = useState<TopNavKey>('cockpit');
  // 二级子菜单状态
  const [currentSubNav, setCurrentSubNav] = useState<string>('basic-entry');
  // 设备管理页内部标签页状态（仅管理：定位基站、通道读卡器、环境监控设备、视频摄像头）
  const [deviceManagerTab, setDeviceManagerTab] = useState<DeviceManagerTabKey>('base_station');

  // 模拟场景状态（默认开启白天出栏放牧模拟，可在大屏顶部一键切换回傍晚回栏）
  const [isDaytimeGrazing, setIsDaytimeGrazing] = useState<boolean>(true);

  // 核心业务数据状态
  const [deers, setDeers] = useState<DeerRecord[]>(() =>
    applyDaytimeGrazingToDeers(MOCK_DEERS, true)
  );
  const [houses, setHouses] = useState<HouseInfo[]>(MOCK_HOUSES);
  const [breeds, setBreeds] = useState<DeerBreedRecord[]>(MOCK_DEER_BREEDS);
  const [fences, setFences] = useState<ElectronicFenceRecord[]>(MOCK_ELECTRONIC_FENCES);
  const [devices, setDevices] = useState<DeviceInfo[]>(MOCK_DEVICES);
  const [alarms, setAlarms] = useState<AlarmItem[]>(MOCK_ALARMS);
  const [rules, setRules] = useState<AlarmRule[]>(MOCK_ALARM_RULES);
  const [transfers, setTransfers] = useState<TransferRecord[]>(MOCK_TRANSFER_RECORDS);

  // 南平庭春鹿业场景专属全局联动状态
  const [cameras, setCameras] = useState<CameraPoint[]>(MOCK_CAMERAS);
  const [quadConfig, setQuadConfig] = useState<QuadVideoConfig>(MOCK_QUAD_VIDEO_CONFIG);
  const [passageConfig, setPassageConfig] = useState<PassageTimeConfig>(MOCK_PASSAGE_TIME_CONFIG);
  const [passageLogs, setPassageLogs] = useState<PassageReadRecord[]>(MOCK_DAYTIME_PASSAGE_LOGS);
  const [baseStations, setBaseStations] = useState<BaseStationZone[]>(
    MOCK_DAYTIME_BASE_STATION_ZONES
  );
  const [pdaModifications, setPdaModifications] = useState<PdaModificationRecord[]>(
    MOCK_PDA_MODIFICATIONS
  );

  const [sensorData, setSensorData] = useState({
    env: MOCK_ENV_DATA,
    video: MOCK_VIDEO_DATA,
    pda: MOCK_PDA_DATA,
    tag: MOCK_TAG_DATA,
    other: MOCK_OTHER_DATA,
  });

  // 关联设备数据/状态或环境告警变化时，自动同步各鹿舍的环境指标与运行环控状态
  const hasSyncedHouseTelemetryRef = useRef(false);
  useEffect(() => {
    if (!hasSyncedHouseTelemetryRef.current) {
      hasSyncedHouseTelemetryRef.current = true;
      return;
    }

    const latestEnvByCode = new Map<string, SensorDataRecord>();
    for (const row of sensorData.env) {
      if (row.deviceCode && !latestEnvByCode.has(row.deviceCode)) {
        latestEnvByCode.set(row.deviceCode, row);
      }
    }

    const envDeviceByCode = new Map<string, DeviceInfo>();
    for (const dev of devices) {
      if (dev.category === '环境设备' && dev.code) {
        envDeviceByCode.set(dev.code, dev);
      }
    }

    setHouses((prev) => {
      let changed = false;
      const next = prev.map((house) => {
        if (house.archived) return house;
        const sensorCode =
          house.tempSensorId && house.tempSensorId !== '未绑定' ? house.tempSensorId : '';
        const latestEnv = sensorCode ? latestEnvByCode.get(sensorCode) : undefined;
        const linkedEnvDev = sensorCode ? envDeviceByCode.get(sensorCode) : undefined;

        const nextTemp = latestEnv?.temp ?? house.temperature;
        const nextHumidity = latestEnv?.humidity ?? house.humidity;
        const nextNh3 = latestEnv?.nh3 ?? house.nh3;
        const nextH2s = latestEnv?.h2s ?? house.h2s;
        const nextCo2 = latestEnv?.co2 ?? house.co2;
        const nextN2 = latestEnv?.n2 ?? house.n2;
        const nextCh4 = latestEnv?.ch4 ?? house.ch4;
        const nextPm25 = latestEnv?.pm25 ?? house.pm25;

        const pendingHouseAlarms = alarms.filter(
          (a) =>
            a.status === 'pending' &&
            a.sourceType === '鹿舍气体检测异常' &&
            ((sensorCode && a.deviceCode === sensorCode) || a.houseName === house.name)
        );

        let nextStatus: HouseInfo['status'] = 'normal';
        if (
          pendingHouseAlarms.some((a) => a.level === 'CRITICAL') ||
          nextNh3 > 25 ||
          nextH2s > 5 ||
          nextCo2 > 1200 ||
          nextCh4 > 100
        ) {
          nextStatus = 'danger';
        } else if (
          pendingHouseAlarms.length > 0 ||
          linkedEnvDev?.status === 'alert' ||
          nextNh3 > 15 ||
          nextH2s > 2.5 ||
          nextCo2 > 850 ||
          nextN2 > 80 ||
          nextCh4 > 50 ||
          nextPm25 > 35
        ) {
          nextStatus = 'warning';
        }

        if (
          nextTemp === house.temperature &&
          nextHumidity === house.humidity &&
          nextNh3 === house.nh3 &&
          nextH2s === house.h2s &&
          nextCo2 === house.co2 &&
          nextN2 === house.n2 &&
          nextCh4 === house.ch4 &&
          nextPm25 === house.pm25 &&
          nextStatus === house.status
        ) {
          return house;
        }

        changed = true;
        return {
          ...house,
          temperature: nextTemp,
          humidity: nextHumidity,
          nh3: nextNh3,
          h2s: nextH2s,
          co2: nextCo2,
          n2: nextN2,
          ch4: nextCh4,
          pm25: nextPm25,
          status: nextStatus,
        };
      });
      return changed ? next : prev;
    });
  }, [sensorData.env, devices, alarms]);

  // 全局交互状态
  const [selectedDeer, setSelectedDeer] = useState<DeerRecord | null>(null);
  const [isQuickAlarmModalOpen, setIsQuickAlarmModalOpen] = useState(false);
  const [focusedAlarmId, setFocusedAlarmId] = useState<string | null>(null);

  // 登录与账户状态（点击驾驶舱或管理台登录者信息可注销退出系统）
  const [isLoggedIn, setIsLoggedIn] = useState(true);
  const [loggedOutMessage, setLoggedOutMessage] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<CockpitUserInfo>({
    name: '张工',
    role: '驻场畜牧主管',
    avatarText: '张',
    account: 'zhanggong@tingchun.cn',
    department: '南平庭春鹿业示范基地',
  });

  const handleLogout = () => {
    setSelectedDeer(null);
    setIsQuickAlarmModalOpen(false);
    setLoggedOutMessage(`账号「${currentUser.name}」已安全注销退出系统`);
    setIsLoggedIn(false);
  };

  const handleLoginSuccess = (user: CockpitUserInfo) => {
    setCurrentUser(user);
    setLoggedOutMessage('');
    setCurrentTopNav('cockpit');
    setIsLoggedIn(true);
  };

  // 从其他模块跳转至管理中台子菜单
  const navigateToSubMenu = (menuKey: string) => {
    if (menuKey.startsWith('basic')) {
      setCurrentTopNav('basic');
      setCurrentSubNav(menuKey);
    } else if (menuKey === 'iot-ear-tags' || menuKey === 'iot-tag-devices') {
      setCurrentTopNav('iot-devices');
      setCurrentSubNav('iot-ear-tags');
    } else if (menuKey.includes('-devices') || menuKey === 'iot-device-manage') {
      setCurrentTopNav('iot-devices');
      setCurrentSubNav('iot-device-manage');
      if (menuKey === 'iot-env-devices') setDeviceManagerTab('env');
      else if (menuKey === 'iot-video-devices') setDeviceManagerTab('video');
      else if (menuKey === 'iot-other-devices') setDeviceManagerTab('passage_reader');
      else setDeviceManagerTab('base_station');
    } else if (menuKey === 'iot-tag-data' || menuKey === 'iot-pda-data') {
      setCurrentTopNav('iot-devices');
      setCurrentSubNav('iot-ear-tags');
    } else if (menuKey.includes('-data')) {
      setCurrentTopNav('iot-devices');
      setCurrentSubNav('iot-device-manage');
      if (menuKey === 'iot-env-data') setDeviceManagerTab('env');
      else if (menuKey === 'iot-video-data') setDeviceManagerTab('video');
      else setDeviceManagerTab('passage_reader');
    } else if (menuKey.startsWith('fence')) {
      setCurrentTopNav('fence');
      setCurrentSubNav('fence-definition');
    } else if (menuKey.startsWith('alarm')) {
      setCurrentTopNav('alarm');
      setCurrentSubNav(menuKey === 'alarm-rules' ? 'alarm-rules' : 'alarm-feedback');
    } else {
      setCurrentSubNav(menuKey);
    }
  };

  const handleJumpToAlarmDisposal = (alarmId: string) => {
    setFocusedAlarmId(alarmId);
    setCurrentTopNav('alarm');
    setCurrentSubNav('alarm-feedback');
  };

  // 1. 新增鹿只 (单个，强制校验耳标未被占用并同步耳标设备台账)
  const handleAddDeer = (newDeer: Partial<DeerRecord>) => {
    const id = `deer-${Date.now()}`;
    const tagNum = String(deers.length + 1).padStart(4, '0');
    const archiveStatus: DeerRecord['archiveStatus'] =
      newDeer.archiveStatus === '已售出' ? '已售出' : '在栏';
    const isSold = archiveStatus === '已售出';
    const cleanTag = isSold ? '' : (newDeer.earTagId || '').trim();
    const earTagId = cleanTag || '未绑定';

    if (earTagId !== '未绑定') {
      const occupied = deers.find((d) => d.earTagId.toLowerCase() === earTagId.toLowerCase());
      if (occupied) return;
    }

    const requestedDeerCode = normalizeDeerCode(newDeer.deerCode);
    const deerCode = requestedDeerCode || generateNextDeerCode(deers);
    if (deers.some((d) => normalizeDeerCode(d.deerCode) === deerCode)) {
      return;
    }

    const cleanName = (newDeer.name || '').trim();
    if (
      cleanName &&
      deers.some((d) => (d.name || '').trim().toLowerCase() === cleanName.toLowerCase())
    ) {
      return;
    }

    const house =
      houses.find((h) => h.id === newDeer.houseId && !h.archived) ||
      houses.find((h) => !h.archived) ||
      houses[0];
    const nowStr = formatDateTimeSeconds(new Date());

    const cleanBirthMonth = (newDeer.birthMonth || '').trim();
    const calcAgeFromBirthMonth = (ym: string) => {
      const m = /^(\d{4})-(\d{2})$/.exec(ym);
      if (!m) return undefined;
      const now = new Date();
      return Math.max(
        0,
        (now.getFullYear() - Number(m[1])) * 12 + (now.getMonth() + 1 - Number(m[2]))
      );
    };
    const resolvedAgeMonths = cleanBirthMonth
      ? calcAgeFromBirthMonth(cleanBirthMonth)
      : newDeer.ageMonths !== undefined
      ? newDeer.ageMonths
      : undefined;

    const fullDeer: DeerRecord = {
      id,
      deerCode,
      earTagId,
      name: cleanName,
      breed: newDeer.breed || breeds[0]?.name || '梅花鹿',
      gender: newDeer.gender ?? '',
      birthMonth: cleanBirthMonth || undefined,
      ageMonths: resolvedAgeMonths,
      weightKg:
        newDeer.weightKg !== undefined && Number.isFinite(newDeer.weightKg) && newDeer.weightKg > 0
          ? newDeer.weightKg
          : undefined,
      houseId: house.id,
      houseName: house.name,
      penNo: isSold ? '已出栏' : `${house.name.slice(0, 2)}-A${Math.floor(Math.random() * 8) + 1}`,
      status: 'healthy',
      archiveStatus,
      soldDate: isSold ? nowStr : undefined,
      temperature: isSold ? undefined : 38.6,
      dailySteps: isSold ? 0 : 6200,
      activeHours: isSold ? 0 : 7.5,
      batteryLevel: isSold ? 0 : 98,
      signalDbm: isSold ? 0 : -55,
      lastReportTime: isSold ? '' : '刚刚',
      posX: 38 + Math.random() * 16,
      posY: 34 + Math.random() * 18,
      inSafeZone: true,
      rfidUid:
        earTagId !== '未绑定'
          ? `RFID-${Math.random().toString(36).substring(2, 10).toUpperCase()}`
          : '',
      entryDate: nowStr,
      creator: currentUser.name,
      batchNo: `BATCH-2026-${String(Math.floor(Math.random() * 100)).padStart(3, '0')}`,
      healthNote: isSold ? '补录历史已售出档案' : '入库初检各项生理指标正常',
      estrusScore: isSold ? 0 : 10,
    };

    setDeers((prev) => [fullDeer, ...prev]);
    if (!isSold) {
      setHouses((prev) =>
        prev.map((h) => (h.id === house.id ? { ...h, currentCount: h.currentCount + 1 } : h))
      );
    }

    if (earTagId !== '未绑定') {
      const nowText = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
      setDevices((prev) => {
        const exists = prev.some(
          (dev) => dev.category === '耳标设备' && dev.code.toLowerCase() === earTagId.toLowerCase()
        );
        if (exists) {
          return prev.map((dev) =>
            dev.category === '耳标设备' && dev.code.toLowerCase() === earTagId.toLowerCase()
              ? {
                  ...dev,
                  houseName: house.name,
                  status: 'online' as const,
                  lastActive: nowText,
                  extraData: { ...(dev.extraData || {}), boundDeerId: id },
                }
              : dev
          );
        }
        const createdTag: DeviceInfo = {
          id: `TAG-DEV-${Date.now()}`,
          code: earTagId,
          name: `定位耳标(${earTagId.slice(-4)})`,
          category: '耳标设备',
          baseName: '南平庭春鹿业',
          houseName: house.name,
          type: '皮下测温RFID耳标 (±0.1℃)',
          model: 'E501-R1',
          status: 'online',
          battery: 100,
          signalStrength: -55,
          firmwareVersion: 'v1.2-BLE',
          lastActive: nowText,
          extraData: { boundDeerId: id },
        };
        return [createdTag, ...prev];
      });
    }
  };

  // 2. 批量新增鹿只
  const handleBatchAddDeers = (
    count: number,
    breed: string,
    houseId: string
  ) => {
    const safeCount = Math.max(1, Math.min(100, Math.floor(count || 1)));
    const house =
      houses.find((h) => h.id === houseId && !h.archived) ||
      houses.find((h) => !h.archived) ||
      houses[0];
    const newBatch: DeerRecord[] = [];
    const entryTime = formatDateTimeSeconds(new Date());

    const batchGeneratedCodes = new Set<string>();
    for (let i = 0; i < safeCount; i++) {
      const deerCode = generateNextDeerCode(deers, 0, batchGeneratedCodes);
      batchGeneratedCodes.add(deerCode);

      newBatch.push({
        id: `deer-batch-${Date.now()}-${i}`,
        deerCode,
        earTagId: '未绑定',
        name: '',
        breed,
        gender: '',
        ageMonths: undefined,
        weightKg: undefined,
        houseId: house.id,
        houseName: house.name,
        penNo: '',
        status: 'healthy',
        archiveStatus: '在栏',
        temperature: undefined,
        dailySteps: 0,
        activeHours: 0,
        batteryLevel: 0,
        signalDbm: 0,
        lastReportTime: '',
        posX: 38 + Math.random() * 16,
        posY: 34 + Math.random() * 18,
        inSafeZone: true,
        rfidUid: '',
        entryDate: entryTime,
        creator: currentUser.name,
        batchNo: '',
        healthNote: '',
        estrusScore: 0,
      });
    }

    setDeers((prev) => [...newBatch, ...prev]);
    setHouses((prev) =>
      prev.map((h) => (h.id === house.id ? { ...h, currentCount: h.currentCount + safeCount } : h))
    );
  };

  // 2.1 批量导入鹿只（支持覆盖更新[以最后一条为准]与跳过忽略）
  const handleBatchImportDeers = (
    items: Array<Partial<DeerRecord>>,
    mode: 'overwrite' | 'skip' = 'overwrite'
  ) => {
    if (!items.length) return;
    const defaultHouse = houses.find((h) => !h.archived) || houses[0];
    const entryTime = formatDateTimeSeconds(new Date());
    const nowText = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');

    const resolveHouse = (item: Partial<DeerRecord>) =>
      houses.find(
        (h) =>
          !h.archived &&
          (h.id === item.houseId ||
            h.name === item.houseName ||
            (item.houseName && h.name.includes(item.houseName)))
      ) || defaultHouse;

    // 过滤有效行：在栏鹿只须有耳标编号；已售出历史记录允许无耳标
    const rawValid = items.filter((it) => {
      const isSoldRow = it.archiveStatus === '已售出';
      if (isSoldRow) return true;
      const tag = (it.earTagId || '').trim();
      return Boolean(tag && tag !== '未绑定');
    });
    if (rawValid.length === 0) return;

    const codeTagsMap = new Map<string, Set<string>>();
    rawValid.forEach((it) => {
      const normCode = normalizeDeerCode(it.deerCode);
      const lowerTag = (it.earTagId || '').trim().toLowerCase();
      if (!normCode || !lowerTag || lowerTag === '未绑定') return;
      if (!codeTagsMap.has(normCode)) codeTagsMap.set(normCode, new Set());
      codeTagsMap.get(normCode)!.add(lowerTag);
    });

    const conflictingFileCodes = new Set<string>();
    codeTagsMap.forEach((tagSet, code) => {
      if (tagSet.size > 1) conflictingFileCodes.add(code);
    });

    const existingByTag = new Map<string, DeerRecord>();
    const existingByCode = new Map<string, DeerRecord>();
    deers.forEach((d) => {
      const t = (d.earTagId || '').trim().toLowerCase();
      if (t && t !== '未绑定') existingByTag.set(t, d);
      const c = normalizeDeerCode(d.deerCode);
      if (c) existingByCode.set(c, d);
    });

    // 过滤掉任何违反「鹿只识别编码唯一」的行（无论覆盖还是跳过模式均不允许重复）
    const nonConflictingRows = rawValid.filter((it) => {
      const normCode = normalizeDeerCode(it.deerCode);
      if (!normCode) return true;
      if (conflictingFileCodes.has(normCode)) return false;
      const lowerTag = (it.earTagId || '').trim().toLowerCase();
      const tagOwner = lowerTag && lowerTag !== '未绑定' ? existingByTag.get(lowerTag) : undefined;
      const codeOwner = existingByCode.get(normCode);
      if (codeOwner && (!tagOwner || codeOwner.id !== tagOwner.id)) return false;
      return true;
    });
    if (nonConflictingRows.length === 0) return;

    // 仅对耳标编号重复执行「覆盖更新（最后一条为准）」或「跳过忽略（首次为准）」
    const effectiveItems: Array<Partial<DeerRecord>> = [];
    if (mode === 'overwrite') {
      const seenTags = new Set<string>();
      for (let i = nonConflictingRows.length - 1; i >= 0; i--) {
        const it = nonConflictingRows[i];
        const lowerTag = (it.earTagId || '').trim().toLowerCase();
        if (lowerTag && lowerTag !== '未绑定') {
          if (seenTags.has(lowerTag)) continue;
          seenTags.add(lowerTag);
        }
        effectiveItems.unshift(it);
      }
    } else {
      const seenTags = new Set<string>();
      for (const it of nonConflictingRows) {
        const lowerTag = (it.earTagId || '').trim().toLowerCase();
        if (lowerTag && lowerTag !== '未绑定') {
          if (seenTags.has(lowerTag)) continue;
          seenTags.add(lowerTag);
        }
        effectiveItems.push(it);
      }
    }

    const updatedDeerById = new Map<string, DeerRecord>();
    const createdDeers: DeerRecord[] = [];
    const houseDelta = new Map<string, number>();
    const tagBindList: Array<{ code: string; deerId: string; houseName: string }> = [];
    const releasedTagCodes = new Set<string>();
    const usedBatchCodes = new Set<string>();

    // 预占位所有本次将保留/更新/显式指定的识别编码，避免自动生成撞号
    effectiveItems.forEach((item) => {
      const requestedCode = normalizeDeerCode(item.deerCode);
      if (requestedCode) usedBatchCodes.add(requestedCode);
    });

    effectiveItems.forEach((item, i) => {
      const cleanTag = (item.earTagId || '').trim();
      const lowerTag = cleanTag.toLowerCase();
      const requestedCode = normalizeDeerCode(item.deerCode);
      const matchExisting =
        lowerTag && lowerTag !== '未绑定' ? existingByTag.get(lowerTag) : undefined;
      const nextArchiveStatus: DeerRecord['archiveStatus'] =
        item.archiveStatus === '已售出' ? '已售出' : '在栏';

      if (matchExisting) {
        if (mode === 'skip') return;
        const codeOwner = requestedCode ? existingByCode.get(requestedCode) : undefined;
        if (codeOwner && codeOwner.id !== matchExisting.id) return;

        const targetHouse = resolveHouse(item);
        const currentRec = updatedDeerById.get(matchExisting.id) || matchExisting;
        const prevIsSold = currentRec.archiveStatus === '已售出';
        const nextIsSold = nextArchiveStatus === '已售出';
        const prevCode = normalizeDeerCode(currentRec.deerCode);
        const nextCode = requestedCode || currentRec.deerCode;
        const normNextCode = normalizeDeerCode(nextCode);

        if (!prevIsSold && nextIsSold) {
          houseDelta.set(currentRec.houseId, (houseDelta.get(currentRec.houseId) || 0) - 1);
        } else if (prevIsSold && !nextIsSold) {
          houseDelta.set(targetHouse.id, (houseDelta.get(targetHouse.id) || 0) + 1);
        } else if (!prevIsSold && !nextIsSold && currentRec.houseId !== targetHouse.id) {
          houseDelta.set(currentRec.houseId, (houseDelta.get(currentRec.houseId) || 0) - 1);
          houseDelta.set(targetHouse.id, (houseDelta.get(targetHouse.id) || 0) + 1);
        }

        const itemBirthMonth = (item.birthMonth || '').trim();
        const calcImportAge = (ym: string) => {
          const m = /^(\d{4})-(\d{2})$/.exec(ym);
          if (!m) return undefined;
          const now = new Date();
          return Math.max(
            0,
            (now.getFullYear() - Number(m[1])) * 12 + (now.getMonth() + 1 - Number(m[2]))
          );
        };
        const overwritten: DeerRecord = {
          ...currentRec,
          deerCode: nextCode,
          earTagId: nextIsSold ? '未绑定' : cleanTag,
          rfidUid: nextIsSold ? '' : currentRec.rfidUid,
          archiveStatus: nextArchiveStatus,
          soldDate: nextIsSold ? currentRec.soldDate || entryTime : undefined,
          name: item.name?.trim() || currentRec.name,
          breed: item.breed?.trim() || currentRec.breed,
          gender: item.gender === '母' ? '母' : item.gender === '公' ? '公' : currentRec.gender,
          birthMonth: itemBirthMonth || currentRec.birthMonth,
          ageMonths: itemBirthMonth ? calcImportAge(itemBirthMonth) : currentRec.ageMonths,
          weightKg: Number(item.weightKg) > 0 ? Number(item.weightKg) : currentRec.weightKg,
          houseId: targetHouse.id,
          houseName: targetHouse.name,
          healthNote: item.healthNote || 'Excel批量导入覆盖更新',
        };
        updatedDeerById.set(matchExisting.id, overwritten);
        if (nextIsSold) {
          if (currentRec.earTagId && currentRec.earTagId !== '未绑定') {
            releasedTagCodes.add(currentRec.earTagId.toLowerCase());
            existingByTag.delete(currentRec.earTagId.toLowerCase());
          }
        } else {
          existingByTag.set(lowerTag, overwritten);
          tagBindList.push({ code: cleanTag, deerId: overwritten.id, houseName: targetHouse.name });
        }
        if (prevCode && prevCode !== normNextCode) {
          existingByCode.delete(prevCode);
        }
        if (normNextCode) {
          existingByCode.set(normNextCode, overwritten);
          usedBatchCodes.add(normNextCode);
        }
        return;
      }

      if (requestedCode && existingByCode.has(requestedCode)) {
        return;
      }

      const deerCode = requestedCode || generateNextDeerCode(deers, 0, usedBatchCodes);
      const normFinalCode = normalizeDeerCode(deerCode);
      usedBatchCodes.add(normFinalCode);

      const matchedHouse = resolveHouse(item);
      const deerId = `deer-imp-${Date.now()}-${i}`;
      const breed = item.breed?.trim() || breeds[0]?.name || '梅花鹿';
      const seqNum = String(deers.length + createdDeers.length + 1).padStart(4, '0');
      const itemBirthMonth = (item.birthMonth || '').trim();
      const computedImportAge = (() => {
        const m = /^(\d{4})-(\d{2})$/.exec(itemBirthMonth);
        if (!m) return undefined;
        const now = new Date();
        return Math.max(
          0,
          (now.getFullYear() - Number(m[1])) * 12 + (now.getMonth() + 1 - Number(m[2]))
        );
      })();
      const isSoldNew = nextArchiveStatus === '已售出';
      const finalEarTag = isSoldNew ? '未绑定' : cleanTag;

      const nextDeer: DeerRecord = {
        id: deerId,
        deerCode,
        earTagId: finalEarTag,
        name: item.name?.trim() || `${breed}-${seqNum}号`,
        breed,
        gender: item.gender === '母' ? '母' : '公',
        birthMonth: itemBirthMonth || undefined,
        ageMonths: computedImportAge,
        weightKg: Number(item.weightKg) > 0 ? Number(item.weightKg) : 115,
        houseId: matchedHouse.id,
        houseName: matchedHouse.name,
        penNo: isSoldNew ? '已出栏' : `${matchedHouse.name.slice(0, 2)}-IMP${(i % 8) + 1}`,
        status: 'healthy',
        archiveStatus: nextArchiveStatus,
        soldDate: isSoldNew ? entryTime : undefined,
        temperature: isSoldNew ? undefined : 38.6,
        dailySteps: isSoldNew ? 0 : 5800 + Math.floor(Math.random() * 1600),
        activeHours: isSoldNew ? 0 : 7.2,
        batteryLevel: isSoldNew ? 0 : 100,
        signalDbm: isSoldNew ? 0 : -55,
        lastReportTime: isSoldNew ? '' : '刚刚',
        posX: 38 + Math.random() * 16,
        posY: 34 + Math.random() * 18,
        inSafeZone: true,
        rfidUid: isSoldNew
          ? ''
          : `RFID-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        entryDate: entryTime,
        creator: currentUser.name,
        batchNo: `BATCH-IMP-${nowText.slice(0, 10).replace(/-/g, '')}`,
        healthNote: isSoldNew ? 'Excel批量导入历史已售出档案' : 'Excel批量导入建档',
        estrusScore: isSoldNew ? 0 : 10,
      };
      createdDeers.push(nextDeer);
      if (!isSoldNew) {
        existingByTag.set(lowerTag, nextDeer);
        houseDelta.set(matchedHouse.id, (houseDelta.get(matchedHouse.id) || 0) + 1);
        tagBindList.push({ code: cleanTag, deerId, houseName: matchedHouse.name });
      }
      existingByCode.set(normFinalCode, nextDeer);
    });

    if (createdDeers.length === 0 && updatedDeerById.size === 0) return;

    setDeers((prev) => {
      const updated = prev.map((d) => updatedDeerById.get(d.id) || d);
      return createdDeers.length > 0 ? [...createdDeers, ...updated] : updated;
    });
    if (houseDelta.size > 0) {
      setHouses((prev) =>
        prev.map((h) =>
          houseDelta.has(h.id)
            ? { ...h, currentCount: Math.max(0, h.currentCount + (houseDelta.get(h.id) || 0)) }
            : h
        )
      );
    }
    if (tagBindList.length > 0 || releasedTagCodes.size > 0) {
      setDevices((prev) => {
        const byCode = new Map<string, { code: string; deerId: string; houseName: string }>();
        tagBindList.forEach((b) => byCode.set(b.code.toLowerCase(), b));

        const matchedLower = new Set<string>();
        const updated = prev.map((dev) => {
          if (dev.category === '耳标设备') {
            const devLower = dev.code.toLowerCase();
            const hit = byCode.get(devLower);
            if (hit) {
              matchedLower.add(devLower);
              return {
                ...dev,
                houseName: hit.houseName,
                status: 'online' as const,
                lastActive: nowText,
                extraData: { ...(dev.extraData || {}), boundDeerId: hit.deerId },
              };
            }
            if (releasedTagCodes.has(devLower)) {
              const nextExtra = { ...(dev.extraData || {}) };
              delete nextExtra.boundDeerId;
              return {
                ...dev,
                houseName: '',
                status: 'offline' as const,
                lastActive: nowText,
                extraData: nextExtra,
              };
            }
          }
          return dev;
        });

        const autoCreated: DeviceInfo[] = tagBindList
          .filter((b) => !matchedLower.has(b.code.toLowerCase()))
          .map((b, idx) => ({
            id: `TAG-DEV-IMP-${Date.now()}-${idx}`,
            code: b.code,
            name: `定位耳标(${b.code.slice(-4)})`,
            category: '耳标设备' as const,
            baseName: '南平庭春鹿业',
            houseName: b.houseName,
            type: '皮下测温RFID耳标 (±0.1℃)',
            model: 'E501-R1',
            status: 'online' as const,
            battery: 100,
            signalStrength: -55,
            firmwareVersion: 'v1.2-BLE',
            lastActive: nowText,
            extraData: { boundDeerId: b.deerId },
          }));

        return autoCreated.length > 0 ? [...autoCreated, ...updated] : updated;
      });
    }
  };

  // 2.5 编辑更新鹿只信息（建档完成后锁定圈舍，换舍须通过转舍调群功能办理）
  const handleUpdateDeer = (deerId: string, updates: Partial<DeerRecord>) => {
    const existing = deers.find((d) => d.id === deerId);
    if (!existing) return;

    const {
      houseId: _ignoredHouseId,
      houseName: _ignoredHouseName,
      deerCode: rawDeerCode,
      ...safeUpdates
    } = updates;
    let nextDeerCode = existing.deerCode;
    if (rawDeerCode !== undefined) {
      const candidate = normalizeDeerCode(rawDeerCode);
      const conflict =
        candidate &&
        deers.some((d) => d.id !== deerId && normalizeDeerCode(d.deerCode) === candidate);
      if (candidate && !conflict) {
        nextDeerCode = candidate;
      }
    }
    if (safeUpdates.name !== undefined) {
      const cleanName = safeUpdates.name.trim();
      if (
        cleanName &&
        deers.some(
          (d) => d.id !== deerId && (d.name || '').trim().toLowerCase() === cleanName.toLowerCase()
        )
      ) {
        return;
      }
      safeUpdates.name = cleanName;
    }
    const prevArchiveStatus: DeerRecord['archiveStatus'] = existing.archiveStatus || '在栏';
    const nextArchiveStatus: DeerRecord['archiveStatus'] =
      safeUpdates.archiveStatus || prevArchiveStatus;
    const transitionedToSold = prevArchiveStatus !== '已售出' && nextArchiveStatus === '已售出';
    const transitionedToActive = prevArchiveStatus === '已售出' && nextArchiveStatus === '在栏';
    const now = new Date();
    const nowStr = formatDateTimeSeconds(now);
    const oldBoundTag =
      existing.earTagId && existing.earTagId !== '未绑定' ? existing.earTagId : '';

    const nextDeer: DeerRecord = {
      ...existing,
      ...safeUpdates,
      deerCode: nextDeerCode,
      houseId: existing.houseId,
      houseName: existing.houseName,
      archiveStatus: nextArchiveStatus,
      ...(transitionedToSold
        ? {
            earTagId: '未绑定',
            rfidUid: '',
            soldDate: nowStr,
          }
        : {}),
      ...(transitionedToActive
        ? {
            soldDate: undefined,
          }
        : {}),
    };

    const changes: Array<{ field: string; before: string; after: string }> = [];
    if (nextArchiveStatus !== prevArchiveStatus) {
      changes.push({
        field: '状态',
        before: prevArchiveStatus,
        after: nextArchiveStatus,
      });
    }
    if (nextDeer.deerCode !== existing.deerCode) {
      changes.push({
        field: '鹿只识别编码',
        before: existing.deerCode || '未分配',
        after: nextDeer.deerCode || '未分配',
      });
    }
    if (nextDeer.name !== existing.name) {
      changes.push({ field: '鹿只名称', before: existing.name, after: nextDeer.name });
    }
    if (nextDeer.earTagId !== existing.earTagId) {
      changes.push({
        field: '耳标编码',
        before: existing.earTagId || '未绑定',
        after:
          transitionedToSold && oldBoundTag
            ? '未绑定（售出自动解绑回库）'
            : nextDeer.earTagId || '未绑定',
      });
    }
    if (nextDeer.breed !== existing.breed) {
      changes.push({ field: '品种类型', before: existing.breed, after: nextDeer.breed });
    }
    if ((nextDeer.gender || '') !== (existing.gender || '')) {
      changes.push({
        field: '性别',
        before: existing.gender || '未填写',
        after: nextDeer.gender || '未填写',
      });
    }
    if (nextDeer.temperature !== existing.temperature) {
      changes.push({
        field: '当前体征(℃)',
        before: existing.temperature !== undefined ? `${existing.temperature}℃` : '未填写',
        after: nextDeer.temperature !== undefined ? `${nextDeer.temperature}℃` : '未填写',
      });
    }
    if (nextDeer.weightKg !== existing.weightKg) {
      changes.push({
        field: '体重(kg)',
        before: existing.weightKg !== undefined ? `${existing.weightKg}kg` : '未填写',
        after: nextDeer.weightKg !== undefined ? `${nextDeer.weightKg}kg` : '未填写',
      });
    }
    if ((nextDeer.birthMonth || '') !== (existing.birthMonth || '')) {
      changes.push({
        field: '出生年月',
        before: existing.birthMonth || '未填写',
        after: nextDeer.birthMonth || '未填写',
      });
    }
    if (nextDeer.ageMonths !== existing.ageMonths) {
      changes.push({
        field: '月龄',
        before: existing.ageMonths !== undefined ? `${existing.ageMonths}个月` : '未填写',
        after: nextDeer.ageMonths !== undefined ? `${nextDeer.ageMonths}个月` : '未填写',
      });
    }
    if (nextDeer.entryDate !== existing.entryDate) {
      changes.push({
        field: '出生/建档日期',
        before: existing.entryDate || '无',
        after: nextDeer.entryDate || '无',
      });
    }
    if ((nextDeer.creator || '') !== (existing.creator || '')) {
      changes.push({
        field: '建档人',
        before: existing.creator || '无',
        after: nextDeer.creator || '无',
      });
    }
    if (nextDeer.penNo !== existing.penNo) {
      changes.push({ field: '栏位', before: existing.penNo || '无', after: nextDeer.penNo || '无' });
    }
    if ((nextDeer.healthNote || '') !== (existing.healthNote || '')) {
      changes.push({
        field: '健康与巡检备注',
        before: existing.healthNote || '无',
        after: nextDeer.healthNote || '无',
      });
    }

    if (changes.length > 0) {
      const pad = (n: number) => String(n).padStart(2, '0');
      const dateCompact = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
      const seqStr = String(pdaModifications.length + 1).padStart(3, '0');
      const modifyCode = `MOD-${dateCompact}-${seqStr}`;
      nextDeer.lastModifyCode = modifyCode;

      const receipt: PdaModificationRecord = {
        id: `SYSMOD-${Date.now()}`,
        modifyCode,
        source: 'system',
        deerId: existing.id,
        earTagId: oldBoundTag || nextDeer.earTagId,
        deerName: nextDeer.name,
        operator: currentUser.name,
        pdaCode: '系统后台',
        changes,
        timestamp: nowStr,
        syncStatus: '已同步云端',
      };
      setPdaModifications((prev) => [receipt, ...prev]);
    }

    // 若状态变为已售出且原先绑定了耳标，自动解绑并将耳标释放回库可重复使用
    if (transitionedToSold && oldBoundTag) {
      const nowText = now.toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
      setDevices((prev) => {
        const exists = prev.some((dev) => dev.category === '耳标设备' && dev.code === oldBoundTag);
        if (exists) {
          return prev.map((dev) => {
            if (dev.category === '耳标设备' && dev.code === oldBoundTag) {
              const nextExtra = { ...(dev.extraData || {}) };
              delete nextExtra.boundDeerId;
              return {
                ...dev,
                houseName: '',
                status: 'offline' as const,
                lastActive: nowText,
                extraData: nextExtra,
              };
            }
            return dev;
          });
        }
        return prev;
      });
    }

    // 同步更新鹿舍在栏头数
    if (transitionedToSold && existing.houseId && existing.houseId !== 'UNASSIGNED') {
      setHouses((prev) =>
        prev.map((h) =>
          h.id === existing.houseId ? { ...h, currentCount: Math.max(0, h.currentCount - 1) } : h
        )
      );
    } else if (transitionedToActive && existing.houseId && existing.houseId !== 'UNASSIGNED') {
      setHouses((prev) =>
        prev.map((h) => (h.id === existing.houseId ? { ...h, currentCount: h.currentCount + 1 } : h))
      );
    }

    setDeers((prev) => prev.map((d) => (d.id === deerId ? nextDeer : d)));
    setSelectedDeer((prev) => (prev && prev.id === deerId ? nextDeer : prev));
  };

  // 2.6 绑定耳标到指定鹿只（同步耳标设备库绑定关系）
  const handleBindEarTag = (deerId: string, earTagId: string) => {
    const cleanTag = earTagId.trim();
    if (!cleanTag) return;
    const deer = deers.find((d) => d.id === deerId);
    if (!deer || deer.archiveStatus === '已售出') return;

    const oldTagOfDeer = deer.earTagId;
    const now = new Date();
    const nowText = now.toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
    const generatedRfid =
      deer.rfidUid || `RFID-900M-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

    let nextModifyCode = deer.lastModifyCode;
    if (oldTagOfDeer !== cleanTag) {
      const pad = (n: number) => String(n).padStart(2, '0');
      const dateCompact = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
      const seqStr = String(pdaModifications.length + 1).padStart(3, '0');
      nextModifyCode = `MOD-${dateCompact}-${seqStr}`;
      const receipt: PdaModificationRecord = {
        id: `SYSMOD-${Date.now()}`,
        modifyCode: nextModifyCode,
        source: 'system',
        deerId: deer.id,
        earTagId: cleanTag,
        deerName: deer.name,
        operator: currentUser.name,
        pdaCode: '系统后台',
        changes: [
          {
            field: '耳标编码',
            before: oldTagOfDeer || '未绑定',
            after: cleanTag,
          },
        ],
        timestamp: formatDateTimeSeconds(now),
        syncStatus: '已同步云端',
      };
      setPdaModifications((prev) => [receipt, ...prev]);
    }

    setDeers((prev) =>
      prev.map((d) => {
        if (d.id === deerId) {
          return { ...d, earTagId: cleanTag, rfidUid: generatedRfid, lastModifyCode: nextModifyCode };
        }
        // 若该耳标原先绑定在其他鹿只上，自动解除原鹿只绑定
        if (d.earTagId === cleanTag) {
          return { ...d, earTagId: '未绑定', rfidUid: '' };
        }
        return d;
      })
    );
    setSelectedDeer((prev) =>
      prev && prev.id === deerId
        ? { ...prev, earTagId: cleanTag, rfidUid: generatedRfid, lastModifyCode: nextModifyCode }
        : prev
    );

    setDevices((prev) => {
      const exists = prev.some((dev) => dev.category === '耳标设备' && dev.code === cleanTag);
      const updated = prev.map((dev) => {
        if (dev.category === '耳标设备' && dev.code === cleanTag) {
          return {
            ...dev,
            houseName: deer.houseName,
            status: 'online' as const,
            battery: dev.battery ?? 100,
            lastActive: nowText,
            extraData: { ...dev.extraData, boundDeerId: deer.id },
          };
        }
        // 若该鹿只原先绑定了其他耳标，释放原耳标的绑定记录
        if (
          dev.category === '耳标设备' &&
          oldTagOfDeer &&
          oldTagOfDeer !== '未绑定' &&
          oldTagOfDeer !== cleanTag &&
          dev.code === oldTagOfDeer
        ) {
          const nextExtra = { ...(dev.extraData || {}) };
          delete nextExtra.boundDeerId;
          return { ...dev, lastActive: nowText, extraData: nextExtra };
        }
        return dev;
      });
      if (exists) return updated;

      const newTagDevice: DeviceInfo = {
        id: `TAG-DEV-${Date.now()}`,
        code: cleanTag,
        name: `定位耳标(${cleanTag.slice(-4)})`,
        category: '耳标设备',
        baseName: '南平庭春鹿业',
        houseName: deer.houseName,
        type: '皮下测温RFID耳标 (±0.1℃)',
        model: 'E501-R1',
        status: 'online',
        battery: 100,
        signalStrength: -55,
        firmwareVersion: 'v1.2-BLE',
        lastActive: nowText,
        extraData: { boundDeerId: deer.id },
      };
      return [newTagDevice, ...updated];
    });
  };

  // 2.7 回收鹿只耳标（将鹿只置为未绑定，并释放耳标为待领用状态）
  const handleRecycleEarTag = (deerId: string) => {
    const deer = deers.find((d) => d.id === deerId);
    if (!deer) return;
    const oldTag = deer.earTagId;
    const nowText = new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');

    setDeers((prev) =>
      prev.map((d) => (d.id === deerId ? { ...d, earTagId: '未绑定', rfidUid: '' } : d))
    );
    setSelectedDeer((prev) =>
      prev && prev.id === deerId ? { ...prev, earTagId: '未绑定', rfidUid: '' } : prev
    );

    if (oldTag && oldTag !== '未绑定') {
      setDevices((prev) => {
        const exists = prev.some((dev) => dev.category === '耳标设备' && dev.code === oldTag);
        if (exists) {
          return prev.map((dev) => {
            if (dev.category === '耳标设备' && dev.code === oldTag) {
              const nextExtra = { ...(dev.extraData || {}) };
              delete nextExtra.boundDeerId;
              return {
                ...dev,
                status: 'offline' as const,
                lastActive: nowText,
                extraData: nextExtra,
              };
            }
            return dev;
          });
        }
        const recycledDevice: DeviceInfo = {
          id: `TAG-DEV-${Date.now()}`,
          code: oldTag,
          name: `定位耳标(${oldTag.slice(-4)})`,
          category: '耳标设备',
          baseName: '南平庭春鹿业',
          houseName: '耳标耗材库房',
          type: '皮下测温RFID耳标 (±0.1℃)',
          model: 'E501-R1',
          status: 'offline',
          battery: 95,
          signalStrength: -58,
          firmwareVersion: 'v1.2-BLE',
          lastActive: nowText,
        };
        return [recycledDevice, ...prev];
      });
    }
  };

  // 3. 转舍/调群（系统端或 PDA 端均统一生成转舍记录与修改回执记录）
  const handleAddTransfer = (
    transfer: Omit<TransferRecord, 'id'>,
    deerId?: string,
    source: 'system' | 'pda' = 'system'
  ) => {
    const newRecord: TransferRecord = {
      ...transfer,
      id: `TR-${Date.now().toString().slice(-6)}`,
    };

    setTransfers((prev) => [newRecord, ...prev]);

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateCompact = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const seqStr = String(pdaModifications.length + 1).padStart(3, '0');
    const modifyCode = `MOD-${dateCompact}-${seqStr}`;
    const timestamp = transfer.transferTime || formatDateTimeSeconds(now);

    const matchedDeer = deers.find((d) =>
      deerId ? d.id === deerId : d.earTagId === transfer.tagId
    );
    const resolvedDeerId = deerId || matchedDeer?.id;
    const targetHouse = houses.find((h) => h.name === transfer.toHouse);

    setDeers((prev) =>
      prev.map((d) => {
        const isTarget = resolvedDeerId ? d.id === resolvedDeerId : d.earTagId === transfer.tagId;
        if (isTarget) {
          return {
            ...d,
            houseId: targetHouse ? targetHouse.id : d.houseId,
            houseName: transfer.toHouse,
            lastModifyCode: modifyCode,
          };
        }
        return d;
      })
    );

    setSelectedDeer((prev) => {
      if (!prev) return prev;
      const isTarget = resolvedDeerId
        ? prev.id === resolvedDeerId
        : prev.earTagId === transfer.tagId;
      if (!isTarget) return prev;
      return {
        ...prev,
        houseId: targetHouse ? targetHouse.id : prev.houseId,
        houseName: transfer.toHouse,
        lastModifyCode: modifyCode,
      };
    });

    setHouses((prev) =>
      prev.map((h) => {
        if (h.name === transfer.fromHouse)
          return { ...h, currentCount: Math.max(0, h.currentCount - 1) };
        if (h.name === transfer.toHouse) return { ...h, currentCount: h.currentCount + 1 };
        return h;
      })
    );

    const boundTagCode =
      transfer.tagId && transfer.tagId !== '未绑定'
        ? transfer.tagId
        : matchedDeer?.earTagId && matchedDeer.earTagId !== '未绑定'
        ? matchedDeer.earTagId
        : '';
    if (resolvedDeerId || boundTagCode) {
      setDevices((prev) =>
        prev.map((dev) => {
          if (dev.category !== '耳标设备') return dev;
          const matchByDeer = Boolean(resolvedDeerId && dev.extraData?.boundDeerId === resolvedDeerId);
          const matchByTag = Boolean(boundTagCode && dev.code === boundTagCode);
          if (!matchByDeer && !matchByTag) return dev;
          return {
            ...dev,
            houseId: targetHouse ? targetHouse.id : dev.houseId,
            houseName: transfer.toHouse,
          };
        })
      );
    }

    const changes = [
      {
        field: '移舍',
        before: transfer.fromHouse,
        after: `${transfer.toHouse}（${transfer.transferType}）`,
      },
    ];

    const receipt: PdaModificationRecord = {
      id: `${source === 'pda' ? 'PMOD' : 'SYSMOD'}-${Date.now()}`,
      modifyCode,
      source,
      deerId: resolvedDeerId,
      earTagId: transfer.tagId,
      deerName: transfer.deerName,
      operator: source === 'pda' ? `${transfer.operator} (PDA-UHF-900)` : transfer.operator,
      pdaCode: source === 'pda' ? 'PDA-UHF-900' : '系统后台',
      changes,
      timestamp,
      syncStatus: '已同步云端',
    };

    setPdaModifications((prev) => [receipt, ...prev]);

    if (source === 'pda') {
      setSensorData((prev) => ({
        ...prev,
        pda: [
          {
            id: `PDA-LOG-${Date.now()}`,
            seq: prev.pda.length + 1,
            baseName: '南平庭春鹿业',
            houseName: transfer.toHouse,
            deviceCode: 'PDA-UHF-900',
            deviceName: 'PDA手持终端',
            deviceType: 'PDA设备',
            pdaModifyCode: modifyCode,
            pdaChangedData: `扫描耳标[${transfer.tagId}] 移舍: ${transfer.fromHouse}→${transfer.toHouse}（${transfer.transferType}）`,
            pdaOperator: `${transfer.operator} (PDA-UHF-900)`,
            timestamp,
          },
          ...prev.pda,
        ],
      }));
    }
  };

  // 3b. PDA 现场转舍
  const handleTransferFromPda = (transfer: Omit<TransferRecord, 'id'>, deerId?: string) => {
    handleAddTransfer(transfer, deerId, 'pda');
  };

  // 3c. 批量/单只转舍（按鹿只 ID 原子更新转舍台账、在栏鹿只、圈舍计数与修改回执）
  const handleBatchAddTransfers = (
    items: Array<{ transfer: Omit<TransferRecord, 'id'>; deerId?: string }>,
    source: 'system' | 'pda' = 'system'
  ) => {
    if (items.length === 0) return;
    const now = new Date();
    const baseTs = Date.now();
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateCompact = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;

    const newTransferRecords: TransferRecord[] = [];
    const newReceipts: PdaModificationRecord[] = [];
    const deerUpdateMap = new Map<
      string,
      { houseId?: string; houseName: string; modifyCode: string }
    >();
    const houseDeltaMap = new Map<string, number>();

    items.forEach(({ transfer, deerId }, idx) => {
      const trId =
        items.length === 1
          ? `TR-${String(baseTs).slice(-6)}`
          : `TR-${String(baseTs).slice(-5)}${String(idx + 1).padStart(2, '0')}`;
      const seqStr = String(pdaModifications.length + idx + 1).padStart(3, '0');
      const modifyCode = `MOD-${dateCompact}-${seqStr}`;
      const timestamp = transfer.transferTime || formatDateTimeSeconds(now);

      const matchedDeer = deers.find((d) =>
        deerId ? d.id === deerId : d.earTagId === transfer.tagId
      );
      const resolvedDeerId = deerId || matchedDeer?.id;
      const targetHouse = houses.find((h) => h.name === transfer.toHouse);

      newTransferRecords.push({
        ...transfer,
        id: trId,
      });

      if (resolvedDeerId) {
        deerUpdateMap.set(resolvedDeerId, {
          houseId: targetHouse?.id,
          houseName: transfer.toHouse,
          modifyCode,
        });
      }

      if (transfer.fromHouse !== transfer.toHouse) {
        houseDeltaMap.set(transfer.fromHouse, (houseDeltaMap.get(transfer.fromHouse) || 0) - 1);
        houseDeltaMap.set(transfer.toHouse, (houseDeltaMap.get(transfer.toHouse) || 0) + 1);
      }

      newReceipts.push({
        id: `${source === 'pda' ? 'PMOD' : 'SYSMOD'}-${baseTs}-${idx}`,
        modifyCode,
        source,
        deerId: resolvedDeerId,
        earTagId: transfer.tagId,
        deerName: transfer.deerName,
        operator: source === 'pda' ? `${transfer.operator} (PDA-UHF-900)` : transfer.operator,
        pdaCode: source === 'pda' ? 'PDA-UHF-900' : '系统后台',
        changes: [
          {
            field: '移舍',
            before: transfer.fromHouse,
            after: `${transfer.toHouse}（${transfer.transferType}）`,
          },
        ],
        timestamp,
        syncStatus: '已同步云端',
      });
    });

    setTransfers((prev) => [...newTransferRecords, ...prev]);

    setDeers((prev) =>
      prev.map((d) => {
        const upd = deerUpdateMap.get(d.id);
        if (!upd) return d;
        return {
          ...d,
          houseId: upd.houseId ?? d.houseId,
          houseName: upd.houseName,
          lastModifyCode: upd.modifyCode,
        };
      })
    );

    setSelectedDeer((prev) => {
      if (!prev) return prev;
      const upd = deerUpdateMap.get(prev.id);
      if (!upd) return prev;
      return {
        ...prev,
        houseId: upd.houseId ?? prev.houseId,
        houseName: upd.houseName,
        lastModifyCode: upd.modifyCode,
      };
    });

    const tagUpdateMap = new Map<string, { houseId?: string; houseName: string }>();
    items.forEach(({ transfer, deerId }) => {
      const matchedDeer = deers.find((d) =>
        deerId ? d.id === deerId : d.earTagId === transfer.tagId
      );
      const targetHouse = houses.find((h) => h.name === transfer.toHouse);
      const boundTagCode =
        transfer.tagId && transfer.tagId !== '未绑定'
          ? transfer.tagId
          : matchedDeer?.earTagId && matchedDeer.earTagId !== '未绑定'
          ? matchedDeer.earTagId
          : '';
      if (boundTagCode) {
        tagUpdateMap.set(boundTagCode, {
          houseId: targetHouse?.id,
          houseName: transfer.toHouse,
        });
      }
    });

    if (deerUpdateMap.size > 0 || tagUpdateMap.size > 0) {
      setDevices((prev) =>
        prev.map((dev) => {
          if (dev.category !== '耳标设备') return dev;
          const boundDeerId =
            typeof dev.extraData?.boundDeerId === 'string' ? dev.extraData.boundDeerId : '';
          const upd =
            (boundDeerId ? deerUpdateMap.get(boundDeerId) : undefined) ||
            tagUpdateMap.get(dev.code);
          if (!upd) return dev;
          return {
            ...dev,
            houseId: upd.houseId ?? dev.houseId,
            houseName: upd.houseName,
          };
        })
      );
    }

    setHouses((prev) =>
      prev.map((h) => {
        const delta = houseDeltaMap.get(h.name);
        if (!delta) return h;
        return { ...h, currentCount: Math.max(0, h.currentCount + delta) };
      })
    );

    setPdaModifications((prev) => [...newReceipts, ...prev]);
  };

  // 4. 通道识别器模拟过鹿读卡（支持新鹿过门与同耳标重复刷卡，直观演示去重）
  const handleSimulatePassageRead = (period: 'morning' | 'evening', duplicate = false) => {
    const today = new Date().toISOString().split('T')[0];
    const baseTime = period === 'morning' ? passageConfig.morningStart : passageConfig.eveningStart;
    const [hh, mm] = baseTime.split(':').map((n) => Number(n) || 0);
    const offsetMin = Math.min(55, mm + Math.floor(Math.random() * 25) + 2);
    const offsetSec = Math.floor(Math.random() * 59);
    const readTime = `${String(hh).padStart(2, '0')}:${String(offsetMin).padStart(2, '0')}:${String(
      offsetSec
    ).padStart(2, '0')}`;

    const activeBoundDeers = deers.filter(
      (d) => d.archiveStatus !== '已售出' && d.earTagId && d.earTagId !== '未绑定'
    );
    if (activeBoundDeers.length === 0) return;

    let targetDeer: DeerRecord;
    if (duplicate) {
      // 复用已有记录的耳标，演示重复读卡会被系统自动去重
      targetDeer = activeBoundDeers[0];
    } else {
      // 挑选尚未在当前时段读卡记录中出现过的耳标
      const existingTags = new Set(passageLogs.map((l) => l.earTagId));
      const candidate =
        activeBoundDeers.find((d) => !existingTags.has(d.earTagId)) ||
        activeBoundDeers[Math.floor(Math.random() * activeBoundDeers.length)];
      targetDeer = candidate;
    }

    const newLog: PassageReadRecord = {
      id: `PL-SIM-${Date.now()}`,
      earTagId: targetDeer.earTagId,
      deerName: targetDeer.name,
      readTime,
      date: today,
      readerCode: 'RFID-PASS-4CH',
      antennaPort: Math.floor(Math.random() * 4) + 1,
      rssi: -44 - Math.floor(Math.random() * 12),
    };

    setPassageLogs((prev) => [newLog, ...prev]);
  };

  // 4.5 白天出栏放牧 / 傍晚回栏场景一键切换（同步鹿群 3D 坐标、步数、通道流水与基站感知）
  const handleToggleGrazingScenario = () => {
    const next = !isDaytimeGrazing;
    setIsDaytimeGrazing(next);
    setDeers((prev) => {
      const updated = applyDaytimeGrazingToDeers(prev, next);
      setSelectedDeer((cur) => (cur ? updated.find((d) => d.id === cur.id) || cur : null));
      return updated;
    });
    setPassageLogs(next ? MOCK_DAYTIME_PASSAGE_LOGS : MOCK_PASSAGE_LOGS);
    setBaseStations(next ? MOCK_DAYTIME_BASE_STATION_ZONES : MOCK_BASE_STATION_ZONES);
  };

  // 5. 定位基站每小时整点感知刷新（模拟鹿群在各鹿舍与后山外围的整点数量微调并同步大屏色块）
  const handleRefreshHourlyStations = () => {
    setBaseStations((prev) => {
      const currentHour = Number((prev[0]?.lastSyncHour || '10:00').split(':')[0]) || 10;
      const nextHour = `${String((currentHour + 1) % 24).padStart(2, '0')}:00`;

      return prev.map((bs) => {
        const delta = Math.floor(Math.random() * 3) - 1; // -1, 0, +1
        const nextCount =
          bs.zoneType === 'house'
            ? Math.max(12, Math.min(bs.capacity || 65, bs.perceivedCount + delta))
            : Math.max(0, Math.min(9, bs.perceivedCount + delta));

        let nextColor: BaseStationZone['statusColor'] = bs.statusColor;
        if (bs.zoneType === 'house') {
          const ratio = nextCount / (bs.capacity || 60);
          nextColor =
            bs.houseId === 'H202604'
              ? 'rose'
              : ratio >= 0.9
              ? 'amber'
              : ratio >= 0.75
              ? 'emerald'
              : 'cyan';
        } else {
          nextColor = nextCount >= 4 ? 'amber' : nextCount > 0 ? 'emerald' : 'cyan';
        }

        return {
          ...bs,
          perceivedCount: nextCount,
          statusColor: nextColor,
          lastSyncHour: nextHour,
        };
      });
    });
  };

  // 6. PDA 扫描修改鹿只档案并回传唯一后台修改编号
  const handleUpdateDeerFromPda = (
    deerId: string,
    updates: Partial<DeerRecord>,
    operator: string
  ): PdaModificationRecord | null => {
    const existing = deers.find((d) => d.id === deerId);
    if (!existing) return null;

    const changes: Array<{ field: string; before: string; after: string }> = [];
    let nextDeerCode = existing.deerCode;
    if (updates.deerCode !== undefined) {
      const candidate = normalizeDeerCode(updates.deerCode);
      const conflict =
        candidate &&
        deers.some((d) => d.id !== deerId && normalizeDeerCode(d.deerCode) === candidate);
      if (candidate && !conflict && candidate !== normalizeDeerCode(existing.deerCode)) {
        nextDeerCode = candidate;
        changes.push({
          field: '鹿只识别编码',
          before: existing.deerCode || '未分配',
          after: candidate,
        });
      }
    }
    if (updates.name !== undefined && updates.name !== existing.name) {
      changes.push({ field: '鹿只名称', before: existing.name, after: updates.name });
    }
    if (updates.earTagId !== undefined && updates.earTagId !== existing.earTagId) {
      changes.push({ field: '耳标编码', before: existing.earTagId, after: updates.earTagId });
    }
    if (updates.breed !== undefined && updates.breed !== existing.breed) {
      changes.push({ field: '品种类型', before: existing.breed, after: updates.breed });
    }
    if (updates.gender !== undefined && (updates.gender || '') !== (existing.gender || '')) {
      changes.push({
        field: '性别',
        before: existing.gender || '未填写',
        after: updates.gender || '未填写',
      });
    }
    if ('temperature' in updates && updates.temperature !== existing.temperature) {
      changes.push({
        field: '当前体征(℃)',
        before: existing.temperature !== undefined ? `${existing.temperature}℃` : '未填写',
        after: updates.temperature !== undefined ? `${updates.temperature}℃` : '未填写',
      });
    }
    if ('weightKg' in updates && updates.weightKg !== existing.weightKg) {
      changes.push({
        field: '体重(kg)',
        before: existing.weightKg !== undefined ? `${existing.weightKg}kg` : '未填写',
        after: updates.weightKg !== undefined ? `${updates.weightKg}kg` : '未填写',
      });
    }
    if ('birthMonth' in updates && (updates.birthMonth || '') !== (existing.birthMonth || '')) {
      changes.push({
        field: '出生年月',
        before: existing.birthMonth || '未填写',
        after: updates.birthMonth || '未填写',
      });
    }
    if ('ageMonths' in updates && updates.ageMonths !== existing.ageMonths) {
      changes.push({
        field: '月龄',
        before: existing.ageMonths !== undefined ? `${existing.ageMonths}个月` : '未填写',
        after: updates.ageMonths !== undefined ? `${updates.ageMonths}个月` : '未填写',
      });
    }
    if (updates.houseId !== undefined && updates.houseId !== existing.houseId) {
      changes.push({
        field: '养殖所在圈舍区域',
        before: existing.houseName,
        after: updates.houseName || updates.houseId,
      });
    }
    if (updates.creator !== undefined && updates.creator !== (existing.creator || '')) {
      changes.push({
        field: '建档人',
        before: existing.creator || '无',
        after: updates.creator || '无',
      });
    }
    if (updates.healthNote !== undefined && updates.healthNote !== (existing.healthNote || '')) {
      changes.push({
        field: '健康与巡检备注',
        before: existing.healthNote || '无',
        after: updates.healthNote || '无',
      });
    }

    const prevArchiveStatus: DeerRecord['archiveStatus'] = existing.archiveStatus || '在栏';
    const nextArchiveStatus: DeerRecord['archiveStatus'] =
      updates.archiveStatus || prevArchiveStatus;
    const transitionedToSold = prevArchiveStatus !== '已售出' && nextArchiveStatus === '已售出';
    const transitionedToActive = prevArchiveStatus === '已售出' && nextArchiveStatus === '在栏';
    const oldBoundTag =
      existing.earTagId && existing.earTagId !== '未绑定' ? existing.earTagId : '';

    if (nextArchiveStatus !== prevArchiveStatus) {
      changes.push({
        field: '状态',
        before: prevArchiveStatus,
        after: nextArchiveStatus,
      });
    }
    if (transitionedToSold && oldBoundTag) {
      changes.push({
        field: '耳标编码',
        before: oldBoundTag,
        after: '未绑定（售出自动解绑回库）',
      });
    }

    if (changes.length === 0) return null;

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateCompact = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const seqStr = String(pdaModifications.length + 1).padStart(3, '0');
    const modifyCode = `MOD-${dateCompact}-${seqStr}`;
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
      now.getHours()
    )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    const record: PdaModificationRecord = {
      id: `PMOD-${Date.now()}`,
      modifyCode,
      source: 'pda',
      deerId: existing.id,
      earTagId: oldBoundTag || existing.earTagId,
      deerName: updates.name || existing.name,
      operator,
      pdaCode: 'PDA-UHF-900',
      changes,
      timestamp,
      syncStatus: '已同步云端',
    };

    // 同步更新后台鹿只档案（PDA 端允许修改圈舍并同步更新圈舍计数；售出自动解绑耳标回库）
    const targetHouse = updates.houseId
      ? houses.find((h) => h.id === updates.houseId)
      : undefined;
    const nextDeer: DeerRecord = {
      ...existing,
      ...updates,
      deerCode: nextDeerCode,
      houseName: targetHouse ? targetHouse.name : (updates.houseName ?? existing.houseName),
      archiveStatus: nextArchiveStatus,
      ...(transitionedToSold
        ? {
            earTagId: '未绑定',
            rfidUid: '',
            soldDate: timestamp,
          }
        : {}),
      ...(transitionedToActive
        ? {
            soldDate: undefined,
          }
        : {}),
      lastModifyCode: modifyCode,
    };

    setDeers((prev) => prev.map((d) => (d.id === deerId ? nextDeer : d)));
    setSelectedDeer((prev) => (prev && prev.id === deerId ? nextDeer : prev));

    if (transitionedToSold && oldBoundTag) {
      const nowText = now.toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
      setDevices((prev) =>
        prev.map((dev) => {
          if (dev.category === '耳标设备' && dev.code === oldBoundTag) {
            const nextExtra = { ...(dev.extraData || {}) };
            delete nextExtra.boundDeerId;
            return {
              ...dev,
              houseName: '',
              status: 'offline' as const,
              lastActive: nowText,
              extraData: nextExtra,
            };
          }
          return dev;
        })
      );
    }

    const houseChanged = Boolean(updates.houseId && updates.houseId !== existing.houseId);
    if (houseChanged || transitionedToSold || transitionedToActive) {
      const nextHouseId = updates.houseId || existing.houseId;
      setHouses((prev) =>
        prev.map((h) => {
          let delta = 0;
          if (prevArchiveStatus !== '已售出' && h.id === existing.houseId) {
            if (transitionedToSold || houseChanged) delta -= 1;
          }
          if (nextArchiveStatus !== '已售出' && h.id === nextHouseId) {
            if (transitionedToActive || houseChanged) delta += 1;
          }
          return delta !== 0
            ? { ...h, currentCount: Math.max(0, h.currentCount + delta) }
            : h;
        })
      );
    }

    if (houseChanged && updates.houseId) {
      const nextHouseName = targetHouse ? targetHouse.name : (updates.houseName ?? updates.houseId);
      if (!transitionedToSold && (oldBoundTag || existing.id)) {
        setDevices((prev) =>
          prev.map((dev) => {
            if (dev.category !== '耳标设备') return dev;
            const matchByDeer = dev.extraData?.boundDeerId === existing.id;
            const matchByTag = Boolean(oldBoundTag && dev.code === oldBoundTag);
            if (!matchByDeer && !matchByTag) return dev;
            return {
              ...dev,
              houseId: targetHouse ? targetHouse.id : updates.houseId,
              houseName: nextHouseName,
            };
          })
        );
      }
      setTransfers((prev) => [
        {
          id: `TR-PDA-${Date.now()}`,
          tagId: oldBoundTag || existing.earTagId,
          deerName: updates.name || existing.name,
          fromHouse: existing.houseName,
          toHouse: nextHouseName,
          transferType: '常规调群',
          operator,
          transferTime: timestamp,
          reason: `PDA 现场扫码转舍（${modifyCode}）`,
          status: '已生效',
        },
        ...prev,
      ]);
    }

    // 写入 PDA 修改回执列表及物联数据台账
    setPdaModifications((prev) => [record, ...prev]);
    setSensorData((prev) => ({
      ...prev,
      pda: [
        {
          id: `PDA-LOG-${Date.now()}`,
          seq: prev.pda.length + 1,
          baseName: '南平庭春鹿业',
          houseName: updates.houseName || existing.houseName,
          deviceCode: 'PDA-UHF-900',
          deviceName: 'PDA手持终端',
          deviceType: 'PDA设备',
          pdaModifyCode: modifyCode,
          pdaChangedData: `扫描耳标[${existing.earTagId}] ${changes
            .map((c) => `${c.field}: ${c.before}→${c.after}`)
            .join('；')}`,
          pdaOperator: operator,
          timestamp,
        },
        ...prev.pda,
      ],
    }));

    return record;
  };

  const matchesRuleThreshold = (value: number, operator: AlarmRule['operator'], threshold: number) =>
    operator === '<'
      ? value < threshold
      : operator === '<='
      ? value <= threshold
      : operator === '>'
      ? value > threshold
      : operator === '>='
      ? value >= threshold
      : value === threshold;

  // 依据告警策略阈值及联动设备实时扫描鹿群/环境监测数据并补生成待处理告警日志（多条件并行按「且」判定，按设备编号去重）
  const evaluateRuleAgainstLiveData = (rule: AlarmRule) => {
    if (!rule.enabled) return;

    const ruleConditions = getRuleConditions(rule);
    if (ruleConditions.length === 0) return;

    const conditionSummaryText = formatRuleConditionsText(rule);
    const nowStr = formatDateTimeSeconds(new Date());
    const level: AlarmItem['level'] =
      rule.alarmLevel === '高' ? 'CRITICAL' : rule.alarmLevel === '中' ? 'WARNING' : 'INFO';
    const channels: AlarmItem['channel'] = rule.notifyMethods.includes('sms')
      ? ['APP', 'SMS']
      : ['APP'];
    const linkedSet =
      rule.linkedDeviceIds && rule.linkedDeviceIds.length > 0
        ? new Set(rule.linkedDeviceIds)
        : null;

    const GAS_FIELDS = [
      '氨气浓度 (NH₃)',
      '硫化氢浓度 (H₂S)',
      '二氧化碳浓度 (CO₂)',
      '氮气浓度 (N₂)',
      '甲烷浓度 (CH₄)',
      'PM2.5浓度 (PM2.5)',
    ];

    const isStepRule =
      rule.strategyType === '鹿只运动步数异常告警' &&
      ruleConditions.every((c) => c.conditionField === '每日运动步数');
    const isTempRule =
      rule.strategyType === '鹿只体温异常' &&
      ruleConditions.every(
        (c) =>
          c.conditionField === '皮下体温' ||
          c.conditionField === '皮下体温 (高热)' ||
          c.conditionField === '皮下体温 (过低)'
      );
    const isGasRule =
      rule.strategyType === '鹿舍气体检测异常' &&
      ruleConditions.every((c) => GAS_FIELDS.includes(c.conditionField));

    if (!isStepRule && !isTempRule && !isGasRule) return;

    setAlarms((prev) => {
      const existingPendingKeys = new Set(
        prev
          .filter((a) => a.sourceType === rule.strategyType && a.status === 'pending')
          .map((a) => a.deviceCode || a.deerTagId)
          .filter(Boolean)
      );

      const triggered: AlarmItem[] = [];

      if (isStepRule || isTempRule) {
        for (const deer of deers) {
          if (deer.archiveStatus === '已售出') continue;
          if (linkedSet && !linkedSet.has(deer.earTagId)) continue;
          if (!isStepRule && deer.temperature === undefined) continue;
          const val = isStepRule ? deer.dailySteps ?? 0 : deer.temperature!;
          // 多个条件并行时逻辑关系为「且」：必须全部满足才触发
          const allMatched = ruleConditions.every((cond) =>
            matchesRuleThreshold(val, cond.operator, cond.threshold)
          );
          if (!allMatched) continue;
          if (existingPendingKeys.has(deer.earTagId)) continue;
          existingPendingKeys.add(deer.earTagId);
          triggered.push({
            id: `ALM-${isStepRule ? 'STEP' : 'TEMP'}-${Date.now()}-${deer.id}`,
            title: isStepRule
              ? `鹿只每日运动步数异常 (${val.toLocaleString()}步)`
              : `鹿只皮下体温异常 (${val.toFixed(1)}℃)`,
            level,
            sourceType: rule.strategyType,
            strategyId: rule.id,
            strategyVersion: rule.version,
            strategyName: rule.name,
            houseName: deer.houseName,
            areaName: `${deer.houseName.slice(0, 3)} ${deer.penNo}`,
            targetObject: deer.name,
            deviceCode: deer.earTagId,
            deerTagId: deer.earTagId,
            description: `触发策略[${rule.id} ${rule.version}]：联动耳标[${deer.earTagId}]关联鹿只[${deer.name}]当前${ruleConditions[0].conditionField}为 ${val}${ruleConditions[0].unit}（满足判定条件：${conditionSummaryText}），已自动生成异常告警。`,
            occurredTime: nowStr,
            status: 'pending',
            channel: channels,
            pushedTo: [currentUser.name],
            disposalLogs: [
              {
                id: `DL-${Date.now()}-${deer.id}`,
                time: nowStr,
                operator: '系统自动推送',
                actionType: '推送通知',
                content: `通过 ${channels.join('、')} 推送给 ${currentUser.name}`,
              },
            ],
          });
        }
      }

      if (isGasRule) {
        const readGasValue = (
          row: (typeof sensorData.env)[number],
          field: string
        ): number | undefined =>
          field === '氨气浓度 (NH₃)'
            ? row.nh3
            : field === '硫化氢浓度 (H₂S)'
            ? row.h2s
            : field === '二氧化碳浓度 (CO₂)'
            ? row.co2
            : field === '甲烷浓度 (CH₄)'
            ? row.ch4 ?? houses.find((h) => h.name === row.houseName)?.ch4
            : field === 'PM2.5浓度 (PM2.5)'
            ? row.pm25 ?? houses.find((h) => h.name === row.houseName)?.pm25
            : row.n2;

        for (const row of sensorData.env) {
          if (linkedSet && !linkedSet.has(row.deviceCode)) continue;
          // 多个气体判定条件并行时逻辑关系为「且」：全部指标条件均需满足
          const measuredPairs: Array<{ field: string; val: number; unit: string }> = [];
          let allMatched = true;
          for (const cond of ruleConditions) {
            const val = readGasValue(row, cond.conditionField);
            if (val === undefined || !matchesRuleThreshold(val, cond.operator, cond.threshold)) {
              allMatched = false;
              break;
            }
            measuredPairs.push({ field: cond.conditionField, val, unit: cond.unit });
          }
          if (!allMatched || measuredPairs.length === 0) continue;
          if (existingPendingKeys.has(row.deviceCode)) continue;
          existingPendingKeys.add(row.deviceCode);
          const measuredSummary = Array.from(
            new Map(measuredPairs.map((p) => [p.field, `${p.field} ${p.val}${p.unit}`])).values()
          ).join('、');
          const primaryMeasured = measuredPairs[0];
          triggered.push({
            id: `ALM-GAS-${Date.now()}-${row.deviceCode}`,
            title:
              ruleConditions.length > 1
                ? `${row.houseName}多气体复合异常 (${measuredSummary})`
                : `${row.houseName}${primaryMeasured.field}异常 (${primaryMeasured.val}${primaryMeasured.unit})`,
            level,
            sourceType: '鹿舍气体检测异常',
            strategyId: rule.id,
            strategyVersion: rule.version,
            strategyName: rule.name,
            houseName: row.houseName,
            areaName: row.houseName,
            targetObject: row.deviceName,
            deviceCode: row.deviceCode,
            description: `触发策略[${rule.id} ${rule.version}]：联动环境监测设备[${row.deviceCode}]检测到 ${measuredSummary}（同时满足判定条件：${conditionSummaryText}），已自动生成异常告警。`,
            occurredTime: nowStr,
            status: 'pending',
            channel: channels,
            pushedTo: [currentUser.name],
            disposalLogs: [
              {
                id: `DL-GAS-${Date.now()}-${row.deviceCode}`,
                time: nowStr,
                operator: '系统自动推送',
                actionType: '推送通知',
                content: `通过 ${channels.join('、')} 推送给 ${currentUser.name}`,
              },
            ],
          });
        }
      }

      return triggered.length > 0 ? [...triggered, ...prev] : prev;
    });
  };

  // 新增或更新告警策略
  const handleSaveRule = (rule: AlarmRule, isNew: boolean) => {
    setRules((prev) =>
      isNew ? [rule, ...prev] : prev.map((r) => (r.id === rule.id ? rule : r))
    );
    evaluateRuleAgainstLiveData(rule);
  };

  // 更新告警策略
  const handleUpdateRule = (updatedRule: AlarmRule) => {
    setRules((prev) => prev.map((r) => (r.id === updatedRule.id ? updatedRule : r)));
    evaluateRuleAgainstLiveData(updatedRule);
  };

  // 删除告警策略
  const handleDeleteRule = (ruleId: string) => {
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
  };

  // 新增告警
  const handleAddAlarm = (newAlarm: Omit<AlarmItem, 'id'>) => {
    const id = `ALM-${Date.now().toString().slice(-5)}`;
    const pushedTo = newAlarm.pushedTo && newAlarm.pushedTo.length > 0
      ? newAlarm.pushedTo
      : [currentUser.name];
    const disposalLogs = newAlarm.disposalLogs || [
      {
        id: `DL-${Date.now()}`,
        time: newAlarm.occurredTime,
        operator: '系统自动推送',
        actionType: '推送通知' as const,
        content: `通过 ${(newAlarm.channel || ['APP']).join('、')} 推送给 ${pushedTo.join('、')}`,
      },
    ];
    setAlarms((prev) => [{ ...newAlarm, id, pushedTo, disposalLogs }, ...prev]);
  };

  // 追加处置过程记录（保持原有状态：未处理/已处理）
  const handleAppendAlarmDisposalLog = (alarmId: string, operator: string, content: string) => {
    const nowStr = formatDateTimeSeconds(new Date());
    setAlarms((prev) =>
      prev.map((a) => {
        if (a.id !== alarmId) return a;
        const nextLog = {
          id: `DL-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          time: nowStr,
          operator,
          actionType: '过程记录' as const,
          content,
        };
        return {
          ...a,
          disposalLogs: [...(a.disposalLogs || []), nextLog],
        };
      })
    );
  };

  // 处理告警闭环
  const handleResolveAlarm = (
    alarmId: string,
    handler?: string,
    action?: string,
    result?: string
  ) => {
    const nowStr = formatDateTimeSeconds(new Date());
    const finalHandler = handler || currentUser.name;
    const finalAction = action || '已到场核验处理完毕';
    const finalResult = result || '指标已平稳恢复正常，解除警报';
    setAlarms((prev) =>
      prev.map((a) => {
        if (a.id === alarmId) {
          const closeLog = {
            id: `DL-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            time: nowStr,
            operator: finalHandler,
            actionType: '处理闭环' as const,
            content: `${finalAction}；结果：${finalResult}`,
          };
          return {
            ...a,
            status: 'resolved',
            handler: finalHandler,
            handleAction: finalAction,
            handleResult: finalResult,
            handleTime: nowStr,
            disposalLogs: [...(a.disposalLogs || []), closeLog],
          };
        }
        return a;
      })
    );
  };

  // 标记告警为误报
  const handleMarkFalsePositive = (alarmId: string, handler?: string, reason?: string) => {
    const nowStr = formatDateTimeSeconds(new Date());
    const finalHandler = handler || currentUser.name;
    const finalReason = reason || '经现场复核确认属于误报，已解除警报';
    setAlarms((prev) =>
      prev.map((a) => {
        if (a.id === alarmId) {
          const fpLog = {
            id: `DL-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            time: nowStr,
            operator: finalHandler,
            actionType: '标记误报' as const,
            content: finalReason,
          };
          return {
            ...a,
            status: 'false_positive',
            handler: finalHandler,
            falsePositiveReason: finalReason,
            handleTime: nowStr,
            disposalLogs: [...(a.disposalLogs || []), fpLog],
          };
        }
        return a;
      })
    );
  };

  // 设备、基站与摄像头统一增删改查处理器（同步大屏地图、四宫格配置与鹿舍设备关联）
  const syncHousesFromBaseStations = (nextStations: BaseStationZone[]) => {
    setHouses((prev) =>
      prev.map((h) => {
        const linkedIds = nextStations.filter((bs) => bs.houseId === h.id).map((bs) => bs.id);
        return {
          ...h,
          hostIds: linkedIds,
          hostId: linkedIds.length > 0 ? linkedIds.join(', ') : '未绑定',
        };
      })
    );
  };

  const syncHousesFromEnvDevices = (nextDevices: DeviceInfo[]) => {
    setHouses((prev) =>
      prev.map((h) => {
        const linkedEnv = nextDevices.filter(
          (d) => d.category === '环境设备' && d.houseId === h.id
        );
        return {
          ...h,
          tempSensorId: linkedEnv.length > 0 ? linkedEnv.map((d) => d.code).join(', ') : '未绑定',
        };
      })
    );
  };

  const syncHousesFromCameras = (nextCameras: CameraPoint[]) => {
    setHouses((prev) =>
      prev.map((h) => ({
        ...h,
        cameraIds: nextCameras.filter((c) => c.houseId === h.id).map((c) => c.id),
      }))
    );
  };

  const handleSaveBaseStation = (station: BaseStationZone, isNew: boolean) => {
    const nextStations = isNew
      ? [station, ...baseStations]
      : baseStations.map((bs) => (bs.id === station.id ? station : bs));
    setBaseStations(nextStations);
    syncHousesFromBaseStations(nextStations);
  };

  const handleSaveBreed = (breed: DeerBreedRecord, isNew: boolean) => {
    setBreeds((prev) =>
      isNew ? [breed, ...prev] : prev.map((b) => (b.id === breed.id ? breed : b))
    );
  };

  const handleDeleteBreed = (breedId: string) => {
    const target = breeds.find((b) => b.id === breedId);
    if (!target) return;
    if (deers.some((d) => d.breed.trim() === target.name.trim())) return;
    setBreeds((prev) => prev.filter((b) => b.id !== breedId));
  };

  const handleSaveFence = (fence: ElectronicFenceRecord, isNew: boolean) => {
    setFences((prev) =>
      isNew ? [fence, ...prev] : prev.map((item) => (item.id === fence.id ? fence : item))
    );
  };

  const handleToggleFenceStatus = (fenceId: string) => {
    setFences((prev) =>
      prev.map((item) => (item.id === fenceId ? { ...item, enabled: !item.enabled } : item))
    );
  };

  const handleDeleteBaseStation = (stationId: string) => {
    const nextStations = baseStations.filter((bs) => bs.id !== stationId);
    setBaseStations(nextStations);
    syncHousesFromBaseStations(nextStations);
  };

  const handleSaveDevice = (device: DeviceInfo, isNew: boolean) => {
    if (device.category === '环境设备' && device.houseId) {
      const conflict = devices.find(
        (d) =>
          d.category === '环境设备' &&
          d.id !== device.id &&
          (d.houseId === device.houseId ||
            (!d.houseId &&
              houses.find((h) => h.id === device.houseId)?.name === d.houseName))
      );
      if (conflict) return;
    }
    const nextDevices = isNew
      ? [device, ...devices]
      : devices.map((d) => (d.id === device.id ? device : d));
    setDevices(nextDevices);
    if (device.category === '环境设备') {
      syncHousesFromEnvDevices(nextDevices);
    }
  };

  const handleBatchSaveDevices = (
    newDevices: DeviceInfo[],
    mode: 'overwrite' | 'skip' = 'overwrite'
  ) => {
    if (!newDevices.length) return;

    const now = new Date();
    const nowText = now.toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
    const pad = (n: number) => String(n).padStart(2, '0');
    const dateCompact = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const baseTs = Date.now();

    // 1. 文件内去重：覆盖更新以最后一条为准，跳过忽略保留首次出现
    const effectiveByCode = new Map<string, DeviceInfo>();
    if (mode === 'overwrite') {
      for (const dev of newDevices) {
        const lower = dev.code.trim().toLowerCase();
        if (!lower) continue;
        effectiveByCode.set(lower, dev);
      }
    } else {
      for (const dev of newDevices) {
        const lower = dev.code.trim().toLowerCase();
        if (!lower || effectiveByCode.has(lower)) continue;
        effectiveByCode.set(lower, dev);
      }
    }

    const existingDeviceMap = new Map<string, DeviceInfo>();
    devices.forEach((d) => existingDeviceMap.set(d.code.trim().toLowerCase(), d));

    const deerById = new Map<string, DeerRecord>();
    deers.forEach((d) => deerById.set(d.id, d));

    // 2. 整理本次实际生效的绑定关系（严格仅允许绑定鹿只档案中已有且在栏的鹿只，绝不新增鹿只）
    const bindingByDeerId = new Map<string, { code: string; deer: DeerRecord }>();
    const bindingByTagLower = new Map<string, { code: string; deer: DeerRecord }>();

    effectiveByCode.forEach((dev, lower) => {
      if (mode === 'skip' && existingDeviceMap.has(lower)) return;
      const boundDeerId = dev.extraData?.boundDeerId;
      if (!boundDeerId) return;
      const deer = deerById.get(boundDeerId);
      if (!deer || deer.archiveStatus === '已售出') return;
      const cleanCode = dev.code.trim();
      bindingByDeerId.set(deer.id, { code: cleanCode, deer });
      bindingByTagLower.set(lower, { code: cleanCode, deer });
    });

    // 当某已有鹿只原本绑了其他耳标、本次导入改绑新耳标时，自动释放其旧耳标
    const releasedOldTagLowers = new Set<string>();
    bindingByDeerId.forEach(({ code, deer }) => {
      const oldTag = (deer.earTagId || '').trim();
      if (oldTag && oldTag !== '未绑定' && oldTag.toLowerCase() !== code.toLowerCase()) {
        if (!bindingByTagLower.has(oldTag.toLowerCase())) {
          releasedOldTagLowers.add(oldTag.toLowerCase());
        }
      }
    });

    // 3. 更新耳标设备库
    setDevices((prev) => {
      const existingCodes = new Set(prev.map((d) => d.code.trim().toLowerCase()));
      const updated = prev.map((existing) => {
        const lower = existing.code.trim().toLowerCase();
        const incoming = effectiveByCode.get(lower);
        const newBinding = bindingByTagLower.get(lower);

        if (releasedOldTagLowers.has(lower)) {
          return {
            ...existing,
            houseName: '',
            status: 'offline' as const,
            extraData: { ...(existing.extraData || {}), boundDeerId: undefined },
          };
        }

        if (!incoming || mode === 'skip') return existing;

        if (newBinding) {
          return {
            ...existing,
            name: incoming.name || existing.name,
            model: incoming.model || existing.model,
            firmwareVersion: incoming.firmwareVersion || existing.firmwareVersion,
            baseName: incoming.baseName || existing.baseName,
            houseName: newBinding.deer.houseName,
            status: 'online' as const,
            lastActive: nowText,
            extraData: {
              ...(existing.extraData || {}),
              ...(incoming.extraData || {}),
              boundDeerId: newBinding.deer.id,
            },
          };
        }

        return {
          ...existing,
          name: incoming.name || existing.name,
          model: incoming.model || existing.model,
          firmwareVersion: incoming.firmwareVersion || existing.firmwareVersion,
          baseName: incoming.baseName || existing.baseName,
        };
      });

      const uniqueNew: DeviceInfo[] = [];
      effectiveByCode.forEach((dev, lower) => {
        if (!existingCodes.has(lower)) {
          const newBinding = bindingByTagLower.get(lower);
          uniqueNew.push({
            ...dev,
            baseName: dev.baseName || '南平庭春鹿业',
            model: dev.model || 'E501-R1',
            firmwareVersion: dev.firmwareVersion || 'v1.2-BLE',
            houseName: newBinding ? newBinding.deer.houseName : '',
            status: newBinding ? 'online' : 'offline',
            lastActive: newBinding ? nowText : '',
            extraData: newBinding
              ? { ...(dev.extraData || {}), boundDeerId: newBinding.deer.id }
              : dev.extraData,
          });
        }
      });

      return uniqueNew.length > 0 ? [...uniqueNew, ...updated] : updated;
    });

    // 4. 同步更新已有鹿只的耳标绑定关系与后台修改回执（严格不新增任何鹿只）
    if (bindingByDeerId.size > 0) {
      const receipts: PdaModificationRecord[] = [];
      const modifyCodeByDeerId = new Map<string, string>();
      const rfidByDeerId = new Map<string, string>();
      let seqOffset = 0;

      bindingByDeerId.forEach(({ code, deer }) => {
        const oldTag = deer.earTagId || '未绑定';
        const rfid =
          deer.rfidUid ||
          `RFID-900M-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
        rfidByDeerId.set(deer.id, rfid);

        if (oldTag !== code) {
          seqOffset += 1;
          const seqStr = String(pdaModifications.length + seqOffset).padStart(3, '0');
          const modifyCode = `MOD-${dateCompact}-${seqStr}`;
          modifyCodeByDeerId.set(deer.id, modifyCode);
          receipts.push({
            id: `SYSMOD-${baseTs}-${seqOffset}`,
            modifyCode,
            source: 'system',
            deerId: deer.id,
            earTagId: code,
            deerName: deer.name,
            operator: currentUser.name,
            pdaCode: '系统后台',
            changes: [
              {
                field: '耳标编码',
                before: oldTag,
                after: code,
              },
            ],
            timestamp: formatDateTimeSeconds(now),
            syncStatus: '已同步云端',
          });
        }
      });

      setDeers((prev) =>
        prev.map((d) => {
          const nextBind = bindingByDeerId.get(d.id);
          if (nextBind) {
            return {
              ...d,
              earTagId: nextBind.code,
              rfidUid: rfidByDeerId.get(d.id) || d.rfidUid,
              lastModifyCode: modifyCodeByDeerId.get(d.id) || d.lastModifyCode,
            };
          }
          const currentTagLower = (d.earTagId || '').trim().toLowerCase();
          if (currentTagLower && bindingByTagLower.has(currentTagLower)) {
            return { ...d, earTagId: '未绑定', rfidUid: '' };
          }
          return d;
        })
      );

      setSelectedDeer((prev) => {
        if (!prev) return prev;
        const nextBind = bindingByDeerId.get(prev.id);
        if (nextBind) {
          return {
            ...prev,
            earTagId: nextBind.code,
            rfidUid: rfidByDeerId.get(prev.id) || prev.rfidUid,
            lastModifyCode: modifyCodeByDeerId.get(prev.id) || prev.lastModifyCode,
          };
        }
        const currentTagLower = (prev.earTagId || '').trim().toLowerCase();
        if (currentTagLower && bindingByTagLower.has(currentTagLower)) {
          return { ...prev, earTagId: '未绑定', rfidUid: '' };
        }
        return prev;
      });

      if (receipts.length > 0) {
        setPdaModifications((prev) => [...receipts, ...prev]);
      }
    }
  };

  const handleDeleteDevice = (deviceId: string) => {
    const target = devices.find((d) => d.id === deviceId);
    const nextDevices = devices.filter((d) => d.id !== deviceId);
    setDevices(nextDevices);
    if (target?.category === '环境设备') {
      syncHousesFromEnvDevices(nextDevices);
    }
  };

  const handleSaveCamera = (camera: CameraPoint, isNew: boolean) => {
    const prevCamera = isNew ? undefined : cameras.find((c) => c.id === camera.id);
    const nextCameras = isNew
      ? [camera, ...cameras]
      : cameras.map((c) => (c.id === camera.id ? camera : c));
    setCameras(nextCameras);
    syncHousesFromCameras(nextCameras);

    // 同步可视化设备台账（供「人员闯入管理」等告警策略联动 AI 摄像头选项实时读取）
    setDevices((prev) => {
      const matchIndex = prev.findIndex(
        (dev) =>
          dev.category === '可视化设备' &&
          (dev.id === camera.id || (prevCamera && dev.code === prevCamera.code))
      );
      const nextHouseName = camera.zone || camera.installLocation || '';
      const nextInstallLocation = camera.installLocation || camera.locationDesc || nextHouseName;

      if (matchIndex >= 0) {
        return prev.map((dev, idx) =>
          idx === matchIndex
            ? {
                ...dev,
                id: camera.id,
                code: camera.code,
                name: camera.name,
                houseId: camera.houseId,
                houseName: nextHouseName,
                installLocation: nextInstallLocation,
                mapX: camera.x,
                mapY: camera.y,
                modelX: camera.modelX,
                modelY: camera.modelY,
                modelZ: camera.modelZ,
                status: camera.status,
                ip: camera.ip,
                extraData: {
                  ...(dev.extraData || {}),
                  fps: camera.fps,
                  resolution: camera.resolution,
                  locationDesc: camera.locationDesc,
                  aiTag: camera.aiTag,
                },
              }
            : dev
        );
      }

      const existingCameraDevCount = prev.filter((d) => d.category === '可视化设备').length;
      const newCameraDevice: DeviceInfo = {
        id: camera.id,
        code: camera.code,
        name: camera.name,
        category: '可视化设备',
        baseName: '南平庭春鹿业',
        houseId: camera.houseId,
        houseName: nextHouseName,
        installLocation: nextInstallLocation,
        mapX: camera.x,
        mapY: camera.y,
        modelX: camera.modelX,
        modelY: camera.modelY,
        modelZ: camera.modelZ,
        slotNo: `CAM-SLOT-${String(existingCameraDevCount + 1).padStart(2, '0')}`,
        type: '2560x1440 4MP高清AI网络摄像机',
        model: 'IPC-2.7CMOS-H265',
        status: camera.status,
        signalStrength: -48,
        ip: camera.ip,
        firmwareVersion: 'v3.1.0-AI',
        lastActive: camera.status === 'offline' ? '离线' : '实时流中',
        extraData: {
          fps: camera.fps,
          resolution: camera.resolution,
          locationDesc: camera.locationDesc,
          aiTag: camera.aiTag,
        },
      };
      return [newCameraDevice, ...prev];
    });

    // 若编辑了摄像头编码或名称，同步刷新已关联该摄像头的「人员闯入管理」策略
    if (prevCamera && (prevCamera.code !== camera.code || prevCamera.name !== camera.name)) {
      setRules((prev) =>
        prev.map((rule) => {
          if (
            rule.strategyType !== '人员闯入管理' ||
            !rule.linkedDeviceIds?.includes(prevCamera.code)
          ) {
            return rule;
          }
          const nextIds = rule.linkedDeviceIds.map((code) =>
            code === prevCamera.code ? camera.code : code
          );
          const nextNames = nextIds.map((code, idx) => {
            if (code === camera.code) return `${camera.code} (${camera.name})`;
            return rule.linkedDeviceNames?.[idx] || code;
          });
          return {
            ...rule,
            linkedDeviceIds: nextIds,
            linkedDeviceNames: nextNames,
          };
        })
      );
    }
  };

  const handleDeleteCamera = (cameraId: string) => {
    const deletedCamera = cameras.find((c) => c.id === cameraId);
    const nextList = cameras.filter((c) => c.id !== cameraId);
    const fallbackId = nextList[0]?.id || '';
    if (fallbackId) {
      setQuadConfig((q) => ({
        ...q,
        cameraIds: q.cameraIds.map((id) => (id === cameraId ? fallbackId : id)) as [
          string,
          string,
          string,
          string
        ],
      }));
    }
    setCameras(nextList);
    syncHousesFromCameras(nextList);

    // 同步移除可视化设备台账中的对应摄像头
    setDevices((prev) =>
      prev.filter(
        (dev) =>
          !(
            dev.category === '可视化设备' &&
            (dev.id === cameraId || (deletedCamera && dev.code === deletedCamera.code))
          )
      )
    );

    // 同步清理告警策略中对该已删摄像头的关联引用
    if (deletedCamera) {
      setRules((prev) =>
        prev.map((rule) => {
          if (
            rule.strategyType !== '人员闯入管理' ||
            !rule.linkedDeviceIds?.includes(deletedCamera.code)
          ) {
            return rule;
          }
          const keepIndices: number[] = [];
          const nextIds: string[] = [];
          rule.linkedDeviceIds.forEach((code, idx) => {
            if (code !== deletedCamera.code) {
              keepIndices.push(idx);
              nextIds.push(code);
            }
          });
          const nextNames = rule.linkedDeviceNames
            ? keepIndices.map((idx) => rule.linkedDeviceNames![idx]).filter(Boolean)
            : undefined;
          return {
            ...rule,
            linkedDeviceIds: nextIds,
            linkedDeviceNames: nextNames,
          };
        })
      );
    }
  };

  // 鹿舍新增、修改与删除处理器
  const handleSaveHouse = (house: HouseInfo, isNew: boolean) => {
    if (isNew) {
      setHouses((prev) => [...prev, { ...house, status: 'normal', archived: false }]);
      return;
    }

    const existing = houses.find((h) => h.id === house.id);
    setHouses((prev) => prev.map((h) => (h.id === house.id ? { ...h, ...house } : h)));

    if (existing && existing.name !== house.name) {
      setDeers((prev) =>
        prev.map((d) => (d.houseId === house.id ? { ...d, houseName: house.name } : d))
      );
      setSelectedDeer((prev) =>
        prev && prev.houseId === house.id ? { ...prev, houseName: house.name } : prev
      );
      setDevices((prev) =>
        prev.map((dev) =>
          dev.houseId === house.id || dev.houseName === existing.name
            ? { ...dev, houseName: house.name }
            : dev
        )
      );
      setCameras((prev) =>
        prev.map((cam) => (cam.houseId === house.id ? { ...cam, zone: house.name } : cam))
      );
    }
  };

  const handleDeleteHouse = (houseId: string) => {
    setHouses((prev) => prev.filter((h) => h.id !== houseId));
  };

  const pendingAlarms = alarms.filter(
    (a) => a.status !== 'resolved' && a.status !== 'false_positive'
  );

  const isManagementSection =
    currentTopNav === 'basic' ||
    currentTopNav === 'iot-devices' ||
    currentTopNav === 'fence' ||
    currentTopNav === 'alarm';

  const handleUnifiedNavigate = (topKey: TopNavKey, subKey?: string) => {
    setCurrentTopNav(topKey);
    if (subKey) {
      setCurrentSubNav(subKey);
    } else {
      if (topKey === 'basic' && !currentSubNav.startsWith('basic')) {
        setCurrentSubNav('basic-entry');
      } else if (
        topKey === 'iot-devices' &&
        currentSubNav !== 'iot-device-manage' &&
        currentSubNav !== 'iot-ear-tags'
      ) {
        setCurrentSubNav('iot-device-manage');
      } else if (topKey === 'fence' && !currentSubNav.startsWith('fence')) {
        setCurrentSubNav('fence-definition');
      } else if (
        topKey === 'alarm' &&
        currentSubNav !== 'alarm-rules' &&
        currentSubNav !== 'alarm-feedback'
      ) {
        setCurrentSubNav('alarm-feedback');
      }
    }
  };

  if (!isLoggedIn) {
    return (
      <LoginView
        loggedOutMessage={loggedOutMessage}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#eef4f0] text-slate-800 flex flex-col font-sans selection:bg-emerald-600 selection:text-white">
      {currentTopNav === 'cockpit' ? (
        <CockpitDashboard
          deers={deers}
          houses={houses}
          breeds={breeds}
          devices={devices}
          alarms={alarms}
          cameras={cameras}
          quadConfig={quadConfig}
          passageConfig={passageConfig}
          passageLogs={passageLogs}
          baseStations={baseStations}
          onSelectDeer={setSelectedDeer}
          selectedDeer={selectedDeer}
          onUpdateQuadConfig={setQuadConfig}
          onSimulatePassageRead={handleSimulatePassageRead}
          onRefreshHourlyStations={handleRefreshHourlyStations}
          isDaytimeGrazing={isDaytimeGrazing}
          onToggleGrazingScenario={handleToggleGrazingScenario}
          onNavigateToManagement={navigateToSubMenu}
          onNavigateToMobilePda={() => handleUnifiedNavigate('mobile')}
          onResolveAlarm={handleJumpToAlarmDisposal}
          onOpenAlarmQuickModal={() => setIsQuickAlarmModalOpen(true)}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      ) : (
        <SystemLayout
          currentTopNav={currentTopNav}
          currentSubNav={currentSubNav}
          onNavigate={handleUnifiedNavigate}
          pendingAlarmCount={pendingAlarms.length}
          onOpenAlarmModal={() => setIsQuickAlarmModalOpen(true)}
          currentUser={currentUser}
          onLogout={handleLogout}
        >
          {isManagementSection && (
            <ManagementPlatform
              activeTopNav={currentTopNav as ManagementTopNavKey}
              activeSubMenu={currentSubNav}
              onSelectSubMenu={setCurrentSubNav}
              deviceManagerTab={deviceManagerTab}
              onChangeDeviceManagerTab={setDeviceManagerTab}
              deers={deers}
              houses={houses}
              breeds={breeds}
              fences={fences}
              devices={devices}
              cameras={cameras}
              quadConfig={quadConfig}
              passageConfig={passageConfig}
              passageLogs={passageLogs}
              baseStations={baseStations}
              pdaModifications={pdaModifications}
              sensorData={sensorData}
              alarms={alarms}
              rules={rules}
              transfers={transfers}
              onAddDeer={handleAddDeer}
              onBatchAddDeers={handleBatchAddDeers}
              onBatchImportDeers={handleBatchImportDeers}
              onUpdateDeer={handleUpdateDeer}
              onBindEarTag={handleBindEarTag}
              onRecycleEarTag={handleRecycleEarTag}
              onAddTransfer={handleAddTransfer}
              onBatchAddTransfers={handleBatchAddTransfers}
              onSelectDeer={setSelectedDeer}
              onSaveRule={handleSaveRule}
              onUpdateRule={handleUpdateRule}
              onDeleteRule={handleDeleteRule}
              currentUserName={currentUser.name}
              focusedAlarmId={focusedAlarmId}
              onClearFocusedAlarm={() => setFocusedAlarmId(null)}
              onAddAlarm={handleAddAlarm}
              onAppendAlarmDisposalLog={handleAppendAlarmDisposalLog}
              onResolveAlarm={(id, handler, action, res) =>
                handleResolveAlarm(id, handler, action, res)
              }
              onMarkFalsePositive={(id, handler, reason) =>
                handleMarkFalsePositive(id, handler, reason)
              }
              onSaveBaseStation={handleSaveBaseStation}
              onDeleteBaseStation={handleDeleteBaseStation}
              onSaveHouse={handleSaveHouse}
              onDeleteHouse={handleDeleteHouse}
              onSaveBreed={handleSaveBreed}
              onDeleteBreed={handleDeleteBreed}
              onSaveFence={handleSaveFence}
              onToggleFenceStatus={handleToggleFenceStatus}
              onSaveDevice={handleSaveDevice}
              onBatchSaveDevices={handleBatchSaveDevices}
              onDeleteDevice={handleDeleteDevice}
              onSaveCamera={handleSaveCamera}
              onDeleteCamera={handleDeleteCamera}
              onUpdateQuadConfig={setQuadConfig}
              onUpdatePassageConfig={setPassageConfig}
              onSimulatePassageRead={handleSimulatePassageRead}
              onGoToCockpit={() => setCurrentTopNav('cockpit')}
            />
          )}

          {currentTopNav === 'mobile' && (
            <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-4 md:p-6">
              <MobileAppSimulator
                deers={deers}
                alarms={alarms}
                houses={houses}
                breeds={breeds}
                onResolveAlarm={(id, h, a, r) => handleResolveAlarm(id, h, a, r)}
                onMarkFalsePositive={(id, handler, reason) =>
                  handleMarkFalsePositive(id, handler, reason)
                }
                onInitiateTransfer={(deer) => {
                  setSelectedDeer(deer);
                  handleUnifiedNavigate('basic', 'basic-transfer');
                }}
                onAddTransfer={handleTransferFromPda}
                onUpdateDeerFromPda={handleUpdateDeerFromPda}
                onGoToDeerArchive={() => handleUnifiedNavigate('basic', 'basic-entry')}
              />
            </div>
          )}

          {currentTopNav === 'specs' && (
            <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-6">
              <ProductSpecs />
            </div>
          )}
        </SystemLayout>
      )}

      {/* 鹿只详情弹窗 (后台查看电子档案) */}
      {currentTopNav !== 'cockpit' && selectedDeer && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedDeer(null)}
        >
          <div
            className="bg-white border border-slate-200/80 rounded-2xl max-w-2xl w-full p-6 text-slate-800 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedDeer.name || '未命名鹿只'} · 电子全生命周期档案
                  </h3>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                      selectedDeer.archiveStatus === '已售出'
                        ? 'bg-slate-100 text-slate-600 border-slate-300'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {selectedDeer.archiveStatus || '在栏'}
                  </span>
                </div>
                <p className="text-xs font-mono text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span>鹿只识别编码: {selectedDeer.deerCode}</span>
                  <span>耳标编码: {selectedDeer.earTagId}</span>
                </p>
              </div>
              <button
                onClick={() => setSelectedDeer(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center font-mono tabular-nums">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="text-xs text-slate-500 font-sans flex items-center justify-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-rose-500" /> 当前体征
                </div>
                <div
                  className={`text-xl font-bold mt-1 ${
                    selectedDeer.temperature === undefined
                      ? 'text-slate-400'
                      : selectedDeer.temperature >= 39.8
                      ? 'text-rose-600'
                      : 'text-emerald-600'
                  }`}
                >
                  {selectedDeer.temperature !== undefined ? `${selectedDeer.temperature} ℃` : '未填写'}
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="text-xs text-slate-500 font-sans flex items-center justify-center gap-1">
                  <Footprints className="w-3.5 h-3.5 text-emerald-600" /> 今日运动计步
                </div>
                <div className="text-xl font-bold text-slate-900 mt-1">
                  {(selectedDeer.dailySteps ?? 0).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400">档案状态:</span>{' '}
                  <strong
                    className={
                      selectedDeer.archiveStatus === '已售出'
                        ? 'text-slate-600'
                        : 'text-emerald-700'
                    }
                  >
                    {selectedDeer.archiveStatus || '在栏'}
                  </strong>
                  {selectedDeer.archiveStatus === '已售出' && selectedDeer.soldDate && (
                    <span className="text-[11px] text-slate-400 font-mono ml-1.5">
                      ({selectedDeer.soldDate.slice(0, 10)})
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-slate-400">品种类型:</span> {selectedDeer.breed}
                  {selectedDeer.gender ? ` (${selectedDeer.gender})` : ' (性别未填)'}
                </div>
                <div>
                  <span className="text-slate-400">养殖所在圈舍区域:</span>{' '}
                  <strong className="text-emerald-700">
                    {selectedDeer.houseName}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400">建档时间:</span>{' '}
                  <span className="font-mono">{selectedDeer.entryDate}</span>
                </div>
                <div>
                  <span className="text-slate-400">建档人:</span> {selectedDeer.creator || '王建国'}
                </div>
                <div>
                  <span className="text-slate-400">月龄:</span>{' '}
                  {selectedDeer.ageMonths !== undefined ? `${selectedDeer.ageMonths} 个月` : '未填写'}
                </div>
                <div>
                  <span className="text-slate-400">体重:</span>{' '}
                  {selectedDeer.weightKg !== undefined ? `${selectedDeer.weightKg} kg` : '未填写'}
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200/70">
                <span className="text-slate-400">健康与巡检备注:</span> {selectedDeer.healthNote || '未填写'}
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-600" /> 修改回执记录
              </h4>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-1.5 max-h-44 overflow-y-auto">
                {(() => {
                  const deerReceipts = pdaModifications.filter((m) =>
                    m.deerId ? m.deerId === selectedDeer.id : m.earTagId === selectedDeer.earTagId
                  );
                  return deerReceipts.length > 0 ? (
                    deerReceipts.map((m) => {
                      const isSystem = m.source === 'system' || m.pdaCode === '系统后台';
                      return (
                        <div key={m.id} className="flex justify-between items-center gap-2">
                          <span className="min-w-0">
                            <span
                              className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded mr-1.5 ${
                                isSystem
                                  ? 'bg-sky-50 text-sky-700 border border-sky-200/70'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                              }`}
                            >
                              {isSystem ? '系统' : 'PDA'}
                            </span>
                            <strong className="font-mono text-emerald-700 mr-2">{m.modifyCode}</strong>
                            {m.changes
                              .map((c) =>
                                c.field === '移舍'
                                  ? `移舍：${c.before} → ${c.after}`
                                  : `${c.field}→${c.after}`
                              )
                              .join('，')}
                          </span>
                          <span className="text-slate-400 font-mono shrink-0">{m.timestamp}</span>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-slate-500">
                      暂无修改回执记录，在系统或 PDA 修改鹿只信息、办理转舍后将自动生成。
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-2">
              <button
                onClick={() => {
                  setSelectedDeer(null);
                  handleUnifiedNavigate('mobile');
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
              >
                前往PDA终端扫描编辑
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 快捷待办预警弹窗 */}
      {isQuickAlarmModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setIsQuickAlarmModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200/80 rounded-2xl max-w-xl w-full p-5 text-slate-800 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                当前未处置告警 ({pendingAlarms.length} 项)
              </h3>
              <button
                onClick={() => setIsQuickAlarmModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {pendingAlarms.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">当前所有告警均已完成闭环处置</div>
              ) : (
                pendingAlarms.map((alm) => (
                  <div
                    key={alm.id}
                    className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1.5 text-xs"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-rose-600">{alm.title}</span>
                      <span className="text-xs text-slate-400 font-mono">{alm.occurredTime}</span>
                    </div>
                    <p className="text-xs text-slate-600">{alm.description}</p>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                      <span className="text-emerald-700 font-medium text-xs">{alm.houseName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setIsQuickAlarmModalOpen(false);
                          handleJumpToAlarmDisposal(alm.id);
                        }}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline cursor-pointer transition-colors"
                      >
                        前往处理 →
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsQuickAlarmModalOpen(false)}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-medium cursor-pointer transition-colors"
              >
                关闭
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsQuickAlarmModalOpen(false);
                  navigateToSubMenu('alarm-feedback');
                }}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                进入告警日志
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
