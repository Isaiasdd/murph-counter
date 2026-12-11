import { MURPH_MODES, type WorkoutMetrics } from '../data/workouts';
import type { LocalWorkoutSession } from '../types/murph';
import { formatClockTime, formatDuration } from './time';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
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

export async function generateMurphStoryBlob(
  session: LocalWorkoutSession,
  metrics: WorkoutMetrics,
): Promise<Blob> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback font if unavailable
    }
  }

  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível gerar a imagem do Story.');
  }

  const modeConfig = MURPH_MODES[session.mode];
  const displayFont = '"Barlow Condensed", system-ui, sans-serif';
  const sansFont = '"Plus Jakarta Sans", system-ui, sans-serif';

  // 1. Matte Void Background
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, width, height);

  // Subtle top gold ambient radial glow
  const glow = ctx.createRadialGradient(width / 2, 340, 40, width / 2, 340, 620);
  glow.addColorStop(0, 'rgba(245, 197, 24, 0.14)');
  glow.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, 1100);

  // Subtle scoreboard grid
  ctx.strokeStyle = 'rgba(245, 197, 24, 0.045)';
  ctx.lineWidth = 2;
  for (let gx = 0; gx <= width; gx += 54) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 0; gy <= height; gy += 54) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  // Outer Gold Athletic Frame
  drawRoundedRect(ctx, 56, 76, width - 112, height - 152, 48);
  ctx.fillStyle = 'rgba(20, 20, 23, 0.92)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#F5C518';
  ctx.stroke();

  // 2. Echo Box Logo Medallion
  const logoSize = 180;
  const logoX = (width - logoSize) / 2;
  const logoY = 152;
  drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 32);
  ctx.fillStyle = '#181818';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(245, 197, 24, 0.55)';
  ctx.stroke();

  const logoImg = await loadImage('./logo.jpeg');
  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, logoX + 8, logoY + 8, logoSize - 16, logoSize - 16, 24);
    ctx.clip();
    const scale = Math.min((logoSize - 16) / logoImg.width, (logoSize - 16) / logoImg.height);
    const drawW = logoImg.width * scale;
    const drawH = logoImg.height * scale;
    ctx.drawImage(
      logoImg,
      logoX + (logoSize - drawW) / 2,
      logoY + (logoSize - drawH) / 2,
      drawW,
      drawH,
    );
    ctx.restore();
  }

  // 3. Brand Header & Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5C518';
  ctx.font = `800 34px ${sansFont}`;
  ctx.fillText('ECHO BOX  •  MURPH 2026', width / 2, 405);

  ctx.fillStyle = '#FAFAFA';
  ctx.font = `800 124px ${displayFont}`;
  ctx.fillText('MURPH CONCLUÍDO!', width / 2, 535);

  // Gold bar divider
  drawRoundedRect(ctx, width / 2 - 140, 566, 280, 10, 5);
  ctx.fillStyle = '#F5C518';
  ctx.fill();

  // Athlete Name & Mode
  const displayName =
    session.athleteName.length > 26
      ? `${session.athleteName.slice(0, 25)}…`
      : session.athleteName;
  ctx.fillStyle = '#F5C518';
  ctx.font = `800 62px ${sansFont}`;
  ctx.fillText(displayName, width / 2, 668);

  ctx.fillStyle = '#D4D4D8';
  ctx.font = `600 38px ${sansFont}`;
  ctx.fillText(modeConfig.name, width / 2, 728);

  // 4. Official WOD Time Card
  const timeBoxX = 112;
  const timeBoxY = 795;
  const timeBoxW = width - 224;
  const timeBoxH = 365;
  drawRoundedRect(ctx, timeBoxX, timeBoxY, timeBoxW, timeBoxH, 36);
  ctx.fillStyle = '#09090B';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#2A2A32';
  ctx.stroke();

  ctx.fillStyle = '#A1A1AA';
  ctx.font = `700 32px ${sansFont}`;
  ctx.fillText('TEMPO OFICIAL DO WOD', width / 2, timeBoxY + 78);

  ctx.fillStyle = '#F5C518';
  ctx.font = `800 198px ${displayFont}`;
  ctx.fillText(formatDuration(session.elapsedMs, true), width / 2, timeBoxY + 258);

  const timeRange = `Início ${formatClockTime(session.startedAt)}${
    session.finishedAt ? `  •  Fim ${formatClockTime(session.finishedAt)}` : ''
  }`;
  ctx.fillStyle = '#71717A';
  ctx.font = `600 28px ${sansFont}`;
  ctx.fillText(timeRange, width / 2, timeBoxY + 324);

  // 5. Three Summary Stat Plates
  const statY = 1210;
  const statGap = 24;
  const statW = (timeBoxW - statGap * 2) / 3;
  const statH = 195;
  const stats = [
    { value: String(metrics.completedReps), label: 'REPETIÇÕES', color: '#FAFAFA' },
    { value: modeConfig.runDistance, label: '2× CORRIDA', color: '#FAFAFA' },
    { value: `${metrics.progressPercent}%`, label: 'CONCLUÍDO', color: '#34D399' },
  ];

  stats.forEach((stat, idx) => {
    const sx = timeBoxX + idx * (statW + statGap);
    drawRoundedRect(ctx, sx, statY, statW, statH, 28);
    ctx.fillStyle = '#09090B';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#2A2A32';
    ctx.stroke();

    ctx.fillStyle = stat.color;
    ctx.font = `800 72px ${displayFont}`;
    ctx.fillText(stat.value, sx + statW / 2, statY + 108);

    ctx.fillStyle = '#A1A1AA';
    ctx.font = `700 24px ${sansFont}`;
    ctx.fillText(stat.label, sx + statW / 2, statY + 158);
  });

  // 6. Workout Volume Checklist Strip
  const detailY = 1455;
  drawRoundedRect(ctx, timeBoxX, detailY, timeBoxW, 175, 28);
  ctx.fillStyle = 'rgba(245, 197, 24, 0.08)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(245, 197, 24, 0.3)';
  ctx.stroke();

  const isHalf = session.mode === 'meio_murph';
  ctx.fillStyle = '#FAFAFA';
  ctx.font = `700 34px ${sansFont}`;
  ctx.fillText(
    isHalf
      ? '50 Pull-ups  •  100 Push-ups  •  150 Air Squats'
      : '100 Pull-ups  •  200 Push-ups  •  300 Air Squats',
    width / 2,
    detailY + 76,
  );
  ctx.fillStyle = '#F5C518';
  ctx.font = `700 30px ${sansFont}`;
  ctx.fillText(
    `+ 2× Corrida ${modeConfig.runDistance}`,
    width / 2,
    detailY + 132,
  );

  // 7. Signature Footer
  ctx.fillStyle = '#FAFAFA';
  ctx.font = `800 44px ${displayFont}`;
  ctx.fillText('BE YOUR OWN HERO', width / 2, 1720);

  const todayFormatted = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(session.finishedAt ?? session.startedAt));

  ctx.fillStyle = '#71717A';
  ctx.font = `600 26px ${sansFont}`;
  ctx.fillText(`Echo Box  •  ${todayFormatted}`, width / 2, 1775);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Falha ao exportar imagem PNG do Story.'));
      }
    }, 'image/png');
  });
}

export function downloadStoryBlob(blob: Blob, athleteName: string): void {
  const safeSlug = athleteName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const filename = `echo-box-murph-2026-${safeSlug || 'story'}.png`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
