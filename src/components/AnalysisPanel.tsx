import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Crosshair,
  GitBranch,
  HelpCircle,
  Info,
  Layers,
  ScanSearch,
} from 'lucide-react';
import type {
  ConfidenceLevel,
  ForensicReport,
  ReconstructionPhase,
  StrictnessMode,
} from '../types/forensic';

interface AnalysisPanelProps {
  report: ForensicReport | null;
  mode: StrictnessMode;
  isAnalyzing: boolean;
  hasImage: boolean;
  selectedEvidenceId: string | null;
  hoveredEvidenceId: string | null;
  onSelectEvidence: (id: string | null) => void;
  onHoverEvidence: (id: string | null) => void;
  onHighlightEvidenceFromTimeline: (id: string) => void;
  analyzedAt: string | null;
}

function getConfidenceClasses(confidence: ConfidenceLevel): string {
  switch (confidence) {
    case 'High':
      return 'border-cyan-500/45 bg-cyan-500/12 text-cyan-200';
    case 'Medium':
      return 'border-slate-500/50 bg-slate-700/35 text-slate-200';
    case 'Low':
      return 'border-amber-500/45 bg-amber-500/12 text-amber-200';
  }
}

function getPhaseClasses(phase: ReconstructionPhase): string {
  switch (phase) {
    case 'Before':
      return 'text-slate-300';
    case 'Entry':
      return 'text-cyan-300';
    case 'Incident':
      return 'text-amber-300';
    case 'Aftermath':
      return 'text-slate-200';
  }
}

function formatAnalyzedTime(iso: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function AnalysisPanel({
  report,
  mode,
  isAnalyzing,
  hasImage,
  selectedEvidenceId,
  hoveredEvidenceId,
  onSelectEvidence,
  onHoverEvidence,
  onHighlightEvidenceFromTimeline,
  analyzedAt,
}: AnalysisPanelProps) {
  const evidenceRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Scroll selected evidence row into view when selected from canvas or timeline
  useEffect(() => {
    if (!selectedEvidenceId) return;
    const node = evidenceRefs.current[selectedEvidenceId];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedEvidenceId]);

  if (isAnalyzing) {
    return (
      <div className="space-y-5" aria-live="polite" aria-busy="true">
        <div className="rounded-md border border-cyan-500/30 bg-[#111827] p-5">
          <div className="flex items-center gap-3">
            <span
              className="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-400"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Analyzing visual evidence
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Inspecting object placement, spatial relationships, and grounded sequences in{' '}
                {mode === 'conservative' ? 'Conservative' : 'Explorative'} mode.
              </p>
            </div>
          </div>
        </div>

        {/* Geometry-matched skeletons */}
        <div className="space-y-3 rounded-md border border-slate-800 bg-[#111827] p-5">
          <div className="h-4 w-36 animate-pulse rounded bg-slate-800" />
          <div className="h-3.5 w-full animate-pulse rounded bg-slate-800/80" />
          <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-800/70" />
        </div>

        <div className="space-y-3 rounded-md border border-slate-800 bg-[#111827] p-5">
          <div className="h-4 w-48 animate-pulse rounded bg-slate-800" />
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-start justify-between gap-4 border-t border-slate-800/80 pt-3"
            >
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-44 animate-pulse rounded bg-slate-800" />
                <div className="h-3 w-full animate-pulse rounded bg-slate-800/70" />
              </div>
              <div className="h-5 w-16 animate-pulse rounded bg-slate-800" />
            </div>
          ))}
        </div>

        <div className="space-y-3 rounded-md border border-dashed border-amber-500/30 bg-[#111827]/70 p-5">
          <div className="h-4 w-52 animate-pulse rounded bg-slate-800" />
          <div className="h-3.5 w-full animate-pulse rounded bg-slate-800/70" />
          <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-800/60" />
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="space-y-5">
        <div className="rounded-md border border-slate-800 bg-[#111827] p-6">
          <div className="flex items-center gap-2.5 text-slate-200">
            <ScanSearch className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-base font-semibold">
              {hasImage ? 'Ready to reconstruct scene' : 'Structured forensic breakdown'}
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {hasImage
              ? 'Add optional officer context notes, select Conservative or Explorative mode, and click Reconstruct Scene to generate an evidence-linked analysis.'
              : 'Upload a scene photograph to detect visible clues with bounding boxes and build a structured report that cleanly separates fact from inference.'}
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-cyan-500/30 bg-[#0D1624] p-4">
              <div className="text-xs font-semibold text-cyan-300">Observed Facts</div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Solid cyan frames mark visibly verifiable items, locations, conditions, and
                spatial relationships grounded in the photograph.
              </p>
            </div>
            <div className="rounded-md border border-dashed border-amber-500/45 bg-amber-950/15 p-4">
              <div className="text-xs font-semibold text-amber-300">Speculative Inference</div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Dashed amber frames isolate plausible alternative hypotheses and unknowns that
                cannot be proven from a single image.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-md border border-slate-800 bg-[#111827] p-5">
          <h3 className="text-sm font-semibold text-slate-200">Output sections included</h3>
          <dl className="mt-4 divide-y divide-slate-800/80 text-sm">
            <div className="flex items-start justify-between gap-4 py-2.5 first:pt-0">
              <dt className="font-medium text-slate-200">01. Scene Summary</dt>
              <dd className="text-right text-xs text-slate-400">Objective visual overview</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2.5">
              <dt className="font-medium text-cyan-300">02. Observed Visual Evidence</dt>
              <dd className="text-right text-xs text-slate-400">IDs, conditions, and bounding boxes</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2.5">
              <dt className="font-medium text-slate-200">03. Spatial Relationships</dt>
              <dd className="text-right text-xs text-slate-400">Item-to-item placement notes</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2.5">
              <dt className="font-medium text-slate-200">04. Chronological Reconstruction</dt>
              <dd className="text-right text-xs text-slate-400">Evidence-linked step timeline</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2.5">
              <dt className="font-medium text-amber-300">05. Alternative Hypotheses</dt>
              <dd className="text-right text-xs text-slate-400">Competing speculative explanations</dd>
            </div>
            <div className="flex items-start justify-between gap-4 py-2.5 last:pb-0">
              <dt className="font-medium text-slate-200">06. Limitations & Unknowns</dt>
              <dd className="text-right text-xs text-slate-400">Unverifiable from one frame</dd>
            </div>
          </dl>
        </div>
      </div>
    );
  }

  const evidenceMap = new Map(report.observed_evidence.map((e) => [e.id, e]));
  const isNeutralScene = report.observed_evidence.length === 0;

  return (
    <div className="space-y-5">
      {/* Legend & Quick Summary */}
      <section className="rounded-md border border-slate-800 bg-[#111827] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <h2 className="text-sm font-semibold text-slate-100">01. Scene Summary</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-mono tabular-nums text-cyan-300">
              {report.observed_evidence.length} observed
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="font-mono tabular-nums">
              {report.chronological_reconstruction.length} steps
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>{mode === 'conservative' ? 'Conservative' : 'Explorative'}</span>
            {analyzedAt && (
              <>
                <span aria-hidden="true" className="hidden text-slate-600 sm:inline">
                  ·
                </span>
                <span className="hidden tabular-nums sm:inline">{formatAnalyzedTime(analyzedAt)}</span>
              </>
            )}
          </div>
        </div>

        <p className="mt-3.5 text-sm leading-relaxed text-slate-200">{report.scene_summary}</p>

        {isNeutralScene && (
          <div className="mt-4 flex items-start gap-2.5 rounded border border-slate-700 bg-[#0B0F17] px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              No obvious forensic clues were detected in this image. SceneTrace AI avoids forcing
              an incident narrative when visual evidence is insufficient, blurry, or undisturbed.
            </span>
          </div>
        )}
      </section>

      {/* 02. Observed Visual Evidence — Solid Cyan/Slate Styling for Facts */}
      <section className="rounded-md border border-cyan-500/40 bg-[#0E1726] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/20 pb-3">
          <div className="flex items-center gap-2">
            <Crosshair className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-cyan-200">
              02. Observed Visual Evidence
            </h2>
          </div>
          <span className="text-xs text-cyan-300/80">Observed fact</span>
        </div>

        {report.observed_evidence.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">
            No distinct evidence items were flagged in this photograph.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-800/80">
            {report.observed_evidence.map((ev) => {
              const isSelected = selectedEvidenceId === ev.id;
              const isHovered = hoveredEvidenceId === ev.id;
              const isActive = isSelected || isHovered;
              return (
                <div
                  key={ev.id}
                  ref={(el) => {
                    evidenceRefs.current[ev.id] = el;
                  }}
                  role="button"
                  tabIndex={0}
                  onMouseEnter={() => onHoverEvidence(ev.id)}
                  onMouseLeave={() => onHoverEvidence(null)}
                  onFocus={() => onHoverEvidence(ev.id)}
                  onBlur={() => onHoverEvidence(null)}
                  onClick={() => onSelectEvidence(isSelected ? null : ev.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectEvidence(isSelected ? null : ev.id);
                    }
                  }}
                  className={`-mx-2 rounded px-3 py-3 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    isSelected
                      ? 'bg-cyan-500/18 ring-1 ring-inset ring-cyan-400/70'
                      : isHovered
                        ? 'bg-cyan-500/10 ring-1 ring-inset ring-cyan-500/45'
                        : 'hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
                          isActive
                            ? 'border-cyan-300 bg-cyan-500 text-slate-950'
                            : 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                        }`}
                      >
                        {ev.id}
                      </span>
                      <h3 className="truncate text-sm font-semibold text-slate-100">{ev.item}</h3>
                    </div>

                    <span
                      className={`shrink-0 rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-medium ${getConfidenceClasses(
                        ev.confidence,
                      )}`}
                    >
                      {ev.confidence} confidence
                    </span>
                  </div>

                  <dl className="mt-2 grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
                    <div className="flex gap-1.5">
                      <dt className="shrink-0 text-slate-400">Location:</dt>
                      <dd className="text-slate-200">{ev.location}</dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt className="shrink-0 text-slate-400">Condition:</dt>
                      <dd className="text-slate-200">{ev.condition}</dd>
                    </div>
                  </dl>

                  <div className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-500">
                    Box [ymin, xmin, ymax, xmax]: [{ev.box_2d.join(', ')}]
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 03. Spatial Relationships */}
      {report.spatial_relationships.length > 0 && (
        <section className="rounded-md border border-slate-800 bg-[#111827] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-100">
                03. Spatial Relationships
              </h2>
            </div>
            <span className="text-xs text-slate-400">Observed geometry</span>
          </div>
          <ul className="mt-3.5 space-y-2.5 text-sm leading-relaxed text-slate-300">
            {report.spatial_relationships.map((note, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="mt-0.5 shrink-0 font-mono text-xs tabular-nums text-slate-500">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 04. Chronological Reconstruction (Vertical Timeline) */}
      <section className="rounded-md border border-slate-800 bg-[#111827] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">
              04. Chronological Reconstruction
            </h2>
          </div>
          <span className="text-xs text-slate-400">Evidence-linked inference</span>
        </div>

        {report.chronological_reconstruction.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">
            No chronological incident sequence could be substantiated from the visible evidence.
          </p>
        ) : (
          <ol className="relative mt-5 space-y-6">
            {/* Subtle continuous vertical timeline rail */}
            <div
              className="absolute top-3 bottom-3 left-[15px] w-px bg-slate-700/80"
              aria-hidden="true"
            />
            {report.chronological_reconstruction.map((step) => {
              const activeId = hoveredEvidenceId || selectedEvidenceId;
              const stepMatchesSelection = Boolean(
                activeId && step.linked_evidence_ids.includes(activeId),
              );

              return (
                <li key={step.step} className="relative pl-11">
                  <div
                    className={`absolute left-0 top-0.5 flex h-8 w-8 items-center justify-center rounded-full border font-mono text-xs font-semibold tabular-nums transition-colors ${
                      stepMatchesSelection
                        ? 'border-cyan-300 bg-cyan-500 text-slate-950'
                        : 'border-slate-700 bg-[#0B0F17] text-cyan-300'
                    }`}
                  >
                    {String(step.step).padStart(2, '0')}
                  </div>

                  <div
                    className={`rounded-md border p-4 transition-colors duration-150 ${
                      stepMatchesSelection
                        ? 'border-cyan-400/60 bg-cyan-950/20'
                        : 'border-slate-800 bg-[#0B0F17]/70'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className={`font-semibold ${getPhaseClasses(step.phase)}`}>
                          {step.phase}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-slate-400">
                          Step {step.step}
                        </span>
                      </div>

                      <span
                        className={`shrink-0 rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-medium ${getConfidenceClasses(
                          step.confidence,
                        )}`}
                      >
                        {step.confidence} confidence
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-medium leading-relaxed text-slate-100">
                      {step.event}
                    </p>

                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      <span className="font-medium text-slate-300">Reasoning: </span>
                      {step.reasoning}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] text-slate-500">Linked clues:</span>
                      {step.linked_evidence_ids.map((id) => {
                        const isLinkedActive =
                          selectedEvidenceId === id || hoveredEvidenceId === id;
                        const ev = evidenceMap.get(id);
                        return (
                          <button
                            key={id}
                            type="button"
                            onMouseEnter={() => onHoverEvidence(id)}
                            onMouseLeave={() => onHoverEvidence(null)}
                            onFocus={() => onHoverEvidence(id)}
                            onBlur={() => onHoverEvidence(null)}
                            onClick={() => onHighlightEvidenceFromTimeline(id)}
                            title={ev ? `Highlight ${id}: ${ev.item}` : `Highlight ${id}`}
                            className={`inline-flex items-center rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                              isLinkedActive
                                ? 'border-cyan-300 bg-cyan-500 text-slate-950'
                                : 'border-cyan-500/45 bg-cyan-500/10 text-cyan-300 hover:border-cyan-400 hover:bg-cyan-500/20'
                            }`}
                          >
                            [{id}]
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* 05. Speculative Inference & Alternative Hypotheses — Dashed Amber Border */}
      <section className="rounded-md border border-dashed border-amber-500/60 bg-amber-950/15 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-amber-500/35 pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-amber-200">
              05. Speculative Inference & Alternative Hypotheses
            </h2>
          </div>
          <span className="text-xs font-medium text-amber-300/90">Speculation</span>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-amber-200/75">
          The items below are speculative competing interpretations—not verified observations.
        </p>

        {report.alternative_hypotheses.length === 0 ? (
          <p className="mt-3 text-sm text-amber-100/70">No alternative hypotheses listed.</p>
        ) : (
          <ul className="mt-3.5 space-y-2.5 text-sm leading-relaxed text-amber-50/90">
            {report.alternative_hypotheses.map((hypothesis, idx) => (
              <li key={idx} className="flex gap-3">
                <span className="mt-0.5 shrink-0 font-mono text-xs tabular-nums text-amber-400/90">
                  H{idx + 1}
                </span>
                <span>{hypothesis}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 06. Limitations & Unknowns */}
      <section className="rounded-md border border-slate-800 bg-[#111827] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">06. Limitations & Unknowns</h2>
          </div>
          <span className="text-xs text-slate-400">Indeterminate from 1 image</span>
        </div>

        {report.limitations_and_unknowns.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">No additional limitations listed.</p>
        ) : (
          <ul className="mt-3.5 space-y-2 text-sm leading-relaxed text-slate-300">
            {report.limitations_and_unknowns.map((limitation, idx) => (
              <li key={idx} className="flex gap-3">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-500" />
                <span>{limitation}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
