import React, { useRef, useState } from 'react';
import {
  CourtSlot,
  LegalBounds,
  OverlapViolation,
  Point,
  ROLE_META,
  Situation,
  Zone,
} from '../engine/types';
import { getNeighborEdgesForZone } from '../engine/overlapValidator';

export interface CourtSVGProps {
  slots: CourtSlot[];
  positions: Record<Zone, Point>;
  arrowTargets?: Record<Zone, Point> | null;
  getPlayerName: (role: CourtSlot['activeRole']) => string;
  focusedZone?: Zone | null;
  onSelectZone?: (zone: Zone) => void;
  showNeighbors?: boolean;
  situation?: Situation;
  violations?: OverlapViolation[];
  draggableZone?: Zone | null;
  /** When true, all 6 player tokens on court can be dragged */
  draggableAll?: boolean;
  onDragPosition?: (zone: Zone, nextPoint: Point) => void;
  onActiveDragZoneChange?: (zone: Zone | null) => void;
  legalBounds?: LegalBounds | null;
  targetGhost?: { point: Point; label: string } | null;
  targetGhosts?: Array<{ point: Point; label: string }>;
  highlightedFaultZone?: Zone | null;
  wrongZones?: Zone[];
}

const COURT_X = 60;
const COURT_Y = 55;
const COURT_W = 900;
const COURT_H = 900;

function toSvg(pt: Point): { x: number; y: number } {
  return {
    x: COURT_X + (pt.x / 100) * COURT_W,
    y: COURT_Y + (pt.y / 100) * COURT_H,
  };
}

function fromSvg(svgX: number, svgY: number): Point {
  const x = ((svgX - COURT_X) / COURT_W) * 100;
  const y = ((svgY - COURT_Y) / COURT_H) * 100;
  return {
    x: Math.max(4, Math.min(96, x)),
    y: Math.max(5, Math.min(110, y)),
  };
}

const ZONE_WATERMARKS: Array<{ zone: Zone; x: number; y: number }> = [
  { zone: 4, x: 17, y: 18 },
  { zone: 3, x: 50, y: 18 },
  { zone: 2, x: 83, y: 18 },
  { zone: 5, x: 17, y: 68 },
  { zone: 6, x: 50, y: 68 },
  { zone: 1, x: 83, y: 68 },
];

export const CourtSVG: React.FC<CourtSVGProps> = ({
  slots,
  positions,
  arrowTargets,
  getPlayerName,
  focusedZone,
  onSelectZone,
  showNeighbors = false,
  situation = 'receive',
  violations = [],
  draggableZone = null,
  draggableAll = false,
  onDragPosition,
  onActiveDragZoneChange,
  legalBounds = null,
  targetGhost = null,
  targetGhosts = [],
  highlightedFaultZone = null,
  wrongZones = [],
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draggingZone, setDraggingZone] = useState<Zone | null>(null);

  const clientToSvgPoint = (clientX: number, clientY: number): Point | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const svgX = ((clientX - rect.left) / rect.width) * 1020;
    const svgY = ((clientY - rect.top) / rect.height) * 1100;
    return fromSvg(svgX, svgY);
  };

  const canDragZone = (zone: Zone) =>
    Boolean(onDragPosition) && (draggableAll || draggableZone === zone);

  const handlePointerDown = (zone: Zone, e: React.PointerEvent<SVGGElement>) => {
    if (canDragZone(zone)) {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      setDraggingZone(zone);
      onActiveDragZoneChange?.(zone);
      return;
    }
    if (onSelectZone) {
      onSelectZone(zone);
    }
  };

  const handlePointerMove = (zone: Zone, e: React.PointerEvent<SVGGElement>) => {
    if (draggingZone !== zone || !onDragPosition) return;
    const pt = clientToSvgPoint(e.clientX, e.clientY);
    if (pt) {
      onDragPosition(zone, pt);
    }
  };

  const handlePointerUp = (zone: Zone, e: React.PointerEvent<SVGGElement>) => {
    if (draggingZone === zone) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      setDraggingZone(null);
      onActiveDragZoneChange?.(null);
    }
  };

  const activeNeighborZone = draggingZone ?? draggableZone ?? focusedZone ?? null;
  const neighborEdges =
    showNeighbors && activeNeighborZone
      ? getNeighborEdgesForZone(activeNeighborZone, situation)
      : [];

  const isEdgeViolated = (a: Zone, b: Zone) =>
    violations.some(
      (v) =>
        (v.fromZone === a && v.toZone === b) || (v.fromZone === b && v.toZone === a),
    );

  return (
    <div className="relative w-full max-w-[440px] sm:max-w-[500px] mx-auto select-none">
      <svg
        ref={svgRef}
        viewBox="0 0 1020 1100"
        className="w-full h-auto rounded-2xl border border-slate-200 bg-slate-700 shadow-sm touch-none"
        role="img"
        aria-label="Röplabda 5-1 forgás pálya"
      >
        <defs>
          <marker
            id="arrowHead"
            markerWidth="10"
            markerHeight="10"
            refX="7"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 8 3.5, 0 7" fill="#0f172a" fillOpacity="0.65" />
          </marker>
          <marker
            id="arrowHeadFocus"
            markerWidth="10"
            markerHeight="10"
            refX="7"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 8 3.5, 0 7" fill="#0f172a" />
          </marker>
        </defs>

        {/* Clean slate outer zone */}
        <rect x="0" y="0" width="1020" height="1100" fill="#334155" />

        {/* Serving zone label */}
        <text
          x="510"
          y="1074"
          textAnchor="middle"
          fill="#cbd5e1"
          fontSize="20"
          fontWeight="600"
          letterSpacing="3"
        >
          NYITÓZÓNA
        </text>

        {/* Court floor */}
        <rect
          x={COURT_X}
          y={COURT_Y}
          width={COURT_W}
          height={COURT_H}
          fill="#f4cfa4"
          stroke="#ffffff"
          strokeWidth="6"
        />

        {/* Front 3m zone */}
        <rect
          x={COURT_X}
          y={COURT_Y}
          width={COURT_W}
          height={COURT_H / 3}
          fill="#f8d8b2"
          stroke="#ffffff"
          strokeWidth="4"
        />

        {/* Subtle zone guides */}
        <line
          x1={COURT_X + COURT_W / 3}
          y1={COURT_Y}
          x2={COURT_X + COURT_W / 3}
          y2={COURT_Y + COURT_H}
          stroke="#ffffff"
          strokeOpacity="0.35"
          strokeWidth="2.5"
          strokeDasharray="10 10"
        />
        <line
          x1={COURT_X + (COURT_W * 2) / 3}
          y1={COURT_Y}
          x2={COURT_X + (COURT_W * 2) / 3}
          y2={COURT_Y + COURT_H}
          stroke="#ffffff"
          strokeOpacity="0.35"
          strokeWidth="2.5"
          strokeDasharray="10 10"
        />

        {/* 3m Attack Line */}
        <line
          x1={COURT_X}
          y1={COURT_Y + COURT_H / 3}
          x2={COURT_X + COURT_W}
          y2={COURT_Y + COURT_H / 3}
          stroke="#ffffff"
          strokeWidth="6"
        />

        {/* Net */}
        <rect
          x={COURT_X - 18}
          y={COURT_Y - 12}
          width={COURT_W + 36}
          height="14"
          rx="4"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="2.5"
        />
        <text
          x="510"
          y={COURT_Y - 22}
          textAnchor="middle"
          fill="#e2e8f0"
          fontSize="20"
          fontWeight="700"
          letterSpacing="5"
        >
          HÁLÓ
        </text>

        {/* Zone watermarks */}
        {ZONE_WATERMARKS.map((z) => {
          const p = toSvg({ x: z.x, y: z.y });
          return (
            <text
              key={z.zone}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#78350f"
              fillOpacity="0.16"
              fontSize="82"
              fontWeight="800"
              pointerEvents="none"
            >
              {z.zone}
            </text>
          );
        })}

        {/* Legal bounding box */}
        {legalBounds && legalBounds.maxX > legalBounds.minX && legalBounds.maxY > legalBounds.minY && (
          (() => {
            const tl = toSvg({ x: legalBounds.minX, y: legalBounds.minY });
            const br = toSvg({ x: legalBounds.maxX, y: legalBounds.maxY });
            return (
              <rect
                x={tl.x}
                y={tl.y}
                width={Math.max(0, br.x - tl.x)}
                height={Math.max(0, br.y - tl.y)}
                fill="#16a34a"
                fillOpacity="0.15"
                stroke="#16a34a"
                strokeWidth="4"
                strokeDasharray="10 8"
                rx="10"
                pointerEvents="none"
              />
            );
          })()
        )}

        {/* Neighbor constraint lines */}
        {neighborEdges.map((edge) => {
          const a = toSvg(positions[edge.fromZone]);
          const b = toSvg(positions[edge.toZone]);
          const violated = isEdgeViolated(edge.fromZone, edge.toZone);
          return (
            <line
              key={`${edge.fromZone}-${edge.toZone}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={violated ? '#dc2626' : '#16a34a'}
              strokeWidth={violated ? 7 : 4.5}
              strokeDasharray="10 8"
              strokeLinecap="round"
              pointerEvents="none"
            />
          );
        })}

        {/* Violation lines */}
        {violations.map((v) => {
          const a = toSvg(positions[v.fromZone]);
          const b = toSvg(positions[v.toZone]);
          return (
            <line
              key={`v-${v.fromZone}-${v.toZone}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="#dc2626"
              strokeWidth="7"
              strokeDasharray="12 8"
              strokeLinecap="round"
              pointerEvents="none"
            />
          );
        })}

        {/* Movement arrows */}
        {arrowTargets &&
          slots.map((slot) => {
            const from = toSvg(positions[slot.zone]);
            const to = toSvg(arrowTargets[slot.zone]);
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 28) return null;
            const ux = dx / dist;
            const uy = dy / dist;
            const isFocus = focusedZone === slot.zone;
            const dimmed = focusedZone != null && !isFocus;
            return (
              <line
                key={`arrow-${slot.zone}`}
                x1={from.x + ux * 46}
                y1={from.y + uy * 46}
                x2={to.x - ux * 48}
                y2={to.y - uy * 48}
                stroke="#0f172a"
                strokeOpacity={dimmed ? 0.18 : isFocus ? 0.9 : 0.55}
                strokeWidth={isFocus ? 6 : 4}
                strokeDasharray="10 8"
                markerEnd={isFocus ? 'url(#arrowHeadFocus)' : 'url(#arrowHead)'}
                pointerEvents="none"
              />
            );
          })}

        {/* Ghost target markers (single or multiple) */}
        {[...(targetGhost ? [targetGhost] : []), ...targetGhosts].map((ghost, idx) => {
          const g = toSvg(ghost.point);
          return (
            <g key={`ghost-${ghost.label}-${idx}`} transform={`translate(${g.x}, ${g.y})`} pointerEvents="none">
              <circle
                r="46"
                fill="#16a34a"
                fillOpacity="0.2"
                stroke="#15803d"
                strokeWidth="4.5"
                strokeDasharray="10 6"
              />
              <text
                y="6"
                textAnchor="middle"
                fill="#14532d"
                fontSize="19"
                fontWeight="800"
              >
                {ghost.label}
              </text>
            </g>
          );
        })}

        {/* Player Tokens */}
        {slots.map((slot) => {
          const pt = toSvg(positions[slot.zone]);
          const meta = ROLE_META[slot.activeRole];
          const playerName = getPlayerName(slot.activeRole);
          const isFocused = focusedZone === slot.zone;
          const isDraggable = canDragZone(slot.zone);
          const isDragging = draggingZone === slot.zone;
          const isDimmed = focusedZone != null && !isFocused && draggableZone == null && !draggableAll;
          const isFault =
            highlightedFaultZone === slot.zone ||
            wrongZones.includes(slot.zone) ||
            violations.some((v) => v.fromZone === slot.zone || v.toZone === slot.zone);

          return (
            <g
              key={slot.zone}
              transform={`translate(${pt.x}, ${pt.y})`}
              className={isDragging ? '' : 'court-token-animated'}
              style={{
                cursor: isDraggable ? (isDragging ? 'grabbing' : 'grab') : onSelectZone ? 'pointer' : 'default',
                opacity: isDimmed ? 0.45 : 1,
              }}
              onPointerDown={(e) => handlePointerDown(slot.zone, e)}
              onPointerMove={(e) => handlePointerMove(slot.zone, e)}
              onPointerUp={(e) => handlePointerUp(slot.zone, e)}
              onPointerCancel={(e) => handlePointerUp(slot.zone, e)}
            >
              {/* Invisible enlarged touch hit target for mobile thumbs */}
              {(isDraggable || onSelectZone) && (
                <circle r="58" fill="transparent" />
              )}

              {(isFocused || (!draggableAll && isDraggable) || isDragging || isFault) && (
                <circle
                  r={isDraggable ? 55 : 50}
                  fill="none"
                  stroke={isFault ? '#dc2626' : '#0f172a'}
                  strokeWidth={isFault ? 6 : 4.5}
                  strokeDasharray={isDraggable ? '10 6' : undefined}
                />
              )}

              <circle
                r="42"
                fill={meta.colorHex}
                stroke="#ffffff"
                strokeWidth="4.5"
              />

              <text
                y="-4"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#ffffff"
                fontSize="26"
                fontWeight="900"
                pointerEvents="none"
              >
                {meta.shortHu}
              </text>

              <text
                y="22"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#ffffff"
                fillOpacity="0.92"
                fontSize="16"
                fontWeight="700"
                pointerEvents="none"
              >
                Z{slot.zone}
              </text>

              <rect
                x="-56"
                y="46"
                width="112"
                height="27"
                rx="13.5"
                fill="#0f172a"
                pointerEvents="none"
              />
              <text
                y="60"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#ffffff"
                fontSize="18"
                fontWeight="700"
                pointerEvents="none"
              >
                {playerName.length > 9 ? `${playerName.slice(0, 8)}…` : playerName}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
