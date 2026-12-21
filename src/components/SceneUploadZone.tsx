import React, { useRef, useState } from 'react';
import { Upload, ImagePlus, AlertCircle } from 'lucide-react';

interface SceneUploadZoneProps {
  onFileSelected: (file: File) => void;
  error: string | null;
  disabled?: boolean;
}

export function SceneUploadZone({ onFileSelected, error, disabled = false }: SceneUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  const handleClick = () => {
    if (!disabled) {
      inputRef.current?.click();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Upload scene photograph"
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group relative flex flex-col items-center justify-center rounded-md border border-dashed px-6 py-16 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F17] ${
          isDragging
            ? 'border-cyan-400 bg-cyan-950/25'
            : 'border-slate-700 bg-[#111827] hover:border-cyan-500/70 hover:bg-[#141D2E]'
        } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleInputChange}
          className="hidden"
          disabled={disabled}
        />

        <div
          className={`mb-4 flex h-12 w-12 items-center justify-center rounded-md border transition-colors duration-150 ${
            isDragging
              ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-300'
              : 'border-slate-700 bg-[#0B0F17] text-cyan-400 group-hover:border-cyan-500/50'
          }`}
        >
          {isDragging ? (
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Upload className="h-5 w-5" aria-hidden="true" />
          )}
        </div>

        <h2 className="text-base font-semibold text-slate-100">
          {isDragging ? 'Drop photograph to load scene' : 'Upload scene photograph'}
        </h2>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-400">
          Drag and drop an image file here, or click to browse from your device.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
          <span className="font-mono">JPG, PNG, WEBP</span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span>Processed server-side</span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span>Max 20 MB</span>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-md border border-slate-800/90 bg-[#0E1420] px-3.5 py-2.5 text-xs leading-relaxed text-slate-400">
        <span className="shrink-0 font-semibold text-cyan-300/90">Try Demo Hint:</span>
        <span>
          Upload any room or scene photo to test—even a normal, undisturbed room—to see how the
          model reports no obvious clues rather than hallucinating fake evidence.
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-rose-500/40 bg-rose-950/30 px-3.5 py-2.5 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
