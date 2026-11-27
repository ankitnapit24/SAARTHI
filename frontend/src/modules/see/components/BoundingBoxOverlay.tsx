import React from 'react';
import { DetectedObject } from '@/core/detector/types';

export interface BoundingBoxOverlayProps {
  objects: DetectedObject[];
  videoRef: React.RefObject<HTMLVideoElement>;
}

export const BoundingBoxOverlay: React.FC<BoundingBoxOverlayProps> = ({
  objects,
}) => {
  if (objects.length === 0) return null;

  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      {objects.map((obj) => {
        const { x, y, width, height } = obj.normalizedBbox;

        const leftPct = `${(x * 100).toFixed(2)}%`;
        const topPct = `${(y * 100).toFixed(2)}%`;
        const widthPct = `${(width * 100).toFixed(2)}%`;
        const heightPct = `${(height * 100).toFixed(2)}%`;

        // Color coding: yellow for general objects, cyan for electronics/accessories, emerald for vehicles/mobility
        const isPerson = obj.label === 'person';
        const borderColor = isPerson ? 'border-yellow-400' : 'border-cyan-400';
        const badgeBg = isPerson ? 'bg-yellow-400 text-black' : 'bg-cyan-500 text-black';

        return (
          <div
            key={obj.id}
            style={{
              left: leftPct,
              top: topPct,
              width: widthPct,
              height: heightPct,
            }}
            className={`absolute border-3 ${borderColor} rounded-md transition-all duration-100 shadow-[0_0_8px_rgba(0,0,0,0.8)]`}
          >
            {/* Object Tag Badge */}
            <div
              className={`absolute -top-7 left-0 px-2 py-0.5 rounded text-xs font-black tracking-wide flex items-center gap-1.5 whitespace-nowrap shadow-md ${badgeBg}`}
            >
              <span className="uppercase">{obj.label}</span>
              <span className="opacity-90 font-mono text-[10px]">
                {Math.round(obj.confidence * 100)}%
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
