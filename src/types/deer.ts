export type DeerStatus = 'healthy' | 'warning' | 'sick' | 'estrus' | 'quarantine';
export type DeerArchiveStatus = '在栏' | '已售出';

export interface DeerRecord {
  id: string;
  deerCode: string; // 唯一鹿只识别编码（如 LC2026122801）
  earTagId: string; // E501-R1 RFID耳标
  name: string;
  breed: string;
  gender: '公' | '母' | '';
  birthMonth?: string; // 出生年月 (YYYY-MM)
  ageMonths?: number;
  weightKg?: number;
  houseId: string; // 圈舍编号
  houseName: string;
  penNo: string; // 栏位号
  status: DeerStatus;
  archiveStatus?: DeerArchiveStatus; // 档案状态：在栏 / 已售出（默认在栏）
  soldDate?: string; // 售出登记时间
  temperature?: number; // 皮下测温 °C
  dailySteps: number; // 计步数据
  activeHours: number; // 活跃小时数
  batteryLevel: number; // 耳标电量 %
  signalDbm: number; // RSSI信号
  lastReportTime: string;
  posX: number; // 相对地图坐标 0-100%
  posY: number;
  inSafeZone: boolean;
  rfidUid: string;
  entryDate: string;
  creator?: string; // 建档人
  batchNo: string;
  healthNote?: string;
  estrusScore: number; // 发情指数 0-100
  lastModifyCode?: string; // 最近一次PDA/后台修改编号
}

export type HouseArchiveDeerAction = 'transfer_target' | 'unassign' | 'keep_readonly';

export interface HouseModelBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface HouseInfo {
  id: string; // 鹿舍编号（规则：H + 年份 + 两位序号，如 H202603）
  name: string;
  type: '公鹿舍' | '母鹿舍' | '育成鹿舍' | '隔离/产房' | '综合鹿舍';
  capacity: number;
  currentCount: number;
  penCount?: number; // 栏位数量
  manager?: string; // 责任饲养员/负责人
  note?: string; // 鹿舍备注说明
  buildingId?: string; // 关联三维地图主体建筑编号
  buildingName?: string; // 关联三维地图主体建筑名称
  modelBounds?: HouseModelBounds; // 主体建筑三维范围坐标
  modelX?: number; // 建筑中心点三维 X 坐标
  modelY?: number; // 建筑中心点三维 Y 坐标
  modelZ?: number; // 建筑中心点三维 Z 坐标
  mapX?: number; // 地图百分比 X (0-100)
  mapY?: number; // 地图百分比 Y (0-100)
  tempSensorId: string;
  cameraIds: string[];
  hostId: string; // 测温/定位基站ID（兼容单值展示与搜索）
  hostIds?: string[]; // 关联定位基站ID列表（支持多选）
  temperature: number;
  humidity: number;
  nh3: number; // 氨气 ppm
  h2s: number; // 硫化氢 ppm
  co2: number; // 二氧化碳 ppm
  n2: number; // 氮气 %
  ch4: number; // 甲烷 ppm
  pm25: number;
  status: 'normal' | 'warning' | 'danger';
  archived?: boolean;
  archivedAt?: string;
  archiveReason?: string;
  archiveOperator?: string;
  archiveDeerAction?: HouseArchiveDeerAction;
  archiveTargetHouseName?: string;
  archiveHandledCount?: number;
}

export interface DeviceInfo {
  id: string;
  name: string;
  code: string;
  category: '环境设备' | '可视化设备' | 'PDA设备' | '耳标设备' | '其他设备';
  baseName: string;
  houseId?: string;
  houseName: string;
  installLocation?: string; // 安装位置
  modelX?: number; // 三维模型 X 坐标
  modelY?: number; // 三维模型 Y 坐标（高程）
  modelZ?: number; // 三维模型 Z 坐标
  mapX?: number; // 地图百分比 X (0-100)
  mapY?: number; // 地图百分比 Y (0-100)
  slotNo?: string; // 机位号
  type: string;
  model: string;
  status: 'online' | 'offline' | 'alert';
  enabled?: boolean; // 是否启用（用于通道读卡器外出/回栏统计开关等）
  battery?: number;
  signalStrength?: number;
  ip?: string;
  firmwareVersion: string;
  lastActive: string;
  extraData?: Record<string, any>;
}

export interface SensorDataRecord {
  id: string;
  seq: number;
  baseName: string;
  houseName: string;
  deviceCode: string;
  deviceName: string;
  deviceType: string;
  temp?: number;
  humidity?: number;
  nh3?: number;
  n2?: number;
  h2s?: number;
  co2?: number;
  ch4?: number;
  pm25?: number;
  streamUrl?: string;
  streamFps?: number;
  pdaChangedData?: string;
  pdaOperator?: string;
  pdaModifyCode?: string;
  earTagTemp?: number;
  earTagSteps?: number;
  earTagLocation?: string;
  otherData?: string;
  timestamp: string;
}

export interface AlarmDisposalLog {
  id: string;
  time: string;
  operator: string;
  actionType: '推送通知' | '过程记录' | '处理闭环' | '标记误报';
  content: string;
}

export interface AlarmItem {
  id: string;
  title: string;
  level: 'CRITICAL' | 'WARNING' | 'INFO'; // 紧急(高)/重要(中)/提醒(低)
  sourceType: '鹿只体温异常' | '鹿舍气体检测异常' | '越界告警' | '鹿只运动步数异常告警' | '人员闯入管理';
  strategyId?: string; // 触发策略编号（如 STR-01）
  strategyVersion?: string; // 触发策略版本号（如 V2.0）
  strategyName?: string; // 触发策略名称
  houseName: string; // 关联鹿舍/场区
  areaName?: string; // 发生区域（具体栏位/通道/边界）
  targetObject?: string; // 告警对象（如鹿只名称或监测点）
  deviceCode?: string; // 关联设备编号（耳标号/传感器号/基站号）
  deerTagId?: string;
  description: string;
  occurredTime: string;
  status: 'pending' | 'resolved' | 'false_positive';
  channel: ('APP' | 'SMS' | 'WECHAT')[];
  pushedTo?: string[]; // 推送接收人姓名列表
  disposalLogs?: AlarmDisposalLog[]; // 处置过程时间线记录
  handler?: string;
  handleTime?: string;
  handleAction?: string;
  handleResult?: string;
  falsePositiveReason?: string;
  snapshotUrl?: string;
}

export type AlarmStrategyType =
  | '鹿只体温异常'
  | '鹿舍气体检测异常'
  | '越界告警'
  | '鹿只运动步数异常告警'
  | '人员闯入管理';

export type AlarmLevelLabel = '低' | '中' | '高';

export type AlarmConditionOperator = '>' | '>=' | '<' | '<=' | '=';

export type AlarmNotifyMethod = 'sms';

export type EscalationTimeUnit = '秒' | '分钟' | '小时';

export interface AlarmScopeCondition {
  id: string;
  field: string; // 区域类型 / 鹿只范围字段
  operator: '是' | '不是';
  value: string;
}

export interface AlarmEscalationRule {
  level: AlarmLevelLabel;
  target: string; // 通知对象
  countdownValue?: number; // 触发升级倒计时数值（高级别无需升级）
  countdownUnit?: EscalationTimeUnit; // 触发升级倒计时单位
}

export interface AlarmTriggerCondition {
  id: string;
  conditionField: string; // 策略条件指标名称
  operator: AlarmConditionOperator; // 策略条件运算符
  threshold: number; // 策略条件阈值
  unit: string; // 单位（℃ / ppm / % / μg/m³ / 次 / 步）
}

export interface AlarmRuleVersionRecord {
  version: string; // 如 V1.0, V2.0
  savedAt: string; // 保存时间 YYYY-MM-DD HH:mm:ss
  changeSummary: string; // 本次变更说明
  snapshot: {
    name: string;
    strategyType: AlarmStrategyType;
    alarmLevel: AlarmLevelLabel;
    areaConditions: AlarmScopeCondition[];
    deerConditions: AlarmScopeCondition[];
    conditionField: string;
    operator: AlarmConditionOperator;
    threshold: number;
    unit: string;
    conditions?: AlarmTriggerCondition[]; // 多条件并行判定（逻辑关系：且）
    conditionLogic?: 'AND';
    escalations: AlarmEscalationRule[];
    notifyMethods: AlarmNotifyMethod[];
    repeatAlarm: boolean;
    repeatIntervalMinutes?: number;
    effectiveCycle: 'permanent' | 'custom';
    customStartDate?: string;
    customEndDate?: string;
    customTimeRange?: string;
    customPollingTimes?: string[];
    linkedDeviceCategory?: 'ear_tag' | 'env' | 'passage_reader' | 'camera';
    linkedDeviceIds?: string[];
    linkedDeviceNames?: string[];
    enabled: boolean;
  };
}

export interface AlarmRule {
  id: string;
  version: string; // 当前生效版本号，如 V1.0, V2.0
  name: string; // 告警策略名称
  strategyType: AlarmStrategyType; // 策略类型
  alarmLevel: AlarmLevelLabel; // 告警级别：低 / 中 / 高
  areaConditions: AlarmScopeCondition[]; // 区域范围（并且条件）
  deerConditions: AlarmScopeCondition[]; // 鹿只范围（并且条件）
  conditionField: string; // 主策略条件指标名称（兼容单条件展示）
  operator: AlarmConditionOperator; // 主策略条件运算符
  threshold: number; // 主策略条件阈值
  unit: string; // 主策略条件单位（℃ / ppm / 分钟 / 次 / 米 / 步）
  conditions?: AlarmTriggerCondition[]; // 全部策略判定条件（多条件并行，逻辑关系为「且」）
  conditionLogic?: 'AND'; // 多条件逻辑关系（固定为 AND / 且）
  escalations: AlarmEscalationRule[]; // 通知人员（低/中/高三级）
  notifyMethods: AlarmNotifyMethod[]; // 通知方式（发送短信通知）
  repeatAlarm: boolean; // 告警间隔：是否重复告警
  repeatIntervalMinutes?: number; // 重复告警间隔（分钟）
  effectiveCycle: 'permanent' | 'custom'; // 生效周期：永久 / 自定义
  customStartDate?: string; // 自定义开始日期 YYYY-MM-DD
  customEndDate?: string; // 自定义结束日期 YYYY-MM-DD
  customTimeRange?: string; // 自定义每日轮询时间点展示文本（兼容旧字段）
  customPollingTimes?: string[]; // 自定义每日轮询时间点列表 HH:mm
  linkedDeviceCategory?: 'ear_tag' | 'env' | 'passage_reader' | 'camera'; // 联动设备类别
  linkedDeviceIds?: string[]; // 关联设备编号列表（为空表示全部该类设备）
  linkedDeviceNames?: string[]; // 关联设备显示名称列表
  enabled: boolean; // 状态：启用 / 禁用
  createdAt: string; // 创建时间 YYYY-MM-DD HH:mm:ss
  updatedAt: string; // 最近修改时间 YYYY-MM-DD HH:mm:ss
  versionHistory?: AlarmRuleVersionRecord[]; // 版本历史记录
}

export interface FenceZone {
  id: string;
  name: string;
  points: { x: number; y: number }[];
  color: string;
  status: 'active' | 'warning';
  alertCount: number;
}

export type ElectronicFenceType = '作业区' | '放牧区' | '禁入区' | '隔离区' | '危险区';

export type ElectronicFenceShape = '自定义' | '矩形' | '圆形';

export interface ElectronicFencePoint {
  x: number; // 地图百分比 X (0-100)
  y: number; // 地图百分比 Y (0-100)
}

export interface ElectronicFenceCircle {
  cx: number;
  cy: number;
  radius: number; // 百分比半径
}

export interface ElectronicFenceDeviceRef {
  id: string;
  code: string;
  name: string;
  category: string;
  location: string;
  status: 'online' | 'offline' | 'alert';
}

export interface ElectronicFenceRecord {
  id: string;
  code: string; // 围栏编号，如 WL202611030001
  name: string; // 围栏名称
  fenceType: ElectronicFenceType; // 围栏类型
  color: string; // 围栏颜色 HEX，如 #ef4444
  shape: ElectronicFenceShape; // 围栏形状：自定义 / 矩形 / 圆形
  enabled: boolean; // 启用状态：true 启用 / false 禁用
  createdAt: string; // 创建时间 YYYY-MM-DD HH:mm:ss
  points: ElectronicFencePoint[]; // 自定义多边形顶点或矩形四角点
  circle?: ElectronicFenceCircle; // 圆形围栏圆心与半径
  associatedDevices: ElectronicFenceDeviceRef[]; // 关联设备信息
}

export interface TransferRecord {
  id: string;
  tagId: string;
  deerName: string;
  fromHouse: string;
  toHouse: string;
  transferType: '常规调群' | '发情配种' | '病患隔离' | '断奶分群';
  operator: string;
  transferTime: string;
  reason: string;
  status: '已生效' | '待确认';
}

// ===== 南平庭春鹿业场景新增核心数据模型 =====

export type QuadCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface CameraPoint {
  id: string;
  code: string;
  name: string;
  houseId?: string;
  zone: string;
  locationDesc: string;
  installLocation?: string; // 安装位置
  x: number; // 地图百分比 X (0-100)
  y: number; // 地图百分比 Y (0-100)
  modelX?: number; // 三维模型 X 坐标
  modelY?: number; // 三维模型 Y 坐标（高程）
  modelZ?: number; // 三维模型 Z 坐标
  status: 'online' | 'offline' | 'alert';
  username?: string; // 登录名
  password?: string; // 登录密码
  apiUrl?: string; // API 接口
  streamUrl: string; // 输入流地址
  outputStreamUrl?: string; // 输出流地址
  playUrl?: string; // 播放地址
  snapshotImage: string;
  fps: number;
  resolution: string;
  aiTag: string;
  ip: string;
  cameraType?: '高清球机(PTZ)' | '固定枪机' | '双光热成像';
  ptzSupported?: boolean;
}

export interface QuadVideoConfig {
  cameraIds: [string, string, string, string];
  corner: QuadCorner;
  visible: boolean;
}

export interface PassageTimeConfig {
  morningStart: string; // 例如 "08:00"
  morningEnd: string;   // 例如 "09:00"
  eveningStart: string; // 例如 "17:00"
  eveningEnd: string;   // 例如 "18:00"
}

export interface PassageReadRecord {
  id: string;
  earTagId: string;
  deerName: string;
  readTime: string; // "HH:mm:ss"
  date: string;     // "YYYY-MM-DD"
  readerCode: string;
  antennaPort: number;
  rssi: number;
}

export interface BaseStationZone {
  id: string;
  code: string;
  name: string;
  installLocation?: string; // 基站安装位置
  modelX?: number; // 三维模型 X 坐标
  modelY?: number; // 三维模型 Y 坐标（高程）
  modelZ?: number; // 三维模型 Z 坐标
  shortLabel: string;
  zoneType: 'house' | 'mountain';
  houseId?: string;
  x: number;
  y: number;
  perceivedCount: number;
  capacity?: number;
  statusColor: 'emerald' | 'cyan' | 'amber' | 'rose';
  lastSyncHour: string;
  sampleTagIds: string[];
  model?: string;
  coverageRadiusM?: number;
  powerSupply?: '市电220V' | '太阳能+锂电' | 'PoE供电';
  commMode?: '4G CAT.1' | 'LoRaWAN' | '以太网';
  syncIntervalMin?: number;
  status?: 'online' | 'offline' | 'alert';
}

export interface DeerBreedRecord {
  id: string;
  code: string; // 鹿种编号
  name: string; // 鹿种名称
  createdAt: string; // 创建时间
  description: string; // 描述
}

export interface PdaModificationRecord {
  id: string;
  modifyCode: string; // 后台同步下发的修改编号，如 MOD-20261202-001
  source?: 'system' | 'pda'; // 修改来源：系统后台或 PDA 终端
  deerId?: string;
  earTagId: string;
  deerName: string;
  operator: string;
  pdaCode: string;
  changes: Array<{ field: string; before: string; after: string }>;
  timestamp: string;
  syncStatus: '已同步云端';
}
