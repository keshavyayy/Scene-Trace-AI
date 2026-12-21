import { useCallback, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Download,
  FileJson,
  Printer,
  RotateCcw,
  ScanEye,
} from 'lucide-react';
import { AnnotatedCanvas } from './components/AnnotatedCanvas';
import { AnalysisPanel } from './components/AnalysisPanel';
import { CaseReportPrintView } from './components/CaseReportPrintView';
import { SceneUploadZone } from './components/SceneUploadZone';
import type {
  ForensicReport,
  StrictnessMode,
  UploadedImageMeta,
} from './types/forensic';
import { downloadReportJson, downloadReportText } from './utils/exportReport';
import { processUploadedImage } from './utils/imageProcessing';

export default function App() {
  const [image, setImage] = useState<UploadedImageMeta | null>(null);
  const [notes, setNotes] = useState('');
  const [mode, setMode] = useState<StrictnessMode>('conservative');
  const [report, setReport] = useState<ForensicReport | null>(null);
  const [analyzedAt, setAnalyzedAt] = useState<string | null>(null);
  const [analyzedMode, setAnalyzedMode] = useState<StrictnessMode>('conservative');

  const [showBoxes, setShowBoxes] = useState(true);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<string | null>(null);
  const [hoveredEvidenceId, setHoveredEvidenceId] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const handleFileSelected = useCallback(async (file: File) => {
    setUploadError(null);
    setAnalysisError(null);
    try {
      const processed = await processUploadedImage(file);
      setImage(processed);
      setReport(null);
      setAnalyzedAt(null);
      setSelectedEvidenceId(null);
      setHoveredEvidenceId(null);
      setShowBoxes(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load the selected image.';
      setUploadError(message);
    }
  }, []);

  const handleReconstruct = async () => {
    if (!image || isAnalyzing) return;

    setAnalysisError(null);
    setSelectedEvidenceId(null);
    setHoveredEvidenceId(null);
    setIsAnalyzing(true);

    try {
      const response = await fetch('/api/reconstruct', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: image.base64Data,
          mimeType: image.mimeType,
          notes,
          mode,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        report?: ForensicReport;
        mode?: StrictnessMode;
        analyzedAt?: string;
        error?: string;
      };

      if (!response.ok || !payload.report) {
        throw new Error(
          payload.error || 'Scene reconstruction failed. Please verify the image and try again.',
        );
      }

      setReport(payload.report);
      setAnalyzedMode(payload.mode === 'explorative' ? 'explorative' : 'conservative');
      setAnalyzedAt(payload.analyzedAt || new Date().toISOString());
      setShowBoxes(true);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while analyzing the scene.';
      setAnalysisError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClear = () => {
    setImage(null);
    setNotes('');
    setReport(null);
    setAnalyzedAt(null);
    setSelectedEvidenceId(null);
    setHoveredEvidenceId(null);
    setUploadError(null);
    setAnalysisError(null);
    setShowBoxes(true);
  };

  const handleHighlightFromTimeline = useCallback((id: string) => {
    setShowBoxes(true);
    setSelectedEvidenceId((prev) => (prev === id ? null : id));
  }, []);

  const handleExportTxt = () => {
    if (!report) return;
    downloadReportText(report, {
      fileName: image?.fileName,
      mode: analyzedMode,
      notes,
      analyzedAt: analyzedAt ?? undefined,
    });
  };

  const handleExportJson = () => {
    if (!report) return;
    downloadReportJson(report, {
      fileName: image?.fileName,
      mode: analyzedMode,
      notes,
      analyzedAt: analyzedAt ?? undefined,
    });
  };

  const handlePrintPdf = () => {
    if (!report) return;
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 print:min-h-0 print:bg-white print:text-slate-900">
      {/* Screen-only Interactive Forensic Workbench */}
      <div className="flex min-h-screen flex-col print:hidden">
      {/* Top Bar — clean single row */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0B0F17]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="whitespace-nowrap text-base font-semibold tracking-tight text-slate-100 shrink-0"
          >
            SceneTrace AI
          </a>

          <div className="flex items-center gap-2 shrink-0">
            {report && (
              <>
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-cyan-500/50 bg-cyan-500/12 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:border-cyan-400 hover:bg-cyan-500/20"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">Print / Save as</span> PDF
                </button>
                <button
                  type="button"
                  onClick={handleExportTxt}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">Download</span> .txt
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
                >
                  <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">Download</span> .json
                </button>
              </>
            )}

            {(image || report) && (
              <button
                type="button"
                onClick={handleClear}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-500/50 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear / New Photo
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Clear Disclaimer Banner */}
      <div className="border-b border-dashed border-amber-500/40 bg-amber-950/20">
        <div className="mx-auto flex max-w-[1440px] items-start gap-2.5 px-4 py-2.5 text-xs leading-relaxed text-amber-100/90 sm:items-center sm:px-6">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400 sm:mt-0" aria-hidden="true" />
          <p>
            <span className="font-semibold text-amber-200">Disclaimer:</span> SceneTrace AI is an
            AI-assisted hypothesis generator for preliminary visual review only—not definitive
            forensic proof or legal evidence. Observed facts are styled in cyan; speculative
            inferences appear inside dashed amber borders.
          </p>
        </div>
      </div>

      {/* Main Responsive Side-by-Side Workspace */}
      <main id="top" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:py-7">
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Upload / Annotated Canvas + Controls */}
          <div className="space-y-5 lg:sticky lg:top-20 lg:col-span-6 xl:col-span-6">
            {!image ? (
              <SceneUploadZone
                onFileSelected={handleFileSelected}
                error={uploadError}
                disabled={isAnalyzing}
              />
            ) : (
              <>
                <AnnotatedCanvas
                  image={image}
                  evidence={report?.observed_evidence ?? []}
                  showBoxes={showBoxes}
                  onToggleBoxes={() => setShowBoxes((v) => !v)}
                  selectedEvidenceId={selectedEvidenceId}
                  hoveredEvidenceId={hoveredEvidenceId}
                  onSelectEvidence={setSelectedEvidenceId}
                  onHoverEvidence={setHoveredEvidenceId}
                  onReplaceFile={handleFileSelected}
                  isAnalyzing={isAnalyzing}
                />
                {uploadError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-md border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-sm text-rose-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                    <span>{uploadError}</span>
                  </div>
                )}
              </>
            )}

            {/* Analysis Input Controls */}
            <section className="space-y-4 rounded-md border border-slate-800 bg-[#111827] p-5">
              <div>
                <label
                  htmlFor="context-notes"
                  className="block text-xs font-semibold text-slate-200"
                >
                  Officer / Context Notes (optional)
                </label>
                <textarea
                  id="context-notes"
                  rows={3}
                  maxLength={2000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={isAnalyzing}
                  placeholder="Optional background context (e.g., room type, approximate time reported, lighting conditions). Treated as unverified context."
                  className="mt-2 w-full resize-y rounded border border-slate-700 bg-[#0B0F17] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
                />
                <div className="mt-1 flex justify-end font-mono text-[11px] tabular-nums text-slate-500">
                  {notes.length}/2000
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-200">
                  Strictness Mode
                </span>
                <div
                  role="group"
                  aria-label="Analysis strictness mode"
                  className="mt-2 grid grid-cols-2 gap-1 rounded border border-slate-800 bg-[#0B0F17] p-1"
                >
                  <button
                    type="button"
                    onClick={() => setMode('conservative')}
                    disabled={isAnalyzing}
                    aria-pressed={mode === 'conservative'}
                    className={`rounded-sm px-3 py-2 text-xs font-semibold transition-colors duration-150 ${
                      mode === 'conservative'
                        ? 'bg-cyan-500/15 text-cyan-200 ring-1 ring-inset ring-cyan-500/50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Conservative
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('explorative')}
                    disabled={isAnalyzing}
                    aria-pressed={mode === 'explorative'}
                    className={`rounded-sm px-3 py-2 text-xs font-semibold transition-colors duration-150 ${
                      mode === 'explorative'
                        ? 'bg-amber-500/15 text-amber-200 ring-1 ring-inset ring-amber-500/50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Explorative
                  </button>
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {mode === 'conservative'
                    ? 'Focuses on high-confidence visual observations with minimal speculation.'
                    : 'Includes subtler contextual clues and multiple plausible alternative scenarios.'}
                </p>
              </div>

              {analysisError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-sm text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                  <span>{analysisError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleReconstruct}
                  disabled={!image || isAnalyzing}
                  className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors duration-150 hover:bg-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
                >
                  {isAnalyzing ? (
                    <>
                      <span
                        className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-slate-900/30 border-t-slate-950"
                        aria-hidden="true"
                      />
                      Reconstructing Scene...
                    </>
                  ) : (
                    <>
                      <ScanEye className="h-4 w-4" aria-hidden="true" />
                      {report ? 'Re-run Reconstruction' : 'Reconstruct Scene'}
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>

          {/* Right Column: Structured Analysis Output */}
          <div className="lg:col-span-6 xl:col-span-6">
            <AnalysisPanel
              report={report}
              mode={report ? analyzedMode : mode}
              isAnalyzing={isAnalyzing}
              hasImage={Boolean(image)}
              selectedEvidenceId={selectedEvidenceId}
              hoveredEvidenceId={hoveredEvidenceId}
              onSelectEvidence={setSelectedEvidenceId}
              onHoverEvidence={setHoveredEvidenceId}
              onHighlightEvidenceFromTimeline={handleHighlightFromTimeline}
              analyzedAt={analyzedAt}
            />

            {report && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <span className="text-xs text-slate-500">
                  Export complete structured findings
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrintPdf}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-cyan-500/50 bg-cyan-500/12 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:border-cyan-400 hover:bg-cyan-500/20"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    Print / Save as PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleExportTxt}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export .txt
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
                  >
                    <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
                    Export .json
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
      </div>

      {/* Print-only Formatted Case Report for PDF Export */}
      <CaseReportPrintView
        image={image}
        report={report}
        mode={report ? analyzedMode : mode}
        notes={notes}
        analyzedAt={analyzedAt}
        showBoxes={showBoxes}
      />
    </div>
  );
}
