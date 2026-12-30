import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { BaseStationZone, CameraPoint, HouseInfo } from '../../types/deer';
import {
  DeerFarm3DScene,
  ProjectedPin,
  ThreeCameraPreset,
} from '../dashboard/DeerFarm3DScene';
import {
  FARM_MODEL_BUILDINGS,
  ModelBuildingInfo,
  getFarmModelBuildingById,
} from '../../data/farmModelBuildings';
import { X, Building2, Check, RotateCcw, MapPin } from 'lucide-react';

interface HouseBuildingPickerModalProps {
  open: boolean;
  baseStations: BaseStationZone[];
  cameras?: CameraPoint[];
  houses: HouseInfo[];
  editingHouseId?: string | null;
  initialBuildingId?: string | null;
  houseLabel?: string;
  onCancel: () => void;
  onConfirm: (building: ModelBuildingInfo) => void;
}

export const HouseBuildingPickerModal: React.FC<HouseBuildingPickerModalProps> = ({
  open,
  baseStations,
  cameras = [],
  houses,
  editingHouseId = null,
  initialBuildingId = null,
  houseLabel,
  onCancel,
  onConfirm,
}) => {
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(initialBuildingId);
  const [cameraPreset, setCameraPreset] = useState<ThreeCameraPreset | null>(null);
  const [projectedPins, setProjectedPins] = useState<Record<string, ProjectedPin>>({});

  // 统计各主体建筑下已关联的其他鹿舍（仅作参考展示，不限制重复选择）
  const linkedHousesByBuilding = useMemo(() => {
    const map = new Map<string, HouseInfo[]>();
    houses.forEach((h) => {
      if (h.buildingId && h.id !== editingHouseId) {
        const list = map.get(h.buildingId) || [];
        list.push(h);
        map.set(h.buildingId, list);
      }
    });
    return map;
  }, [houses, editingHouseId]);

  const selectedBuilding = useMemo(
    () => getFarmModelBuildingById(selectedBuildingId) || null,
    [selectedBuildingId]
  );

  useEffect(() => {
    if (open) {
      setSelectedBuildingId(initialBuildingId || null);
    }
  }, [open, initialBuildingId]);

  const handleProjectedUpdate = useCallback((positions: Record<string, ProjectedPin>) => {
    setProjectedPins(positions);
  }, []);

  const handleCanvasBackgroundClick = useCallback(() => {
    // 主体建筑选址模式下点击空白区域不清空已选建筑
  }, []);

  const handleSelectBuilding = useCallback(
    (building: ModelBuildingInfo, focusCamera = false) => {
      setSelectedBuildingId(building.buildingId);
      if (focusCamera) {
        setCameraPreset({
          id: `building-${building.buildingId}`,
          targetPct: { x: building.mapX, y: building.mapY },
          distance: 34,
          nonce: Date.now(),
        });
      }
    },
    []
  );

  if (!open) return null;

  const handleResetView = () => {
    setCameraPreset({
      id: 'reset',
      targetPct: { x: 50, y: 42 },
      distance: 66,
      polarAngle: 0.96,
      azimuthAngle: 0,
      nonce: Date.now(),
    });
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/65 flex items-center justify-center z-[60] p-4"
      onClick={onCancel}
    >
      <div
        className="bg-white rounded-2xl border border-[#d6e4db] shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 顶部标题栏 */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                三维地图选择主体建筑{houseLabel ? ` · ${houseLabel}` : ''}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 主体建筑快速选择栏 */}
        <div className="px-5 py-2.5 bg-[#f6faf7] border-b border-[#e2ece6] flex flex-wrap items-center gap-2 text-xs shrink-0">
          <span className="text-slate-500 font-semibold mr-1">地图主体建筑：</span>
          {FARM_MODEL_BUILDINGS.map((b) => {
            const linkedHouses = linkedHousesByBuilding.get(b.buildingId) || [];
            const isSelected = selectedBuildingId === b.buildingId;
            return (
              <button
                key={b.buildingId}
                type="button"
                onClick={() => handleSelectBuilding(b, true)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-700 border-[#d6e4db] hover:border-emerald-400 hover:bg-emerald-50/50'
                }`}
                title={
                  linkedHouses.length > 0
                    ? `已有鹿舍：${linkedHouses.map((h) => `${h.name}(${h.id})`).join('、')}，可继续在此建筑内新建/绑定`
                    : `点击选中并定位到 ${b.buildingName}`
                }
              >
                <Building2
                  className={`w-3 h-3 shrink-0 ${
                    isSelected ? 'text-emerald-100' : 'text-emerald-600'
                  }`}
                />
                <span>{b.buildingName}</span>
                {linkedHouses.length > 0 && (
                  <span
                    className={`text-[10px] ${
                      isSelected ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    ({linkedHouses.length}舍)
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 3D 交互画布 */}
        <div className="relative w-full h-[430px] bg-[#16344d] overflow-hidden shrink-0">
          <DeerFarm3DScene
            baseStations={baseStations}
            cameras={cameras}
            deers={[]}
            showDeerLayer={false}
            showRegionLayer={false}
            isPlayingTrack={false}
            trackProgress={0}
            cameraPreset={cameraPreset}
            autoCruise={false}
            qualityMode="low"
            onProjectedUpdate={handleProjectedUpdate}
            onCanvasBackgroundClick={handleCanvasBackgroundClick}
            pickBuildingMode={true}
            selectedBuildingId={selectedBuildingId}
            occupiedBuildingIds={[]}
            onPickBuilding={(building) => handleSelectBuilding(building, false)}
          />

          {/* 3D 建筑上方可点击标签 */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {FARM_MODEL_BUILDINGS.map((b) => {
              const pin = projectedPins[`building:${b.buildingId}`];
              if (!pin || !pin.visible) return null;
              const linkedHouses = linkedHousesByBuilding.get(b.buildingId) || [];
              const isSelected = selectedBuildingId === b.buildingId;
              return (
                <button
                  key={b.buildingId}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectBuilding(b, false);
                  }}
                  style={{
                    transform: `translate3d(${pin.x}px, ${pin.y}px, 0) translate(-50%, -100%)`,
                  }}
                  className={`pointer-events-auto absolute top-0 left-0 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shadow-md whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-emerald-600 text-white border-emerald-300'
                      : 'bg-slate-900/85 text-white border-emerald-300/60 hover:bg-emerald-800/90'
                  }`}
                >
                  {isSelected ? (
                    <Check className="w-3 h-3 text-emerald-100 shrink-0" />
                  ) : (
                    <MapPin className="w-3 h-3 text-emerald-300 shrink-0" />
                  )}
                  <span>{b.buildingName}</span>
                  {isSelected ? (
                    <span className="text-[10px] text-emerald-100 font-normal">已选中</span>
                  ) : linkedHouses.length > 0 ? (
                    <span className="text-[10px] text-emerald-200 font-normal">
                      已有{linkedHouses.length}舍
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* 左上角操作提示 */}
          <div className="absolute top-3 left-3 bg-slate-900/85 text-white text-xs px-3 py-2 rounded-lg border border-white/15 pointer-events-none flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>直接单击地图中的主体建筑即可选中并自动带出范围坐标</span>
          </div>

          {/* 右上角复位视角 */}
          <button
            type="button"
            onClick={handleResetView}
            className="absolute top-3 right-3 px-2.5 py-1.5 bg-slate-900/85 hover:bg-slate-900 text-white text-xs rounded-lg border border-white/15 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-300" />
            <span>复位视角</span>
          </button>

          {/* 底部当前选中建筑与范围坐标悬浮条 */}
          <div className="absolute bottom-3 left-3 right-3 bg-slate-900/90 text-white px-4 py-2.5 rounded-xl border border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
            {selectedBuilding ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  {selectedBuilding.buildingName} ({selectedBuilding.buildingId})
                </span>
                <span className="font-mono text-[11px] text-slate-200 tabular-nums">
                  X: {selectedBuilding.bounds.minX.toFixed(1)} ~ {selectedBuilding.bounds.maxX.toFixed(1)}
                </span>
                <span className="font-mono text-[11px] text-slate-200 tabular-nums">
                  Z: {selectedBuilding.bounds.minZ.toFixed(1)} ~ {selectedBuilding.bounds.maxZ.toFixed(1)}
                </span>
                <span className="font-mono text-[11px] text-slate-200 tabular-nums">
                  Y: {selectedBuilding.bounds.minY.toFixed(1)} ~ {selectedBuilding.bounds.maxY.toFixed(1)}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-amber-300">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>暂未选择主体建筑，请单击地图中的任意主体建筑</span>
              </div>
            )}
            <span className="text-[11px] text-slate-400">左键拖拽旋转 · 右键平移 · 滚轮缩放</span>
          </div>
        </div>

        {/* 底部操作栏 */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3 text-xs shrink-0">
          <div className="text-slate-500">
            {selectedBuilding
              ? `已锁定「${selectedBuilding.buildingName}」，确认后将自动带出该建筑范围坐标。`
              : '确认后将自动绑定所选主体建筑并带出其三维范围坐标。'}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              disabled={!selectedBuilding}
              onClick={() => {
                if (selectedBuilding) onConfirm(selectedBuilding);
              }}
              className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>确认使用该建筑位置</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
