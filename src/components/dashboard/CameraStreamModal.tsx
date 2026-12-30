import React, { useEffect } from 'react';
import { CameraPoint } from '../../types/deer';
import { X, Video } from 'lucide-react';

interface CameraStreamModalProps {
  camera: CameraPoint | null;
  onClose: () => void;
}

export const CameraStreamModal: React.FC<CameraStreamModalProps> = ({
  camera,
  onClose,
}) => {
  useEffect(() => {
    if (!camera) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [camera, onClose]);

  if (!camera) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#091f2c] border border-cyan-500/40 shadow-2xl overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center shrink-0">
              <Video className="w-4.5 h-4.5 text-cyan-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white truncate">{camera.name}</h3>
                <span className="text-[11px] font-mono text-cyan-300 shrink-0">{camera.code}</span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-2 truncate mt-0.5">
                <span>{camera.zone}</span>
                <span>·</span>
                <span>{camera.locationDesc}</span>
                <span>·</span>
                <span className="font-mono text-slate-300">{camera.ip}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
            title="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
