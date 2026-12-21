import type { ForensicReport, StrictnessMode } from '../types/forensic';

function triggerDownload(content: string, fileName: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildBaseFileName(originalName?: string): string {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  if (!originalName) return `scenetrace-report-${stamp}`;
  const stem = originalName
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `scenetrace-${stem || 'scene'}-${stamp}`;
}

export function downloadReportJson(
  report: ForensicReport,
  meta: {
    fileName?: string;
    mode: StrictnessMode;
    notes: string;
    analyzedAt?: string;
  },
): void {
  const payload = {
    application: 'SceneTrace AI',
    disclaimer:
      'AI-assisted hypothesis generator for preliminary visual review. Not definitive forensic proof or legal evidence.',
    source_image: meta.fileName || 'uploaded_image',
    strictness_mode: meta.mode,
    analyzed_at: meta.analyzedAt || new Date().toISOString(),
    officer_context_notes: meta.notes || null,
    ...report,
  };
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `${buildBaseFileName(meta.fileName)}.json`,
    'application/json;charset=utf-8',
  );
}

export function downloadReportText(
  report: ForensicReport,
  meta: {
    fileName?: string;
    mode: StrictnessMode;
    notes: string;
    analyzedAt?: string;
  },
): void {
  const lines: string[] = [
    'SCENETRACE AI — FORENSIC SCENE ANALYSIS REPORT',
    '==============================================',
    `Source Image:    ${meta.fileName || 'Uploaded photograph'}`,
    `Strictness Mode: ${meta.mode === 'conservative' ? 'Conservative' : 'Explorative'}`,
    `Analyzed At:     ${meta.analyzedAt || new Date().toISOString()}`,
    '',
    'DISCLAIMER',
    '----------',
    'This report is produced by an AI-assisted hypothesis generator to support',
    'preliminary visual review. It distinguishes observed visual clues from',
    'speculative inference and does NOT constitute definitive forensic proof.',
    '',
  ];

  if (meta.notes.trim()) {
    lines.push('OFFICER / CONTEXT NOTES (USER-SUPPLIED, UNVERIFIED)', '---------------------------------------------------');
    lines.push(meta.notes.trim(), '');
  }

  lines.push('1. SCENE SUMMARY (OBSERVED)', '---------------------------');
  lines.push(report.scene_summary, '');

  lines.push(`2. OBSERVED VISUAL EVIDENCE (${report.observed_evidence.length})`, '---------------------------------');
  if (report.observed_evidence.length === 0) {
    lines.push('No obvious forensic clues were identified in this photograph.', '');
  } else {
    for (const item of report.observed_evidence) {
      lines.push(
        `[${item.id}] ${item.item}  (Confidence: ${item.confidence})`,
        `    Location:  ${item.location}`,
        `    Condition: ${item.condition}`,
        `    Box [ymin, xmin, ymax, xmax]: [${item.box_2d.join(', ')}]`,
      );
    }
    lines.push('');
  }

  lines.push('3. SPATIAL RELATIONSHIPS (OBSERVED)', '-----------------------------------');
  if (report.spatial_relationships.length === 0) {
    lines.push('None documented.', '');
  } else {
    report.spatial_relationships.forEach((rel, idx) => {
      lines.push(`${idx + 1}. ${rel}`);
    });
    lines.push('');
  }

  lines.push('4. CHRONOLOGICAL RECONSTRUCTION (GROUNDED INFERENCE)', '----------------------------------------------------');
  if (report.chronological_reconstruction.length === 0) {
    lines.push('No incident sequence proposed from the available visual clues.', '');
  } else {
    for (const step of report.chronological_reconstruction) {
      lines.push(
        `Step ${step.step} [${step.phase}] (Confidence: ${step.confidence})`,
        `    Event:     ${step.event}`,
        `    Evidence:  ${step.linked_evidence_ids.map((id) => `[${id}]`).join(', ')}`,
        `    Reasoning: ${step.reasoning}`,
      );
    }
    lines.push('');
  }

  lines.push('5. ALTERNATIVE HYPOTHESES (SPECULATIVE INFERENCE)', '-------------------------------------------------');
  if (report.alternative_hypotheses.length === 0) {
    lines.push('None proposed.', '');
  } else {
    report.alternative_hypotheses.forEach((hyp, idx) => {
      lines.push(`${idx + 1}. ${hyp}`);
    });
    lines.push('');
  }

  lines.push('6. LIMITATIONS & UNKNOWNS', '-------------------------');
  if (report.limitations_and_unknowns.length === 0) {
    lines.push('None specified.', '');
  } else {
    report.limitations_and_unknowns.forEach((lim, idx) => {
      lines.push(`${idx + 1}. ${lim}`);
    });
    lines.push('');
  }

  triggerDownload(
    lines.join('\n'),
    `${buildBaseFileName(meta.fileName)}.txt`,
    'text/plain;charset=utf-8',
  );
}
