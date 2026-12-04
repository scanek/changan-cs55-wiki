import React, { useMemo, useState } from 'react';
import { Check, Copy, Eye, EyeOff, Layers, Maximize2, Sparkles, X } from 'lucide-react';
import { FuseBox, FuseItem } from '../types';
import { FUSE_BOX_HOTSPOTS, FuseHotspot } from '../data/fuseHotspots';
import { getAssetUrl } from '../utils/assets';

interface InteractiveFuseDiagramProps {
  box: FuseBox;
  selectedFuseCode: string | null;
  matchedFuseCodes: Set<string>;
  hasActiveFilter: boolean;
  copiedCode: string | null;
  onSelectFuse: (fuse: FuseItem | null) => void;
  onCopyCode: (code: string) => void;
  onOpenFullscreen?: () => void;
  compactMaxHeight?: boolean;
  zoomLevel?: number;
}

export const InteractiveFuseDiagram: React.FC<InteractiveFuseDiagramProps> = ({
  box,
  selectedFuseCode,
  matchedFuseCodes,
  hasActiveFilter,
  copiedCode,
  onSelectFuse,
  onCopyCode,
  onOpenFullscreen,
  compactMaxHeight = true,
  zoomLevel = 1,
}) => {
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [showHotspots, setShowHotspots] = useState<boolean>(true);

  const itemsByCode = useMemo(() => {
    const map = new Map<string, FuseItem>();
    for (const item of box.items) {
      map.set(item.code, item);
    }
    return map;
  }, [box]);

  const activeHotspots: { hs: FuseHotspot; fuse: FuseItem }[] = useMemo(() => {
    const raw = FUSE_BOX_HOTSPOTS[box.id] || [];
    const mapped: { hs: FuseHotspot; fuse: FuseItem }[] = [];
    for (const hs of raw) {
      const fuse = itemsByCode.get(hs.code);
      if (fuse) {
        mapped.push({ hs, fuse });
      }
    }
    return mapped;
  }, [box.id, itemsByCode]);

  const inspectedCode = hoveredCode || selectedFuseCode;
  const inspectedFuse = inspectedCode ? itemsByCode.get(inspectedCode) || null : null;

  const matchedInThisBoxCount = useMemo(() => {
    if (!hasActiveFilter) return 0;
    return activeHotspots.filter(({ fuse }) => matchedFuseCodes.has(fuse.code)).length;
  }, [activeHotspots, hasActiveFilter, matchedFuseCodes]);

  if (!box.image) return null;

  return (
    <div className="bg-white dark:bg-dark-850 border border-slate-200 dark:border-dark-750 rounded-2xl overflow-hidden shadow-sm">
      {/* Header Controls */}
      {onOpenFullscreen && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-100 dark:border-dark-750 bg-slate-50/75 dark:bg-dark-800/60">
          <div className="flex items-center space-x-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Интерактивная схема: {box.title}
            </span>
            {hasActiveFilter && matchedInThisBoxCount > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                Подсвечено: {matchedInThisBoxCount}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={() => setShowHotspots((v) => !v)}
              className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl text-xs font-bold border transition ${
                showHotspots
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                  : 'bg-slate-100 dark:bg-dark-750 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-dark-700'
              }`}
              title="Показать / скрыть интерактивные зоны предохранителей"
            >
              {showHotspots ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>Зоны ({activeHotspots.length})</span>
            </button>

            <button
              type="button"
              onClick={onOpenFullscreen}
              className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-brand-50 dark:bg-brand-950/40 hover:bg-brand-100 dark:hover:bg-brand-900/40 text-brand-600 dark:text-brand-400 text-xs font-bold transition"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Во весь экран</span>
            </button>
          </div>
        </div>
      )}

      {/* Selected / Hovered Fuse Live Inspector */}
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-dark-800/40 border-b border-slate-100 dark:border-dark-750 min-h-[54px] flex items-center justify-between gap-3">
        {inspectedFuse ? (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex items-center space-x-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onCopyCode(inspectedFuse.code)}
                className="inline-flex items-center space-x-1 font-mono font-black text-xs px-2.5 py-1 rounded-lg bg-brand-600 text-white hover:bg-brand-700 transition flex-shrink-0"
                title="Скопировать код"
              >
                <span>{inspectedFuse.code}</span>
                {copiedCode === inspectedFuse.code ? (
                  <Check className="w-3 h-3 text-emerald-200" />
                ) : (
                  <Copy className="w-3 h-3 opacity-80" />
                )}
              </button>

              {inspectedFuse.rating && (
                <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-md bg-slate-200 dark:bg-dark-700 text-slate-800 dark:text-slate-200 flex-shrink-0">
                  {inspectedFuse.rating}
                </span>
              )}

              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 flex-shrink-0">
                {inspectedFuse.powerType === 'battery'
                  ? 'BAT+ 12V'
                  : inspectedFuse.powerType === 'acc'
                  ? 'ACC'
                  : inspectedFuse.powerType === 'ignition'
                  ? 'IGN'
                  : 'Цепь'}
              </span>

              <div className="min-w-0">
                <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                  {inspectedFuse.name}
                </p>
                {inspectedFuse.description && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {inspectedFuse.description}
                  </p>
                )}
              </div>
            </div>

            {selectedFuseCode === inspectedFuse.code && (
              <button
                type="button"
                onClick={() => onSelectFuse(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-dark-700 transition flex-shrink-0"
                title="Снять выделение"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
            <Sparkles className="w-4 h-4 text-brand-500 flex-shrink-0" />
            <span>
              Нажмите или наведите курсор на любой предохранитель прямо на схеме ({activeHotspots.length} интерактивных зон)
            </span>
          </div>
        )}
      </div>

      {/* Schematic Viewport with Locked % Hotspots */}
      <div
        className={`bg-slate-100 dark:bg-dark-900 overflow-auto p-2 sm:p-4 text-center ${
          compactMaxHeight ? 'max-h-[480px]' : 'flex-1 h-full'
        }`}
      >
        <div
          style={{
            width: `${Math.round(540 * zoomLevel)}px`,
            maxWidth: zoomLevel <= 1 ? '100%' : 'none',
          }}
          className="relative inline-block select-none transition-all duration-150 align-top"
        >
          <img
            src={getAssetUrl(box.image)}
            alt={`Интерактивная схема ${box.title}`}
            className="block w-full h-auto rounded-lg shadow-sm"
            draggable={false}
          />

          {showHotspots &&
            activeHotspots.map(({ hs, fuse }) => {
              const isSelected = selectedFuseCode === fuse.code;
              const isHovered = hoveredCode === fuse.code;
              const isSearchMatched = hasActiveFilter && matchedFuseCodes.has(fuse.code);

              let overlayClass =
                'border border-brand-500/25 bg-brand-500/5 hover:bg-brand-500/25 hover:border-brand-500';
              if (isSelected || isHovered) {
                overlayClass =
                  'border-2 border-brand-500 bg-brand-500/30 ring-2 ring-brand-400/70 shadow-md z-20';
              } else if (isSearchMatched) {
                overlayClass =
                  'border-2 border-amber-500 bg-amber-400/35 ring-2 ring-amber-400/80 animate-pulse z-10';
              }

              return (
                <button
                  key={fuse.code}
                  type="button"
                  onMouseEnter={() => setHoveredCode(fuse.code)}
                  onMouseLeave={() => setHoveredCode((prev) => (prev === fuse.code ? null : prev))}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectFuse(selectedFuseCode === fuse.code ? null : fuse);
                  }}
                  style={{
                    left: `${hs.x}%`,
                    top: `${hs.y}%`,
                    width: `${hs.w}%`,
                    height: `${hs.h}%`,
                  }}
                  title={`${fuse.code}${fuse.rating ? ` (${fuse.rating})` : ''} — ${fuse.name}`}
                  aria-label={`${fuse.code} ${fuse.name}`}
                  className={`absolute rounded-[3px] transition-all duration-150 cursor-pointer focus:outline-none ${overlayClass}`}
                />
              );
            })}
        </div>
      </div>

      {/* Subtle legend */}
      <div className="px-4 py-2 bg-slate-50/80 dark:bg-dark-850 border-t border-slate-100 dark:border-dark-750 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center space-x-1.5">
            <span className="w-3 h-2.5 rounded-[2px] border border-brand-500/50 bg-brand-500/15 inline-block" />
            <span>Интерактивная ячейка</span>
          </span>
          <span className="inline-flex items-center space-x-1.5">
            <span className="w-3 h-2.5 rounded-[2px] border-2 border-amber-500 bg-amber-400/35 inline-block" />
            <span>Найдено поиском / фильтром</span>
          </span>
          <span className="inline-flex items-center space-x-1.5">
            <span className="w-3 h-2.5 rounded-[2px] border-2 border-brand-500 bg-brand-500/30 inline-block" />
            <span>Выбрано</span>
          </span>
        </div>
        {!onOpenFullscreen && (
          <span className="inline-flex items-center space-x-1 font-medium">
            <Layers className="w-3 h-3 text-brand-500" />
            <span>Масштаб: {Math.round(zoomLevel * 100)}%</span>
          </span>
        )}
      </div>
    </div>
  );
};
