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
} from '../types/deer';
import camFeedHouse1Img from '../assets/images/cam_feed_house1_1796264020846.jpg';
import camFeedHouse2Img from '../assets/images/cam_feed_house2_1796264021730.jpg';
import camFeedPassageImg from '../assets/images/cam_feed_passage_1796264023262.jpg';
import camFeedMountainImg from '../assets/images/cam_feed_mountain_1796264023944.jpg';
import { FARM_MODEL_BUILDINGS } from './farmModelBuildings';

// 已生成的高清真实监控场景底图资源（通过 Vite 静态资源导入确保线上打包路径正确）
export const CAMERA_FEED_IMAGES = {
  house1: camFeedHouse1Img,
  house2: camFeedHouse2Img,
  passage: camFeedPassageImg,
  mountain: camFeedMountainImg,
};

const houseBuildingBinding = (buildingId: string) => {
  const b = FARM_MODEL_BUILDINGS.find((item) => item.buildingId === buildingId);
  if (!b) return {};
  return {
    buildingId: b.buildingId,
    buildingName: b.buildingName,
    modelBounds: { ...b.bounds },
    modelX: b.center.x,
    modelY: b.center.y,
    modelZ: b.center.z,
    mapX: b.mapX,
    mapY: b.mapY,
  };
};

// 鹿舍基础配置（编号规则：H + 年份 + 两位序号，如 H202603）
export const initialHouses: HouseInfo[] = [
  {
    id: 'H202601',
    name: '1号特级种公鹿舍',
    type: '公鹿舍',
    capacity: 60,
    currentCount: 52,
    penCount: 12,
    manager: '张班长',
    note: '配备防顶撞分栏与双路AI高清球机监控',
    ...houseBuildingBinding('BLD-01'),
    tempSensorId: 'ENV-BOX-01',
    cameraIds: ['CAM-01', 'CAM-02'],
    hostId: 'BS-H01',
    hostIds: ['BS-H01'],
    temperature: 18.5,
    humidity: 58,
    nh3: 8.2,
    h2s: 1.1,
    co2: 680,
    n2: 78.1,
    ch4: 12.4,
    pm25: 22,
    status: 'normal',
    archived: false,
  },
  {
    id: 'H202602',
    name: '2号繁育母鹿舍',
    type: '母鹿舍',
    capacity: 70,
    currentCount: 65,
    penCount: 14,
    manager: '王组长',
    note: '发情行为AI高频识别区，联动产房监测',
    ...houseBuildingBinding('BLD-02'),
    tempSensorId: 'ENV-BOX-02',
    cameraIds: ['CAM-03', 'CAM-04'],
    hostId: 'BS-H02',
    hostIds: ['BS-H02'],
    temperature: 19.8,
    humidity: 62,
    nh3: 11.4,
    h2s: 1.8,
    co2: 740,
    n2: 78.0,
    ch4: 16.2,
    pm25: 26,
    status: 'normal',
    archived: false,
  },
  {
    id: 'H202603',
    name: '3号优质育成鹿舍',
    type: '育成鹿舍',
    capacity: 60,
    currentCount: 58,
    penCount: 12,
    manager: '李海波',
    note: '育成期分群与体格发育重点监测区',
    ...houseBuildingBinding('BLD-03'),
    tempSensorId: 'ENV-BOX-03',
    cameraIds: ['CAM-05'],
    hostId: 'BS-H03',
    hostIds: ['BS-H03'],
    temperature: 21.2,
    humidity: 65,
    nh3: 16.8, // 偏高警示
    h2s: 2.9,
    co2: 890,
    n2: 77.9,
    ch4: 28.5,
    pm25: 35,
    status: 'warning',
    archived: false,
  },
  {
    id: 'H202604',
    name: '4号健康观察与隔离舍',
    type: '隔离/产房',
    capacity: 30,
    currentCount: 25,
    penCount: 8,
    manager: '李兽医',
    note: '独立负压通风特护栏位，用于发热隔离与产仔护理',
    ...houseBuildingBinding('BLD-04'),
    tempSensorId: 'ENV-BOX-04',
    cameraIds: ['CAM-06'],
    hostId: 'BS-H04',
    hostIds: ['BS-H04'],
    temperature: 20.1,
    humidity: 55,
    nh3: 6.5,
    h2s: 0.8,
    co2: 620,
    n2: 78.2,
    ch4: 9.6,
    pm25: 18,
    status: 'normal',
    archived: false,
  },
];

// 全场12台高清摄像机具体点位分布（覆盖4栋鹿舍、通道识别走道、后山放牧外围及322国道场区大门）
export const initialCameraPoints: CameraPoint[] = [
  {
    id: 'CAM-01',
    code: 'IPC-AI-4K-001',
    name: '1号种公鹿舍·东侧采食槽球机',
    houseId: 'H202601',
    zone: '1号特级种公鹿舍',
    locationDesc: '1号舍东侧屋梁 3.8m 高位',
    installLocation: '1号舍东侧屋梁 3.8m 高位',
    x: 38,
    y: 35,
    status: 'online',
    username: 'admin',
    password: 'Tc@202601',
    apiUrl: 'http://192.168.20.101/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.101/live/cam_01.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_01',
    playUrl: 'https://stream.tingchun.cn/hls/cam_01.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.house1,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '鹿群采食/顶撞行为识别',
    ip: '192.168.20.101',
  },
  {
    id: 'CAM-02',
    code: 'IPC-AI-4K-002',
    name: '1号种公鹿舍·西侧运动栏枪机',
    houseId: 'H202601',
    zone: '1号特级种公鹿舍',
    locationDesc: '1号舍西侧檐角 3.5m',
    installLocation: '1号舍西侧檐角 3.5m',
    x: 44,
    y: 41,
    status: 'online',
    username: 'admin',
    password: 'Tc@202602',
    apiUrl: 'http://192.168.20.102/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.102/live/cam_02.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_02',
    playUrl: 'https://stream.tingchun.cn/hls/cam_02.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.house1,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '种公鹿茸角状态巡检',
    ip: '192.168.20.102',
  },
  {
    id: 'CAM-03',
    code: 'IPC-AI-4K-003',
    name: '2号繁育母鹿舍·北侧全景球机',
    houseId: 'H202602',
    zone: '2号繁育母鹿舍',
    locationDesc: '2号舍北侧中心穹顶 4.0m',
    installLocation: '2号舍北侧中心穹顶 4.0m',
    x: 50,
    y: 35,
    status: 'online',
    username: 'admin',
    password: 'Tc@202603',
    apiUrl: 'http://192.168.20.103/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.103/live/cam_03.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_03',
    playUrl: 'https://stream.tingchun.cn/hls/cam_03.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.house2,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '母鹿发情爬跨AI识别',
    ip: '192.168.20.103',
  },
  {
    id: 'CAM-04',
    code: 'IPC-AI-4K-004',
    name: '2号繁育母鹿舍·南侧休息区枪机',
    houseId: 'H202602',
    zone: '2号繁育母鹿舍',
    locationDesc: '2号舍南侧走廊立柱 3.2m',
    installLocation: '2号舍南侧走廊立柱 3.2m',
    x: 55,
    y: 41,
    status: 'online',
    username: 'admin',
    password: 'Tc@202604',
    apiUrl: 'http://192.168.20.104/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.104/live/cam_04.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_04',
    playUrl: 'https://stream.tingchun.cn/hls/cam_04.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.house2,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '卧息反刍监测',
    ip: '192.168.20.104',
  },
  {
    id: 'CAM-05',
    code: 'IPC-AI-4K-005',
    name: '3号育成鹿舍·主通道监控球机',
    houseId: 'H202603',
    zone: '3号优质育成鹿舍',
    locationDesc: '3号舍东入口立杆 3.6m',
    installLocation: '3号舍东入口立杆 3.6m',
    x: 41,
    y: 52,
    status: 'online',
    username: 'admin',
    password: 'Tc@202605',
    apiUrl: 'http://192.168.20.105/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.105/live/cam_05.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_05',
    playUrl: 'https://stream.tingchun.cn/hls/cam_05.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.house2,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '育成群活跃度分析',
    ip: '192.168.20.105',
  },
  {
    id: 'CAM-06',
    code: 'IPC-AI-4K-006',
    name: '4号观察隔离舍·特护监控球机',
    houseId: 'H202604',
    zone: '4号健康观察与隔离舍',
    locationDesc: '4号隔离舍屋顶支架 3.4m',
    installLocation: '4号隔离舍屋顶支架 3.4m',
    x: 50,
    y: 52,
    status: 'alert',
    username: 'admin',
    password: 'Tc@202606',
    apiUrl: 'http://192.168.20.106/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.106/live/cam_06.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_06',
    playUrl: 'https://stream.tingchun.cn/hls/cam_06.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.house1,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '病鹿隔离特护看守',
    ip: '192.168.20.106',
  },
  {
    id: 'CAM-07',
    code: 'IPC-AI-4K-007',
    name: '主走道通道识别门禁·俯拍球机',
    zone: '主走道通道识别区',
    locationDesc: 'RFID通道识别龙门架正上方 4.2m',
    installLocation: 'RFID通道识别龙门架正上方 4.2m',
    x: 46,
    y: 26,
    status: 'online',
    username: 'admin',
    password: 'Tc@202607',
    apiUrl: 'http://192.168.20.107/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.107/live/cam_07.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_07',
    playUrl: 'https://stream.tingchun.cn/hls/cam_07.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.passage,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '外出/回栏通行复核抓拍',
    ip: '192.168.20.107',
  },
  {
    id: 'CAM-08',
    code: 'IPC-AI-4K-008',
    name: '后山生态放牧区·北坡全景球机',
    zone: '后山放牧外围区',
    locationDesc: '后山北坡茶山界桩立杆 6.0m',
    installLocation: '后山北坡茶山界桩立杆 6.0m',
    x: 49,
    y: 13,
    status: 'online',
    username: 'admin',
    password: 'Tc@202608',
    apiUrl: 'http://192.168.20.108/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.108/live/cam_08.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_08',
    playUrl: 'https://stream.tingchun.cn/hls/cam_08.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.mountain,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '后山放牧鹿群广域巡检',
    ip: '192.168.20.108',
  },
  {
    id: 'CAM-09',
    code: 'IPC-AI-4K-009',
    name: '后山生态放牧区·西麓林道球机',
    zone: '后山放牧外围区',
    locationDesc: '后山西侧松林防护网立杆 5.5m',
    installLocation: '后山西侧松林防护网立杆 5.5m',
    x: 27,
    y: 19,
    status: 'online',
    username: 'admin',
    password: 'Tc@202609',
    apiUrl: 'http://192.168.20.109/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.109/live/cam_09.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_09',
    playUrl: 'https://stream.tingchun.cn/hls/cam_09.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.mountain,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '后山西界防越界警戒',
    ip: '192.168.20.109',
  },
  {
    id: 'CAM-10',
    code: 'IPC-AI-4K-010',
    name: '后山生态放牧区·东坡饮水点球机',
    zone: '后山放牧外围区',
    locationDesc: '后山东侧生态饮水池旁 5.0m',
    installLocation: '后山东侧生态饮水池旁 5.0m',
    x: 72,
    y: 20,
    status: 'online',
    username: 'admin',
    password: 'Tc@202610',
    apiUrl: 'http://192.168.20.110/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.110/live/cam_10.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_10',
    playUrl: 'https://stream.tingchun.cn/hls/cam_10.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.mountain,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '后山饮水点鹿群清点',
    ip: '192.168.20.110',
  },
  {
    id: 'CAM-11',
    code: 'IPC-AI-4K-011',
    name: '饲料车间与场内环道枪机',
    zone: '综合办公与饲料区',
    locationDesc: '饲料库房东墙角 4.0m',
    installLocation: '饲料库房东墙角 4.0m',
    x: 56,
    y: 62,
    status: 'online',
    username: 'admin',
    password: 'Tc@202611',
    apiUrl: 'http://192.168.20.111/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.111/live/cam_11.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_11',
    playUrl: 'https://stream.tingchun.cn/hls/cam_11.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.house1,
    fps: 25,
    resolution: '2560×1440',
    aiTag: '场内物资与车辆巡控',
    ip: '192.168.20.111',
  },
  {
    id: 'CAM-12',
    code: 'IPC-AI-4K-012',
    name: '鹿场大门及322国道出入口球机',
    zone: '厂区大门安防区',
    locationDesc: '庭春鹿业大门门卫立杆 5.2m',
    installLocation: '庭春鹿业大门门卫立杆 5.2m',
    x: 46,
    y: 74,
    status: 'online',
    username: 'admin',
    password: 'Tc@202612',
    apiUrl: 'http://192.168.20.112/ISAPI/System/deviceInfo',
    streamUrl: 'rtsp://192.168.20.112/live/cam_12.h265',
    outputStreamUrl: 'rtmp://192.168.20.10:1935/live/cam_12',
    playUrl: 'https://stream.tingchun.cn/hls/cam_12.m3u8',
    snapshotImage: CAMERA_FEED_IMAGES.passage,
    fps: 30,
    resolution: '2560×1440',
    aiTag: '出入口安防与防逃预警',
    ip: '192.168.20.112',
  },
];

// 默认四宫格配置（后台可修改哪4个摄像机及摆放角落）
export const initialQuadVideoConfig: QuadVideoConfig = {
  cameraIds: ['CAM-01', 'CAM-03', 'CAM-07', 'CAM-08'],
  corner: 'bottom-right',
  visible: true,
};

// 通道识别器默认时间段配置（后台可修改）
export const initialPassageTimeConfig: PassageTimeConfig = {
  morningStart: '08:00',
  morningEnd: '09:00',
  eveningStart: '17:00',
  eveningEnd: '18:00',
};

// 生成通道识别器当日原始识读流水（两台通道读卡器：主走道外出88头、西侧辅道外出22头，含多天线重复识读）
export const generateInitialPassageLogs = (): PassageReadRecord[] => {
  const logs: PassageReadRecord[] = [];
  const today = new Date().toISOString().split('T')[0];

  // 1) 主走道通道读卡器 (RFID-PASS-4CH) 上午外出 88 头（E2026-0001 ~ E2026-0088）
  for (let i = 1; i <= 88; i++) {
    const tagId = `E2026-${String(i).padStart(4, '0')}`;
    const min = Math.floor((i / 88) * 52) + 3; // 08:03 ~ 08:55
    const sec = (i * 17) % 60;
    const readTime = `08:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    logs.push({
      id: `PL-AM-R1-${i}-A`,
      earTagId: tagId,
      deerName: `梅花鹿-${i <= 52 ? '雄' : '雌'}-${String(i).padStart(3, '0')}号`,
      readTime,
      date: today,
      readerCode: 'RFID-PASS-4CH',
      antennaPort: (i % 4) + 1,
      rssi: -42 - (i % 15),
    });

    if (i % 3 !== 0) {
      const dupSec = (sec + 4) % 60;
      const dupMin = sec + 4 >= 60 ? Math.min(59, min + 1) : min;
      logs.push({
        id: `PL-AM-R1-${i}-B`,
        earTagId: tagId,
        deerName: `梅花鹿-${i <= 52 ? '雄' : '雌'}-${String(i).padStart(3, '0')}号`,
        readTime: `08:${String(dupMin).padStart(2, '0')}:${String(dupSec).padStart(2, '0')}`,
        date: today,
        readerCode: 'RFID-PASS-4CH',
        antennaPort: ((i + 1) % 4) + 1,
        rssi: -45 - (i % 12),
      });
    }
  }

  // 2) 西侧辅道通道读卡器 (RFID-PASS-4CH-02) 上午外出 22 头（E2026-0089 ~ E2026-0110）
  for (let i = 89; i <= 110; i++) {
    const idx = i - 88;
    const tagId = `E2026-${String(i).padStart(4, '0')}`;
    const min = Math.floor((idx / 22) * 48) + 5; // 08:05 ~ 08:53
    const sec = (i * 13) % 60;
    const readTime = `08:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    logs.push({
      id: `PL-AM-R2-${i}-A`,
      earTagId: tagId,
      deerName: `梅花鹿-雌-${String(i).padStart(3, '0')}号`,
      readTime,
      date: today,
      readerCode: 'RFID-PASS-4CH-02',
      antennaPort: (i % 4) + 1,
      rssi: -43 - (i % 12),
    });

    if (idx % 2 === 0) {
      const dupSec = (sec + 4) % 60;
      const dupMin = sec + 4 >= 60 ? Math.min(59, min + 1) : min;
      logs.push({
        id: `PL-AM-R2-${i}-B`,
        earTagId: tagId,
        deerName: `梅花鹿-雌-${String(i).padStart(3, '0')}号`,
        readTime: `08:${String(dupMin).padStart(2, '0')}:${String(dupSec).padStart(2, '0')}`,
        date: today,
        readerCode: 'RFID-PASS-4CH-02',
        antennaPort: ((i + 1) % 4) + 1,
        rssi: -46 - (i % 10),
      });
    }
  }

  // 非高峰时段偶发读取（验证修改时段后动态纳入/剔除）
  [
    { idx: 111, time: '09:08:12', readerCode: 'RFID-PASS-4CH' },
    { idx: 112, time: '09:12:45', readerCode: 'RFID-PASS-4CH-02' },
    { idx: 113, time: '16:52:18', readerCode: 'RFID-PASS-4CH' },
    { idx: 114, time: '18:06:30', readerCode: 'RFID-PASS-4CH-02' },
  ].forEach((extra, k) => {
    const tagId = `E2026-${String(extra.idx).padStart(4, '0')}`;
    logs.push({
      id: `PL-EXTRA-${k + 1}`,
      earTagId: tagId,
      deerName: `梅花鹿-雌-${String(extra.idx).padStart(3, '0')}号`,
      readTime: extra.time,
      date: today,
      readerCode: extra.readerCode,
      antennaPort: 2,
      rssi: -49,
    });
  });

  // 傍晚时段 17:00-18:00 放牧回栏：主走道回栏 84 头 + 西侧辅道回栏 20 头
  for (let i = 1; i <= 84; i++) {
    const tagId = `E2026-${String(i).padStart(4, '0')}`;
    const min = Math.floor((i / 84) * 50) + 4; // 17:04 ~ 17:54
    const sec = (i * 23) % 60;
    const readTime = `17:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    logs.push({
      id: `PL-PM-R1-${i}-A`,
      earTagId: tagId,
      deerName: `梅花鹿-${i <= 52 ? '雄' : '雌'}-${String(i).padStart(3, '0')}号`,
      readTime,
      date: today,
      readerCode: 'RFID-PASS-4CH',
      antennaPort: (i % 4) + 1,
      rssi: -44 - (i % 14),
    });

    if (i % 2 === 0) {
      const dupSec = (sec + 3) % 60;
      const dupMin = sec + 3 >= 60 ? Math.min(59, min + 1) : min;
      logs.push({
        id: `PL-PM-R1-${i}-B`,
        earTagId: tagId,
        deerName: `梅花鹿-${i <= 52 ? '雄' : '雌'}-${String(i).padStart(3, '0')}号`,
        readTime: `17:${String(dupMin).padStart(2, '0')}:${String(dupSec).padStart(2, '0')}`,
        date: today,
        readerCode: 'RFID-PASS-4CH',
        antennaPort: ((i + 2) % 4) + 1,
        rssi: -46 - (i % 10),
      });
    }
  }

  for (let i = 89; i <= 108; i++) {
    const idx = i - 88;
    const tagId = `E2026-${String(i).padStart(4, '0')}`;
    const min = Math.floor((idx / 20) * 46) + 6; // 17:06 ~ 17:52
    const sec = (i * 19) % 60;
    const readTime = `17:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    logs.push({
      id: `PL-PM-R2-${i}-A`,
      earTagId: tagId,
      deerName: `梅花鹿-雌-${String(i).padStart(3, '0')}号`,
      readTime,
      date: today,
      readerCode: 'RFID-PASS-4CH-02',
      antennaPort: (i % 4) + 1,
      rssi: -45 - (i % 10),
    });
  }

  return logs.sort((a, b) => b.readTime.localeCompare(a.readTime));
};

// 定位基站分区配置（每栋鹿舍1台 + 后山外围环状部署6台定位基站，整点每小时感知鹿只数量，船厂风色块+数量展示）
export const initialBaseStationZones: BaseStationZone[] = [
  // 4栋鹿舍定位基站
  {
    id: 'BS-H01',
    code: 'HOST-4G-BT52-01',
    name: '1号特级种公鹿舍基站',
    installLocation: '1号特级种公鹿舍',
    shortLabel: '1号种公鹿舍',
    zoneType: 'house',
    houseId: 'H202601',
    x: 40,
    y: 38,
    status: 'online',
    perceivedCount: 49,
    capacity: 60,
    statusColor: 'cyan',
    lastSyncHour: '10:00',
    sampleTagIds: ['E2026-0001', 'E2026-0002', 'E2026-0008', 'E2026-0015'],
  },
  {
    id: 'BS-H02',
    code: 'HOST-4G-BT52-02',
    name: '2号繁育母鹿舍基站',
    installLocation: '2号繁育母鹿舍',
    shortLabel: '2号繁育母鹿舍',
    zoneType: 'house',
    houseId: 'H202602',
    x: 52,
    y: 38,
    status: 'online',
    perceivedCount: 61,
    capacity: 70,
    statusColor: 'emerald',
    lastSyncHour: '10:00',
    sampleTagIds: ['E2026-0053', 'E2026-0060', 'E2026-0068', 'E2026-0082'],
  },
  {
    id: 'BS-H03',
    code: 'HOST-4G-BT52-03',
    name: '3号优质育成鹿舍基站',
    installLocation: '3号优质育成鹿舍',
    shortLabel: '3号育成鹿舍',
    zoneType: 'house',
    houseId: 'H202603',
    x: 42,
    y: 50,
    status: 'online',
    perceivedCount: 56,
    capacity: 60,
    statusColor: 'amber',
    lastSyncHour: '10:00',
    sampleTagIds: ['E2026-0118', 'E2026-0125', 'E2026-0140', 'E2026-0155'],
  },
  {
    id: 'BS-H04',
    code: 'HOST-4G-BT52-04',
    name: '4号观察与隔离舍基站',
    installLocation: '4号观察与隔离舍',
    shortLabel: '4号观察隔离舍',
    zoneType: 'house',
    houseId: 'H202604',
    x: 52,
    y: 50,
    status: 'online',
    perceivedCount: 22,
    capacity: 30,
    statusColor: 'rose',
    lastSyncHour: '10:00',
    sampleTagIds: ['E2026-0038', 'E2026-0178', 'E2026-0185'],
  },

  // 后山外围一圈定位基站（6台形成环山感知圈）
  {
    id: 'BS-M01',
    code: 'HOST-4G-BT52-05',
    name: '后山西坡林缘基站',
    installLocation: '后山西坡林缘',
    shortLabel: '后山西坡',
    zoneType: 'mountain',
    x: 24,
    y: 26,
    status: 'online',
    perceivedCount: 3,
    statusColor: 'emerald',
    lastSyncHour: '10:00',
    sampleTagIds: ['E2026-0019', 'E2026-0024', 'E2026-0065'],
  },
  {
    id: 'BS-M02',
    code: 'HOST-4G-BT52-06',
    name: '后山西北茶山基站',
    installLocation: '后山西北茶山',
    shortLabel: '后山西北岭',
    zoneType: 'mountain',
    x: 34,
    y: 14,
    status: 'online',
    perceivedCount: 2,
    statusColor: 'cyan',
    lastSyncHour: '10:00',
    sampleTagIds: ['E2026-0041', 'E2026-0066'],
  },
  {
    id: 'BS-M03',
    code: 'HOST-4G-BT52-07',
    name: '后山北脊主峰基站',
    installLocation: '后山北脊主峰',
    shortLabel: '后山北脊',
    zoneType: 'mountain',
    x: 50,
    y: 10,
    status: 'online',
    perceivedCount: 4,
    statusColor: 'amber',
    lastSyncHour: '10:00',
    sampleTagIds: ['E2026-0067', 'E2026-0068', 'E2026-0071', 'E2026-0092'],
  },
  {
    id: 'BS-M04',
    code: 'HOST-4G-BT52-08',
    name: '后山东北竹林基站',
    installLocation: '后山东北竹林',
    shortLabel: '后山东北坡',
    zoneType: 'mountain',
    x: 66,
    y: 15,
    status: 'online',
    perceivedCount: 2,
    statusColor: 'cyan',
    lastSyncHour: '10:00',
    sampleTagIds: ['E2026-0102', 'E2026-0114'],
  },
  {
    id: 'BS-M05',
    code: 'HOST-4G-BT52-09',
    name: '后山东麓饮水潭基站',
    installLocation: '后山东麓饮水潭',
    shortLabel: '后山东麓',
    zoneType: 'mountain',
    x: 75,
    y: 28,
    status: 'online',
    perceivedCount: 1,
    statusColor: 'emerald',
    lastSyncHour: '10:00',
    sampleTagIds: ['E2026-0132'],
  },
  {
    id: 'BS-M06',
    code: 'HOST-4G-BT52-10',
    name: '后山南缘围网界桩基站',
    installLocation: '后山南缘围网界桩',
    shortLabel: '后山林道口',
    zoneType: 'mountain',
    x: 64,
    y: 25,
    status: 'online',
    perceivedCount: 0,
    statusColor: 'cyan',
    lastSyncHour: '10:00',
    sampleTagIds: [],
  },
];

// 初始PDA修改记录（带后台下发修改编号）
export const initialPdaModifications: PdaModificationRecord[] = [
  {
    id: 'PMOD-1',
    modifyCode: 'MOD-20261202-001',
    earTagId: 'E2026-0001',
    deerName: '梅花鹿-雄-001号',
    operator: '张班长 (PDA-UHF-900)',
    pdaCode: 'PDA-UHF-900',
    changes: [
      { field: '体重(kg)', before: '85kg', after: '88kg' },
      { field: '健康备注', before: '各项生理指标正常', after: '秋季称重复核体况健壮，茸角长势良好' },
    ],
    timestamp: '2026-12-02 09:18:22',
    syncStatus: '已同步云端',
  },
  {
    id: 'PMOD-2',
    modifyCode: 'MOD-20261202-002',
    earTagId: 'E2026-0038',
    deerName: '梅花鹿-雄-038号',
    operator: '李兽医 (PDA-UHF-900)',
    pdaCode: 'PDA-UHF-900',
    changes: [
      { field: '健康状态', before: 'warning', after: 'sick' },
      { field: '健康备注', before: '轻度食欲下降', after: '体温高于40℃，皮下测温已触发早期发热预警，已注射退热针剂' },
    ],
    timestamp: '2026-12-02 10:05:14',
    syncStatus: '已同步云端',
  },
];

// 生成200只鹿的真实数据（与200个测温计步耳标对应）
export const generateInitialDeers = (): DeerRecord[] => {
  const deers: DeerRecord[] = [];
  const houseConfigs = [
    { houseId: 'H202601', houseName: '1号特级种公鹿舍', breed: '梅花鹿' as const, gender: '公' as const, count: 52, xRange: [36, 44], yRange: [32, 43] },
    { houseId: 'H202602', houseName: '2号繁育母鹿舍', breed: '梅花鹿' as const, gender: '母' as const, count: 65, xRange: [47, 56], yRange: [32, 43] },
    { houseId: 'H202603', houseName: '3号优质育成鹿舍', breed: '马鹿' as const, gender: '公' as const, count: 58, xRange: [38, 45], yRange: [48, 55] },
    { houseId: 'H202604', houseName: '4号健康观察与隔离舍', breed: '梅花鹿' as const, gender: '母' as const, count: 25, xRange: [47, 55], yRange: [48, 55] },
  ];

  let tagIndex = 1;
  houseConfigs.forEach((cfg) => {
    for (let i = 1; i <= cfg.count; i++) {
      const tagId = `E2026-${String(tagIndex).padStart(4, '0')}`;
      const isEstrusCandidate = cfg.gender === '母' && tagIndex % 15 === 0;
      const isSickCandidate = tagIndex === 38 || tagIndex === 112;
      const isWarningCandidate = tagIndex === 74 || tagIndex === 169;

      let status: DeerRecord['status'] = 'healthy';
      let temp = 38.5 + Number((Math.sin(tagIndex) * 0.4).toFixed(1));
      let steps = 4200 + Math.floor(Math.abs(Math.sin(tagIndex * 3)) * 3500);
      let estrusScore = 15;

      if (isEstrusCandidate) {
        status = 'estrus';
        temp = 39.3;
        steps = 11200; // 发情活动量暴增
        estrusScore = 92;
      } else if (isSickCandidate) {
        status = 'sick';
        temp = 40.2; // 异常发热
        steps = 980; // 活动量骤降
        estrusScore = 5;
      } else if (isWarningCandidate) {
        status = 'warning';
        temp = 39.6;
        steps = 2200;
        estrusScore = 25;
      }

      const posX = cfg.xRange[0] + ((tagIndex * 13) % 100) / 100 * (cfg.xRange[1] - cfg.xRange[0]);
      const posY = cfg.yRange[0] + ((tagIndex * 29) % 100) / 100 * (cfg.yRange[1] - cfg.yRange[0]);

      const hour = String(8 + (tagIndex % 10)).padStart(2, '0');
      const minute = String((tagIndex * 7) % 60).padStart(2, '0');
      const second = String((tagIndex * 13) % 60).padStart(2, '0');
      const initAgeMonths = 12 + (tagIndex % 36);
      const birthDateCalc = new Date();
      birthDateCalc.setMonth(birthDateCalc.getMonth() - initAgeMonths);
      const initBirthMonth = `${birthDateCalc.getFullYear()}-${String(
        birthDateCalc.getMonth() + 1
      ).padStart(2, '0')}`;

      const offlineReportMap: Record<number, string> = {
        126: '14小时前',
        144: '16小时前',
        158: '18小时前',
        173: '21小时前',
        186: '1天前',
        195: '15小时前',
      };
      const onlineReportPool = ['10秒前', '8分钟前', '35分钟前', '1小时前', '3小时前', '6小时前'];
      const computedLastReport =
        offlineReportMap[tagIndex] || onlineReportPool[tagIndex % onlineReportPool.length];

      const dayOffset = Math.floor((tagIndex - 1) / 50);
      const dailySeq = ((tagIndex - 1) % 50) + 1;
      const entryDay = String(12 + dayOffset).padStart(2, '0');
      const computedDeerCode = `LC202503${entryDay}${String(dailySeq).padStart(2, '0')}`;

      deers.push({
        id: `DEER-${String(tagIndex).padStart(4, '0')}`,
        deerCode: computedDeerCode,
        earTagId: tagId,
        name: `${cfg.breed}-${cfg.gender === '公' ? '雄' : '雌'}-${String(tagIndex).padStart(3, '0')}号`,
        breed: cfg.breed,
        gender: cfg.gender,
        birthMonth: initBirthMonth,
        ageMonths: initAgeMonths,
        weightKg: tagIndex === 1 ? 88 : 85 + (tagIndex % 45),
        houseId: cfg.houseId,
        houseName: cfg.houseName,
        penNo: `A区-栏位${(i % 12) + 1}`,
        status,
        archiveStatus: '在栏',
        temperature: temp,
        dailySteps: steps,
        activeHours: Number((steps / 650).toFixed(1)),
        batteryLevel: Math.max(30, 99 - (tagIndex % 25)),
        signalDbm: -55 - (tagIndex % 30),
        lastReportTime: computedLastReport,
        posX: Number(posX.toFixed(1)),
        posY: Number(posY.toFixed(1)),
        inSafeZone: true,
        rfidUid: `RFID-900M-${tagIndex.toString(16).toUpperCase().padStart(8, '0')}`,
        entryDate: `2025-03-${entryDay} ${hour}:${minute}:${second}`,
        creator: tagIndex % 2 === 1 ? '王建国' : '李海波',
        batchNo: `B202503-${cfg.breed === '梅花鹿' ? 'MHL' : 'ML'}`,
        healthNote:
          tagIndex === 1
            ? '秋季称重复核体况健壮，茸角长势良好'
            : isSickCandidate
            ? '体温高于40℃，皮下测温已触发早期发热预警，建议兽医复查'
            : isEstrusCandidate
            ? '活动量激增超日常240%，发情指数高，建议适时配种'
            : '各项生理指标正常',
        estrusScore,
        lastModifyCode: tagIndex === 1 ? 'MOD-20261202-001' : tagIndex === 38 ? 'MOD-20261202-002' : undefined,
      });

      tagIndex++;
    }
  });

  // 附带 3 条已售出历史档案（耳标已自动解绑回库复用，方便历史记录查询）
  const soldSamples: Array<{
    id: string;
    deerCode: string;
    name: string;
    breed: string;
    gender: '公' | '母';
    birthMonth: string;
    ageMonths: number;
    weightKg: number;
    houseId: string;
    houseName: string;
    entryDate: string;
    soldDate: string;
    creator: string;
    healthNote: string;
  }> = [
    {
      id: 'DEER-HIST-0001',
      deerCode: 'LC2024031001',
      name: '梅花鹿-雄-历史01号',
      breed: '梅花鹿',
      gender: '公',
      birthMonth: '2022-05',
      ageMonths: 55,
      weightKg: 132,
      houseId: 'H202601',
      houseName: '1号特级种公鹿舍',
      entryDate: '2024-03-10 09:20:00',
      soldDate: '2026-08-18 15:20:00',
      creator: '王建国',
      healthNote: '已出栏售出，原佩戴耳标已解绑回库复用',
    },
    {
      id: 'DEER-HIST-0002',
      deerCode: 'LC2024061501',
      name: '马鹿-雄-历史02号',
      breed: '马鹿',
      gender: '公',
      birthMonth: '2023-04',
      ageMonths: 44,
      weightKg: 148,
      houseId: 'H202603',
      houseName: '3号优质育成鹿舍',
      entryDate: '2024-06-15 11:05:00',
      soldDate: '2026-10-09 10:40:00',
      creator: '李海波',
      healthNote: '秋季育肥出栏售出，耳标已回收检测入库',
    },
    {
      id: 'DEER-HIST-0003',
      deerCode: 'LC2024092201',
      name: '梅花鹿-雌-历史03号',
      breed: '梅花鹿',
      gender: '母',
      birthMonth: '2023-08',
      ageMonths: 40,
      weightKg: 96,
      houseId: 'H202602',
      houseName: '2号繁育母鹿舍',
      entryDate: '2024-09-22 14:18:00',
      soldDate: '2026-11-12 16:05:00',
      creator: '王建国',
      healthNote: '种鹿调拨售出，耳标已解绑释放为空闲',
    },
  ];

  soldSamples.forEach((s) => {
    deers.push({
      id: s.id,
      deerCode: s.deerCode,
      earTagId: '未绑定',
      name: s.name,
      breed: s.breed,
      gender: s.gender,
      birthMonth: s.birthMonth,
      ageMonths: s.ageMonths,
      weightKg: s.weightKg,
      houseId: s.houseId,
      houseName: s.houseName,
      penNo: '已出栏',
      status: 'healthy',
      archiveStatus: '已售出',
      soldDate: s.soldDate,
      temperature: undefined,
      dailySteps: 0,
      activeHours: 0,
      batteryLevel: 0,
      signalDbm: 0,
      lastReportTime: '',
      posX: 40,
      posY: 40,
      inSafeZone: true,
      rfidUid: '',
      entryDate: s.entryDate,
      creator: s.creator,
      batchNo: 'B2024-SOLD',
      healthNote: s.healthNote,
      estrusScore: 0,
    });
  });

  return deers;
};

// 硬件设备清单映射
export const initialDevices: DeviceInfo[] = [
  // 环境设备（4台环境监测箱）
  { id: 'ENV-01', code: 'ENV-BOX-01', name: '1号舍环境中央综合采集箱', category: '环境设备', baseName: '南平庭春鹿业', houseId: 'H202601', houseName: '1号特级种公鹿舍', installLocation: '1号特级种公鹿舍', mapX: 41, mapY: 39, modelX: -10.4, modelY: 0.0, modelZ: -6.9, slotNo: 'A1-机位-01', type: '多参数气体温湿度箱', model: 'ENV-ST-8PRO', status: 'online', battery: 100, signalStrength: -48, ip: '192.168.10.21', firmwareVersion: 'v2.4.1', lastActive: '刚刚' },
  { id: 'ENV-02', code: 'ENV-BOX-02', name: '2号舍环境中央综合采集箱', category: '环境设备', baseName: '南平庭春鹿业', houseId: 'H202602', houseName: '2号繁育母鹿舍', installLocation: '2号繁育母鹿舍', mapX: 53, mapY: 39, modelX: 3.5, modelY: 0.0, modelZ: -6.9, slotNo: 'B1-机位-02', type: '多参数气体温湿度箱', model: 'ENV-ST-8PRO', status: 'online', battery: 100, signalStrength: -52, ip: '192.168.10.22', firmwareVersion: 'v2.4.1', lastActive: '刚刚' },
  { id: 'ENV-03', code: 'ENV-BOX-03', name: '3号舍环境中央综合采集箱', category: '环境设备', baseName: '南平庭春鹿业', houseId: 'H202603', houseName: '3号优质育成鹿舍', installLocation: '3号优质育成鹿舍', mapX: 43, mapY: 51, modelX: -8.1, modelY: 0.0, modelZ: 4.9, slotNo: 'C1-机位-03', type: '多参数气体温湿度箱', model: 'ENV-ST-8PRO', status: 'alert', battery: 98, signalStrength: -65, ip: '192.168.10.23', firmwareVersion: 'v2.4.1', lastActive: '1分钟前' },
  { id: 'ENV-04', code: 'ENV-BOX-04', name: '4号舍环境中央综合采集箱', category: '环境设备', baseName: '南平庭春鹿业', houseId: 'H202604', houseName: '4号健康观察与隔离舍', installLocation: '4号健康观察与隔离舍', mapX: 53, mapY: 51, modelX: 3.5, modelY: 0.0, modelZ: 4.9, slotNo: 'D1-机位-04', type: '多参数气体温湿度箱', model: 'ENV-ST-8PRO', status: 'online', battery: 100, signalStrength: -50, ip: '192.168.10.24', firmwareVersion: 'v2.4.1', lastActive: '刚刚' },

  // 可视化设备（与 initialCameraPoints 12台全场摄像机保持一一对应）
  ...initialCameraPoints.map((cam, i) => ({
    id: cam.id,
    code: cam.code,
    name: cam.name,
    category: '可视化设备' as const,
    baseName: '南平庭春鹿业',
    houseId: cam.houseId,
    houseName: cam.zone,
    slotNo: `CAM-SLOT-${String(i + 1).padStart(2, '0')}`,
    type: '2560x1440 4MP高清AI网络摄像机',
    model: 'IPC-2.7CMOS-H265',
    status: cam.status,
    signalStrength: -45 - (i % 15),
    ip: cam.ip,
    firmwareVersion: 'v3.1.0-AI',
    lastActive: '实时流中',
    extraData: { fps: cam.fps, resolution: cam.resolution, locationDesc: cam.locationDesc, aiTag: cam.aiTag },
  })),

  // PDA设备（1台）
  {
    id: 'PDA-01',
    code: 'PDA-UHF-900',
    name: '南平庭春鹿业巡检移动手持机#01',
    category: 'PDA设备' as const,
    baseName: '南平庭春鹿业',
    houseName: '全场移动巡检区',
    type: '840-960MHz UHF手持触控终端',
    model: 'PDA-Pro-4000mAh',
    status: 'online' as const,
    battery: 88,
    signalStrength: -42,
    firmwareVersion: 'v4.5.2-Android',
    lastActive: '刚刚 (操作员: 张班长)',
    extraData: { readDistance: '室外>10米/室内>22米', os: 'Android 13', barcodeScan: '已开启' },
  },

  // 定位基站（4栋鹿舍各1台 + 后山外围环山6台 = 10台定位基站）
  ...initialBaseStationZones.map((bs, i) => ({
    id: bs.id,
    code: bs.code,
    name: bs.name,
    category: '其他设备' as const,
    baseName: '南平庭春鹿业',
    houseId: bs.houseId,
    houseName: bs.zoneType === 'house' ? bs.shortLabel : `后山外围(${bs.shortLabel})`,
    type: bs.zoneType === 'house' ? '鹿舍每小时感知定位基站' : '后山外围环山定位基站',
    model: 'E500-HOST-4G',
    status: 'online' as const,
    battery: 100,
    signalStrength: -48 - (i % 18),
    ip: `4G-LBS-NODE-${i + 1}`,
    firmwareVersion: 'v2.1.0-OTA',
    lastActive: `整点感知 ${bs.lastSyncHour}`,
    extraData: { bleRange: '半径120m', uploadRate: '每小时整点感知同步' },
  })),

  // 通道识读器（2台：主走道外出88头 + 西侧辅道外出22头，按启用状态实时汇总统计）
  {
    id: 'CHANNEL-01',
    code: 'RFID-PASS-4CH',
    name: '主走道通道识别读卡器',
    category: '其他设备' as const,
    baseName: '南平庭春鹿业',
    houseName: '鹿舍-后山主走道通道口',
    installLocation: '鹿舍-后山主走道通道口',
    mapX: 46,
    mapY: 26,
    modelX: -4.6,
    modelY: 0.0,
    modelZ: -19.6,
    type: '4路SMA外接天线通道识读器',
    model: 'UHF-Reader-33dBm',
    status: 'online' as const,
    enabled: true,
    signalStrength: -38,
    ip: '192.168.10.88',
    firmwareVersion: 'v5.2.0',
    lastActive: '实时去重统计中',
    extraData: { maxSpeed: '900 tags/s', distance: '>20m', rfPower: '33dBm' },
  },
  {
    id: 'CHANNEL-02',
    code: 'RFID-PASS-4CH-02',
    name: '西侧辅道通道识别读卡器',
    category: '其他设备' as const,
    baseName: '南平庭春鹿业',
    houseName: '鹿舍-西侧辅道放牧通道口',
    installLocation: '鹿舍-西侧辅道放牧通道口',
    mapX: 36,
    mapY: 31,
    modelX: -12.5,
    modelY: 0.0,
    modelZ: -17.2,
    type: '4路SMA外接天线通道识读器',
    model: 'UHF-Reader-33dBm',
    status: 'online' as const,
    enabled: true,
    signalStrength: -41,
    ip: '192.168.10.89',
    firmwareVersion: 'v5.2.0',
    lastActive: '实时去重统计中',
    extraData: { maxSpeed: '900 tags/s', distance: '>20m', rfPower: '33dBm' },
  },

  // 耳标代表设备（已绑定鹿只，设备状态仅在线/离线，电量仅正常电量/低电量）
  ...Array.from({ length: 10 }, (_, i) => {
    return {
      id: `TAG-DEV-${i + 1}`,
      code: `E2026-${String(i + 1).padStart(4, '0')}`,
      name: `定位耳标#${i + 1}`,
      category: '耳标设备' as const,
      baseName: '南平庭春鹿业',
      houseName: '1号特级种公鹿舍',
      type: '皮下测温RFID耳标 (±0.1℃)',
      model: 'E501-R1',
      status: 'online' as const,
      battery: i === 5 ? 18 : 95 - i * 3,
      signalStrength: -58,
      firmwareVersion: 'v1.2-BLE',
      lastActive: `2026-12-04 14:${String(10 + i).padStart(2, '0')}:00`,
    };
  }),
  // 库存待绑定备用耳标（未使用 / 库存空闲）
  ...Array.from({ length: 6 }, (_, i) => ({
    id: `TAG-DEV-SPARE-${i + 1}`,
    code: `E2026-${String(206 - i).padStart(4, '0')}`,
    name: `库存备用耳标#${i + 1}`,
    category: '耳标设备' as const,
    baseName: '南平庭春鹿业',
    houseName: '',
    type: '皮下测温RFID耳标 (±0.1℃)',
    model: 'E501-R1',
    status: 'offline' as const,
    battery: 100,
    signalStrength: undefined,
    firmwareVersion: 'v1.2-BLE',
    lastActive: '',
  })),
];

// 传感器与物联数据管理记录
export const initialSensorData: SensorDataRecord[] = [
  { id: 'SD-01', seq: 1, baseName: '南平庭春鹿业', houseName: '1号特级种公鹿舍', deviceCode: 'ENV-BOX-01', deviceName: '1号舍环境中央综合采集箱', deviceType: '环境传感器', temp: 18.5, humidity: 58.2, nh3: 8.2, n2: 78.1, h2s: 1.1, co2: 680, ch4: 12.4, pm25: 22, timestamp: '2026-12-02 10:20:10' },
  { id: 'SD-02', seq: 2, baseName: '南平庭春鹿业', houseName: '2号繁育母鹿舍', deviceCode: 'ENV-BOX-02', deviceName: '2号舍环境中央综合采集箱', deviceType: '环境传感器', temp: 19.8, humidity: 62.0, nh3: 11.4, n2: 78.0, h2s: 1.8, co2: 740, ch4: 16.2, pm25: 26, timestamp: '2026-12-02 10:20:08' },
  { id: 'SD-03', seq: 3, baseName: '南平庭春鹿业', houseName: '3号优质育成鹿舍', deviceCode: 'ENV-BOX-03', deviceName: '3号舍环境中央综合采集箱', deviceType: '环境传感器', temp: 21.2, humidity: 65.4, nh3: 16.8, n2: 77.9, h2s: 2.9, co2: 890, ch4: 28.5, pm25: 35, timestamp: '2026-12-02 10:20:05' },
  { id: 'SD-04', seq: 4, baseName: '南平庭春鹿业', houseName: '4号健康观察与隔离舍', deviceCode: 'ENV-BOX-04', deviceName: '4号舍环境中央综合采集箱', deviceType: '环境传感器', temp: 20.1, humidity: 55.3, nh3: 6.5, n2: 78.2, h2s: 0.8, co2: 620, ch4: 9.6, pm25: 18, timestamp: '2026-12-02 10:20:02' },
];

export const initialVideoData: SensorDataRecord[] = initialCameraPoints.map((cam, i) => ({
  id: `VD-${i + 1}`,
  seq: i + 1,
  baseName: '南平庭春鹿业',
  houseName: cam.zone,
  deviceCode: cam.code,
  deviceName: cam.name,
  deviceType: '可视化网络摄像机',
  streamUrl: cam.streamUrl,
  streamFps: cam.fps,
  timestamp: `实时推流中 (${cam.resolution} @${cam.fps}fps)`,
}));

export const initialPdaData: SensorDataRecord[] = [
  {
    id: 'PDA-LOG-01',
    seq: 1,
    baseName: '南平庭春鹿业',
    houseName: '1号特级种公鹿舍',
    deviceCode: 'PDA-UHF-900',
    deviceName: 'PDA手持终端',
    deviceType: 'PDA设备',
    pdaModifyCode: 'MOD-20261202-001',
    pdaChangedData: '扫描耳标[E2026-0001]修改体重 85kg→88kg，更新秋季体况备注',
    pdaOperator: '张班长 (工号: 0802)',
    timestamp: '2026-12-02 09:18:22',
  },
  {
    id: 'PDA-LOG-02',
    seq: 2,
    baseName: '南平庭春鹿业',
    houseName: '4号健康观察与隔离舍',
    deviceCode: 'PDA-UHF-900',
    deviceName: 'PDA手持终端',
    deviceType: 'PDA设备',
    pdaModifyCode: 'MOD-20261202-002',
    pdaChangedData: '扫描耳标[E2026-0038]更新状态为发热隔离，登记退热用药',
    pdaOperator: '李兽医 (工号: 0806)',
    timestamp: '2026-12-02 10:05:14',
  },
];

export const initialEarTagData: SensorDataRecord[] = [
  { id: 'ETD-01', seq: 1, baseName: '南平庭春鹿业', houseName: '1号特级种公鹿舍', deviceCode: 'E2026-0001', deviceName: '测温计步耳标', deviceType: '皮下测温耳标', earTagTemp: 38.6, earTagSteps: 6540, earTagLocation: '1号舍定位基站(BS-H01)', timestamp: '2026-12-02 10:20:15' },
  { id: 'ETD-02', seq: 2, baseName: '南平庭春鹿业', houseName: '2号繁育母鹿舍', deviceCode: 'E2026-0060', deviceName: '测温计步耳标', deviceType: '皮下测温耳标', earTagTemp: 39.3, earTagSteps: 11200, earTagLocation: '2号舍定位基站(BS-H02)', timestamp: '2026-12-02 10:20:14' },
  { id: 'ETD-03', seq: 3, baseName: '南平庭春鹿业', houseName: '4号健康观察与隔离舍', deviceCode: 'E2026-0038', deviceName: '测温计步耳标', deviceType: '皮下测温耳标', earTagTemp: 40.2, earTagSteps: 980, earTagLocation: '4号舍定位基站(BS-H04)', timestamp: '2026-12-02 10:20:12' },
  { id: 'ETD-04', seq: 4, baseName: '南平庭春鹿业', houseName: '后山放牧外围区', deviceCode: 'E2026-0067', deviceName: '测温计步耳标', deviceType: '皮下测温耳标', earTagTemp: 38.7, earTagSteps: 8920, earTagLocation: '后山北脊基站(BS-M03)', timestamp: '2026-12-02 10:00:00' },
];

export const initialOtherData: SensorDataRecord[] = [
  { id: 'OD-01', seq: 1, baseName: '南平庭春鹿业', houseName: '鹿舍-后山主走道通道口', deviceCode: 'RFID-PASS-4CH', deviceName: '通道识别读卡器', deviceType: 'UHF通道读卡器', otherData: '上午时段(08:00-09:00)去重外出68只；傍晚时段(17:00-18:00)去重回栏64只', timestamp: '2026-12-02 10:20:00' },
  { id: 'OD-02', seq: 2, baseName: '南平庭春鹿业', houseName: '1号特级种公鹿舍', deviceCode: 'HOST-4G-BT52-01', deviceName: '1号鹿舍定位基站', deviceType: '定位基站', otherData: '整点(10:00)感知在栏鹿只: 49只, 信号覆盖正常', timestamp: '2026-12-02 10:00:02' },
  { id: 'OD-03', seq: 3, baseName: '南平庭春鹿业', houseName: '后山北脊主峰', deviceCode: 'HOST-4G-BT52-07', deviceName: '后山外围定位基站', deviceType: '定位基站', otherData: '整点(10:00)感知附近鹿只: 4只, 太阳能供电100%', timestamp: '2026-12-02 10:00:04' },
];

// 告警策略初始配置（收敛为 3 大核心告警类型：鹿只体温异常、鹿舍气体检测异常、越界告警）
export const initialAlarmRules: AlarmRule[] = [
  {
    id: 'STR-01',
    version: 'V2.0',
    name: '全场鹿只皮下高热早期预警策略',
    strategyType: '鹿只体温异常',
    alarmLevel: '高',
    areaConditions: [
      { id: 'ac-1', field: '全部区域', operator: '是', value: '全场区(不限)' },
    ],
    deerConditions: [
      { id: 'dc-1', field: '全部鹿只', operator: '是', value: '全群鹿只(不限)' },
    ],
    conditionField: '皮下体温 (高热)',
    operator: '>',
    threshold: 39.8,
    unit: '℃',
    escalations: [
      { level: '低', target: '驻场兽医 (李兽医)', countdownValue: 15, countdownUnit: '分钟' },
      { level: '中', target: '驻场畜牧主管 (张工)', countdownValue: 30, countdownUnit: '分钟' },
      { level: '高', target: '养殖场场长 (陈场长)' },
    ],
    notifyMethods: ['sms'],
    repeatAlarm: true,
    repeatIntervalMinutes: 30,
    effectiveCycle: 'permanent',
    enabled: true,
    createdAt: '2026-12-01 09:00:00',
    updatedAt: '2026-12-03 13:58:13',
    versionHistory: [
      {
        version: 'V2.0',
        savedAt: '2026-12-03 13:58:13',
        changeSummary: '策略条件阈值由 40.0℃ 调整为 39.8℃；开启短信联动通知',
        snapshot: {
          name: '全场鹿只皮下高热早期预警策略',
          strategyType: '鹿只体温异常',
          alarmLevel: '高',
          areaConditions: [{ id: 'ac-1', field: '全部区域', operator: '是', value: '全场区(不限)' }],
          deerConditions: [{ id: 'dc-1', field: '全部鹿只', operator: '是', value: '全群鹿只(不限)' }],
          conditionField: '皮下体温 (高热)',
          operator: '>',
          threshold: 39.8,
          unit: '℃',
          escalations: [
            { level: '低', target: '驻场兽医 (李兽医)', countdownValue: 15, countdownUnit: '分钟' },
            { level: '中', target: '驻场畜牧主管 (张工)', countdownValue: 30, countdownUnit: '分钟' },
            { level: '高', target: '养殖场场长 (陈场长)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: true,
          repeatIntervalMinutes: 30,
          effectiveCycle: 'permanent',
          enabled: true,
        },
      },
      {
        version: 'V1.0',
        savedAt: '2026-12-01 09:00:00',
        changeSummary: '初始创建策略配置',
        snapshot: {
          name: '全场鹿只皮下高热早期预警策略',
          strategyType: '鹿只体温异常',
          alarmLevel: '高',
          areaConditions: [{ id: 'ac-1', field: '全部区域', operator: '是', value: '全场区(不限)' }],
          deerConditions: [{ id: 'dc-1', field: '全部鹿只', operator: '是', value: '全群鹿只(不限)' }],
          conditionField: '皮下体温 (高热)',
          operator: '>',
          threshold: 40.0,
          unit: '℃',
          escalations: [
            { level: '低', target: '驻场兽医 (李兽医)', countdownValue: 20, countdownUnit: '分钟' },
            { level: '中', target: '驻场畜牧主管 (张工)', countdownValue: 40, countdownUnit: '分钟' },
            { level: '高', target: '养殖场场长 (陈场长)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: false,
          effectiveCycle: 'permanent',
          enabled: true,
        },
      },
    ],
  },
  {
    id: 'STR-02',
    version: 'V1.0',
    name: '鹿只低温失温预警策略',
    strategyType: '鹿只体温异常',
    alarmLevel: '中',
    areaConditions: [
      { id: 'ac-2', field: '全部区域', operator: '是', value: '全部鹿舍区域' },
    ],
    deerConditions: [
      { id: 'dc-2', field: '全部鹿只', operator: '是', value: '全部鹿只' },
    ],
    conditionField: '皮下体温 (过低)',
    operator: '<',
    threshold: 37.5,
    unit: '℃',
    escalations: [
      { level: '低', target: '当班饲养员 (王建国)', countdownValue: 10, countdownUnit: '分钟' },
      { level: '中', target: '驻场兽医 (李兽医)', countdownValue: 20, countdownUnit: '分钟' },
      { level: '高', target: '驻场畜牧主管 (张工)' },
    ],
    notifyMethods: ['sms'],
    repeatAlarm: true,
    repeatIntervalMinutes: 20,
    effectiveCycle: 'permanent',
    enabled: true,
    createdAt: '2026-12-01 10:15:20',
    updatedAt: '2026-12-01 10:15:20',
    versionHistory: [
      {
        version: 'V1.0',
        savedAt: '2026-12-01 10:15:20',
        changeSummary: '初始创建策略配置',
        snapshot: {
          name: '隔离舍鹿只低温失温预警策略',
          strategyType: '鹿只体温异常',
          alarmLevel: '中',
          areaConditions: [{ id: 'ac-2', field: '指定鹿舍', operator: '是', value: '4号健康观察与隔离舍' }],
          deerConditions: [{ id: 'dc-2', field: '鹿种类型', operator: '是', value: '梅花鹿' }],
          conditionField: '皮下体温 (过低)',
          operator: '<',
          threshold: 37.5,
          unit: '℃',
          escalations: [
            { level: '低', target: '当班饲养员 (王建国)', countdownValue: 10, countdownUnit: '分钟' },
            { level: '中', target: '驻场兽医 (李兽医)', countdownValue: 20, countdownUnit: '分钟' },
            { level: '高', target: '驻场畜牧主管 (张工)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: true,
          repeatIntervalMinutes: 20,
          effectiveCycle: 'permanent',
          enabled: true,
        },
      },
    ],
  },
  {
    id: 'STR-03',
    version: 'V3.0',
    name: '鹿舍氨气(NH₃)浓度超标联动排风策略',
    strategyType: '鹿舍气体检测异常',
    alarmLevel: '高',
    areaConditions: [
      { id: 'ac-3', field: '全部区域', operator: '是', value: '全部鹿舍区域' },
    ],
    deerConditions: [
      { id: 'dc-3', field: '全部鹿只', operator: '是', value: '全部鹿只' },
    ],
    conditionField: '氨气浓度 (NH₃)',
    operator: '>',
    threshold: 15.0,
    unit: 'ppm',
    escalations: [
      { level: '低', target: '环控巡检专员 (周明)', countdownValue: 15, countdownUnit: '分钟' },
      { level: '中', target: '繁育班长 (王组长)', countdownValue: 30, countdownUnit: '分钟' },
      { level: '高', target: '驻场畜牧主管 (张工)' },
    ],
    notifyMethods: ['sms'],
    repeatAlarm: true,
    repeatIntervalMinutes: 15,
    effectiveCycle: 'permanent',
    enabled: true,
    createdAt: '2026-11-27 14:20:00',
    updatedAt: '2026-12-03 11:24:05',
    versionHistory: [
      {
        version: 'V3.0',
        savedAt: '2026-12-03 11:24:05',
        changeSummary: '重复告警间隔调整为 15 分钟',
        snapshot: {
          name: '鹿舍氨气(NH₃)浓度超标联动排风策略',
          strategyType: '鹿舍气体检测异常',
          alarmLevel: '高',
          areaConditions: [{ id: 'ac-3', field: '指定鹿舍', operator: '是', value: '3号优质育成鹿舍' }],
          deerConditions: [{ id: 'dc-3', field: '全部鹿只', operator: '是', value: '全群鹿只(不限)' }],
          conditionField: '氨气浓度 (NH₃)',
          operator: '>',
          threshold: 15.0,
          unit: 'ppm',
          escalations: [
            { level: '低', target: '环控巡检专员 (周明)', countdownValue: 15, countdownUnit: '分钟' },
            { level: '中', target: '繁育班长 (王组长)', countdownValue: 30, countdownUnit: '分钟' },
            { level: '高', target: '驻场畜牧主管 (张工)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: true,
          repeatIntervalMinutes: 15,
          effectiveCycle: 'permanent',
          enabled: true,
        },
      },
      {
        version: 'V2.0',
        savedAt: '2026-12-01 16:40:12',
        changeSummary: '氨气阈值由 18ppm 调整为 15ppm',
        snapshot: {
          name: '鹿舍氨气(NH₃)浓度超标联动排风策略',
          strategyType: '鹿舍气体检测异常',
          alarmLevel: '高',
          areaConditions: [{ id: 'ac-3', field: '指定鹿舍', operator: '是', value: '3号优质育成鹿舍' }],
          deerConditions: [{ id: 'dc-3', field: '全部鹿只', operator: '是', value: '全群鹿只(不限)' }],
          conditionField: '氨气浓度 (NH₃)',
          operator: '>',
          threshold: 15.0,
          unit: 'ppm',
          escalations: [
            { level: '低', target: '环控巡检专员 (周明)', countdownValue: 15, countdownUnit: '分钟' },
            { level: '中', target: '繁育班长 (王组长)', countdownValue: 30, countdownUnit: '分钟' },
            { level: '高', target: '驻场畜牧主管 (张工)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: true,
          repeatIntervalMinutes: 30,
          effectiveCycle: 'permanent',
          enabled: true,
        },
      },
      {
        version: 'V1.0',
        savedAt: '2026-11-27 14:20:00',
        changeSummary: '初始创建策略配置',
        snapshot: {
          name: '鹿舍氨气(NH₃)浓度超标联动排风策略',
          strategyType: '鹿舍气体检测异常',
          alarmLevel: '中',
          areaConditions: [{ id: 'ac-3', field: '指定鹿舍', operator: '是', value: '3号优质育成鹿舍' }],
          deerConditions: [{ id: 'dc-3', field: '全部鹿只', operator: '是', value: '全群鹿只(不限)' }],
          conditionField: '氨气浓度 (NH₃)',
          operator: '>',
          threshold: 18.0,
          unit: 'ppm',
          escalations: [
            { level: '低', target: '环控巡检专员 (周明)', countdownValue: 15, countdownUnit: '分钟' },
            { level: '中', target: '繁育班长 (王组长)', countdownValue: 30, countdownUnit: '分钟' },
            { level: '高', target: '驻场畜牧主管 (张工)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: false,
          effectiveCycle: 'permanent',
          enabled: true,
        },
      },
    ],
  },
  {
    id: 'STR-04',
    version: 'V1.0',
    name: '冬季密闭鹿舍二氧化碳(CO₂)超标预警',
    strategyType: '鹿舍气体检测异常',
    alarmLevel: '低',
    areaConditions: [
      { id: 'ac-5', field: '全部区域', operator: '是', value: '全部鹿舍区域' },
    ],
    deerConditions: [
      { id: 'dc-5', field: '全部鹿只', operator: '是', value: '全部鹿只' },
    ],
    conditionField: '二氧化碳浓度 (CO₂)',
    operator: '>',
    threshold: 850,
    unit: 'ppm',
    escalations: [
      { level: '低', target: '环控巡检专员 (周明)', countdownValue: 20, countdownUnit: '分钟' },
      { level: '中', target: '当班饲养员 (王建国)', countdownValue: 40, countdownUnit: '分钟' },
      { level: '高', target: '驻场畜牧主管 (张工)' },
    ],
    notifyMethods: ['sms'],
    repeatAlarm: false,
    effectiveCycle: 'custom',
    customStartDate: '2026-11-01',
    customEndDate: '2027-03-31',
    customTimeRange: '20:00 - 07:00',
    enabled: false,
    createdAt: '2026-11-28 08:30:00',
    updatedAt: '2026-12-02 09:45:00',
    versionHistory: [
      {
        version: 'V1.0',
        savedAt: '2026-11-28 08:30:00',
        changeSummary: '初始创建策略配置',
        snapshot: {
          name: '冬季密闭鹿舍二氧化碳(CO₂)超标预警',
          strategyType: '鹿舍气体检测异常',
          alarmLevel: '低',
          areaConditions: [{ id: 'ac-5', field: '指定鹿舍', operator: '是', value: '1号特级种公鹿舍' }],
          deerConditions: [{ id: 'dc-5', field: '全部鹿只', operator: '是', value: '全群鹿只(不限)' }],
          conditionField: '二氧化碳浓度 (CO₂)',
          operator: '>',
          threshold: 850,
          unit: 'ppm',
          escalations: [
            { level: '低', target: '环控巡检专员 (周明)', countdownValue: 20, countdownUnit: '分钟' },
            { level: '中', target: '当班饲养员 (王建国)', countdownValue: 40, countdownUnit: '分钟' },
            { level: '高', target: '驻场畜牧主管 (张工)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: false,
          effectiveCycle: 'custom',
          customStartDate: '2026-11-01',
          customEndDate: '2027-03-31',
          customTimeRange: '20:00 - 07:00',
          enabled: false,
        },
      },
    ],
  },
  {
    id: 'STR-05',
    version: 'V1.0',
    name: '后山放牧区电子围栏越界告警策略',
    strategyType: '越界告警',
    alarmLevel: '高',
    areaConditions: [
      { id: 'ac-6', field: '全部区域', operator: '是', value: '全部鹿舍区域' },
    ],
    deerConditions: [
      { id: 'dc-6', field: '全部鹿只', operator: '是', value: '全部鹿只' },
    ],
    conditionField: '越界触发次数',
    operator: '>=',
    threshold: 1,
    unit: '次',
    escalations: [
      { level: '低', target: '全员安防值班组', countdownValue: 5, countdownUnit: '分钟' },
      { level: '中', target: '驻场畜牧主管 (张工)', countdownValue: 10, countdownUnit: '分钟' },
      { level: '高', target: '养殖场场长 (陈场长)' },
    ],
    notifyMethods: ['sms'],
    repeatAlarm: true,
    repeatIntervalMinutes: 10,
    effectiveCycle: 'permanent',
    enabled: true,
    createdAt: '2026-12-02 09:50:00',
    updatedAt: '2026-12-02 09:50:00',
    versionHistory: [
      {
        version: 'V1.0',
        savedAt: '2026-12-02 09:50:00',
        changeSummary: '初始创建策略配置',
        snapshot: {
          name: '后山放牧区电子围栏越界告警策略',
          strategyType: '越界告警',
          alarmLevel: '高',
          areaConditions: [{ id: 'ac-6', field: '电子围栏区域', operator: '是', value: '后山放牧安全边界' }],
          deerConditions: [{ id: 'dc-6', field: '全部鹿只', operator: '是', value: '全群鹿只(不限)' }],
          conditionField: '越界触发次数',
          operator: '>=',
          threshold: 1,
          unit: '次',
          escalations: [
            { level: '低', target: '全员安防值班组', countdownValue: 5, countdownUnit: '分钟' },
            { level: '中', target: '驻场畜牧主管 (张工)', countdownValue: 10, countdownUnit: '分钟' },
            { level: '高', target: '养殖场场长 (陈场长)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: true,
          repeatIntervalMinutes: 10,
          effectiveCycle: 'permanent',
          enabled: true,
        },
      },
    ],
  },
  {
    id: 'STR-06',
    version: 'V1.0',
    name: '全场鹿只每日运动步数偏低告警策略',
    strategyType: '鹿只运动步数异常告警',
    alarmLevel: '中',
    areaConditions: [
      { id: 'ac-7', field: '全部区域', operator: '是', value: '全部鹿舍区域' },
    ],
    deerConditions: [
      { id: 'dc-7', field: '全部鹿只', operator: '是', value: '全部鹿只' },
    ],
    conditionField: '每日运动步数',
    operator: '<',
    threshold: 2500,
    unit: '步',
    escalations: [
      { level: '低', target: '当班饲养员 (王建国)', countdownValue: 30, countdownUnit: '分钟' },
      { level: '中', target: '驻场兽医 (李兽医)', countdownValue: 60, countdownUnit: '分钟' },
      { level: '高', target: '驻场畜牧主管 (张工)' },
    ],
    notifyMethods: ['sms'],
    repeatAlarm: true,
    repeatIntervalMinutes: 60,
    effectiveCycle: 'permanent',
    enabled: true,
    createdAt: '2026-12-03 08:30:00',
    updatedAt: '2026-12-03 08:30:00',
    versionHistory: [
      {
        version: 'V1.0',
        savedAt: '2026-12-03 08:30:00',
        changeSummary: '初始创建每日运动步数低于阈值告警策略',
        snapshot: {
          name: '全场鹿只每日运动步数偏低告警策略',
          strategyType: '鹿只运动步数异常告警',
          alarmLevel: '中',
          areaConditions: [{ id: 'ac-7', field: '全部区域', operator: '是', value: '全部鹿舍区域' }],
          deerConditions: [{ id: 'dc-7', field: '全部鹿只', operator: '是', value: '全部鹿只' }],
          conditionField: '每日运动步数',
          operator: '<',
          threshold: 2500,
          unit: '步',
          escalations: [
            { level: '低', target: '当班饲养员 (王建国)', countdownValue: 30, countdownUnit: '分钟' },
            { level: '中', target: '驻场兽医 (李兽医)', countdownValue: 60, countdownUnit: '分钟' },
            { level: '高', target: '驻场畜牧主管 (张工)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: true,
          repeatIntervalMinutes: 60,
          effectiveCycle: 'permanent',
          enabled: true,
        },
      },
    ],
  },
  {
    id: 'STR-07',
    version: 'V1.0',
    name: '全场禁入区及夜间人员闯入布防策略',
    strategyType: '人员闯入管理',
    alarmLevel: '高',
    areaConditions: [
      { id: 'ac-8', field: '全部区域', operator: '是', value: '全部鹿舍区域' },
    ],
    deerConditions: [
      { id: 'dc-8', field: '全部鹿只', operator: '是', value: '全部鹿只' },
    ],
    conditionField: '闯入识别次数',
    operator: '>=',
    threshold: 1,
    unit: '次',
    escalations: [
      { level: '低', target: '全员安防值班组', countdownValue: 2, countdownUnit: '分钟' },
      { level: '中', target: '驻场畜牧主管 (张工)', countdownValue: 5, countdownUnit: '分钟' },
      { level: '高', target: '养殖场场长 (陈场长)' },
    ],
    notifyMethods: ['sms'],
    repeatAlarm: true,
    repeatIntervalMinutes: 5,
    effectiveCycle: 'custom',
    customStartDate: '2026-12-01',
    customEndDate: '2027-12-31',
    customTimeRange: '20:00-06:00',
    enabled: true,
    createdAt: '2026-12-03 10:00:00',
    updatedAt: '2026-12-03 10:00:00',
    versionHistory: [
      {
        version: 'V1.0',
        savedAt: '2026-12-03 10:00:00',
        changeSummary: '初始创建人员闯入管理布防策略',
        snapshot: {
          name: '全场禁入区及夜间人员闯入布防策略',
          strategyType: '人员闯入管理',
          alarmLevel: '高',
          areaConditions: [{ id: 'ac-8', field: '全部区域', operator: '是', value: '全部鹿舍区域' }],
          deerConditions: [{ id: 'dc-8', field: '全部鹿只', operator: '是', value: '全部鹿只' }],
          conditionField: '闯入识别次数',
          operator: '>=',
          threshold: 1,
          unit: '次',
          escalations: [
            { level: '低', target: '全员安防值班组', countdownValue: 2, countdownUnit: '分钟' },
            { level: '中', target: '驻场畜牧主管 (张工)', countdownValue: 5, countdownUnit: '分钟' },
            { level: '高', target: '养殖场场长 (陈场长)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: true,
          repeatIntervalMinutes: 5,
          effectiveCycle: 'custom',
          customStartDate: '2026-12-01',
          customEndDate: '2027-12-31',
          customTimeRange: '20:00-06:00',
          enabled: true,
        },
      },
    ],
  },
  {
    id: 'STR-08',
    version: 'V1.0',
    name: '鹿舍氮气(N₂)浓度异常预警策略',
    strategyType: '鹿舍气体检测异常',
    alarmLevel: '中',
    areaConditions: [
      { id: 'ac-9', field: '全部区域', operator: '是', value: '全部鹿舍区域' },
    ],
    deerConditions: [
      { id: 'dc-9', field: '全部鹿只', operator: '是', value: '全部鹿只' },
    ],
    conditionField: '氮气浓度 (N₂)',
    operator: '>',
    threshold: 80,
    unit: '%',
    escalations: [
      { level: '低', target: '环控巡检专员 (周明)', countdownValue: 10, countdownUnit: '分钟' },
      { level: '中', target: '当班饲养员 (王建国)', countdownValue: 20, countdownUnit: '分钟' },
      { level: '高', target: '驻场畜牧主管 (张工)' },
    ],
    notifyMethods: ['sms'],
    repeatAlarm: true,
    repeatIntervalMinutes: 30,
    effectiveCycle: 'permanent',
    enabled: true,
    createdAt: '2026-12-03 10:30:00',
    updatedAt: '2026-12-03 10:30:00',
    versionHistory: [
      {
        version: 'V1.0',
        savedAt: '2026-12-03 10:30:00',
        changeSummary: '初始创建鹿舍氮气浓度检测策略',
        snapshot: {
          name: '鹿舍氮气(N₂)浓度异常预警策略',
          strategyType: '鹿舍气体检测异常',
          alarmLevel: '中',
          areaConditions: [{ id: 'ac-9', field: '全部区域', operator: '是', value: '全部鹿舍区域' }],
          deerConditions: [{ id: 'dc-9', field: '全部鹿只', operator: '是', value: '全部鹿只' }],
          conditionField: '氮气浓度 (N₂)',
          operator: '>',
          threshold: 80,
          unit: '%',
          escalations: [
            { level: '低', target: '环控巡检专员 (周明)', countdownValue: 10, countdownUnit: '分钟' },
            { level: '中', target: '当班饲养员 (王建国)', countdownValue: 20, countdownUnit: '分钟' },
            { level: '高', target: '驻场畜牧主管 (张工)' },
          ],
          notifyMethods: ['sms'],
          repeatAlarm: true,
          repeatIntervalMinutes: 30,
          effectiveCycle: 'permanent',
          enabled: true,
        },
      },
    ],
  },
];

// 初始告警记录（覆盖鹿只体温异常、鹿舍气体检测异常、越界告警、鹿只运动步数异常告警、人员闯入管理）
export const initialAlarms: AlarmItem[] = [
  {
    id: 'ALM-20261203-001',
    title: '鹿只体温高热预警 (40.2℃)',
    level: 'CRITICAL',
    sourceType: '鹿只体温异常',
    strategyName: '全场鹿只皮下高热早期预警策略',
    houseName: '4号健康观察与隔离舍',
    areaName: '4号舍特护隔离区-B2栏',
    targetObject: '梅花鹿-雄-038号',
    deviceCode: 'E2026-0038',
    deerTagId: 'E2026-0038',
    description: '触发策略[STR-01 V2.0]：鹿只[梅花鹿-雄-038号]皮下测温达40.2℃(阈值>39.8℃)，连续3个采样周期呈升温趋势，疑似急性呼吸道感染。',
    occurredTime: '2026-12-03 14:12:30',
    status: 'pending',
    channel: ['APP', 'SMS'],
    pushedTo: ['张工', '李兽医'],
    disposalLogs: [
      {
        id: 'DL-001-1',
        time: '2026-12-03 14:12:30',
        operator: '系统自动推送',
        actionType: '推送通知',
        content: '通过 APP、SMS 推送给 张工（驻场畜牧主管）、李兽医',
      },
      {
        id: 'DL-001-2',
        time: '2026-12-03 14:18:05',
        operator: '张工',
        actionType: '过程记录',
        content: '已电话指派李兽医携带退热药剂前往4号舍B2栏复测体温，并准备隔离观察。',
      },
    ],
  },
  {
    id: 'ALM-20261203-002',
    title: '鹿舍氨气超标 (NH₃ 16.8ppm)',
    level: 'CRITICAL',
    sourceType: '鹿舍气体检测异常',
    strategyName: '鹿舍氨气(NH₃)浓度超标联动排风策略',
    houseName: '3号优质育成鹿舍',
    areaName: '3号舍东侧通风通道',
    targetObject: '3号舍环境监测点',
    deviceCode: 'ENV-GAS-003',
    description: '触发策略[STR-03 V3.0]：3号育成舍传感器监测到氨气浓度达16.8ppm(阈值>15.0ppm)，空气污浊度上升，已通知环控专员。',
    occurredTime: '2026-12-03 13:58:10',
    status: 'pending',
    channel: ['APP', 'SMS'],
    pushedTo: ['张工', '周明'],
    disposalLogs: [
      {
        id: 'DL-002-1',
        time: '2026-12-03 13:58:10',
        operator: '系统自动推送',
        actionType: '推送通知',
        content: '通过 APP、SMS 推送给 张工（驻场畜牧主管）、周明（环控巡检专员）',
      },
    ],
  },
  {
    id: 'ALM-20261203-003',
    title: '电子围栏越界告警 (后山北脊边界)',
    level: 'CRITICAL',
    sourceType: '越界告警',
    strategyName: '后山放牧区电子围栏越界告警策略',
    houseName: '后山放牧外围区',
    areaName: '后山北脊西段围栏边界',
    targetObject: '梅花鹿-雄-067号',
    deviceCode: 'E2026-0067',
    deerTagId: 'E2026-0067',
    description: '触发策略[STR-05 V1.0]：定位基站[HOST-4G-BT52-07]监测到耳标[E2026-0067]触发后山放牧边界越界告警。',
    occurredTime: '2026-12-03 11:20:05',
    status: 'false_positive',
    channel: ['APP', 'SMS'],
    pushedTo: ['张工', '王建国'],
    handler: '张工 (驻场畜牧主管)',
    handleTime: '2026-12-03 11:26:12',
    falsePositiveReason: '经现场核查及视频回看，系后山雾气遮挡导致蓝牙信号短暂漂移，鹿只实际仍在安全围栏内活动，标记为误报。',
    disposalLogs: [
      {
        id: 'DL-003-1',
        time: '2026-12-03 11:20:05',
        operator: '系统自动推送',
        actionType: '推送通知',
        content: '通过 APP、SMS 推送给 张工（驻场畜牧主管）、王建国（当班饲养员）',
      },
      {
        id: 'DL-003-2',
        time: '2026-12-03 11:23:18',
        operator: '张工',
        actionType: '过程记录',
        content: '已调取后山北脊监控画面进行比对，并联系王建国在现场确认耳标位置。',
      },
      {
        id: 'DL-003-3',
        time: '2026-12-03 11:26:12',
        operator: '张工',
        actionType: '标记误报',
        content: '经现场核查及视频回看，系后山雾气遮挡导致蓝牙信号短暂漂移，鹿只实际仍在安全围栏内活动，标记为误报。',
      },
    ],
  },
  {
    id: 'ALM-20261203-004',
    title: '冬季密闭鹿舍二氧化碳(CO₂)超标预警',
    level: 'INFO',
    sourceType: '鹿舍气体检测异常',
    strategyName: '冬季密闭鹿舍二氧化碳(CO₂)超标预警',
    houseName: '1号特级种公鹿舍',
    areaName: '1号舍北排保温栏区',
    targetObject: '1号舍环境监测点',
    deviceCode: 'ENV-GAS-001',
    description: '触发策略[STR-04 V1.0]：1号种公鹿舍夜间传感器读数短暂跳升至910ppm，经查为传感器例行校准期间的测试数据。',
    occurredTime: '2026-12-03 09:42:18',
    status: 'false_positive',
    channel: ['APP'],
    pushedTo: ['周明'],
    handler: '周明 (环控巡检专员)',
    handleTime: '2026-12-03 09:50:00',
    falsePositiveReason: '运维人员手持标准气瓶校准CO₂探头触发瞬时超标，非真实空气质量异常，已标记为误报。',
    disposalLogs: [
      {
        id: 'DL-004-1',
        time: '2026-12-03 09:42:18',
        operator: '系统自动推送',
        actionType: '推送通知',
        content: '通过 APP 推送给 周明（环控巡检专员）',
      },
      {
        id: 'DL-004-2',
        time: '2026-12-03 09:50:00',
        operator: '周明',
        actionType: '标记误报',
        content: '运维人员手持标准气瓶校准CO₂探头触发瞬时超标，非真实空气质量异常，已标记为误报。',
      },
    ],
  },
  {
    id: 'ALM-20261202-005',
    title: '鹿只体温过低预警 (37.2℃)',
    level: 'WARNING',
    sourceType: '鹿只体温异常',
    strategyName: '隔离舍鹿只低温失温预警策略',
    houseName: '4号健康观察与隔离舍',
    areaName: '4号舍产后保暖栏-A1',
    targetObject: '梅花鹿-雌-042号',
    deviceCode: 'E2026-0042',
    deerTagId: 'E2026-0042',
    description: '触发策略[STR-02 V1.0]：鹿只[梅花鹿-雌-042号]皮下测温降至37.2℃(阈值<37.5℃)，触发低温失温预警。',
    occurredTime: '2026-12-02 20:40:22',
    status: 'resolved',
    channel: ['APP', 'SMS'],
    pushedTo: ['张工', '李兽医'],
    handler: '李兽医',
    handleTime: '2026-12-02 20:52:10',
    handleAction: '开启隔离栏红外保温灯并补充温热葡萄糖电解质饮水',
    handleResult: '复测皮下体温回升至38.5℃，精神状态恢复正常',
    disposalLogs: [
      {
        id: 'DL-005-1',
        time: '2026-12-02 20:40:22',
        operator: '系统自动推送',
        actionType: '推送通知',
        content: '通过 APP、SMS 推送给 张工（驻场畜牧主管）、李兽医',
      },
      {
        id: 'DL-005-2',
        time: '2026-12-02 20:52:10',
        operator: '李兽医',
        actionType: '处理闭环',
        content: '开启隔离栏红外保温灯并补充温热葡萄糖电解质饮水；结果：复测皮下体温回升至38.5℃，精神状态恢复正常。',
      },
    ],
  },
  {
    id: 'ALM-20261202-006',
    title: '后山放牧鹿只越界脱离围栏',
    level: 'CRITICAL',
    sourceType: '越界告警',
    strategyName: '后山放牧区电子围栏越界告警策略',
    houseName: '后山放牧外围区',
    areaName: '后山南坡林缘围栏口',
    targetObject: '马鹿-公-188号',
    deviceCode: 'E2026-0188',
    deerTagId: 'E2026-0188',
    description: '触发策略[STR-05 V1.0]：马鹿-公-188号在傍晚归栏时段越过南坡电子围栏边界15米，停留超过5分钟。',
    occurredTime: '2026-12-02 17:35:08',
    status: 'resolved',
    channel: ['APP', 'SMS'],
    pushedTo: ['王建国'],
    handler: '王建国 (当班饲养员)',
    handleTime: '2026-12-02 17:48:30',
    handleAction: '携带手持PDA根据基站定位寻回鹿只，检查南坡围栏松动处并临时加固',
    handleResult: '鹿只已安全引导归栏，围栏恢复正常防护状态',
    disposalLogs: [
      {
        id: 'DL-006-1',
        time: '2026-12-02 17:35:08',
        operator: '系统自动推送',
        actionType: '推送通知',
        content: '通过 APP、SMS 推送给 王建国（当班饲养员）',
      },
      {
        id: 'DL-006-2',
        time: '2026-12-02 17:48:30',
        operator: '王建国',
        actionType: '处理闭环',
        content: '携带手持PDA根据基站定位寻回鹿只，检查南坡围栏松动处并临时加固；结果：鹿只已安全引导归栏，围栏恢复正常防护状态。',
      },
    ],
  },
  {
    id: 'ALM-20261203-007',
    title: '鹿只每日运动步数异常偏低 (980步)',
    level: 'WARNING',
    sourceType: '鹿只运动步数异常告警',
    strategyName: '全场鹿只每日运动步数偏低告警策略',
    houseName: '1号特级种公鹿舍',
    areaName: '1号舍A区-栏位3',
    targetObject: '梅花鹿-雄-038号',
    deviceCode: 'E2026-0038',
    deerTagId: 'E2026-0038',
    description: '触发策略[STR-06 V1.0]：鹿只[梅花鹿-雄-038号]当日累计运动步数仅980步（低于阈值2500步），伴随活动量显著下降，建议排查肢蹄伤病或发热前兆。',
    occurredTime: '2026-12-03 15:18:40',
    status: 'pending',
    channel: ['APP', 'SMS'],
    pushedTo: ['张工', '王建国'],
    disposalLogs: [
      {
        id: 'DL-007-1',
        time: '2026-12-03 15:18:40',
        operator: '系统自动推送',
        actionType: '推送通知',
        content: '通过 APP、SMS 推送给 张工（驻场畜牧主管）、王建国（当班饲养员）',
      },
    ],
  },
  {
    id: 'ALM-20261203-008',
    title: '鹿只每日运动步数异常偏低 (2200步)',
    level: 'WARNING',
    sourceType: '鹿只运动步数异常告警',
    strategyName: '全场鹿只每日运动步数偏低告警策略',
    houseName: '2号繁育母鹿舍',
    areaName: '2号舍A区-栏位11',
    targetObject: '梅花鹿-雌-074号',
    deviceCode: 'E2026-0074',
    deerTagId: 'E2026-0074',
    description: '触发策略[STR-06 V1.0]：鹿只[梅花鹿-雌-074号]当日累计运动步数2200步（低于阈值2500步），建议饲养员加强采食及精神状态巡检。',
    occurredTime: '2026-12-03 14:46:15',
    status: 'pending',
    channel: ['APP', 'SMS'],
    pushedTo: ['王建国'],
    disposalLogs: [
      {
        id: 'DL-008-1',
        time: '2026-12-03 14:46:15',
        operator: '系统自动推送',
        actionType: '推送通知',
        content: '通过 APP、SMS 推送给 王建国（当班饲养员）',
      },
    ],
  },
  {
    id: 'ALM-20261202-009',
    title: '鹿只每日运动步数异常偏低 (2200步)',
    level: 'INFO',
    sourceType: '鹿只运动步数异常告警',
    strategyName: '全场鹿只每日运动步数偏低告警策略',
    houseName: '3号优质育成鹿舍',
    areaName: '3号舍A区-栏位1',
    targetObject: '马鹿-雄-169号',
    deviceCode: 'E2026-0169',
    deerTagId: 'E2026-0169',
    description: '触发策略[STR-06 V1.0]：鹿只[马鹿-雄-169号]当日累计运动步数2200步（低于阈值2500步），已触发低运动量提醒。',
    occurredTime: '2026-12-02 18:10:05',
    status: 'resolved',
    channel: ['APP'],
    pushedTo: ['王建国'],
    handler: '王建国 (当班饲养员)',
    handleTime: '2026-12-02 18:28:40',
    handleAction: '现场观察采食、反刍及步态情况，未发现跛行或外伤',
    handleResult: '当日因雨雪滞留内栏休息所致，次日出栏活动已恢复正常',
    disposalLogs: [
      {
        id: 'DL-009-1',
        time: '2026-12-02 18:10:05',
        operator: '系统自动推送',
        actionType: '推送通知',
        content: '通过 APP 推送给 王建国（当班饲养员）',
      },
      {
        id: 'DL-009-2',
        time: '2026-12-02 18:28:40',
        operator: '王建国',
        actionType: '处理闭环',
        content: '现场观察采食、反刍及步态情况，未发现跛行或外伤；结果：当日因雨雪滞留内栏休息所致，次日出栏活动已恢复正常。',
      },
    ],
  },
  {
    id: 'ALM-20261203-010',
    title: '夜间场区围界人员闯入告警',
    level: 'CRITICAL',
    sourceType: '人员闯入管理',
    strategyName: '全场禁入区及夜间人员闯入布防策略',
    houseName: '后山放牧外围区',
    areaName: '后山林道口防闯入警戒区',
    targetObject: '后山林道口 AI 球机',
    deviceCode: 'CAM-09',
    description: '触发策略[STR-07 V1.0]：视频监控AI分析于布防时段内检测到疑似人员进入禁入警戒区（识别次数>=1次），已通知安防值班组。',
    occurredTime: '2026-12-03 05:42:18',
    status: 'resolved',
    channel: ['APP', 'SMS'],
    pushedTo: ['张工', '全员安防值班组'],
    handler: '张工 (驻场畜牧主管)',
    handleTime: '2026-12-03 05:49:06',
    handleAction: '调阅摄像机抓拍回放并安排安防值班员现场核查',
    handleResult: '确认为早班巡检人员提前进场检查围网，已提醒按规定签到入园',
    disposalLogs: [
      {
        id: 'DL-010-1',
        time: '2026-12-03 05:42:18',
        operator: '系统自动推送',
        actionType: '推送通知',
        content: '通过 APP、SMS 推送给 张工（驻场畜牧主管）、全员安防值班组',
      },
      {
        id: 'DL-010-2',
        time: '2026-12-03 05:45:20',
        operator: '张工',
        actionType: '过程记录',
        content: '已调取 CAM-09 抓拍画面，可见人员身穿场区反光工作服，正在林道口检查铁丝网。',
      },
      {
        id: 'DL-010-3',
        time: '2026-12-03 05:49:06',
        operator: '张工',
        actionType: '处理闭环',
        content: '调阅摄像机抓拍回放并安排安防值班员现场核查；结果：确认为早班巡检人员提前进场检查围网，已提醒按规定签到入园。',
      },
    ],
  },
];

// 转舍调群记录
export const initialTransfers: TransferRecord[] = [
  { id: 'TR-20261202-01', tagId: 'E2026-0038', deerName: '梅花鹿-雄-038号', fromHouse: '1号特级种公鹿舍', toHouse: '4号健康观察与隔离舍', transferType: '病患隔离', operator: '李兽医', transferTime: '2026-12-02 10:15:00', reason: '体温40.2℃持续发热，转入特护栏隔离治疗', status: '已生效' },
  { id: 'TR-20261202-02', tagId: 'E2026-0060', deerName: '梅花鹿-雌-060号', fromHouse: '2号繁育母鹿舍', toHouse: '1号特级种公鹿舍(配种栏)', transferType: '发情配种', operator: '王组长', transferTime: '2026-12-02 09:30:00', reason: '发情行为与步数激增，转入配种专栏', status: '已生效' },
  { id: 'TR-20261202-03', tagId: 'E2026-0188', deerName: '马鹿-公-188号', fromHouse: '3号优质育成鹿舍', toHouse: '1号特级种公鹿舍', transferType: '断奶分群', operator: '张班长', transferTime: '2026-12-01 10:20:00', reason: '满18月龄体成熟，转入种公鹿管理群', status: '已生效' },
];

export const MOCK_DEERS = generateInitialDeers();
export const initialDeerBreeds: DeerBreedRecord[] = [
  {
    id: 'BREED-1',
    code: 'LZ-001',
    name: '梅花鹿',
    createdAt: '2026-01-12 09:30:00',
    description: '南平庭春鹿业主打优质选育品系，体格健壮、耐粗饲、产茸性能优良，适应南方丘陵生态放牧环境。',
  },
  {
    id: 'BREED-2',
    code: 'LZ-002',
    name: '马鹿',
    createdAt: '2026-02-08 14:15:00',
    description: '大型鹿种，生长速度快、单产鹿茸产量高，主要用于种公鹿高产茸区与杂交改良繁育。',
  },
  {
    id: 'BREED-3',
    code: 'LZ-003',
    name: '白鹿',
    createdAt: '2026-03-20 10:45:00',
    description: '珍稀观赏与特色繁育鹿种，通体雪白、性情温顺，重点用于特色生态观光及保种繁育。',
  },
];

export const initialElectronicFences: ElectronicFenceRecord[] = [
  {
    id: 'FENCE-001',
    code: 'WL202611030001',
    name: '后山放牧安全边界',
    fenceType: '放牧区',
    color: '#10b981',
    shape: '自定义',
    enabled: true,
    createdAt: '2026-11-03 15:32:05',
    points: [
      { x: 20, y: 28 },
      { x: 31, y: 11 },
      { x: 50, y: 7 },
      { x: 69, y: 12 },
      { x: 79, y: 29 },
      { x: 64, y: 27 },
      { x: 46, y: 25 },
      { x: 28, y: 28 },
    ],
    associatedDevices: [
      {
        id: 'BS-M01',
        code: 'HOST-4G-BT52-05',
        name: '后山西坡林缘基站',
        category: '定位基站',
        location: '后山西坡林缘',
        status: 'online',
      },
      {
        id: 'BS-M02',
        code: 'HOST-4G-BT52-06',
        name: '后山西北茶山基站',
        category: '定位基站',
        location: '后山西北茶山',
        status: 'online',
      },
      {
        id: 'BS-M03',
        code: 'HOST-4G-BT52-07',
        name: '后山北脊主峰基站',
        category: '定位基站',
        location: '后山北脊主峰',
        status: 'online',
      },
      {
        id: 'BS-M04',
        code: 'HOST-4G-BT52-08',
        name: '后山东北竹林基站',
        category: '定位基站',
        location: '后山东北竹林',
        status: 'online',
      },
      {
        id: 'BS-M05',
        code: 'HOST-4G-BT52-09',
        name: '后山东麓饮水潭基站',
        category: '定位基站',
        location: '后山东麓饮水潭',
        status: 'online',
      },
    ],
  },
  {
    id: 'FENCE-002',
    code: 'WL202611050002',
    name: '1-4号核心养殖作业区',
    fenceType: '作业区',
    color: '#3b82f6',
    shape: '矩形',
    enabled: true,
    createdAt: '2026-11-05 09:18:42',
    points: [
      { x: 35, y: 33 },
      { x: 58, y: 33 },
      { x: 58, y: 56 },
      { x: 35, y: 56 },
    ],
    associatedDevices: [
      {
        id: 'BS-H01',
        code: 'HOST-4G-BT52-01',
        name: '1号特级种公鹿舍基站',
        category: '定位基站',
        location: '1号特级种公鹿舍',
        status: 'online',
      },
      {
        id: 'BS-H02',
        code: 'HOST-4G-BT52-02',
        name: '2号繁育母鹿舍基站',
        category: '定位基站',
        location: '2号繁育母鹿舍',
        status: 'online',
      },
      {
        id: 'BS-H03',
        code: 'HOST-4G-BT52-03',
        name: '3号优质育成鹿舍基站',
        category: '定位基站',
        location: '3号优质育成鹿舍',
        status: 'online',
      },
      {
        id: 'BS-H04',
        code: 'HOST-4G-BT52-04',
        name: '4号观察与隔离舍基站',
        category: '定位基站',
        location: '4号观察与隔离舍',
        status: 'online',
      },
      {
        id: 'ENV-01',
        code: 'ENV-BOX-01',
        name: '1号舍环境中央综合采集箱',
        category: '环境设备',
        location: '1号特级种公鹿舍',
        status: 'online',
      },
      {
        id: 'ENV-02',
        code: 'ENV-BOX-02',
        name: '2号舍环境中央综合采集箱',
        category: '环境设备',
        location: '2号繁育母鹿舍',
        status: 'online',
      },
    ],
  },
  {
    id: 'FENCE-003',
    code: 'WL202611120003',
    name: '4号隔离舍防疫禁入区',
    fenceType: '隔离区',
    color: '#ef4444',
    shape: '圆形',
    enabled: true,
    createdAt: '2026-11-12 14:25:10',
    points: [],
    circle: { cx: 52, cy: 50, radius: 7.5 },
    associatedDevices: [
      {
        id: 'BS-H04',
        code: 'HOST-4G-BT52-04',
        name: '4号观察与隔离舍基站',
        category: '定位基站',
        location: '4号观察与隔离舍',
        status: 'online',
      },
      {
        id: 'ENV-04',
        code: 'ENV-BOX-04',
        name: '4号舍环境中央综合采集箱',
        category: '环境设备',
        location: '4号健康观察与隔离舍',
        status: 'online',
      },
    ],
  },
  {
    id: 'FENCE-004',
    code: 'WL202611200004',
    name: '南坡陡崖危险预警区',
    fenceType: '危险区',
    color: '#f59e0b',
    shape: '自定义',
    enabled: false,
    createdAt: '2026-11-20 11:06:33',
    points: [
      { x: 64, y: 58 },
      { x: 80, y: 55 },
      { x: 83, y: 70 },
      { x: 67, y: 72 },
    ],
    associatedDevices: [],
  },
];

export const MOCK_ELECTRONIC_FENCES = initialElectronicFences;
export const MOCK_DEER_BREEDS = initialDeerBreeds;
export const MOCK_HOUSES = initialHouses;
export const MOCK_DEVICES = initialDevices;
export const MOCK_ENV_DATA = initialSensorData;
export const MOCK_VIDEO_DATA = initialVideoData;
export const MOCK_PDA_DATA = initialPdaData;
export const MOCK_TAG_DATA = initialEarTagData;
export const MOCK_OTHER_DATA = initialOtherData;
export const MOCK_ALARMS = initialAlarms;
export const MOCK_ALARM_RULES = initialAlarmRules;
export const MOCK_TRANSFER_RECORDS = initialTransfers;
export const MOCK_CAMERAS = initialCameraPoints;
export const MOCK_QUAD_VIDEO_CONFIG = initialQuadVideoConfig;
export const MOCK_PASSAGE_TIME_CONFIG = initialPassageTimeConfig;
export const MOCK_PASSAGE_LOGS = generateInitialPassageLogs();
export const MOCK_BASE_STATION_ZONES = initialBaseStationZones;
export const MOCK_PDA_MODIFICATIONS = initialPdaModifications;

// ===================== 白天出栏放牧模拟场景数据集（主走道外出88头 + 西侧辅道外出22头 = 110头） =====================
export const generateDaytimePassageLogs = (): PassageReadRecord[] => {
  const logs: PassageReadRecord[] = [];
  const today = new Date().toISOString().split('T')[0];

  // 1) 主走道通道读卡器 (RFID-PASS-4CH)：上午 08:00-09:00 外出 88 头（E2026-0001 ~ E2026-0088）
  for (let i = 1; i <= 88; i++) {
    const tagId = `E2026-${String(i).padStart(4, '0')}`;
    const min = Math.floor((i / 88) * 53) + 2; // 08:02 ~ 08:55
    const sec = (i * 19) % 60;
    const readTime = `08:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    const isMale = i <= 52;
    logs.push({
      id: `PL-DAY-AM-R1-${i}-A`,
      earTagId: tagId,
      deerName: `梅花鹿-${isMale ? '雄' : '雌'}-${String(i).padStart(3, '0')}号`,
      readTime,
      date: today,
      readerCode: 'RFID-PASS-4CH',
      antennaPort: (i % 4) + 1,
      rssi: -41 - (i % 15),
    });

    if (i % 3 !== 0) {
      const dupSec = (sec + 5) % 60;
      const dupMin = sec + 5 >= 60 ? Math.min(59, min + 1) : min;
      logs.push({
        id: `PL-DAY-AM-R1-${i}-B`,
        earTagId: tagId,
        deerName: `梅花鹿-${isMale ? '雄' : '雌'}-${String(i).padStart(3, '0')}号`,
        readTime: `08:${String(dupMin).padStart(2, '0')}:${String(dupSec).padStart(2, '0')}`,
        date: today,
        readerCode: 'RFID-PASS-4CH',
        antennaPort: ((i + 1) % 4) + 1,
        rssi: -44 - (i % 12),
      });
    }
  }

  // 2) 西侧辅道通道读卡器 (RFID-PASS-4CH-02)：上午 08:00-09:00 外出 22 头（E2026-0089 ~ E2026-0110）
  for (let i = 89; i <= 110; i++) {
    const idx = i - 88;
    const tagId = `E2026-${String(i).padStart(4, '0')}`;
    const min = Math.floor((idx / 22) * 48) + 4; // 08:04 ~ 08:52
    const sec = (i * 17) % 60;
    const readTime = `08:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    logs.push({
      id: `PL-DAY-AM-R2-${i}-A`,
      earTagId: tagId,
      deerName: `梅花鹿-雌-${String(i).padStart(3, '0')}号`,
      readTime,
      date: today,
      readerCode: 'RFID-PASS-4CH-02',
      antennaPort: (i % 4) + 1,
      rssi: -42 - (i % 12),
    });

    if (idx % 2 === 0) {
      const dupSec = (sec + 5) % 60;
      const dupMin = sec + 5 >= 60 ? Math.min(59, min + 1) : min;
      logs.push({
        id: `PL-DAY-AM-R2-${i}-B`,
        earTagId: tagId,
        deerName: `梅花鹿-雌-${String(i).padStart(3, '0')}号`,
        readTime: `08:${String(dupMin).padStart(2, '0')}:${String(dupSec).padStart(2, '0')}`,
        date: today,
        readerCode: 'RFID-PASS-4CH-02',
        antennaPort: ((i + 1) % 4) + 1,
        rssi: -45 - (i % 10),
      });
    }
  }

  // 非高峰期偶发折返读卡（当前处于白天放牧时段，傍晚 17:00-18:00 尚未开始回栏）
  [
    { idx: 111, time: '09:06:14', readerCode: 'RFID-PASS-4CH' },
    { idx: 112, time: '09:14:38', readerCode: 'RFID-PASS-4CH-02' },
  ].forEach((extra, k) => {
    logs.push({
      id: `PL-DAY-EXTRA-${k + 1}`,
      earTagId: `E2026-${String(extra.idx).padStart(4, '0')}`,
      deerName: `梅花鹿-雌-${String(extra.idx).padStart(3, '0')}号`,
      readTime: extra.time,
      date: today,
      readerCode: extra.readerCode,
      antennaPort: 2,
      rssi: -48,
    });
  });

  return logs.sort((a, b) => b.readTime.localeCompare(a.readTime));
};

// 白天出栏放牧基站感知分布（4 栋鹿舍留栏 58 头 + 后山外围 6 座基站放牧 142 头 = 总计 200 头）
export const MOCK_DAYTIME_BASE_STATION_ZONES: BaseStationZone[] = initialBaseStationZones.map((bs) => {
  switch (bs.id) {
    case 'BS-H01':
      return {
        ...bs,
        perceivedCount: 14,
        statusColor: 'cyan',
        lastSyncHour: '10:00',
        sampleTagIds: ['E2026-0001', 'E2026-0010', 'E2026-0038'],
      };
    case 'BS-H02':
      return {
        ...bs,
        perceivedCount: 16,
        statusColor: 'cyan',
        lastSyncHour: '10:00',
        sampleTagIds: ['E2026-0053', 'E2026-0060', 'E2026-0074'],
      };
    case 'BS-H03':
      return {
        ...bs,
        perceivedCount: 8,
        statusColor: 'cyan',
        lastSyncHour: '10:00',
        sampleTagIds: ['E2026-0118', 'E2026-0169'],
      };
    case 'BS-H04':
      return {
        ...bs,
        perceivedCount: 20,
        statusColor: 'rose',
        lastSyncHour: '10:00',
        sampleTagIds: ['E2026-0178', 'E2026-0185', 'E2026-0192'],
      };
    case 'BS-M01':
      return {
        ...bs,
        perceivedCount: 26,
        statusColor: 'amber',
        lastSyncHour: '10:00',
        sampleTagIds: ['E2026-0002', 'E2026-0005', 'E2026-0019', 'E2026-0024'],
      };
    case 'BS-M02':
      return {
        ...bs,
        perceivedCount: 22,
        statusColor: 'amber',
        lastSyncHour: '10:00',
        sampleTagIds: ['E2026-0003', 'E2026-0007', 'E2026-0041'],
      };
    case 'BS-M03':
      return {
        ...bs,
        perceivedCount: 34,
        statusColor: 'amber',
        lastSyncHour: '10:00',
        sampleTagIds: ['E2026-0004', 'E2026-0008', 'E2026-0011', 'E2026-0012'],
      };
    case 'BS-M04':
      return {
        ...bs,
        perceivedCount: 28,
        statusColor: 'amber',
        lastSyncHour: '10:00',
        sampleTagIds: ['E2026-0006', 'E2026-0009', 'E2026-0013'],
      };
    case 'BS-M05':
      return {
        ...bs,
        perceivedCount: 19,
        statusColor: 'emerald',
        lastSyncHour: '10:00',
        sampleTagIds: ['E2026-0014', 'E2026-0132'],
      };
    case 'BS-M06':
      return {
        ...bs,
        perceivedCount: 13,
        statusColor: 'emerald',
        lastSyncHour: '10:00',
        sampleTagIds: ['E2026-0092', 'E2026-0102'],
      };
    default:
      return bs;
  }
});

// 将鹿群坐标与活动指标切换为白天出栏放牧状态（保留发热/隔离及少数留舍个体在圈舍内）
const DAYTIME_GRAZING_SPOTS: Array<[number, number]> = [
  [25.5, 25.0],
  [33.8, 15.6],
  [48.5, 11.8],
  [28.5, 22.8],
  [64.5, 16.2],
  [37.2, 16.8],
  [52.6, 12.6],
  [68.8, 19.5],
  [46.2, 23.2], // 刚通过通道进入后山坡道
  [73.2, 27.6],
  [56.4, 15.2],
  [62.2, 24.4],
  [31.0, 19.4],
  [44.4, 14.0],
  [60.8, 18.8],
  [23.2, 28.0],
];

export const applyDaytimeGrazingToDeers = (
  sourceDeers: DeerRecord[],
  enabled: boolean
): DeerRecord[] => {
  const baseLookup = new Map(MOCK_DEERS.map((d) => [d.id, d]));

  if (!enabled) {
    return sourceDeers.map((d) => {
      const origin = baseLookup.get(d.id);
      if (!origin) return d;
      return {
        ...d,
        posX: origin.posX,
        posY: origin.posY,
        dailySteps: origin.dailySteps,
        activeHours: origin.activeHours,
        lastReportTime: origin.lastReportTime,
        healthNote: d.healthNote?.startsWith('【白天放牧】') ? origin.healthNote : d.healthNote,
      };
    });
  }

  return sourceDeers.map((d, idx) => {
    // 发热/隔离舍/部分留栏休息鹿只仍保留在圈舍内（如 idx === 0, idx === 9, H202604）
    const keepIndoors =
      d.status === 'sick' ||
      d.status === 'quarantine' ||
      d.houseId === 'H202604' ||
      idx === 0 ||
      idx === 9;

    if (keepIndoors) {
      return d;
    }

    // 前 14 只三维可交互个体与后山 6 大放牧区精准对应，呈现成群出栏放牧态势
    const spot = DAYTIME_GRAZING_SPOTS[idx % DAYTIME_GRAZING_SPOTS.length];
    const jitterX = idx < 14 ? 0 : (((idx * 17) % 100) / 100 - 0.5) * 8.5;
    const jitterY = idx < 14 ? 0 : (((idx * 29) % 100) / 100 - 0.5) * 6.0;
    const nextX = Number(Math.max(18, Math.min(79, spot[0] + jitterX)).toFixed(1));
    const nextY = Number(Math.max(9, Math.min(31, spot[1] + jitterY)).toFixed(1));
    const originSteps = baseLookup.get(d.id)?.dailySteps ?? d.dailySteps;
    const stepBoost = 2400 + ((idx * 317) % 2100);
    const boostedSteps = Math.max(d.dailySteps, originSteps + stepBoost);

    return {
      ...d,
      posX: nextX,
      posY: nextY,
      dailySteps: boostedSteps,
      activeHours: Number((boostedSteps / 650).toFixed(1)),
      lastReportTime: '5秒前',
      healthNote:
        idx < 14
          ? '【白天放牧】上午经主走道出栏，当前在后山生态牧场采食活动正常'
          : d.healthNote,
    };
  });
};

export const MOCK_DAYTIME_PASSAGE_LOGS = generateDaytimePassageLogs();

