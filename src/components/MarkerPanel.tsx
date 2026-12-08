import React, { useRef, useState } from 'react';
import { useAppStore } from '../store';
import { X, ChevronRight, ChevronLeft } from 'lucide-react';

const MARKER_SIZE_SLIDER_MIN = 0.5;
const MARKER_SIZE_SLIDER_MAX = 3;

const formatMarkerSize = (size: number) =>
  Number.isInteger(size) ? size.toFixed(1) : String(size);

interface MarkerSizeControlProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  className?: string;
}

const MarkerSizeControl: React.FC<MarkerSizeControlProps> = ({
  label,
  value,
  onChange,
  className = '',
}) => {
  const [draft, setDraft] = useState<string | null>(null);
  const valueOnFocusRef = useRef(value);

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(raw);
    const parsed = Number(raw);
    if (raw.trim() !== '' && Number.isFinite(parsed) && parsed > 0) {
      onChange(parsed);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      setDraft(null);
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      onChange(valueOnFocusRef.current);
      setDraft(null);
      e.currentTarget.blur();
    }
  };

  const sliderValue = Math.min(
    MARKER_SIZE_SLIDER_MAX,
    Math.max(MARKER_SIZE_SLIDER_MIN, value),
  );

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="text-xs text-muted shrink-0 w-16">{label}</span>
      <input
        type="range"
        min={MARKER_SIZE_SLIDER_MIN}
        max={MARKER_SIZE_SLIDER_MAX}
        step="0.1"
        aria-label={`${label} slider`}
        value={sliderValue}
        onChange={(e) => {
          setDraft(null);
          onChange(Number(e.target.value));
        }}
        className="flex-1 min-w-0 h-1.5 accent-accent cursor-pointer"
      />
      <div className="flex items-center gap-0.5 shrink-0">
        <input
          type="number"
          min="0.1"
          step="0.1"
          aria-label={label}
          value={draft ?? formatMarkerSize(value)}
          onFocus={() => {
            valueOnFocusRef.current = value;
            setDraft(formatMarkerSize(value));
          }}
          onChange={handleNumberChange}
          onBlur={() => setDraft(null)}
          onKeyDown={handleKeyDown}
          className="w-12 bg-base border border-line rounded px-1 py-0.5 text-xs text-content text-right tabular-nums focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span className="text-xs text-muted select-none">×</span>
      </div>
    </div>
  );
};

interface MarkerPanelProps {
  collapsed: boolean;
  onToggle: () => void;
}

export const MarkerPanel: React.FC<MarkerPanelProps> = ({ collapsed, onToggle }) => {
  const {
    image1,
    image2,
    removeMarker,
    updateMarkerLabel,
    updateMarkerColor,
    removeRectangle,
    updateRectangleLabel,
    updateRectangleColor,
    markerSize1,
    markerSize2,
    rectBorderSize1,
    rectBorderSize2,
    setMarkerSize,
    setRectBorderSize,
  } = useAppStore();

  const markers1 = image1.markers;
  const markers2 = image2.markers;
  const rects1 = image1.rectangles || [];
  const rects2 = image2.rectangles || [];

  const allMarkerIds = Array.from(new Set([...markers1.map(m => m.id), ...markers2.map(m => m.id)]));
  const allRectIds = Array.from(new Set([...rects1.map(r => r.id), ...rects2.map(r => r.id)]));

  const totalAnnotations = allMarkerIds.length + allRectIds.length;

  if (collapsed) {
    return (
      <div className="w-8 bg-elevated border-l border-line flex flex-col h-full z-10 overflow-hidden">
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center py-3 text-muted hover:text-content hover:bg-raised transition-colors"
          title="Expand annotations panel"
        >
          <ChevronLeft size={16} />
        </button>
        <div className="flex-1 flex items-center justify-center">
          <span
            className="text-xs text-muted font-semibold tracking-widest select-none"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            ANNOTATIONS {totalAnnotations > 0 ? `(${totalAnnotations})` : ''}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-80 bg-elevated border-l border-line flex flex-col h-full z-10 overflow-hidden">
      <div className="p-4 border-b border-line flex items-start justify-between">
        <div className="flex-1 min-w-0 pr-2">
          <h2 className="font-display text-lg font-bold text-content">Annotations</h2>
          <p className="text-sm text-muted">Click to place markers or drag to draw areas</p>
          <MarkerSizeControl
            label="Ref size"
            value={markerSize1}
            onChange={(size) => setMarkerSize(1, size)}
            className="mt-3"
          />
          <MarkerSizeControl
            label="Comp size"
            value={markerSize2}
            onChange={(size) => setMarkerSize(2, size)}
            className="mt-1.5"
          />
          <div className="flex items-center gap-2 mt-1.5 border-t border-line pt-2.5">
            <span className="text-xs text-muted shrink-0 w-16">Ref border</span>
            <input
              type="range"
              min="1"
              max="10"
              step="0.5"
              value={rectBorderSize1}
              onChange={(e) => setRectBorderSize(1, Number(e.target.value))}
              className="flex-1 h-1.5 accent-accent cursor-pointer"
            />
            <span className="text-xs text-muted w-8 text-right shrink-0 tabular-nums">
              {rectBorderSize1.toFixed(1)}px
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-xs text-muted shrink-0 w-16">Comp border</span>
            <input
              type="range"
              min="1"
              max="10"
              step="0.5"
              value={rectBorderSize2}
              onChange={(e) => setRectBorderSize(2, Number(e.target.value))}
              className="flex-1 h-1.5 accent-accent cursor-pointer"
            />
            <span className="text-xs text-muted w-8 text-right shrink-0 tabular-nums">
              {rectBorderSize2.toFixed(1)}px
            </span>
          </div>
        </div>
        <button
          onClick={onToggle}
          className="mt-1 p-1 text-muted hover:text-content hover:bg-raised rounded transition-colors"
          title="Collapse annotations panel"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-slim p-4 space-y-4">
        {totalAnnotations === 0 ? (
          <div className="text-center text-muted text-sm mt-10">
            No markers or areas yet — click or drag on an image to add them
          </div>
        ) : (
          <>
            {/* Markers Section */}
            {allMarkerIds.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-muted uppercase tracking-wider pl-1">Markers</h3>
                {allMarkerIds.map(id => {
                  const m1 = markers1.find(m => m.id === id);
                  const m2 = markers2.find(m => m.id === id);
                  const label = m1?.label || m2?.label || '';
                  const color = m1?.color || m2?.color || '#ef4444';

                  return (
                    <div
                      key={id}
                      onClick={() => window.dispatchEvent(new CustomEvent('center-marker', { detail: { id } }))}
                      className="bg-raised rounded-lg p-3 border border-line flex flex-col gap-3 group transition-colors hover:bg-[#3a3a3a] cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 border-2"
                          style={{ backgroundColor: `${color}33`, borderColor: color, color }}
                        >
                          {label}
                        </div>

                        <input
                          type="text"
                          value={label}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateMarkerLabel(id, e.target.value)}
                          className="bg-base border border-line rounded px-2 py-1 flex-1 text-sm text-content placeholder:text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
                          placeholder="Label…"
                        />

                        <button
                          onClick={(e) => { e.stopPropagation(); removeMarker(id); }}
                          className="text-muted hover:text-danger p-1 rounded-md hover:bg-base transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Remove marker"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 px-1">
                        <span className="text-xs text-muted">Color</span>
                        <input
                          type="color"
                          value={color}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateMarkerColor(id, e.target.value)}
                          className="w-full h-7 cursor-pointer bg-transparent rounded border-none p-0"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Rectangles Section */}
            {allRectIds.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-muted uppercase tracking-wider pl-1">Scoped Areas</h3>
                {allRectIds.map(id => {
                  const r1 = rects1.find(r => r.id === id);
                  const r2 = rects2.find(r => r.id === id);
                  const label = r1?.label || r2?.label || '';
                  const color = r1?.color || r2?.color || '#1db954';

                  return (
                    <div
                      key={id}
                      onClick={() => window.dispatchEvent(new CustomEvent('center-rectangle', { detail: { id } }))}
                      className="bg-raised rounded-lg p-3 border border-line flex flex-col gap-3 group transition-colors hover:bg-[#3a3a3a] cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded flex items-center justify-center font-bold text-xs shrink-0 border-2"
                          style={{ backgroundColor: `${color}33`, borderColor: color, color }}
                        >
                          {label}
                        </div>

                        <input
                          type="text"
                          value={label}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateRectangleLabel(id, e.target.value)}
                          className="bg-base border border-line rounded px-2 py-1 flex-1 text-sm text-content placeholder:text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent transition-all"
                          placeholder="Label…"
                        />

                        <button
                          onClick={(e) => { e.stopPropagation(); removeRectangle(id); }}
                          className="text-muted hover:text-danger p-1 rounded-md hover:bg-base transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Remove area"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 px-1">
                        <span className="text-xs text-muted">Color</span>
                        <input
                          type="color"
                          value={color}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => updateRectangleColor(id, e.target.value)}
                          className="w-full h-7 cursor-pointer bg-transparent rounded border-none p-0"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
