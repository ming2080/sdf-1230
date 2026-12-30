import React, { useState, useEffect } from 'react';
import {
  DeerRecord,
  AlarmItem,
  HouseInfo,
  PdaModificationRecord,
  TransferRecord,
  DeerBreedRecord,
} from '../../types/deer';
import {
  LayoutGrid,
  Bell,
  QrCode,
  Settings,
  Radio,
  Search,
  Edit3,
  Save,
  X,
  CheckCircle2,
  ClipboardList,
  User,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  ShieldCheck,
  RefreshCw,
  Trash2,
  Volume2,
  Wifi,
  ChevronRight,
  ChevronDown,
  KeyRound,
  Cpu,
  ArrowRightLeft,
} from 'lucide-react';

interface ScannedTagItem {
  deerId: string;
  earTagId: string;
}

interface MobileAppSimulatorProps {
  deers: DeerRecord[];
  alarms: AlarmItem[];
  houses: HouseInfo[];
  breeds?: DeerBreedRecord[];
  onResolveAlarm: (alarmId: string, handler: string, action: string, result: string) => void;
  onMarkFalsePositive?: (alarmId: string, handler: string, reason: string) => void;
  onInitiateTransfer: (deer: DeerRecord) => void;
  onAddTransfer: (transfer: Omit<TransferRecord, 'id'>, deerId?: string) => void;
  onUpdateDeerFromPda: (
    deerId: string,
    updates: Partial<DeerRecord>,
    operator: string
  ) => PdaModificationRecord | null;
  onGoToDeerArchive: () => void;
}

interface PdaAccount {
  username: string;
  empNo: string;
  name: string;
  role: string;
  avatarText: string;
  department: string;
  phone: string;
}

const PDA_ACCOUNTS: PdaAccount[] = [
  {
    username: 'zhangbz',
    empNo: '0802',
    name: '张班长',
    role: '养殖场班长',
    avatarText: '张',
    department: '南平庭春鹿业示范基地',
    phone: '138****0802',
  },
  {
    username: 'lishouyi',
    empNo: '0806',
    name: '李兽医',
    role: '驻场兽医',
    avatarText: '李',
    department: '南平庭春鹿业防疫保健组',
    phone: '139****0806',
  },
  {
    username: 'wangxj',
    empNo: '0811',
    name: '王巡检',
    role: '现场巡检员',
    avatarText: '王',
    department: '南平庭春鹿业示范基地',
    phone: '137****0811',
  },
];

const BREED_DISPLAY_LABELS: Record<DeerRecord['breed'], string> = {
  梅花鹿: '双阳梅花鹿',
  马鹿: '东北马鹿',
  白鹿: '特异白鹿',
};

const formatNowTime = () => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
};

const SystemBrandLogo: React.FC<{ size?: 'sm' | 'lg' }> = ({ size = 'lg' }) => (
  <div
    className={
      size === 'lg'
        ? 'w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-700 via-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-700/20 ring-4 ring-emerald-50'
        : 'w-5 h-5 rounded-md bg-white/15 flex items-center justify-center text-white'
    }
  >
    <svg
      viewBox="0 0 24 24"
      className={size === 'lg' ? 'w-7 h-7 fill-current' : 'w-3.5 h-3.5 fill-current'}
    >
      <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
    </svg>
  </div>
);

export const MobileAppSimulator: React.FC<MobileAppSimulatorProps> = ({
  deers,
  alarms,
  houses,
  breeds = [],
  onResolveAlarm,
  onMarkFalsePositive,
  onAddTransfer,
  onUpdateDeerFromPda,
  onGoToDeerArchive,
}) => {
  const activeHouses = houses.filter((h) => !h.archived);

  // PDA 登录认证状态（默认展示登录页，支持完整登录/注销交互）
  const [isPdaLoggedIn, setIsPdaLoggedIn] = useState(false);
  const [activeAccount, setActiveAccount] = useState<PdaAccount>(PDA_ACCOUNTS[0]);
  const [loginUsername, setLoginUsername] = useState(PDA_ACCOUNTS[0].username);
  const [loginPassword, setLoginPassword] = useState('tc@202608');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberLogin, setRememberLogin] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [logoutNotice, setLogoutNotice] = useState<string | null>(null);
  const [loginTime, setLoginTime] = useState<string>(formatNowTime());

  // PDA 主导航标签
  const [mobileTab, setMobileTab] = useState<'scan' | 'home' | 'alarms' | 'settings'>('scan');

  // 耳标读卡状态（支持单次感应读取到多个周边标签，并通过下拉列表切换查看）
  const [scannedDeerId, setScannedDeerId] = useState<string>(deers[0]?.id || '');
  const [scannedTagList, setScannedTagList] = useState<ScannedTagItem[]>(() => {
    const bound = deers.filter((d) => d.earTagId && d.earTagId !== '未绑定').slice(0, 8);
    return bound.map((d) => ({
      deerId: d.id,
      earTagId: d.earTagId,
    }));
  });
  const [isTagDropdownOpen, setIsTagDropdownOpen] = useState(false);
  const [tagDropdownSearch, setTagDropdownSearch] = useState('');
  const [tagInput, setTagInput] = useState('001');
  const [isScanning, setIsScanning] = useState(false);
  const [scanNotice, setScanNotice] = useState<string>(
    '已感应读取到 8 个耳标，当前展示 E2026-0001'
  );
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);

  // 鹿只档案编辑状态（与系统「基础管理 - 鹿只建档」编辑字段完全一致）
  const [isEditing, setIsEditing] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferFormError, setTransferFormError] = useState('');
  const [transferForm, setTransferForm] = useState<{
    toHouseId: string;
    transferType: TransferRecord['transferType'];
    operator: string;
    reason: string;
  }>({
    toHouseId: '',
    transferType: '常规调群',
    operator: '',
    reason: '',
  });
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

  const [editForm, setEditForm] = useState({
    deerCode: '',
    name: '',
    earTagId: '',
    breed: '梅花鹿' as DeerRecord['breed'],
    gender: '' as DeerRecord['gender'],
    birthMonth: '' as string,
    ageMonths: '' as string,
    weightKg: '' as string,
    houseId: houses[0]?.id || 'H202601',
    temperature: '' as string,
    creator: '',
    healthNote: '',
    archiveStatus: '在栏' as '在栏' | '已售出',
  });
  const [pdaEditError, setPdaEditError] = useState('');

  // 应用设置状态
  const [appSettings, setAppSettings] = useState({
    rfidPower: 'standard' as 'low' | 'standard' | 'high',
    soundAndVibrate: true,
    autoLoadOnScan: true,
    autoCloudSync: true,
    alarmPushAlert: true,
    fontSize: 'normal' as 'normal' | 'large',
    cacheSizeMb: 12.4,
    lastSyncTime: formatNowTime(),
  });
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPwd: '',
    newPwd: '',
    confirmPwd: '',
  });
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'error' | 'ok'; text: string } | null>(
    null
  );

  // PDA 预警处置登记界面状态（与后台告警日志处理方式保持一致：支持闭环处理 / 标记成误报）
  const [handlingPdaAlarm, setHandlingPdaAlarm] = useState<AlarmItem | null>(null);
  const [pdaAlarmHandleMode, setPdaAlarmHandleMode] = useState<'resolve' | 'false_positive'>(
    'resolve'
  );
  const [pdaAlarmHandleForm, setPdaAlarmHandleForm] = useState({
    handleAction: '已到场核验现场情况并落实处置措施',
    handleResult: '指标已平稳恢复正常，解除告警状态',
    falsePositiveReason: '经现场复核确认属于信号漂移或设备例行校准触发，非真实异常',
  });
  const [pdaAlarmNotice, setPdaAlarmNotice] = useState<string | null>(null);

  const openPdaAlarmHandle = (alm: AlarmItem, mode: 'resolve' | 'false_positive' = 'resolve') => {
    setMobileTab('alarms');
    setHandlingPdaAlarm(alm);
    setPdaAlarmHandleMode(mode);
    setPdaAlarmHandleForm({
      handleAction: alm.handleAction || '已到场核验现场情况并落实处置措施',
      handleResult: alm.handleResult || '指标已平稳恢复正常，解除告警状态',
      falsePositiveReason:
        alm.falsePositiveReason || '经现场复核确认属于信号漂移或设备例行校准触发，非真实异常',
    });
    setPdaAlarmNotice(null);
  };

  const handlePdaAlarmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handlingPdaAlarm) return;
    if (pdaAlarmHandleMode === 'false_positive') {
      onMarkFalsePositive?.(
        handlingPdaAlarm.id,
        activeAccount.name,
        pdaAlarmHandleForm.falsePositiveReason.trim()
      );
      setPdaAlarmNotice(`预警「${handlingPdaAlarm.title}」已标记为误报`);
    } else {
      onResolveAlarm(
        handlingPdaAlarm.id,
        activeAccount.name,
        pdaAlarmHandleForm.handleAction.trim(),
        pdaAlarmHandleForm.handleResult.trim()
      );
      setPdaAlarmNotice(`预警「${handlingPdaAlarm.title}」已完成闭环处置`);
    }
    setHandlingPdaAlarm(null);
  };

  const scannedDeer = deers.find((d) => d.id === scannedDeerId) || deers[0] || null;
  const operatorLabel = `${activeAccount.name} (PDA-UHF-900)`;

  useEffect(() => {
    if (scannedDeer && !isEditing) {
      const initBirthMonth =
        scannedDeer.birthMonth ||
        (scannedDeer.ageMonths !== undefined
          ? getBirthMonthFromAgeMonths(scannedDeer.ageMonths)
          : '');
      const initAgeMonths = initBirthMonth
        ? String(getAgeMonthsFromBirthMonth(initBirthMonth))
        : '';
      setEditForm({
        deerCode: scannedDeer.deerCode || '',
        name: scannedDeer.name,
        earTagId: scannedDeer.earTagId === '未绑定' ? '' : scannedDeer.earTagId,
        breed: scannedDeer.breed,
        gender: scannedDeer.gender || '',
        birthMonth: initBirthMonth,
        ageMonths: initAgeMonths,
        weightKg: scannedDeer.weightKg !== undefined ? String(scannedDeer.weightKg) : '',
        houseId: scannedDeer.houseId,
        temperature: scannedDeer.temperature !== undefined ? String(scannedDeer.temperature) : '',
        creator: scannedDeer.creator || '',
        healthNote: scannedDeer.healthNote || '',
        archiveStatus: scannedDeer.archiveStatus === '已售出' ? '已售出' : '在栏',
      });
    }
  }, [scannedDeer, isEditing]);

  // PDA 登录提交
  const handlePdaLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUser = loginUsername.trim();
    if (!trimmedUser) {
      setLoginError('请输入操作员账号或工号');
      return;
    }
    if (!loginPassword.trim()) {
      setLoginError('请输入登录密码');
      return;
    }

    setLoginError('');
    setLogoutNotice(null);
    setIsLoggingIn(true);

    setTimeout(() => {
      const matched = PDA_ACCOUNTS.find(
        (acc) =>
          acc.username.toLowerCase() === trimmedUser.toLowerCase() ||
          acc.empNo === trimmedUser ||
          acc.name === trimmedUser
      );

      if (matched) {
        setActiveAccount(matched);
      } else {
        setActiveAccount({
          username: trimmedUser,
          empNo: '0899',
          name: trimmedUser,
          role: '现场值守员',
          avatarText: trimmedUser.slice(0, 1).toUpperCase(),
          department: '南平庭春鹿业示范基地',
          phone: '138****0899',
        });
      }

      setLoginTime(formatNowTime());
      setIsLoggingIn(false);
      setIsPdaLoggedIn(true);
      setMobileTab('scan');
    }, 280);
  };

  // PDA 退出登录
  const handlePdaLogout = (reason = '已安全退出当前账号，请重新登录') => {
    setIsEditing(false);
    setIsTransferring(false);
    setIsChangingPassword(false);
    setHandlingPdaAlarm(null);
    setPdaAlarmNotice(null);
    setSettingsNotice(null);
    setLogoutNotice(reason);
    setIsPdaLoggedIn(false);
  };

  // 左侧控制台快捷切换账号并进入工作台
  const handleQuickEnterPda = (account?: PdaAccount) => {
    if (account) {
      setActiveAccount(account);
      setLoginUsername(account.username);
      setTransferForm((prev) => ({ ...prev, operator: account.name }));
    }
    setLoginError('');
    setLogoutNotice(null);
    setLoginTime(formatNowTime());
    setIsPdaLoggedIn(true);
  };

  // 模拟 PDA 靠近耳标感应读取（支持按功率/群读模式同时读到大量标签并按信号强度排序）
  const triggerProximityScan = (targetQuery?: string, options?: { batchCount?: number; autoOpenList?: boolean }) => {
    if (!isPdaLoggedIn) {
      handleQuickEnterPda();
    }
    setMobileTab('scan');
    setIsScanning(true);
    setIsEditing(false);
    setIsTransferring(false);
    setSaveSuccessNotice(null);
    setTagDropdownSearch('');

    const query = (targetQuery ?? tagInput).trim();
    setTimeout(() => {
      const boundDeers = deers.filter(
        (d) => d.archiveStatus !== '已售出' && d.earTagId && d.earTagId !== '未绑定'
      );
      const pool = boundDeers.length > 0 ? boundDeers : deers.filter((d) => d.archiveStatus !== '已售出');

      let primary: DeerRecord | undefined;
      if (query) {
        const padded = /^\d+$/.test(query) ? query.padStart(4, '0') : query;
        primary = pool.find(
          (d) =>
            d.earTagId.toLowerCase().includes(padded.toLowerCase()) ||
            d.earTagId.toLowerCase().includes(query.toLowerCase()) ||
            (d.deerCode || '').toLowerCase().includes(query.toLowerCase()) ||
            d.name.includes(query)
        );
      }
      if (!primary && pool.length > 0) {
        primary = pool[Math.floor(Math.random() * pool.length)];
      }

      if (primary) {
        const desiredCount =
          options?.batchCount ??
          (appSettings.rfidPower === 'high'
            ? 18
            : appSettings.rfidPower === 'low'
            ? 3
            : 10);

        const sameHousePeers = pool.filter(
          (d) => d.id !== primary!.id && d.houseId === primary!.houseId
        );
        const otherPeers = pool.filter(
          (d) => d.id !== primary!.id && d.houseId !== primary!.houseId
        );
        const orderedCandidates = [primary, ...sameHousePeers, ...otherPeers].slice(
          0,
          Math.min(pool.length, desiredCount)
        );

        const nextList: ScannedTagItem[] = orderedCandidates.map((d) => ({
          deerId: d.id,
          earTagId: d.earTagId,
        }));

        setScannedTagList(nextList);
        setScannedDeerId(primary.id);
        setIsTagDropdownOpen(Boolean(options?.autoOpenList));
        const shortNum =
          primary.earTagId && primary.earTagId !== '未绑定' ? primary.earTagId.slice(-3) : '';
        if (shortNum && !options?.batchCount) setTagInput(shortNum);
        setScanNotice(
          nextList.length > 1
            ? `近场读取成功：共感应到 ${nextList.length} 个耳标，当前选中 ${primary.earTagId}`
            : `近场读取成功：${primary.earTagId}（${primary.name || '未命名'}），已同步系统后台档案`
        );
      }
      setIsScanning(false);
    }, 380);
  };

  const handleSelectScannedTag = (item: ScannedTagItem) => {
    setScannedDeerId(item.deerId);
    setIsTagDropdownOpen(false);
    setTagDropdownSearch('');
    setIsEditing(false);
    setIsTransferring(false);
    setSaveSuccessNotice(null);
    const target = deers.find((d) => d.id === item.deerId);
    setScanNotice(
      `已切换至耳标 ${item.earTagId}${target?.name ? `（${target.name}）` : ''}`
    );
  };

  const handleStartEdit = () => {
    if (!scannedDeer) return;
    setIsTransferring(false);
    const initBirthMonth =
      scannedDeer.birthMonth ||
      (scannedDeer.ageMonths !== undefined
        ? getBirthMonthFromAgeMonths(scannedDeer.ageMonths)
        : '');
    const initAgeMonths = initBirthMonth
      ? String(getAgeMonthsFromBirthMonth(initBirthMonth))
      : '';
    setEditForm({
      deerCode: scannedDeer.deerCode || '',
      name: scannedDeer.name,
      earTagId: scannedDeer.earTagId === '未绑定' ? '' : scannedDeer.earTagId,
      breed: scannedDeer.breed,
      gender: scannedDeer.gender || '',
      birthMonth: initBirthMonth,
      ageMonths: initAgeMonths,
      weightKg: scannedDeer.weightKg !== undefined ? String(scannedDeer.weightKg) : '',
      houseId: scannedDeer.houseId,
      temperature: scannedDeer.temperature !== undefined ? String(scannedDeer.temperature) : '',
      creator: scannedDeer.creator || '',
      healthNote: scannedDeer.healthNote || '',
      archiveStatus: scannedDeer.archiveStatus === '已售出' ? '已售出' : '在栏',
    });
    setPdaEditError('');
    setIsEditing(true);
    setSaveSuccessNotice(null);
  };

  const handleStartTransfer = () => {
    if (!scannedDeer) return;
    const otherHouses = activeHouses.filter((h) => h.id !== scannedDeer.houseId);
    setIsEditing(false);
    setTransferFormError('');
    setTransferForm({
      toHouseId: otherHouses[0]?.id || '',
      transferType: '常规调群',
      operator: activeAccount.name,
      reason: '',
    });
    setIsTransferring(true);
    setSaveSuccessNotice(null);
  };

  const handleSubmitPdaTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedDeer) return;
    const targetHouse = activeHouses.find((h) => h.id === transferForm.toHouseId);
    if (!targetHouse) {
      setTransferFormError('请选择目标圈舍');
      return;
    }
    if (targetHouse.id === scannedDeer.houseId) {
      setTransferFormError('目标圈舍不能与当前圈舍相同');
      return;
    }
    const cleanOperator = transferForm.operator.trim() || activeAccount.name;
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const transferTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
      now.getDate()
    )} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    onAddTransfer(
      {
        tagId: scannedDeer.earTagId,
        deerName: scannedDeer.name,
        fromHouse: scannedDeer.houseName,
        toHouse: targetHouse.name,
        transferType: transferForm.transferType,
        operator: cleanOperator,
        transferTime,
        reason: transferForm.reason.trim() || `${transferForm.transferType}（PDA现场转舍）`,
        status: '已生效',
      },
      scannedDeer.id
    );

    setIsTransferring(false);
    setTransferFormError('');
    setSaveSuccessNotice(
      `转舍成功：已将「${scannedDeer.name}」由【${scannedDeer.houseName}】转入【${targetHouse.name}】，已同步至转舍记录`
    );
    setScanNotice(
      `已完成【${scannedDeer.name}】转舍：${scannedDeer.houseName} → ${targetHouse.name}`
    );
  };

  const handleSavePdaEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scannedDeer) return;

    const cleanName = editForm.name.trim();
    if (cleanName) {
      const dupNameDeer = deers.find(
        (d) =>
          d.id !== scannedDeer.id &&
          (d.name || '').trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (dupNameDeer) {
        setPdaEditError(
          `鹿只名称「${cleanName}」已存在（识别编码：${dupNameDeer.deerCode}），请更换其他名称`
        );
        return;
      }
    }
    setPdaEditError('');

    const initialBirthMonth =
      scannedDeer.birthMonth ||
      (scannedDeer.ageMonths !== undefined
        ? getBirthMonthFromAgeMonths(scannedDeer.ageMonths)
        : '');
    const cleanBirthMonth = editForm.birthMonth.trim();
    const birthMonthChanged = cleanBirthMonth !== initialBirthMonth;
    const computedAgeMonths = cleanBirthMonth
      ? getAgeMonthsFromBirthMonth(cleanBirthMonth)
      : undefined;

    const receipt = onUpdateDeerFromPda(
      scannedDeer.id,
      {
        deerCode: scannedDeer.deerCode,
        name: cleanName,
        earTagId: scannedDeer.earTagId || '未绑定',
        breed: editForm.breed,
        gender: editForm.gender,
        ...(birthMonthChanged
          ? {
              birthMonth: cleanBirthMonth || undefined,
              ageMonths: computedAgeMonths,
            }
          : {
              ageMonths: scannedDeer.ageMonths,
            }),
        weightKg:
          editForm.weightKg.trim() !== '' && Number.isFinite(Number(editForm.weightKg))
            ? Number(editForm.weightKg)
            : undefined,
        houseId: scannedDeer.houseId,
        houseName: scannedDeer.houseName,
        temperature:
          editForm.temperature.trim() !== '' && Number.isFinite(Number(editForm.temperature))
            ? Number(editForm.temperature)
            : undefined,
        creator: editForm.creator.trim() || scannedDeer.creator,
        healthNote: editForm.healthNote.trim(),
        archiveStatus: editForm.archiveStatus,
      },
      operatorLabel
    );

    const markedSoldWithTag =
      editForm.archiveStatus === '已售出' &&
      scannedDeer.archiveStatus !== '已售出' &&
      scannedDeer.earTagId &&
      scannedDeer.earTagId !== '未绑定';

    setIsEditing(false);
    if (receipt) {
      if (markedSoldWithTag) {
        setSaveSuccessNotice(
          `已标记为「已售出」，耳标 ${scannedDeer.earTagId} 已自动解绑退回耳标库`
        );
        setScanNotice(
          `【${editForm.name.trim() || scannedDeer.name}】已售出，耳标 ${scannedDeer.earTagId} 已释放回库`
        );
      } else {
        setSaveSuccessNotice('鹿只档案修改已保存，并实时同步至系统后台');
        setScanNotice(`已同步更新【${editForm.name.trim() || scannedDeer.name}】档案信息`);
      }
    } else {
      setSaveSuccessNotice('当前未检测到字段变更');
    }
  };

  const handlePasswordChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordForm.oldPwd || !passwordForm.newPwd) {
      setPasswordMsg({ type: 'error', text: '请完整填写原密码和新密码' });
      return;
    }
    if (passwordForm.newPwd.length < 6) {
      setPasswordMsg({ type: 'error', text: '新密码长度不能少于 6 位' });
      return;
    }
    if (passwordForm.newPwd !== passwordForm.confirmPwd) {
      setPasswordMsg({ type: 'error', text: '两次输入的新密码不一致' });
      return;
    }
    setLoginPassword(passwordForm.newPwd);
    setPasswordForm({ oldPwd: '', newPwd: '', confirmPwd: '' });
    setPasswordMsg({ type: 'ok', text: '登录密码已更新' });
    setTimeout(() => {
      setIsChangingPassword(false);
      setPasswordMsg(null);
      setSettingsNotice('当前账号登录密码已更新');
    }, 900);
  };

  const pendingAlarms = alarms.filter(
    (a) => a.status !== 'resolved' && a.status !== 'false_positive'
  );

  const isLargeFont = appSettings.fontSize === 'large';

  return (
    <div className="p-2 md:p-4 max-w-[1440px] mx-auto text-slate-800">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 左侧：PDA 现场耳标感应控制台 (4列，随页面吸顶便于配合右侧竖屏平板测试) */}
        <div className="lg:col-span-4 lg:sticky lg:top-4 space-y-4">
          <div className="bg-white border border-[#d6e4db] rounded-xl p-4 shadow-xs space-y-4">
            <div className="flex items-center space-x-2.5 pb-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                <Radio className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">PDA 现场耳标读写与档案维护</h3>
                <p className="text-[11px] text-slate-500">
                  靠近耳标读取 → 平板屏幕查看修改 → 实时同步后台档案
                </p>
              </div>
            </div>

            {/* 终端登录状态预览切换 */}
            <div className="rounded-xl bg-[#f6faf7] border border-[#dce9e1] p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isPdaLoggedIn ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                  />
                  <span>{isPdaLoggedIn ? `已登录 · ${activeAccount.name}` : 'PDA 处于登录页'}</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {isPdaLoggedIn
                    ? `账号 ${activeAccount.username} · 工号 ${activeAccount.empNo}`
                    : '请在右侧 PDA 屏幕登录或点击快捷进入'}
                </div>
              </div>
              {isPdaLoggedIn ? (
                <button
                  type="button"
                  onClick={() => handlePdaLogout('已切换至登录页预览')}
                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-[#d6e4db] text-[11px] font-semibold text-slate-700 cursor-pointer shrink-0 transition-colors"
                >
                  查看登录页
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleQuickEnterPda()}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-[11px] font-semibold text-white cursor-pointer shrink-0 transition-colors"
                >
                  快捷进入
                </button>
              )}
            </div>

            {/* 模拟靠近耳标快速测试 */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-700">模拟 PDA 靠近耳标感应读取</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="输入耳标号或识别码，如 001 / LC2026122801"
                  className="flex-1 bg-[#f6faf7] border border-[#d6e4db] rounded-lg px-3 py-1.5 text-xs font-mono text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => triggerProximityScan(tagInput)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>靠近读取</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { short: '001', label: '001号耳标 (种公鹿)' },
                  { short: '008', label: '008号耳标 (种公鹿)' },
                  { short: '038', label: '038号耳标 (发热)' },
                  { short: '060', label: '060号耳标 (发情)' },
                ].map((preset) => (
                  <button
                    type="button"
                    key={preset.short}
                    onClick={() => {
                      setTagInput(preset.short);
                      triggerProximityScan(preset.short);
                    }}
                    className="px-2.5 py-2 rounded-lg bg-[#f6faf7] hover:bg-emerald-50 border border-[#d6e4db] hover:border-emerald-400 text-left text-[11px] font-medium text-slate-700 transition-colors cursor-pointer"
                  >
                    <div className="font-mono font-bold text-emerald-700">
                      E2026-0{preset.short}
                    </div>
                    <div className="text-slate-500">{preset.label}</div>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => triggerProximityScan('', { batchCount: 24, autoOpenList: true })}
                className="w-full py-2 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Radio className="w-3.5 h-3.5 text-emerald-700" />
                <span>模拟群读大量耳标（一次读取 24 个标签并展开列表）</span>
              </button>
            </div>

            {/* 快捷核验后台档案入口 */}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onGoToDeerArchive}
                className="w-full py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <ClipboardList className="w-3.5 h-3.5 text-emerald-700" />
                <span>前往基础管理查看鹿只档案</span>
              </button>
            </div>
          </div>
        </div>

        {/* 右侧：768×1280 (3:5 竖屏) 工业级 PDA/Pad 终端液晶屏 (8列) */}
        <div className="lg:col-span-8 flex justify-center">
          <div className="w-full max-w-[576px] aspect-[3/5] bg-slate-900 rounded-[28px] border-[10px] border-slate-800 shadow-2xl flex flex-col overflow-hidden relative">
            {/* 顶部终端边框状态条 */}
            <div className="bg-slate-800 px-6 py-2 flex items-center justify-between text-[10px] font-mono text-slate-300 shrink-0">
              <span>UHF 840-960MHz</span>
              <div className="w-20 h-1.5 rounded-full bg-slate-950" />
              <span className="text-emerald-400">RFID READY</span>
            </div>

            {/* ===================== A. PDA 768×1280 竖屏登录页 ===================== */}
            {!isPdaLoggedIn ? (
              <div className="flex-1 min-h-0 bg-gradient-to-b from-[#f3f9f5] via-white to-[#f6faf7] flex flex-col justify-between px-8 py-6 text-slate-800 overflow-y-auto">
                {/* 顶部极简状态栏 */}
                <div className="flex items-center justify-between text-xs font-mono text-slate-400 shrink-0">
                  <span>PDA-UHF-900</span>
                  <div className="flex items-center gap-2.5 tabular-nums">
                    <Wifi className="w-4 h-4 text-emerald-600" />
                    <span>5G</span>
                    <span>88%</span>
                  </div>
                </div>

                {/* 中央品牌 Logo + 登录表单 */}
                <div className="my-auto py-6 max-w-[420px] w-full mx-auto space-y-6">
                  <div className="flex flex-col items-center text-center">
                    <SystemBrandLogo size="lg" />
                    <h2 className="mt-5 text-2xl font-extrabold text-slate-900 tracking-tight">
                      南平庭春鹿业
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-500 font-medium">
                      生态养殖综合管控平台 · PDA 终端
                    </p>
                    <p className="mt-1 text-[10px] font-mono tracking-[0.22em] text-emerald-700/75 uppercase">
                      NANPING TINGCHUN DEER
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 space-y-4">
                    {logoutNotice && (
                      <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{logoutNotice}</span>
                      </div>
                    )}

                    <form onSubmit={handlePdaLoginSubmit} className="space-y-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-600 pl-0.5">
                          操作员账号
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={loginUsername}
                            onChange={(e) => {
                              setLoginUsername(e.target.value);
                              setLoginError('');
                            }}
                            placeholder="请输入账号 / 工号"
                            className="w-full pl-10 pr-3.5 py-3 rounded-xl bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-600 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-colors"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-600 pl-0.5">
                          登录密码
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={loginPassword}
                            onChange={(e) => {
                              setLoginPassword(e.target.value);
                              setLoginError('');
                            }}
                            placeholder="请输入登录密码"
                            className="w-full pl-10 pr-10 py-3 rounded-xl bg-slate-50/80 hover:bg-slate-50 focus:bg-white border border-slate-200 focus:border-emerald-600 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none transition-colors"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            title={showPassword ? '隐藏密码' : '显示密码'}
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-0.5">
                        <label className="inline-flex items-center gap-1.5 text-slate-500 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={rememberLogin}
                            onChange={(e) => setRememberLogin(e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                          />
                          <span>记住登录状态</span>
                        </label>
                        <span className="text-slate-400 font-mono text-[11px]">安全加密连接</span>
                      </div>

                      {loginError && (
                        <div className="text-xs text-rose-600 bg-rose-50 border border-rose-200/80 px-3.5 py-2 rounded-lg">
                          {loginError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={isLoggingIn}
                        className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-70 text-white text-sm font-bold tracking-wide shadow-md shadow-emerald-700/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        {isLoggingIn ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>正在验证身份...</span>
                          </>
                        ) : (
                          <span>登录 PDA 终端</span>
                        )}
                      </button>
                    </form>

                    {/* 快捷切换巡检员账号 */}
                    <div className="pt-3.5 border-t border-slate-100 space-y-2.5">
                      <div className="text-[11px] text-slate-400 text-center">快捷切换巡检员账号</div>
                      <div className="grid grid-cols-3 gap-2.5">
                        {PDA_ACCOUNTS.map((acc) => {
                          const isSelected = loginUsername === acc.username;
                          return (
                            <button
                              key={acc.username}
                              type="button"
                              onClick={() => {
                                setLoginUsername(acc.username);
                                setLoginError('');
                              }}
                              className={`px-2.5 py-2.5 rounded-xl border text-center transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-50 border-emerald-500/70 text-emerald-800'
                                  : 'bg-slate-50/70 border-slate-200/80 text-slate-600 hover:border-emerald-300'
                              }`}
                            >
                              <div className="text-xs font-bold leading-tight">{acc.name}</div>
                              <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                                {acc.empNo}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 底部极简版权与版本 */}
                <div className="text-center text-[11px] text-slate-400 font-mono pt-3 border-t border-slate-100 shrink-0">
                  南平庭春鹿业 · 智慧养殖 PDA V2.6.0
                </div>
              </div>
            ) : (
              /* ===================== B. PDA 768×1280 竖屏已登录主工作界面 ===================== */
              <>
                {/* 液晶屏顶部状态栏 */}
                <div className="bg-emerald-800 text-white px-5 py-3 flex justify-between items-center text-xs font-mono shrink-0">
                  <div className="flex items-center gap-2.5 font-sans">
                    <SystemBrandLogo size="sm" />
                    <span className="font-bold text-sm tracking-tight">南平庭春鹿业 · PDA</span>
                  </div>
                  <div className="flex items-center gap-3.5 tabular-nums text-emerald-100">
                    <span className="font-sans text-xs text-white/95">{activeAccount.name}</span>
                    <div className="flex items-center gap-1.5">
                      <Wifi className="w-3.5 h-3.5" />
                      <span>5G</span>
                      <span>88%</span>
                    </div>
                  </div>
                </div>

                {/* 液晶屏主工作区域 */}
                <div
                  className={`flex-1 min-h-0 bg-slate-50 overflow-y-auto p-4.5 space-y-4 text-slate-800 ${
                    isLargeFont ? 'text-[15px]' : 'text-sm'
                  }`}
                >
                  {/* Tab 1: PDA RFID 靠近读卡与档案在线编辑 */}
                  {mobileTab === 'scan' && (
                    <div className="space-y-4">
                      {/* 顶部感应扫描面板 */}
                      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                              <Radio
                                className={`w-5 h-5 ${
                                  isScanning ? 'animate-spin text-amber-600' : ''
                                }`}
                              />
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 text-sm">
                                耳标近场感应识读
                              </div>
                              <div className="text-xs text-slate-500">
                                靠近鹿只耳标自动调取后台档案
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => triggerProximityScan(tagInput)}
                            disabled={isScanning}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs cursor-pointer transition-colors shrink-0"
                          >
                            {isScanning ? '读取中...' : '感应读取'}
                          </button>
                        </div>

                        {scanNotice && (
                          <div className="px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800">
                            {scanNotice}
                          </div>
                        )}

                        {/* 群读多标签下拉选择器 */}
                        {scannedTagList.length > 0 && !isEditing && !isTransferring && (() => {
                          const currentTagItem =
                            scannedTagList.find((item) => item.deerId === scannedDeer?.id) ||
                            scannedTagList[0];
                          const keyword = tagDropdownSearch.trim().toLowerCase();
                          const filteredTagItems = scannedTagList.filter((item) => {
                            if (!keyword) return true;
                            const deerObj = deers.find((d) => d.id === item.deerId);
                            return (
                              item.earTagId.toLowerCase().includes(keyword) ||
                              (deerObj?.name || '').toLowerCase().includes(keyword) ||
                              (deerObj?.deerCode || '').toLowerCase().includes(keyword) ||
                              (deerObj?.houseName || '').toLowerCase().includes(keyword)
                            );
                          });

                          return (
                            <div className="relative pt-0.5">
                              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                                <span>已感应标签列表</span>
                                <span className="font-mono font-bold text-emerald-700">
                                  共 {scannedTagList.length} 个
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setIsTagDropdownOpen((prev) => !prev)}
                                className={`w-full px-3 py-2.5 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  isTagDropdownOpen
                                    ? 'bg-emerald-50/70 border-emerald-500 ring-1 ring-emerald-500/20'
                                    : 'bg-slate-50 hover:bg-slate-100/80 border-slate-200'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-xs text-emerald-800 truncate">
                                      {currentTagItem?.earTagId || scannedDeer?.earTagId}
                                    </span>
                                    {scannedDeer?.name && (
                                      <span className="text-xs font-semibold text-slate-800 truncate">
                                        {scannedDeer.name}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                    {scannedDeer?.houseName || '未知圈舍'}
                                  </div>
                                </div>
                                <ChevronDown
                                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                                    isTagDropdownOpen ? 'rotate-180 text-emerald-600' : ''
                                  }`}
                                />
                              </button>

                              {isTagDropdownOpen && (
                                <div className="mt-2 rounded-xl bg-white border border-emerald-300 shadow-lg overflow-hidden">
                                  {scannedTagList.length > 5 && (
                                    <div className="p-2.5 border-b border-slate-100 bg-slate-50/70">
                                      <div className="relative">
                                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                        <input
                                          type="text"
                                          value={tagDropdownSearch}
                                          onChange={(e) => setTagDropdownSearch(e.target.value)}
                                          placeholder="筛选耳标编码 / 鹿名 / 圈舍..."
                                          className="w-full bg-white border border-slate-200 focus:border-emerald-500 rounded-lg pl-8 pr-8 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                                        />
                                        {tagDropdownSearch && (
                                          <button
                                            type="button"
                                            onClick={() => setTagDropdownSearch('')}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  )}

                                  <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                                    {filteredTagItems.length === 0 ? (
                                      <div className="py-6 text-center text-xs text-slate-400">
                                        未匹配到符合条件的已读耳标
                                      </div>
                                    ) : (
                                      filteredTagItems.map((item, idx) => {
                                        const deerObj = deers.find((d) => d.id === item.deerId);
                                        const isSelected = item.deerId === scannedDeer?.id;
                                        return (
                                          <button
                                            key={`${item.deerId}-${idx}`}
                                            type="button"
                                            onClick={() => handleSelectScannedTag(item)}
                                            className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                              isSelected
                                                ? 'bg-emerald-50/90'
                                                : 'hover:bg-slate-50'
                                            }`}
                                          >
                                            <div className="min-w-0 flex-1">
                                              <div className="flex items-center gap-1.5">
                                                <span className="font-mono text-[11px] text-slate-400 w-5 shrink-0">
                                                  {idx + 1}.
                                                </span>
                                                <span
                                                  className={`font-mono text-xs font-bold truncate ${
                                                    isSelected
                                                      ? 'text-emerald-700'
                                                      : 'text-slate-800'
                                                  }`}
                                                >
                                                  {item.earTagId}
                                                </span>
                                                {deerObj?.name && (
                                                  <span className="text-xs text-slate-700 truncate">
                                                    {deerObj.name}
                                                  </span>
                                                )}
                                              </div>
                                              <div className="pl-6 text-[11px] text-slate-400 flex items-center gap-1.5 truncate mt-0.5">
                                                <span>{deerObj?.houseName || '--'}</span>
                                                <span>·</span>
                                                <span>{deerObj?.deerCode || '--'}</span>
                                              </div>
                                            </div>
                                            {isSelected && (
                                              <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                                                当前
                                              </span>
                                            )}
                                          </button>
                                        );
                                      })
                                    )}
                                  </div>

                                  <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex items-center text-[11px] text-slate-400">
                                    <span>
                                      显示 {filteredTagItems.length} / {scannedTagList.length} 个标签
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      {/* 保存同步成功轻提示 */}
                      {saveSuccessNotice && (
                        <div className="px-3.5 py-2.5 bg-emerald-700 text-white rounded-xl text-xs font-medium flex items-center justify-between shadow-xs">
                          <span className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{saveSuccessNotice}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setSaveSuccessNotice(null)}
                            className="text-emerald-200 hover:text-white cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* 后台关联鹿只档案展示（适配 768px 竖屏宽度，3列信息卡更舒展） */}
                      {scannedDeer && !isEditing && !isTransferring && (
                        <div className="bg-white p-4.5 rounded-xl border border-slate-200 space-y-4 shadow-xs">
                          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-mono">
                                <span className="text-emerald-700 font-bold">
                                  耳标编码：{scannedDeer.earTagId}
                                </span>
                                <span className="text-slate-600 font-semibold">
                                  鹿只识别码：{scannedDeer.deerCode || '未分配'}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                                <span className="text-base font-extrabold text-slate-900">
                                  {scannedDeer.name}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                                    scannedDeer.archiveStatus === '已售出'
                                      ? 'bg-slate-100 text-slate-600 border-slate-300'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  }`}
                                >
                                  {scannedDeer.archiveStatus || '在栏'}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleStartEdit}
                              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> 编辑鹿只信息
                            </button>
                          </div>

                          <div className="grid grid-cols-3 gap-2.5 text-xs">
                            <div className="bg-slate-50 p-3 rounded-lg">
                              <div className="text-slate-400">品种类型</div>
                              <div className="font-bold text-slate-800 mt-1">
                                {BREED_DISPLAY_LABELS[scannedDeer.breed] || scannedDeer.breed}
                              </div>
                            </div>
                            <div className="bg-slate-50 p-3 rounded-lg">
                              <div className="text-slate-400">性别</div>
                              <div className="font-bold text-slate-800 mt-1">
                                {scannedDeer.gender || '未填写'}
                              </div>
                            </div>
                            <div className="bg-slate-50 p-3 rounded-lg">
                              <div className="text-slate-400">当前体征 (℃)</div>
                              <div
                                className={`font-bold font-mono mt-1 tabular-nums ${
                                  scannedDeer.temperature === undefined
                                    ? 'text-slate-400'
                                    : scannedDeer.temperature >= 39.8
                                    ? 'text-rose-600'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {scannedDeer.temperature !== undefined
                                  ? `${scannedDeer.temperature} ℃`
                                  : '未填写'}
                              </div>
                            </div>
                            <div className="bg-slate-50 p-3 rounded-lg">
                              <div className="text-slate-400">养殖所在圈舍区域</div>
                              <div className="font-bold text-emerald-800 mt-1 truncate">
                                {scannedDeer.houseName}
                              </div>
                            </div>
                            <div className="bg-slate-50 p-3 rounded-lg">
                              <div className="text-slate-400">月龄 / 体重</div>
                              <div className="font-bold font-mono text-slate-800 mt-1 tabular-nums">
                                {scannedDeer.ageMonths !== undefined
                                  ? `${scannedDeer.ageMonths}个月`
                                  : '未填写'}{' '}
                                /{' '}
                                {scannedDeer.weightKg !== undefined
                                  ? `${scannedDeer.weightKg} kg`
                                  : '未填写'}
                              </div>
                            </div>
                            <div className="bg-slate-50 p-3 rounded-lg">
                              <div className="text-slate-400">建档人</div>
                              <div className="font-bold text-slate-800 mt-1 truncate">
                                {scannedDeer.creator || '未填写'}
                              </div>
                            </div>
                          </div>

                          <div className="bg-slate-50 p-3.5 rounded-lg text-xs space-y-1">
                            <div className="text-slate-400">健康与巡检备注</div>
                            <div className="text-slate-800 leading-relaxed">
                              {scannedDeer.healthNote || '暂无备注'}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* 内嵌编辑表单（适配 768×1280 竖屏） */}
                      {scannedDeer && isEditing && (
                        <form
                          onSubmit={handleSavePdaEdit}
                          className="bg-white p-4.5 rounded-xl border-2 border-emerald-500 space-y-3.5 shadow-sm"
                        >
                          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                            <div>
                              <div className="text-sm font-bold text-emerald-800">
                                编辑鹿只档案信息
                              </div>
                              <div className="text-[11px] text-slate-500">
                                字段与后台基础管理实时同步
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsEditing(false)}
                              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="space-y-3 text-xs">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="flex items-center justify-between text-slate-600 mb-1">
                                  <span>鹿只识别码</span>
                                  <span className="text-[10px] text-slate-400">不可更改</span>
                                </label>
                                <input
                                  type="text"
                                  readOnly
                                  disabled
                                  value={scannedDeer.deerCode || '未分配'}
                                  className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-2 font-mono text-slate-500 cursor-not-allowed"
                                />
                              </div>
                              <div>
                                <label className="flex items-center justify-between text-slate-600 mb-1">
                                  <span>耳标编码</span>
                                  <span className="text-[10px] text-slate-400">不可更改</span>
                                </label>
                                <input
                                  type="text"
                                  readOnly
                                  disabled
                                  value={scannedDeer.earTagId || '未绑定'}
                                  className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-2 font-mono text-slate-500 cursor-not-allowed"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-slate-600 mb-1">鹿只名称</label>
                                <input
                                  type="text"
                                  placeholder="选填（不可重名）"
                                  value={editForm.name}
                                  onChange={(e) => {
                                    setPdaEditError('');
                                    setEditForm({ ...editForm, name: e.target.value });
                                  }}
                                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-slate-600 mb-1">状态</label>
                                <select
                                  value={editForm.archiveStatus}
                                  onChange={(e) =>
                                    setEditForm({
                                      ...editForm,
                                      archiveStatus: e.target.value as '在栏' | '已售出',
                                    })
                                  }
                                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                >
                                  <option value="在栏">在栏</option>
                                  <option value="已售出">已售出</option>
                                </select>
                              </div>
                            </div>
                            {editForm.archiveStatus === '已售出' &&
                              scannedDeer.archiveStatus !== '已售出' &&
                              scannedDeer.earTagId &&
                              scannedDeer.earTagId !== '未绑定' && (
                                <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                                  保存为「已售出」后，耳标{' '}
                                  <strong className="font-mono">{scannedDeer.earTagId}</strong>{' '}
                                  将自动解绑并退回耳标库供继续使用。
                                </div>
                              )}

                            {pdaEditError && (
                              <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 text-xs">
                                {pdaEditError}
                              </div>
                            )}

                            <div className="grid grid-cols-3 gap-3">
                              <div>
                                <label className="block text-slate-600 mb-1">品种类型</label>
                                <select
                                  value={editForm.breed}
                                  onChange={(e) =>
                                    setEditForm({
                                      ...editForm,
                                      breed: e.target.value as DeerRecord['breed'],
                                    })
                                  }
                                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 focus:border-emerald-600 focus:outline-none"
                                >
                                  {breeds.length > 0 ? (
                                    <>
                                      {breeds.map((b) => (
                                        <option key={b.id} value={b.name}>
                                          {BREED_DISPLAY_LABELS[b.name] || b.name}
                                        </option>
                                      ))}
                                      {editForm.breed &&
                                        !breeds.some((b) => b.name === editForm.breed) && (
                                          <option value={editForm.breed}>{editForm.breed}</option>
                                        )}
                                    </>
                                  ) : (
                                    <>
                                      <option value="梅花鹿">双阳梅花鹿</option>
                                      <option value="马鹿">东北马鹿</option>
                                      <option value="白鹿">特异白鹿</option>
                                    </>
                                  )}
                                </select>
                              </div>
                              <div>
                                <label className="block text-slate-600 mb-1">性别</label>
                                <select
                                  value={editForm.gender}
                                  onChange={(e) =>
                                    setEditForm({
                                      ...editForm,
                                      gender: e.target.value as DeerRecord['gender'],
                                    })
                                  }
                                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 focus:border-emerald-600 focus:outline-none"
                                >
                                  <option value="">未填写</option>
                                  <option value="公">公</option>
                                  <option value="母">母</option>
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
                                    setEditForm({
                                      ...editForm,
                                      temperature: e.target.value,
                                    })
                                  }
                                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="flex items-center justify-between text-slate-600 mb-1">
                                <span>养殖所在圈舍区域</span>
                                <span className="text-[10px] text-slate-400">
                                  不可选，如需变动请在下方转舍
                                </span>
                              </label>
                              <input
                                type="text"
                                readOnly
                                disabled
                                value={
                                  activeHouses.some((h) => h.id === scannedDeer.houseId)
                                    ? scannedDeer.houseName
                                    : `${scannedDeer.houseName} (${
                                        scannedDeer.houseId === 'UNASSIGNED' ? '待分群' : '已归档'
                                      })`
                                }
                                className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-500 cursor-not-allowed"
                              />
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
                                  className={`w-full min-w-0 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 font-mono focus:border-emerald-600 focus:bg-white focus:outline-none ${
                                    editForm.birthMonth ? 'text-slate-900' : 'text-slate-400'
                                  }`}
                                />
                              </div>
                              <div>
                                <label className="block text-slate-600 mb-1">月龄</label>
                                <input
                                  type="text"
                                  readOnly
                                  disabled
                                  placeholder="自动计算"
                                  value={
                                    editForm.birthMonth
                                      ? `${getAgeMonthsFromBirthMonth(editForm.birthMonth)}个月`
                                      : ''
                                  }
                                  className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-2 font-mono text-slate-500 cursor-not-allowed"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-slate-600 mb-1">体重 (kg)</label>
                                <input
                                  type="number"
                                  min={0}
                                  step="0.1"
                                  placeholder="选填"
                                  value={editForm.weightKg}
                                  onChange={(e) =>
                                    setEditForm({
                                      ...editForm,
                                      weightKg: e.target.value,
                                    })
                                  }
                                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 font-mono text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-slate-600 mb-1">建档人</label>
                                <input
                                  type="text"
                                  value={editForm.creator}
                                  onChange={(e) =>
                                    setEditForm({ ...editForm, creator: e.target.value })
                                  }
                                  placeholder="请输入建档人姓名"
                                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-slate-600 mb-1">健康与巡检备注</label>
                              <textarea
                                rows={2}
                                value={editForm.healthNote}
                                onChange={(e) =>
                                  setEditForm({ ...editForm, healthNote: e.target.value })
                                }
                                placeholder="输入健康观察或现场巡检备注"
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                              />
                            </div>
                          </div>

                          {/* 转舍快捷入口（仅在栏鹿只允许转舍） */}
                          {editForm.archiveStatus !== '已售出' &&
                            scannedDeer.archiveStatus !== '已售出' && (
                              <button
                                type="button"
                                onClick={handleStartTransfer}
                                className="w-full bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between text-xs text-emerald-800 cursor-pointer transition-colors"
                              >
                                <span className="flex items-center gap-1.5 font-semibold">
                                  <ArrowRightLeft className="w-4 h-4 text-emerald-600" />
                                  <span>转舍</span>
                                </span>
                                <ChevronRight className="w-4 h-4 text-emerald-600" />
                              </button>
                            )}

                          <div className="grid grid-cols-2 gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => setIsEditing(false)}
                              className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
                            >
                              取消
                            </button>
                            <button
                              type="submit"
                              className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" /> 保存修改
                            </button>
                          </div>
                        </form>
                      )}

                      {/* 内嵌转舍界面 */}
                      {scannedDeer && isTransferring && (
                        <form
                          onSubmit={handleSubmitPdaTransfer}
                          className="bg-white p-4.5 rounded-xl border-2 border-emerald-500 space-y-3.5 shadow-sm"
                        >
                          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                            <div>
                              <div className="text-sm font-bold text-emerald-800 flex items-center gap-1.5">
                                <ArrowRightLeft className="w-4 h-4 text-emerald-600" />
                                <span>鹿只转舍</span>
                              </div>
                              <div className="text-[11px] text-slate-500">
                                与系统后台转舍记录实时同步
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setIsTransferring(false);
                                setTransferFormError('');
                              }}
                              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="bg-slate-50 border border-slate-100 rounded-lg p-3 text-xs grid grid-cols-2 gap-3">
                            <div>
                              <div className="text-slate-400">调出鹿只</div>
                              <div className="font-bold text-slate-900 mt-0.5">
                                {scannedDeer.name}
                                <span className="ml-1 font-mono text-[11px] text-emerald-700 font-normal">
                                  ({scannedDeer.earTagId})
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-400">当前圈舍</div>
                              <div className="font-semibold text-slate-800 mt-0.5">
                                {scannedDeer.houseName}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-3 text-xs">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-slate-600 mb-1">
                                  目标调入圈舍 <span className="text-rose-500">*</span>
                                </label>
                                {activeHouses.filter((h) => h.id !== scannedDeer.houseId).length >
                                0 ? (
                                  <select
                                    required
                                    value={transferForm.toHouseId}
                                    onChange={(e) => {
                                      setTransferFormError('');
                                      setTransferForm({
                                        ...transferForm,
                                        toHouseId: e.target.value,
                                      });
                                    }}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                  >
                                    {activeHouses
                                      .filter((h) => h.id !== scannedDeer.houseId)
                                      .map((h) => (
                                        <option key={h.id} value={h.id}>
                                          {h.name} (在栏 {h.currentCount}/{h.capacity})
                                        </option>
                                      ))}
                                  </select>
                                ) : (
                                  <div className="w-full bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 text-amber-700 text-xs">
                                    当前暂无其他可用圈舍
                                  </div>
                                )}
                              </div>

                              <div>
                                <label className="block text-slate-600 mb-1">
                                  转群类型 <span className="text-rose-500">*</span>
                                </label>
                                <select
                                  value={transferForm.transferType}
                                  onChange={(e) =>
                                    setTransferForm({
                                      ...transferForm,
                                      transferType: e.target
                                        .value as TransferRecord['transferType'],
                                    })
                                  }
                                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                >
                                  <option value="常规调群">常规舍位调配</option>
                                  <option value="发情配种">发情配种转舍</option>
                                  <option value="病患隔离">病患隔离特护</option>
                                  <option value="断奶分群">育成断奶分栏</option>
                                </select>
                              </div>
                            </div>

                            <div>
                              <label className="flex items-center justify-between text-slate-600 mb-1">
                                <span>经办人</span>
                                <span className="text-[10px] text-emerald-700">
                                  自动填入当前登录人
                                </span>
                              </label>
                              <input
                                type="text"
                                required
                                value={transferForm.operator}
                                onChange={(e) =>
                                  setTransferForm({ ...transferForm, operator: e.target.value })
                                }
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                              />
                            </div>

                            <div>
                              <label className="block text-slate-600 mb-1">转舍原因说明</label>
                              <textarea
                                rows={2}
                                value={transferForm.reason}
                                onChange={(e) =>
                                  setTransferForm({ ...transferForm, reason: e.target.value })
                                }
                                placeholder="请输入转舍原因说明..."
                                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                              />
                            </div>

                            {transferFormError && (
                              <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 text-xs">
                                {transferFormError}
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setIsTransferring(false);
                                setTransferFormError('');
                              }}
                              className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
                            >
                              取消
                            </button>
                            <button
                              type="submit"
                              disabled={
                                activeHouses.filter((h) => h.id !== scannedDeer.houseId).length ===
                                0
                              }
                              className="py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" /> 立即生效流转
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}

                  {/* Tab 2: 工作台首页 */}
                  {mobileTab === 'home' && (
                    <div className="space-y-4">
                      <div className="bg-emerald-700 text-white p-4.5 rounded-xl space-y-3.5">
                        <div className="flex justify-between items-center">
                          <div>
                            <div className="text-base font-bold">南平庭春鹿业</div>
                            <div className="text-xs text-emerald-100 mt-0.5">
                              值守员：{activeAccount.name}（{activeAccount.role}）
                            </div>
                          </div>
                          <span className="text-[11px] font-mono bg-emerald-800/80 px-2.5 py-1 rounded-full text-emerald-100">
                            实时在线
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-3 text-center pt-1 font-mono tabular-nums">
                          <div className="bg-emerald-800/70 p-3 rounded-lg">
                            <div className="text-xs text-emerald-100 font-sans">在栏总数</div>
                            <div className="text-xl font-bold mt-0.5">
                              {deers.filter((d) => d.archiveStatus !== '已售出').length}
                            </div>
                          </div>
                          <div className="bg-emerald-800/70 p-3 rounded-lg">
                            <div className="text-xs text-emerald-100 font-sans">发热预警</div>
                            <div className="text-xl font-bold text-amber-200 mt-0.5">
                              {
                                deers.filter(
                                  (d) =>
                                    d.archiveStatus !== '已售出' &&
                                    (d.status === 'sick' || (d.temperature ?? 0) >= 39.8)
                                ).length
                              }
                            </div>
                          </div>
                          <div className="bg-emerald-800/70 p-3 rounded-lg">
                            <div className="text-xs text-emerald-100 font-sans">在用鹿舍</div>
                            <div className="text-xl font-bold text-cyan-200 mt-0.5">
                              {activeHouses.length}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-xs">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                          <span className="font-bold text-sm text-slate-900">
                            待处置预警 ({pendingAlarms.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => setMobileTab('alarms')}
                            className="text-xs text-emerald-700 font-medium cursor-pointer hover:underline"
                          >
                            全部 &gt;
                          </button>
                        </div>
                        {pendingAlarms.length === 0 ? (
                          <div className="py-8 text-center text-xs text-slate-400">
                            当前暂无待处置异常预警
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {pendingAlarms.slice(0, 5).map((alm) => (
                              <div
                                key={alm.id}
                                className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2"
                              >
                                <div className="flex justify-between items-start gap-2 text-xs">
                                  <span className="font-bold text-rose-700">
                                    {alm.title}
                                  </span>
                                  <span className="text-[11px] text-slate-400 font-mono shrink-0">
                                    {alm.occurredTime}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                  <span className="text-slate-600">{alm.houseName}</span>
                                  <button
                                    type="button"
                                    onClick={() => openPdaAlarmHandle(alm, 'resolve')}
                                    className="px-3.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-md font-semibold cursor-pointer transition-colors"
                                  >
                                    处理
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Tab 3: 预警中心 */}
                  {mobileTab === 'alarms' && (
                    <div className="space-y-3.5">
                      {handlingPdaAlarm ? (
                        <div className="bg-white p-4.5 rounded-xl border border-slate-200 space-y-4 shadow-xs">
                          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                            <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              <span>告警事件处理登记</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setHandlingPdaAlarm(null)}
                              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1.5">
                            <div className="font-bold text-sm text-slate-900">
                              {handlingPdaAlarm.strategyName || handlingPdaAlarm.title}
                            </div>
                            <div className="text-xs text-slate-600 leading-relaxed">
                              {handlingPdaAlarm.description}
                            </div>
                            <div className="text-xs font-mono text-emerald-700 pt-0.5">
                              {handlingPdaAlarm.houseName} ·{' '}
                              {handlingPdaAlarm.deviceCode ||
                                handlingPdaAlarm.deerTagId ||
                                '环境传感器'}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg text-xs">
                            <button
                              type="button"
                              onClick={() => setPdaAlarmHandleMode('resolve')}
                              className={`py-2 rounded-md font-semibold transition-colors cursor-pointer ${
                                pdaAlarmHandleMode === 'resolve'
                                  ? 'bg-white text-emerald-700 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              闭环处理
                            </button>
                            <button
                              type="button"
                              onClick={() => setPdaAlarmHandleMode('false_positive')}
                              className={`py-2 rounded-md font-semibold transition-colors cursor-pointer ${
                                pdaAlarmHandleMode === 'false_positive'
                                  ? 'bg-white text-amber-600 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              标记成误报
                            </button>
                          </div>

                          <form onSubmit={handlePdaAlarmSubmit} className="space-y-3.5 text-xs">
                            <div>
                              <label className="flex items-center justify-between text-slate-600 mb-1">
                                <span>
                                  {pdaAlarmHandleMode === 'resolve' ? '处置确认人' : '核查确认人'}
                                </span>
                                <span className="text-[11px] text-slate-400">不可更改</span>
                              </label>
                              <input
                                type="text"
                                readOnly
                                disabled
                                value={activeAccount.name}
                                className="w-full bg-slate-100 border border-slate-200 px-3 py-2 rounded-lg text-slate-500 cursor-not-allowed"
                              />
                            </div>

                            {pdaAlarmHandleMode === 'resolve' ? (
                              <>
                                <div>
                                  <label className="block text-slate-600 mb-1">实施处理措施</label>
                                  <textarea
                                    rows={3}
                                    required
                                    value={pdaAlarmHandleForm.handleAction}
                                    onChange={(e) =>
                                      setPdaAlarmHandleForm({
                                        ...pdaAlarmHandleForm,
                                        handleAction: e.target.value,
                                      })
                                    }
                                    className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-slate-600 mb-1">
                                    最终处理与复核结果
                                  </label>
                                  <textarea
                                    rows={3}
                                    required
                                    value={pdaAlarmHandleForm.handleResult}
                                    onChange={(e) =>
                                      setPdaAlarmHandleForm({
                                        ...pdaAlarmHandleForm,
                                        handleResult: e.target.value,
                                      })
                                    }
                                    className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                                  />
                                </div>
                              </>
                            ) : (
                              <div>
                                <label className="block text-slate-600 mb-1">
                                  误报核实原因说明
                                </label>
                                <textarea
                                  rows={4}
                                  required
                                  value={pdaAlarmHandleForm.falsePositiveReason}
                                  onChange={(e) =>
                                    setPdaAlarmHandleForm({
                                      ...pdaAlarmHandleForm,
                                      falsePositiveReason: e.target.value,
                                    })
                                  }
                                  className="w-full bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg text-slate-800 focus:border-amber-500 focus:bg-white focus:outline-none"
                                />
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-3 pt-1">
                              <button
                                type="button"
                                onClick={() => setHandlingPdaAlarm(null)}
                                className="py-2.5 border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 rounded-lg font-medium cursor-pointer"
                              >
                                取消
                              </button>
                              <button
                                type="submit"
                                className={`py-2.5 text-white font-bold rounded-lg cursor-pointer ${
                                  pdaAlarmHandleMode === 'resolve'
                                    ? 'bg-emerald-600 hover:bg-emerald-700'
                                    : 'bg-amber-600 hover:bg-amber-700'
                                }`}
                              >
                                {pdaAlarmHandleMode === 'resolve'
                                  ? '确认闭环处置'
                                  : '确认标记误报'}
                              </button>
                            </div>
                          </form>
                        </div>
                      ) : (
                        <>
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-sm text-slate-900">现场预警工单</span>
                            <span className="text-xs text-slate-500">已同步 PDA</span>
                          </div>

                          {pdaAlarmNotice && (
                            <div className="px-3.5 py-2.5 bg-emerald-700 text-white rounded-xl text-xs font-medium flex items-center justify-between">
                              <span className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>{pdaAlarmNotice}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setPdaAlarmNotice(null)}
                                className="text-emerald-200 hover:text-white cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          <div className="space-y-3">
                            {alarms.map((alm) => (
                              <div
                                key={alm.id}
                                className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 shadow-xs"
                              >
                                <div className="flex justify-between items-start gap-2">
                                  <div>
                                    <div className="font-bold text-sm text-slate-900">
                                      {alm.title}
                                    </div>
                                    <div className="text-xs text-slate-500 mt-0.5">
                                      {alm.houseName} · {alm.deerTagId || '环境传感器'}
                                    </div>
                                  </div>
                                  <span
                                    className={`text-xs font-semibold shrink-0 ${
                                      alm.status === 'resolved'
                                        ? 'text-emerald-700'
                                        : alm.status === 'false_positive'
                                        ? 'text-amber-600'
                                        : 'text-rose-700'
                                    }`}
                                  >
                                    {alm.status === 'resolved'
                                      ? '已处理'
                                      : alm.status === 'false_positive'
                                      ? '已标误报'
                                      : '待处理'}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                  {alm.description}
                                </p>
                                {alm.status !== 'resolved' && alm.status !== 'false_positive' && (
                                  <button
                                    type="button"
                                    onClick={() => openPdaAlarmHandle(alm, 'resolve')}
                                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
                                  >
                                    处理
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Tab 4: 应用设置 */}
                  {mobileTab === 'settings' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-sm">应用设置</span>
                        <span className="text-xs font-mono text-slate-400">PDA-UHF-900</span>
                      </div>

                      {settingsNotice && (
                        <div className="px-3.5 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>{settingsNotice}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setSettingsNotice(null)}
                            className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* 1. 登录账号信息卡片 */}
                      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3.5 shadow-xs">
                        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-emerald-700 to-teal-500 text-white font-bold text-lg flex items-center justify-center shadow-xs shrink-0">
                            {activeAccount.avatarText}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-base text-slate-900 truncate">
                                {activeAccount.name}
                              </span>
                              <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200/70">
                                {activeAccount.role}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5 truncate">
                              {activeAccount.department}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div className="bg-slate-50 px-3 py-2 rounded-lg">
                            <div className="text-[11px] text-slate-400">登录账号</div>
                            <div className="font-mono font-semibold text-slate-800 mt-0.5">
                              {activeAccount.username}
                            </div>
                          </div>
                          <div className="bg-slate-50 px-3 py-2 rounded-lg">
                            <div className="text-[11px] text-slate-400">员工工号</div>
                            <div className="font-mono font-semibold text-slate-800 mt-0.5">
                              {activeAccount.empNo}
                            </div>
                          </div>
                          <div className="bg-slate-50 px-3 py-2 rounded-lg">
                            <div className="text-[11px] text-slate-400">联系电话</div>
                            <div className="font-mono text-slate-700 mt-0.5">
                              {activeAccount.phone}
                            </div>
                          </div>
                          <div className="bg-slate-50 px-3 py-2 rounded-lg">
                            <div className="text-[11px] text-slate-400">登录时间</div>
                            <div className="font-mono text-[11px] text-slate-700 mt-0.5 tabular-nums">
                              {loginTime.slice(5)}
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-2.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setIsChangingPassword((prev) => !prev);
                              setPasswordMsg(null);
                            }}
                            className="flex-1 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                            <span>修改密码</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePdaLogout('请选择或输入其他巡检员账号登录')}
                            className="flex-1 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <User className="w-3.5 h-3.5" />
                            <span>切换账号</span>
                          </button>
                        </div>

                        {isChangingPassword && (
                          <form
                            onSubmit={handlePasswordChangeSubmit}
                            className="pt-3 border-t border-slate-100 space-y-2.5 text-xs"
                          >
                            <input
                              type="password"
                              placeholder="原登录密码"
                              value={passwordForm.oldPwd}
                              onChange={(e) =>
                                setPasswordForm({ ...passwordForm, oldPwd: e.target.value })
                              }
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                            <input
                              type="password"
                              placeholder="新密码（不少于 6 位）"
                              value={passwordForm.newPwd}
                              onChange={(e) =>
                                setPasswordForm({ ...passwordForm, newPwd: e.target.value })
                              }
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                            <input
                              type="password"
                              placeholder="确认新密码"
                              value={passwordForm.confirmPwd}
                              onChange={(e) =>
                                setPasswordForm({
                                  ...passwordForm,
                                  confirmPwd: e.target.value,
                                })
                              }
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                            />
                            {passwordMsg && (
                              <div
                                className={`text-[11px] ${
                                  passwordMsg.type === 'error'
                                    ? 'text-rose-600'
                                    : 'text-emerald-700'
                                }`}
                              >
                                {passwordMsg.text}
                              </div>
                            )}
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setIsChangingPassword(false)}
                                className="flex-1 py-2 rounded-lg bg-slate-100 text-slate-600 font-medium cursor-pointer"
                              >
                                取消
                              </button>
                              <button
                                type="submit"
                                className="flex-1 py-2 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                              >
                                确认修改
                              </button>
                            </div>
                          </form>
                        )}
                      </div>

                      {/* 2. 读卡与采集设置 */}
                      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-xs">
                        <div className="px-4 py-2.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                          <Cpu className="w-3.5 h-3.5" />
                          <span>读卡与采集设置</span>
                        </div>

                        <div className="px-4 py-3 flex items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-medium text-slate-800">UHF 读卡功率</div>
                            <div className="text-[11px] text-slate-400">
                              调节手持机耳标感应识别距离
                            </div>
                          </div>
                          <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs shrink-0">
                            {(
                              [
                                { key: 'low', label: '近距' },
                                { key: 'standard', label: '标准' },
                                { key: 'high', label: '远距' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() => {
                                  setAppSettings((prev) => ({ ...prev, rfidPower: opt.key }));
                                  setSettingsNotice(`UHF 读卡功率已切换为「${opt.label}」模式`);
                                }}
                                className={`px-3 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                                  appSettings.rfidPower === opt.key
                                    ? 'bg-white text-emerald-700 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-700'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="px-4 py-3 flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <Volume2 className="w-4 h-4 text-slate-400" />
                            <div>
                              <div className="text-xs font-medium text-slate-800">
                                读卡提示音与震动
                              </div>
                              <div className="text-[11px] text-slate-400">
                                识读耳标成功时发出声振反馈
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={appSettings.soundAndVibrate}
                            onClick={() =>
                              setAppSettings((prev) => ({
                                ...prev,
                                soundAndVibrate: !prev.soundAndVibrate,
                              }))
                            }
                            className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                              appSettings.soundAndVibrate ? 'bg-emerald-600' : 'bg-slate-300'
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                                appSettings.soundAndVibrate ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        <div className="px-4 py-3 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-medium text-slate-800">
                              感应后自动加载档案
                            </div>
                            <div className="text-[11px] text-slate-400">
                              读取耳标后立即展示完整鹿只信息
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={appSettings.autoLoadOnScan}
                            onClick={() =>
                              setAppSettings((prev) => ({
                                ...prev,
                                autoLoadOnScan: !prev.autoLoadOnScan,
                              }))
                            }
                            className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                              appSettings.autoLoadOnScan ? 'bg-emerald-600' : 'bg-slate-300'
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                                appSettings.autoLoadOnScan ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {/* 3. 数据与通用设置 */}
                      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-xs">
                        <div className="px-4 py-2.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>数据与通用设置</span>
                        </div>

                        <div className="px-4 py-3 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-medium text-slate-800">
                              云端数据自动同步
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              上次同步：{appSettings.lastSyncTime.slice(5)}
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                const now = formatNowTime();
                                setAppSettings((prev) => ({ ...prev, lastSyncTime: now }));
                                setSettingsNotice(`已完成云端档案同步（${now.slice(11)}）`);
                              }}
                              className="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>同步</span>
                            </button>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={appSettings.autoCloudSync}
                              onClick={() =>
                                setAppSettings((prev) => ({
                                  ...prev,
                                  autoCloudSync: !prev.autoCloudSync,
                                }))
                              }
                              className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                                appSettings.autoCloudSync ? 'bg-emerald-600' : 'bg-slate-300'
                              }`}
                            >
                              <div
                                className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                                  appSettings.autoCloudSync ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        <div className="px-4 py-3 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-medium text-slate-800">
                              异常预警消息推送
                            </div>
                            <div className="text-[11px] text-slate-400">
                              体温异常与越界告警实时弹窗提醒
                            </div>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={appSettings.alarmPushAlert}
                            onClick={() =>
                              setAppSettings((prev) => ({
                                ...prev,
                                alarmPushAlert: !prev.alarmPushAlert,
                              }))
                            }
                            className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
                              appSettings.alarmPushAlert ? 'bg-emerald-600' : 'bg-slate-300'
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                                appSettings.alarmPushAlert ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        <div className="px-4 py-3 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-medium text-slate-800">界面字体大小</div>
                            <div className="text-[11px] text-slate-400">适配户外强光作业阅读</div>
                          </div>
                          <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs">
                            {(
                              [
                                { key: 'normal', label: '标准' },
                                { key: 'large', label: '大字' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() =>
                                  setAppSettings((prev) => ({ ...prev, fontSize: opt.key }))
                                }
                                className={`px-3 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                                  appSettings.fontSize === opt.key
                                    ? 'bg-white text-emerald-700 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-700'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setAppSettings((prev) => ({ ...prev, cacheSizeMb: 0 }));
                            setSettingsNotice('本地离线缓存已清理完成');
                          }}
                          className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer text-left"
                        >
                          <div className="flex items-center gap-2">
                            <Trash2 className="w-3.5 h-3.5 text-slate-400" />
                            <span className="text-xs font-medium text-slate-800">清理本地缓存</span>
                          </div>
                          <span className="text-xs font-mono text-slate-500 flex items-center gap-1">
                            {appSettings.cacheSizeMb.toFixed(1)} MB
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setSettingsNotice('当前已是最新版本 V2.6.0（Build 202612）')
                          }
                          className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer text-left"
                        >
                          <span className="text-xs font-medium text-slate-800">关于与版本更新</span>
                          <span className="text-xs font-mono text-slate-500 flex items-center gap-1">
                            V2.6.0
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                          </span>
                        </button>
                      </div>

                      {/* 4. 退出登录按钮 */}
                      <button
                        type="button"
                        onClick={() => handlePdaLogout('已安全退出当前账号，请重新登录')}
                        className="w-full py-2.5 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>退出登录</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* 底部导航栏（768×1280 竖屏平板触控适配） */}
                <div className="bg-white border-t border-slate-200 px-5 py-2 grid grid-cols-4 gap-2 text-xs text-slate-500 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileTab('scan')}
                    className={`py-2 rounded-xl flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      mobileTab === 'scan'
                        ? 'bg-emerald-50 text-emerald-700 font-bold'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <QrCode className="w-5 h-5" />
                    <span>PDA读卡</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileTab('home')}
                    className={`py-2 rounded-xl flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      mobileTab === 'home'
                        ? 'bg-emerald-50 text-emerald-700 font-bold'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <LayoutGrid className="w-5 h-5" />
                    <span>工作台</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHandlingPdaAlarm(null);
                      setMobileTab('alarms');
                    }}
                    className={`py-2 rounded-xl flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      mobileTab === 'alarms'
                        ? 'bg-rose-50 text-rose-600 font-bold'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="relative">
                      <Bell className="w-5 h-5" />
                      {pendingAlarms.length > 0 && (
                        <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 bg-rose-500 text-white rounded-full text-[10px] flex items-center justify-center font-mono">
                          {pendingAlarms.length}
                        </span>
                      )}
                    </div>
                    <span>预警</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileTab('settings')}
                    className={`py-2 rounded-xl flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      mobileTab === 'settings'
                        ? 'bg-emerald-50 text-emerald-700 font-bold'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <Settings className="w-5 h-5" />
                    <span>设置</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
