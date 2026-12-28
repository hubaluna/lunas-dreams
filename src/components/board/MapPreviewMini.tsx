import React, { useMemo } from 'react';
import { ZONES } from '../../engine/catalog';
import {
  axialToPixel,
  computeRegionOuterEdges,
  getPointyHexVertices,
} from '../../engine/hexMath';
import type { BoardMapDefinition } from '../../engine/types';

export const MapPreviewMini: React.FC<{ map: BoardMapDefinition; className?: string }> = ({
  map,
  className = 'w-full h-36',
}) => {
  const size = 18;
  const { viewBox, edges } = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const h of map.hexes) {
      const p = axialToPixel(h.q, h.r, size);
      minX = Math.min(minX, p.x - size);
      maxX = Math.max(maxX, p.x + size);
      minY = Math.min(minY, p.y - size);
      maxY = Math.max(maxY, p.y + size);
    }
    const pad = 6;
    return {
      viewBox: `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`,
      edges: computeRegionOuterEdges(map.hexes, size),
    };
  }, [map]);

  return (
    <svg viewBox={viewBox} className={className} aria-label={map.name}>
      {map.hexes.map((h) => {
        const p = axialToPixel(h.q, h.r, size);
        const pts = getPointyHexVertices(p.x, p.y, size - 0.6)
          .map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`)
          .join(' ');
        return (
          <g key={h.id}>
            <polygon
              points={pts}
              fill={ZONES[h.zone].fill}
              fillOpacity={h.isStart ? 1 : 0.86}
              stroke="#0B1017"
              strokeWidth="0.6"
            />
            {h.isStart && (
              <circle cx={p.x} cy={p.y} r="5.5" fill="#FFF3C4" stroke="#8C7244" strokeWidth="1.4" />
            )}
          </g>
        );
      })}
      {edges.map((e, i) => (
        <line
          key={i}
          x1={e.x1}
          y1={e.y1}
          x2={e.x2}
          y2={e.y2}
          stroke="#E6C983"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
};
