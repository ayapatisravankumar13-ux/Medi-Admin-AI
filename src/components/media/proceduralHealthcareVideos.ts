export type HealthcareVideoId =
  | 'ai-triage'
  | 'diagnostic-imaging'
  | 'remote-vitals'
  | 'pharmacy-safety';

export interface VideoCaptionCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface HealthcareVideoChapter {
  id: HealthcareVideoId;
  title: string;
  category: string;
  durationSec: number;
  summary: string;
  highlights: { label: string; value: string }[];
  captions: VideoCaptionCue[];
}

export const HEALTHCARE_VIDEO_CHAPTERS: HealthcareVideoChapter[] = [
  {
    id: 'ai-triage',
    title: 'AI Clinical Triage & Predictive Flow',
    category: 'Smart Operations',
    durationSec: 8,
    summary:
      'Automated intake prioritization routes urgent cases to available specialists and balances outpatient capacity in real time.',
    highlights: [
      { label: 'Intake Triage', value: '42 sec avg' },
      { label: 'Queue Balance', value: '+34% throughput' },
      { label: 'Clinician Review', value: 'Human-in-loop' },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 2.7,
        text: 'Incoming patient symptoms and vitals are scored immediately at intake.',
      },
      {
        startSec: 2.7,
        endSec: 5.4,
        text: 'Predictive scheduling balances Cardiology, Neurology, and Urgent Care bays.',
      },
      {
        startSec: 5.4,
        endSec: 8,
        text: 'Staff receive prioritized routing alerts before waiting-room bottlenecks form.',
      },
    ],
  },
  {
    id: 'diagnostic-imaging',
    title: 'Automated Radiology & Neural Imaging',
    category: 'Diagnostic AI',
    durationSec: 8,
    summary:
      'High-resolution CT and MRI cross-sections are pre-screened by neural models to highlight regions of interest for radiologists.',
    highlights: [
      { label: 'Slice Synthesis', value: '128 slices/sec' },
      { label: 'Pre-Screen Flag', value: '98.4% recall' },
      { label: 'Report Draft', value: 'Clinician signed' },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 2.8,
        text: 'Volumetric DICOM slices align automatically as the scan completes.',
      },
      {
        startSec: 2.8,
        endSec: 5.5,
        text: 'Neural inference highlights vascular and tissue anomalies with confidence scores.',
      },
      {
        startSec: 5.5,
        endSec: 8,
        text: 'Attending physicians verify overlays and sign off directly in Medical Reports.',
      },
    ],
  },
  {
    id: 'remote-vitals',
    title: 'Connected Telehealth & Vitals Telemetry',
    category: 'Remote Care',
    durationSec: 8,
    summary:
      'Continuous wearable ECG, SpO2, and hemodynamic streams detect subtle clinical drift between outpatient visits.',
    highlights: [
      { label: 'Telemetry Cadence', value: 'Live 250 Hz' },
      { label: 'Early Warning', value: 'Sub-minute alert' },
      { label: 'Patient Privacy', value: 'Role-gated PHI' },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 2.7,
        text: 'Encrypted home telemetry captures multi-lead ECG and blood oxygen waveforms.',
      },
      {
        startSec: 2.7,
        endSec: 5.4,
        text: 'Adaptive baselines filter motion noise and isolate genuine rhythm changes.',
      },
      {
        startSec: 5.4,
        endSec: 8,
        text: 'Care teams trigger timely telehealth follow-ups before readmission risk rises.',
      },
    ],
  },
  {
    id: 'pharmacy-safety',
    title: 'Intelligent Pharmacy & Rx Verification',
    category: 'Medication Safety',
    durationSec: 8,
    summary:
      'Automated prescription cross-checks verify renal dosing, allergy conflicts, and multi-drug interactions prior to fulfillment.',
    highlights: [
      { label: 'Interaction Check', value: '< 120 ms' },
      { label: 'Allergy Guard', value: '100% screened' },
      { label: 'Audit Trail', value: 'Immutable log' },
    ],
    captions: [
      {
        startSec: 0,
        endSec: 2.7,
        text: 'New digital prescriptions are checked against active medications and allergies.',
      },
      {
        startSec: 2.7,
        endSec: 5.4,
        text: 'Dosage safety engines flag renal or age-adjusted thresholds instantaneously.',
      },
      {
        startSec: 5.4,
        endSec: 8,
        text: 'Verified orders synchronize cleanly with patient portal and pharmacy pickup.',
      },
    ],
  },
];

function drawGridBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#071426');
  bgGrad.addColorStop(0.55, '#0B1F3A');
  bgGrad.addColorStop(1, '#0F294D');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  const step = Math.round(w / 16);
  for (let x = 0; x <= w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTriageScene(ctx: CanvasRenderingContext2D, p: number, w: number, h: number) {
  const nodes = [
    { x: w * 0.16, y: h * 0.34, label: 'Intake Sensor', color: '#38BDF8' },
    { x: w * 0.16, y: h * 0.66, label: 'Vitals Stream', color: '#60A5FA' },
    { x: w * 0.48, y: h * 0.5, label: 'AI Triage Core', color: '#2563EB' },
    { x: w * 0.8, y: h * 0.28, label: 'Cardiology Bay', color: '#34D399' },
    { x: w * 0.8, y: h * 0.52, label: 'Neurology Unit', color: '#38BDF8' },
    { x: w * 0.8, y: h * 0.76, label: 'General Care', color: '#94A3B8' },
  ];

  const links: [number, number][] = [
    [0, 2],
    [1, 2],
    [2, 3],
    [2, 4],
    [2, 5],
  ];

  // Connection lines + moving telemetry packets
  links.forEach(([aIdx, bIdx], i) => {
    const a = nodes[aIdx];
    const b = nodes[bIdx];
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    const packetT = (p * 1.6 + i * 0.21) % 1;
    const px = a.x + (b.x - a.x) * packetT;
    const py = a.y + (b.y - a.y) * packetT;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Draw pulsing concentric rings around AI Core
  const ringR = 54 + Math.sin(p * Math.PI * 4) * 8;
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(nodes[2].x, nodes[2].y, ringR, 0, Math.PI * 2);
  ctx.stroke();

  // Draw nodes
  nodes.forEach((n, idx) => {
    const boxW = idx === 2 ? 156 : 138;
    const boxH = idx === 2 ? 58 : 44;
    drawRoundedRect(ctx, n.x - boxW / 2, n.y - boxH / 2, boxW, boxH, 10);
    ctx.fillStyle = idx === 2 ? '#142D4F' : 'rgba(15, 36, 66, 0.92)';
    ctx.fill();
    ctx.strokeStyle = n.color;
    ctx.lineWidth = idx === 2 ? 2.5 : 1.5;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = `600 ${Math.round(w * 0.015)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(n.label, n.x, n.y);
  });

  // Bottom load utilization animated bars
  const barY = h * 0.86;
  const barW = w * 0.24;
  ['ER Priority: 94%', 'Wait Time: -38%', 'Doctor Match: 99%'].forEach((label, i) => {
    const bx = w * 0.12 + i * (barW + w * 0.03);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    drawRoundedRect(ctx, bx, barY, barW, 8, 4);
    ctx.fill();

    const fillRatio = 0.65 + 0.28 * Math.sin(p * Math.PI * 2 + i * 1.1);
    ctx.fillStyle = i === 0 ? '#38BDF8' : i === 1 ? '#34D399' : '#2563EB';
    drawRoundedRect(ctx, bx, barY, barW * fillRatio, 8, 4);
    ctx.fill();

    ctx.fillStyle = '#CBD5E1';
    ctx.font = `500 ${Math.round(w * 0.012)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(label, bx, barY - 12);
  });
}

function drawImagingScene(ctx: CanvasRenderingContext2D, p: number, w: number, h: number) {
  const cx = w * 0.34;
  const cy = h * 0.52;
  const r = h * 0.27;

  // Cross-section scan chamber circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#071222';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.clip();

  // Concentric anatomical slice contours
  for (let i = 1; i <= 4; i++) {
    ctx.strokeStyle = `rgba(148, 163, 184, ${0.14 + i * 0.06})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * (0.22 * i), r * (0.18 * i), Math.sin(p * 3) * 0.08, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Highlighted AI detection zone
  const roiX = cx + Math.cos(p * Math.PI * 2) * (r * 0.25);
  const roiY = cy - r * 0.14;
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2;
  ctx.strokeRect(roiX - 24, roiY - 24, 48, 48);
  ctx.fillStyle = 'rgba(14, 165, 233, 0.2)';
  ctx.fillRect(roiX - 24, roiY - 24, 48, 48);

  // Moving horizontal laser sweep line
  const scanY = cy - r + ((p * 2) % 1) * (r * 2);
  const grad = ctx.createLinearGradient(cx - r, scanY - 14, cx - r, scanY + 14);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.65)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - r, scanY - 14, r * 2, 28);
  ctx.restore();

  // Right side telemetry readout panel
  const px = w * 0.6;
  const py = h * 0.27;
  const pw = w * 0.31;
  const ph = h * 0.5;
  drawRoundedRect(ctx, px, py, pw, ph, 12);
  ctx.fillStyle = 'rgba(20, 45, 79, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const sliceNum = Math.floor(p * 127) + 1;
  ctx.fillStyle = '#38BDF8';
  ctx.font = `600 ${Math.round(w * 0.013)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.fillText(`DICOM SLICE ${String(sliceNum).padStart(3, '0')} / 128`, px + 20, py + 34);

  const metrics = [
    { name: 'Cortical Symmetry', val: 0.96, color: '#34D399' },
    { name: 'Vascular Contrast', val: 0.89, color: '#38BDF8' },
    { name: 'Motion Artifact', val: 0.14, color: '#FBBF24' },
  ];
  metrics.forEach((m, idx) => {
    const my = py + 76 + idx * 54;
    ctx.fillStyle = '#E2E8F0';
    ctx.font = `500 ${Math.round(w * 0.013)}px "DM Sans", sans-serif`;
    ctx.fillText(m.name, px + 20, my);

    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    drawRoundedRect(ctx, px + 20, my + 14, pw - 40, 8, 4);
    ctx.fill();

    const wobble = m.val + Math.sin(p * Math.PI * 2 + idx) * 0.03;
    ctx.fillStyle = m.color;
    drawRoundedRect(ctx, px + 20, my + 14, (pw - 40) * Math.min(1, Math.max(0.08, wobble)), 8, 4);
    ctx.fill();
  });
}

function drawVitalsScene(ctx: CanvasRenderingContext2D, p: number, w: number, h: number) {
  const padX = w * 0.09;
  const chartW = w * 0.82;
  const ecgBaseY = h * 0.44;
  const spo2BaseY = h * 0.67;

  // Panel container
  drawRoundedRect(ctx, padX - 18, h * 0.24, chartW + 36, h * 0.56, 12);
  ctx.fillStyle = 'rgba(11, 31, 58, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // ECG Waveform trace
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const samples = 180;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = padX + t * chartW;
    const phase = (t * 4 - p * 3 + 10) % 1;
    let amp = 0;
    if (phase > 0.12 && phase < 0.2) amp = -8;
    else if (phase >= 0.2 && phase < 0.24) amp = 12;
    else if (phase >= 0.24 && phase < 0.29) amp = -58;
    else if (phase >= 0.29 && phase < 0.34) amp = 22;
    else if (phase >= 0.42 && phase < 0.55) amp = -14 * Math.sin(((phase - 0.42) / 0.13) * Math.PI);
    const y = ecgBaseY + amp;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // SpO2 plethysmograph wave
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = padX + t * chartW;
    const phase = (t * 4 - p * 3 + 10) % 1;
    const y = spo2BaseY - Math.pow(Math.max(0, Math.sin(phase * Math.PI)), 2) * 26;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Live numeric vital boxes
  const bpm = 72 + Math.round(Math.sin(p * Math.PI * 4) * 2);
  const cards = [
    { label: 'HEART RATE', value: `${bpm} BPM`, color: '#34D399' },
    { label: 'SpO2 SATURATION', value: '99%', color: '#38BDF8' },
    { label: 'BLOOD PRESSURE', value: '118/76 mmHg', color: '#60A5FA' },
  ];
  cards.forEach((c, idx) => {
    const cx = padX + idx * (chartW / 3);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 ${Math.round(w * 0.011)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(c.label, cx, h * 0.31);

    ctx.fillStyle = c.color;
    ctx.font = `700 ${Math.round(w * 0.024)}px "JetBrains Mono", monospace`;
    ctx.fillText(c.value, cx, h * 0.36);
  });
}

function drawPharmacyScene(ctx: CanvasRenderingContext2D, p: number, w: number, h: number) {
  const stages = [
    { title: '1. Rx Intake', sub: 'E-Prescription Parsed' },
    { title: '2. Interaction AI', sub: '0 Drug Conflicts' },
    { title: '3. Renal Dosing', sub: 'eGFR Verified' },
    { title: '4. Dispense Ready', sub: 'Portal Synced' },
  ];

  const cardW = w * 0.185;
  const cardH = h * 0.32;
  const startX = w * 0.08;
  const gap = w * 0.032;
  const cy = h * 0.36;

  const activeStage = Math.floor(p * 4) % 4;

  stages.forEach((st, idx) => {
    const x = startX + idx * (cardW + gap);
    const isActive = idx === activeStage;
    const isDone = idx < activeStage;

    drawRoundedRect(ctx, x, cy, cardW, cardH, 12);
    ctx.fillStyle = isActive ? '#142D4F' : 'rgba(15, 36, 66, 0.8)';
    ctx.fill();
    ctx.strokeStyle = isActive ? '#38BDF8' : isDone ? '#34D399' : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = isActive ? 2.5 : 1.5;
    ctx.stroke();

    // Check circle
    ctx.beginPath();
    ctx.arc(x + 26, cy + 30, 10, 0, Math.PI * 2);
    ctx.fillStyle = isDone ? '#059669' : isActive ? '#2563EB' : '#334155';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `600 ${Math.round(w * 0.014)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(st.title, x + 16, cy + 72);

    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 ${Math.round(w * 0.012)}px "DM Sans", sans-serif`;
    ctx.fillText(st.sub, x + 16, cy + 98);

    if (idx < stages.length - 1) {
      ctx.strokeStyle = isDone ? '#34D399' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + cardW + 4, cy + cardH / 2);
      ctx.lineTo(x + cardW + gap - 4, cy + cardH / 2);
      ctx.stroke();
    }
  });

  // Verification progress ribbon at bottom
  drawRoundedRect(ctx, w * 0.08, h * 0.74, w * 0.84, 46, 10);
  ctx.fillStyle = 'rgba(20, 45, 79, 0.8)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#34D399';
  ctx.font = `600 ${Math.round(w * 0.013)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.fillText(
    'SAFETY VERIFICATION: ALLERGY SCREEN PASS  ·  DOSAGE BOUNDS VERIFIED',
    w * 0.105,
    h * 0.74 + 27
  );
}

export function drawHealthcareVideoFrame(
  ctx: CanvasRenderingContext2D,
  chapterId: HealthcareVideoId,
  normalizedTime: number,
  width: number,
  height: number
) {
  const p = ((normalizedTime % 1) + 1) % 1;
  const chapter =
    HEALTHCARE_VIDEO_CHAPTERS.find((c) => c.id === chapterId) ||
    HEALTHCARE_VIDEO_CHAPTERS[0];

  drawGridBackground(ctx, width, height);

  // Header overlay inside video
  ctx.fillStyle = '#38BDF8';
  ctx.font = `600 ${Math.round(width * 0.012)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`MEDI ADMIN AI  ·  ${chapter.category.toUpperCase()}`, width * 0.06, height * 0.1);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = `700 ${Math.round(width * 0.023)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(chapter.title, width * 0.06, height * 0.16);

  // Render chapter-specific animated visuals
  switch (chapterId) {
    case 'diagnostic-imaging':
      drawImagingScene(ctx, p, width, height);
      break;
    case 'remote-vitals':
      drawVitalsScene(ctx, p, width, height);
      break;
    case 'pharmacy-safety':
      drawPharmacyScene(ctx, p, width, height);
      break;
    case 'ai-triage':
    default:
      drawTriageScene(ctx, p, width, height);
      break;
  }
}

export function renderHealthcarePosterDataUrl(chapterId: HealthcareVideoId): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 270;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  drawHealthcareVideoFrame(ctx, chapterId, 0.35, 480, 270);
  return canvas.toDataURL('image/png');
}

const videoBlobUrlCache = new Map<HealthcareVideoId, string>();

/**
 * Records a genuine playable WebM Blob URL client-side via MediaRecorder + captureStream.
 * Returns null gracefully if the browser/headless runtime does not support WebM MediaRecorder.
 */
export async function generateHealthcareVideoBlobUrl(
  chapterId: HealthcareVideoId
): Promise<string | null> {
  const existing = videoBlobUrlCache.get(chapterId);
  if (existing) return existing;

  if (
    typeof document === 'undefined' ||
    typeof MediaRecorder === 'undefined' ||
    typeof HTMLCanvasElement.prototype.captureStream !== 'function'
  ) {
    return null;
  }

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
    ? 'video/webm;codecs=vp8'
    : MediaRecorder.isTypeSupported('video/webm')
    ? 'video/webm'
    : '';

  if (!mimeType) return null;

  const chapter =
    HEALTHCARE_VIDEO_CHAPTERS.find((c) => c.id === chapterId) ||
    HEALTHCARE_VIDEO_CHAPTERS[0];

  return new Promise((resolve) => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      const stream = canvas.captureStream(24);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 900_000,
      });
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (chunks.length === 0) {
          resolve(null);
          return;
        }
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        videoBlobUrlCache.set(chapterId, url);
        resolve(url);
      };

      recorder.onerror = () => {
        stream.getTracks().forEach((t) => t.stop());
        resolve(null);
      };

      // Record a 2.5-second fast capture pass representing a full seamless cycle
      const recordDurationMs = 2500;
      const start = performance.now();
      recorder.start(250);

      const stepFrame = () => {
        const elapsed = performance.now() - start;
        const tNorm = Math.min(elapsed / recordDurationMs, 1);
        drawHealthcareVideoFrame(ctx, chapter.id, tNorm, canvas.width, canvas.height);

        if (elapsed < recordDurationMs) {
          requestAnimationFrame(stepFrame);
        } else {
          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        }
      };

      drawHealthcareVideoFrame(ctx, chapter.id, 0, canvas.width, canvas.height);
      requestAnimationFrame(stepFrame);
    } catch {
      resolve(null);
    }
  });
}
