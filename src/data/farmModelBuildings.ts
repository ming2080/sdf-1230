import { HouseModelBounds } from '../types/deer';

export interface ModelBuildingInfo {
  buildingId: string;
  buildingName: string;
  width: number;
  depth: number;
  wallHeight: number;
  roofHeight: number;
  center: { x: number; y: number; z: number };
  mapX: number;
  mapY: number;
  bounds: HouseModelBounds;
}

const roundCoord = (n: number) => Number(n.toFixed(2));

const toMapPercent = (wx: number, wz: number): [number, number] => {
  const xPct = Math.max(5, Math.min(95, Number((wx / 1.16 + 50).toFixed(1))));
  const yPct = Math.max(5, Math.min(95, Number((wz / 0.98 + 46).toFixed(1))));
  return [xPct, yPct];
};

const createBuildingDef = (spec: {
  buildingId: string;
  buildingName: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  wallHeight: number;
  roofHeight: number;
}): ModelBuildingInfo => {
  const [mapX, mapY] = toMapPercent(spec.x, spec.z);
  const halfW = spec.width / 2;
  const halfD = spec.depth / 2;
  const totalHeight = spec.wallHeight + spec.roofHeight;
  return {
    buildingId: spec.buildingId,
    buildingName: spec.buildingName,
    width: spec.width,
    depth: spec.depth,
    wallHeight: spec.wallHeight,
    roofHeight: spec.roofHeight,
    center: {
      x: roundCoord(spec.x),
      y: 0,
      z: roundCoord(spec.z),
    },
    mapX,
    mapY,
    bounds: {
      minX: roundCoord(spec.x - halfW),
      maxX: roundCoord(spec.x + halfW),
      minY: 0,
      maxY: roundCoord(totalHeight),
      minZ: roundCoord(spec.z - halfD),
      maxZ: roundCoord(spec.z + halfD),
    },
  };
};

/**
 * 三维鹿场地图中的主体建筑清单（与 DeerFarm3DScene 中建筑实体一一对应）
 */
export const FARM_MODEL_BUILDINGS: ModelBuildingInfo[] = [
  createBuildingDef({
    buildingId: 'BLD-01',
    buildingName: '北西侧 1 号主体建筑',
    x: -10.2,
    z: -11.5,
    width: 11.2,
    depth: 4.4,
    wallHeight: 2.3,
    roofHeight: 1.5,
  }),
  createBuildingDef({
    buildingId: 'BLD-02',
    buildingName: '北东侧 2 号主体建筑',
    x: 3.8,
    z: -11.5,
    width: 12.2,
    depth: 4.4,
    wallHeight: 2.3,
    roofHeight: 1.5,
  }),
  createBuildingDef({
    buildingId: 'BLD-03',
    buildingName: '中西侧 3 号主体建筑',
    x: -9.5,
    z: -1.8,
    width: 9.2,
    depth: 4.2,
    wallHeight: 2.2,
    roofHeight: 1.4,
  }),
  createBuildingDef({
    buildingId: 'BLD-04',
    buildingName: '中东侧 4 号主体建筑',
    x: 2.5,
    z: 5.2,
    width: 8.6,
    depth: 3.8,
    wallHeight: 2.1,
    roofHeight: 1.35,
  }),
  createBuildingDef({
    buildingId: 'BLD-05',
    buildingName: '南侧 5 号综合主体建筑',
    x: 5.2,
    z: 14.5,
    width: 9.8,
    depth: 3.8,
    wallHeight: 2.4,
    roofHeight: 1.4,
  }),
];

export const getFarmModelBuildingById = (buildingId?: string | null): ModelBuildingInfo | undefined =>
  FARM_MODEL_BUILDINGS.find((b) => b.buildingId === buildingId);
