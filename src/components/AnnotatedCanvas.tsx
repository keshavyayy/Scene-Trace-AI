import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Upload } from 'lucide-react';
import type { ObservedEvidence, UploadedImageMeta } from '../types/forensic';
import { formatBytes } from '../utils/imageProcessing';

interface AnnotatedCanvasProps {
  image: UploadedImageMeta;
  evidence: ObservedEvidence[];
  showBoxes: boolean;
  onToggleBoxes: () => void;
  selectedEvidenceId: string | null;
  hoveredEvidenceId: string | null;
  onSelectEvidence: (id: string | null) => void;
  onHoverEvidence: (id: string | null) => void;
  onReplaceFile: (file: File) => void;
  isAnalyzing: boolean;
}

interface PixelBox {
  id: string;
  item: string;
  confidence: ObservedEvidence['confidence'];
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TooltipState {
  id: string;
  item: string;
  confidence: ObservedEvidence['confidence'];
  x: number;
  y: number;
}

export function AnnotatedCanvas({
  image,
  evidence,
  showBoxes,
  onToggleBoxes,
  selectedEvidenceId,
  hoveredEvidenceId,
  onSelectEvidence,
  onHoverEvidence,
  onReplaceFile,
  isAnalyzing,
}: AnnotatedCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageObjRef = useRef<HTMLImageElement | null>(null);
  const pixelBoxesRef = useRef<PixelBox[]>([]);

  const [pointerHoveredId, setPointerHoveredId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [canvasDims, setCanvasDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [imageLoadedVersion, setImageLoadedVersion] = useState(0);
  const [viewportMetrics, setViewportMetrics] = useState<{
    containerW: number;
    windowH: number;
    dpr: number;
  }>({
    containerW: 0,
    windowH: typeof window !== 'undefined' ? window.innerHeight : 900,
    dpr: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
  });

  // Load HTMLImageElement when dataUrl changes
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imageObjRef.current = img;
      setImageLoadedVersion((v) => v + 1);
    };
    img.src = image.dataUrl;
    return () => {
      img.onload = null;
    };
  }, [image.dataUrl]);

  // Clear tooltip when boxes are hidden or evidence changes
  useEffect(() => {
    if (!showBoxes || evidence.length === 0) {
      setTooltip(null);
      setPointerHoveredId(null);
    }
  }, [showBoxes, evidence.length]);

  // Track container inner width + window height + DPR so boxes never drift on any resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      const style = window.getComputedStyle(container);
      const padX =
        (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const innerW = Math.max(0, container.getBoundingClientRect().width - padX);
      setViewportMetrics({
        containerW: innerW,
        windowH: window.innerHeight,
        dpr: window.devicePixelRatio || 1,
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('orientationchange', measure, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, []);

  // Draw photograph + crisp bounding boxes onto HiDPI HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imageObjRef.current;
    if (!canvas || !img || viewportMetrics.containerW <= 0) return;

    const natW = img.naturalWidth || image.width;
    const natH = img.naturalHeight || image.height;
    if (!natW || !natH) return;

    const maxDisplayHeight = Math.max(300, Math.min(viewportMetrics.windowH * 0.62, 620));
    const aspect = natW / natH;

    let displayW = viewportMetrics.containerW;
    let displayH = displayW / aspect;

    if (displayH > maxDisplayHeight) {
      displayH = maxDisplayHeight;
      displayW = displayH * aspect;
    }

    const roundedW = Math.max(1, Math.round(displayW));
    const roundedH = Math.max(1, Math.round(displayH));
    const dpr = viewportMetrics.dpr;

    canvas.style.width = `${roundedW}px`;
    canvas.style.height = `${roundedH}px`;
    canvas.width = Math.max(1, Math.round(roundedW * dpr));
    canvas.height = Math.max(1, Math.round(roundedH * dpr));
    setCanvasDims((prev) =>
      prev.w === roundedW && prev.h === roundedH ? prev : { w: roundedW, h: roundedH },
    );

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, roundedW, roundedH);

    // Draw base photograph
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, roundedW, roundedH);

    // Compute pixel boxes from normalized 0-1000 [ymin, xmin, ymax, xmax]
    const computedBoxes: PixelBox[] = evidence.map((ev) => {
      const [ymin, xmin, ymax, xmax] = ev.box_2d;
      const x = (xmin / 1000) * roundedW;
      const y = (ymin / 1000) * roundedH;
      const w = Math.max(4, ((xmax - xmin) / 1000) * roundedW);
      const h = Math.max(4, ((ymax - ymin) / 1000) * roundedH);
      return {
        id: ev.id,
        item: ev.item,
        confidence: ev.confidence,
        x,
        y,
        w,
        h,
      };
    });
    pixelBoxesRef.current = computedBoxes;

    if (!showBoxes || computedBoxes.length === 0) return;

    // External hover (from list/timeline) takes immediate spotlight precedence over static selection
    const activeId = hoveredEvidenceId || pointerHoveredId || selectedEvidenceId;

    // Dim surroundings when any specific clue is focused/hovered/selected
    if (activeId) {
      const activeBox = computedBoxes.find((b) => b.id === activeId);
      if (activeBox) {
        ctx.save();
        ctx.fillStyle = 'rgba(7, 11, 19, 0.50)';
        ctx.beginPath();
        ctx.rect(0, 0, roundedW, roundedH);
        ctx.rect(activeBox.x, activeBox.y, activeBox.w, activeBox.h);
        ctx.fill('evenodd');
        ctx.restore();
      }
    }

    // Draw dimmed/normal boxes first, focused box last so it always renders cleanly on top
    const ordered = [...computedBoxes].sort((a, b) => {
      const aActive = a.id === activeId ? 1 : 0;
      const bActive = b.id === activeId ? 1 : 0;
      return aActive - bActive;
    });

    for (const box of ordered) {
      const isFocused = box.id === activeId;
      const isSelected = box.id === selectedEvidenceId;
      const isDimmed = Boolean(activeId && !isFocused);

      const strokeColor = isFocused
        ? '#67E8F9' // bright cyan-300
        : isDimmed
          ? 'rgba(34, 211, 238, 0.24)'
          : 'rgba(6, 182, 212, 0.92)';

      const fillTint = isFocused
        ? 'rgba(34, 211, 238, 0.14)'
        : isDimmed
          ? 'rgba(6, 182, 212, 0.01)'
          : 'rgba(6, 182, 212, 0.04)';

      // Box fill
      ctx.fillStyle = fillTint;
      ctx.fillRect(box.x, box.y, box.w, box.h);

      // High-contrast outer dark halo for focused box so it pops on bright scenes too
      if (isFocused) {
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(11, 15, 23, 0.85)';
        ctx.strokeRect(box.x, box.y, box.w, box.h);
      }

      // Primary border (thickened when highlighted)
      ctx.lineWidth = isFocused ? 3 : isDimmed ? 1.25 : 1.75;
      ctx.strokeStyle = strokeColor;
      ctx.strokeRect(box.x, box.y, box.w, box.h);

      // Crisp corner reticle ticks
      const tick = Math.min(14, Math.max(6, Math.min(box.w, box.h) * 0.26));
      ctx.lineWidth = isFocused ? 4 : isDimmed ? 1.5 : 2.25;
      ctx.strokeStyle = isFocused ? '#ECFEFF' : strokeColor;
      ctx.beginPath();
      // Top-left
      ctx.moveTo(box.x, box.y + tick);
      ctx.lineTo(box.x, box.y);
      ctx.lineTo(box.x + tick, box.y);
      // Top-right
      ctx.moveTo(box.x + box.w - tick, box.y);
      ctx.lineTo(box.x + box.w, box.y);
      ctx.lineTo(box.x + box.w, box.y + tick);
      // Bottom-left
      ctx.moveTo(box.x, box.y + box.h - tick);
      ctx.lineTo(box.x, box.y + box.h);
      ctx.lineTo(box.x + tick, box.y + box.h);
      // Bottom-right
      ctx.moveTo(box.x + box.w - tick, box.y + box.h);
      ctx.lineTo(box.x + box.w, box.y + box.h);
      ctx.lineTo(box.x + box.w, box.y + box.h - tick);
      ctx.stroke();

      // Label tag (smartly flipped inside if near top edge)
      const labelText = isFocused && !pointerHoveredId ? `${box.id}  ${box.item}` : box.id;
      ctx.font = '600 11px "IBM Plex Mono", ui-monospace, monospace';

      const maxLabelWidth = Math.max(60, roundedW - box.x - 4);
      let truncated = labelText;
      if (ctx.measureText(truncated).width + 12 > maxLabelWidth && labelText !== box.id) {
        while (
          truncated.length > box.id.length + 2 &&
          ctx.measureText(`${truncated}…`).width + 12 > maxLabelWidth
        ) {
          truncated = truncated.slice(0, -1);
        }
        truncated = `${truncated}…`;
      }

      const textMetrics = ctx.measureText(truncated);
      const padX = 6;
      const tagH = 20;
      const tagW = textMetrics.width + padX * 2;
      const tagX = Math.max(0, Math.min(roundedW - tagW, box.x));
      const placeInside = box.y < tagH + 4;
      const tagY = placeInside ? box.y + 2 : box.y - tagH;

      ctx.fillStyle = isFocused
        ? isSelected
          ? '#0891B2'
          : '#0E7490'
        : isDimmed
          ? 'rgba(11, 15, 23, 0.55)'
          : 'rgba(11, 15, 23, 0.92)';
      ctx.fillRect(tagX, tagY, tagW, tagH);

      ctx.lineWidth = isFocused ? 1.5 : 1;
      ctx.strokeStyle = isFocused ? '#A5F3FC' : strokeColor;
      ctx.strokeRect(tagX, tagY, tagW, tagH);

      ctx.fillStyle = isFocused
        ? '#FFFFFF'
        : isDimmed
          ? 'rgba(203, 213, 225, 0.45)'
          : '#67E8F9';
      ctx.textBaseline = 'middle';
      ctx.fillText(truncated, tagX + padX, tagY + tagH / 2 + 0.5);
    }
  }, [
    evidence,
    hoveredEvidenceId,
    image.height,
    image.width,
    imageLoadedVersion,
    pointerHoveredId,
    selectedEvidenceId,
    showBoxes,
    viewportMetrics,
  ]);

  const hitTestBox = (clientX: number, clientY: number): PixelBox | null => {
    const canvas = canvasRef.current;
    if (!canvas || !showBoxes) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // Pick smallest box containing cursor so nested clues stay selectable
    const matches = pixelBoxesRef.current.filter(
      (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
    );
    if (matches.length === 0) return null;
    matches.sort((a, b) => a.w * a.h - b.w * b.h);
    return matches[0];
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hit = hitTestBox(e.clientX, e.clientY);

    if (hit) {
      const rect = canvas.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      setTooltip({
        id: hit.id,
        item: hit.item,
        confidence: hit.confidence,
        x: relX,
        y: relY,
      });
      if (hit.id !== pointerHoveredId) {
        setPointerHoveredId(hit.id);
        onHoverEvidence(hit.id);
      }
    } else {
      setTooltip(null);
      if (pointerHoveredId !== null) {
        setPointerHoveredId(null);
        onHoverEvidence(null);
      }
    }
  };

  const handlePointerLeave = () => {
    setTooltip(null);
    if (pointerHoveredId !== null) {
      setPointerHoveredId(null);
      onHoverEvidence(null);
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!showBoxes || evidence.length === 0) return;
    const hit = hitTestBox(e.clientX, e.clientY);
    if (hit) {
      onSelectEvidence(hit.id === selectedEvidenceId ? null : hit.id);
    } else if (selectedEvidenceId) {
      onSelectEvidence(null);
    }
  };

  const handleReplaceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onReplaceFile(file);
    }
    e.target.value = '';
  };

  const activeCountLabel =
    evidence.length === 1 ? '1 clue detected' : `${evidence.length} clues detected`;

  // Compute safe tooltip coordinates clamped inside canvas viewport
  const tooltipStyle: React.CSSProperties | undefined = tooltip
    ? {
        left: `${Math.min(
          Math.max(8, tooltip.x + 14),
          Math.max(8, canvasDims.w - 220),
        )}px`,
        top: `${
          tooltip.y > 54 ? tooltip.y - 48 : Math.min(tooltip.y + 18, Math.max(8, canvasDims.h - 46))
        }px`,
      }
    : undefined;

  return (
    <div className="overflow-hidden rounded-md border border-slate-800 bg-[#111827]">
      {/* Canvas Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2 text-xs text-slate-400">
          <span className="max-w-[180px] truncate font-medium text-slate-200 sm:max-w-[240px]">
            {image.fileName}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="whitespace-nowrap font-mono tabular-nums">
            {image.width}×{image.height}
          </span>
          <span aria-hidden="true" className="hidden text-slate-600 sm:inline">
            ·
          </span>
          <span className="hidden whitespace-nowrap font-mono tabular-nums sm:inline">
            {formatBytes(image.fileSizeBytes)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleReplaceChange}
            className="hidden"
            disabled={isAnalyzing}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Replace
          </button>

          {evidence.length > 0 && (
            <button
              type="button"
              onClick={onToggleBoxes}
              aria-pressed={showBoxes}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                showBoxes
                  ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20'
                  : 'border-slate-700 bg-[#0B0F17] text-slate-300 hover:border-slate-500 hover:text-slate-100'
              }`}
            >
              {showBoxes ? (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Hide Boxes
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Show Boxes
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Canvas Viewport */}
      <div
        ref={containerRef}
        className="flex min-h-[260px] w-full items-center justify-center bg-[#070B12] p-2 sm:p-3"
      >
        <div className="relative inline-block leading-none">
          <canvas
            ref={canvasRef}
            onMouseMove={handlePointerMove}
            onMouseLeave={handlePointerLeave}
            onClick={handleCanvasClick}
            className={`block rounded-sm ${
              showBoxes && evidence.length > 0
                ? pointerHoveredId
                  ? 'cursor-pointer'
                  : 'cursor-crosshair'
                : 'cursor-default'
            }`}
            aria-label="Annotated scene photograph with evidence bounding boxes"
          />

          {tooltip && showBoxes && (
            <div
              role="tooltip"
              style={tooltipStyle}
              className="pointer-events-none absolute z-20 max-w-[220px] rounded border border-cyan-400/70 bg-[#0B0F17]/95 px-2.5 py-1.5 shadow-lg backdrop-blur-sm"
            >
              <div className="flex items-center gap-1.5">
                <span className="shrink-0 rounded-[2px] bg-cyan-500 px-1 py-0.5 font-mono text-[10px] font-bold leading-none text-slate-950">
                  {tooltip.id}
                </span>
                <span className="truncate text-xs font-semibold text-slate-100">
                  {tooltip.item}
                </span>
              </div>
              <div className="mt-1 font-mono text-[10px] text-cyan-200/80">
                {tooltip.confidence} confidence · Click to lock
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtle Canvas Footer Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-3.5 py-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-mono tabular-nums text-cyan-300/90">
            {evidence.length > 0 ? activeCountLabel : 'No boxes overlaid'}
          </span>
          {evidence.length > 0 && showBoxes && (
            <>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span>Hover or click any box</span>
            </>
          )}
        </div>
        {selectedEvidenceId && (
          <button
            type="button"
            onClick={() => onSelectEvidence(null)}
            className="whitespace-nowrap font-mono text-xs text-cyan-400 hover:text-cyan-300"
          >
            Clear selection ({selectedEvidenceId})
          </button>
        )}
      </div>
    </div>
  );
}
