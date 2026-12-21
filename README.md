# SceneTrace AI

SceneTrace AI is a multimodal forensic scene analysis web application built with React, TypeScript, Express, and the Gemini API. It analyzes uploaded scene photographs, detects visual clues with bounding boxes, and generates structured chronological reconstructions while clearly separating observed evidence from speculative inference.

## Features

- **Image Upload & Context:** Supports drag-and-drop or click-to-upload for JPG, PNG, and WEBP images, optional officer/context notes, and a strictness mode toggle (Conservative vs. Explorative).
- **Grounded AI Analysis:** Runs server-side analysis against Gemini with strict JSON schema validation to minimize hallucinations and avoid forcing a story on normal or unclear images.
- **Interactive Canvas:** Displays normalized bounding boxes (0–1000 scale) over the uploaded image with a show/hide toggle, hover tooltips, and automatic resizing.
- **Bi-Directional Highlighting:** Hovering or clicking an item in the Observed Visual Evidence panel or a linked evidence badge (e.g., `[E1]`) in the timeline highlights its corresponding bounding box on the image.
- **Clear Separation of Fact and Inference:** Uses distinct styling for observed visual evidence (solid cyan) and speculative alternative hypotheses (dashed amber), alongside a disclaimer banner and a Limitations & Unknowns section.
- **Report Exports:** Export the full analysis as `.txt`, `.json`, or a print-friendly PDF case report.

## Tech Stack

- **Frontend:** React, TypeScript, HTML5 Canvas, Vite
- **Backend:** Node.js, Express, TypeScript
- **AI Model:** Google Gemini API (`@google/genai`)

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
