import * as THREE from 'three';

export interface ProceduralTextureSet {
  clinicalCeramic: THREE.CanvasTexture;
  brushedTitanium: THREE.CanvasTexture;
  floorGrid: THREE.CanvasTexture;
  scanBeam: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createHealthcareTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Clinical matte ceramic housing texture with fine panel seam lines
  const ceramicCanvas = document.createElement('canvas');
  ceramicCanvas.width = 512;
  ceramicCanvas.height = 512;
  const cCtx = ceramicCanvas.getContext('2d');
  if (cCtx) {
    cCtx.fillStyle = '#F1F5F9';
    cCtx.fillRect(0, 0, 512, 512);
    cCtx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    cCtx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      cCtx.beginPath();
      cCtx.moveTo(i, 0);
      cCtx.lineTo(i, 512);
      cCtx.stroke();
      cCtx.beginPath();
      cCtx.moveTo(0, i);
      cCtx.lineTo(512, i);
      cCtx.stroke();
    }
    // Subtle micro-grain
    cCtx.fillStyle = 'rgba(15, 23, 42, 0.025)';
    for (let i = 0; i < 650; i++) {
      const x = (i * 73) % 512;
      const y = (i * 137) % 512;
      cCtx.fillRect(x, y, 2, 2);
    }
  }
  const clinicalCeramic = configureTexture(ceramicCanvas, maxAnisotropy, 2, 2);

  // 2. Brushed surgical titanium texture
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 512;
  metalCanvas.height = 512;
  const mCtx = metalCanvas.getContext('2d');
  if (mCtx) {
    const grad = mCtx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, '#CBD5E1');
    grad.addColorStop(0.5, '#E2E8F0');
    grad.addColorStop(1, '#94A3B8');
    mCtx.fillStyle = grad;
    mCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) {
      mCtx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.06)';
      mCtx.fillRect(0, y, 512, 1);
    }
  }
  const brushedTitanium = configureTexture(metalCanvas, maxAnisotropy, 2, 1);

  // 3. Diagnostic floor telemetry grid
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d');
  if (fCtx) {
    fCtx.fillStyle = '#0B1F3A';
    fCtx.fillRect(0, 0, 512, 512);
    fCtx.strokeStyle = 'rgba(14, 165, 233, 0.22)';
    fCtx.lineWidth = 1.5;
    for (let i = 0; i <= 512; i += 64) {
      fCtx.beginPath();
      fCtx.moveTo(i, 0);
      fCtx.lineTo(i, 512);
      fCtx.stroke();
      fCtx.beginPath();
      fCtx.moveTo(0, i);
      fCtx.lineTo(512, i);
      fCtx.stroke();
    }
    fCtx.strokeStyle = 'rgba(37, 99, 235, 0.45)';
    fCtx.lineWidth = 2;
    fCtx.strokeRect(0, 0, 512, 512);
  }
  const floorGrid = configureTexture(floorCanvas, maxAnisotropy, 6, 6);

  // 4. Radial scan beam hologram texture
  const scanCanvas = document.createElement('canvas');
  scanCanvas.width = 512;
  scanCanvas.height = 512;
  const sCtx = scanCanvas.getContext('2d');
  if (sCtx) {
    sCtx.clearRect(0, 0, 512, 512);
    const radial = sCtx.createRadialGradient(256, 256, 20, 256, 256, 250);
    radial.addColorStop(0, 'rgba(14, 165, 233, 0.52)');
    radial.addColorStop(0.55, 'rgba(37, 99, 235, 0.26)');
    radial.addColorStop(0.85, 'rgba(14, 165, 233, 0.65)');
    radial.addColorStop(1, 'rgba(14, 165, 233, 0)');
    sCtx.fillStyle = radial;
    sCtx.fillRect(0, 0, 512, 512);

    sCtx.strokeStyle = 'rgba(186, 230, 253, 0.8)';
    sCtx.lineWidth = 2;
    [90, 150, 210].forEach((r) => {
      sCtx.beginPath();
      sCtx.arc(256, 256, r, 0, Math.PI * 2);
      sCtx.stroke();
    });
  }
  const scanBeam = new THREE.CanvasTexture(scanCanvas);
  scanBeam.colorSpace = THREE.SRGBColorSpace;
  scanBeam.needsUpdate = true;

  return {
    clinicalCeramic,
    brushedTitanium,
    floorGrid,
    scanBeam,
    dispose: () => {
      clinicalCeramic.dispose();
      brushedTitanium.dispose();
      floorGrid.dispose();
      scanBeam.dispose();
    },
  };
}
