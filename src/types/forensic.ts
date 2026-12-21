export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export type ReconstructionPhase = 'Before' | 'Entry' | 'Incident' | 'Aftermath';

export type StrictnessMode = 'conservative' | 'explorative';

export interface ObservedEvidence {
  id: string;
  item: string;
  location: string;
  condition: string;
  /** Normalized bounding box [ymin, xmin, ymax, xmax] scaled 0-1000 */
  box_2d: [number, number, number, number];
  confidence: ConfidenceLevel;
}

export interface ChronologicalStep {
  step: number;
  phase: ReconstructionPhase;
  event: string;
  linked_evidence_ids: string[];
  confidence: ConfidenceLevel;
  reasoning: string;
}

export interface ForensicReport {
  scene_summary: string;
  observed_evidence: ObservedEvidence[];
  spatial_relationships: string[];
  chronological_reconstruction: ChronologicalStep[];
  alternative_hypotheses: string[];
  limitations_and_unknowns: string[];
}

export interface UploadedImageMeta {
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
  base64Data: string;
  width: number;
  height: number;
  fileSizeBytes: number;
}
