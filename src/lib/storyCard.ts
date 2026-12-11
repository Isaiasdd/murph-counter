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

  // Load background & logo in parallel
  const [bgImg, logoImg] = await Promise.all([
    loadImage('./story-bg.jpg'),
    loadImage('./logo.jpeg'),
  ]);

  // 1. Background Artwork (contains outer gold frame, hero artwork & "BE YOUR OWN HERO" banner)
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, width, height);

  if (bgImg) {
    // Cover-fit preserving exact 9:16 proportions
    const scale = Math.max(width / bgImg.width, height / bgImg.height);
    const drawW = bgImg.width * scale;
    const drawH = bgImg.height * scale;
    const offsetX = (width - drawW) / 2;
    const offsetY = (height - drawH) / 2;
    ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
  } else {
    // Fallback frame if background image fails to load
    drawRoundedRect(ctx, 26, 26, width - 52, height - 52, 42);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#F5C518';
    ctx.stroke();
  }

  // Subtle dark readability vignette across the middle text band (preserves soldier & banner cleanly)
  const midScrim = ctx.createLinearGradient(0, 320, 0, 1580);
  midScrim.addColorStop(0, 'rgba(9, 9, 11, 0)');
  midScrim.addColorStop(0.16, 'rgba(9, 9, 11, 0.32)');
  midScrim.addColorStop(0.84, 'rgba(9, 9, 11, 0.34)');
  midScrim.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = midScrim;
  ctx.fillRect(36, 320, width - 72, 1260);

  // 2. Echo Box Logo Medallion (centered between soldier & flag/mountains)
  const logoSize = 182;
  const logoX = (width - logoSize) / 2;
  const logoY = 148;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 32);
  ctx.fillStyle = '#0B0B0D';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 32);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#F5C518';
  ctx.stroke();

  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, logoX + 10, logoY + 10, logoSize - 20, logoSize - 20, 22);
    ctx.clip();
    const scale = Math.min((logoSize - 20) / logoImg.width, (logoSize - 20) / logoImg.height);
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

  // 3. Brand Header, Main Title & Athlete Identity
  ctx.textAlign = 'center';

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 3;

  ctx.fillStyle = '#F5C518';
  ctx.font = `800 35px ${sansFont}`;
  ctx.fillText('ECHO BOX  •  MURPH 2026', width / 2, 408);

  ctx.fillStyle = '#FAFAFA';
  ctx.font = `800 126px ${displayFont}`;
  ctx.fillText('MURPH CONCLUÍDO!', width / 2, 534);
  ctx.restore();

  // Gold bar divider
  drawRoundedRect(ctx, width / 2 - 140, 562, 280, 10, 5);
  ctx.fillStyle = '#F5C518';
  ctx.fill();

  // Athlete Name & Mode
  const displayName =
    session.athleteName.length > 26
      ? `${session.athleteName.slice(0, 25)}…`
      : session.athleteName;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 3;

  ctx.fillStyle = '#F5C518';
  ctx.font = `800 66px ${sansFont}`;
  ctx.fillText(displayName, width / 2, 668);

  ctx.fillStyle = '#E4E4E7';
  ctx.font = `600 38px ${sansFont}`;
  ctx.fillText(modeConfig.name, width / 2, 728);
  ctx.restore();

  // Shared card geometry matching reference layout
  const cardX = 104;
  const cardW = width - cardX * 2; // 872px
  const goldStroke = 'rgba(245, 197, 24, 0.78)';

  // 4. Official WOD Time Card
  const timeBoxY = 790;
  const timeBoxH = 352;
  drawRoundedRect(ctx, cardX, timeBoxY, cardW, timeBoxH, 34);
  ctx.fillStyle = 'rgba(9, 9, 11, 0.78)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = goldStroke;
  ctx.stroke();

  ctx.fillStyle = '#E4E4E7';
  ctx.font = `700 32px ${sansFont}`;
  ctx.fillText('TEMPO OFICIAL DO WOD', width / 2, timeBoxY + 74);

  ctx.fillStyle = '#F5C518';
  ctx.font = `800 198px ${displayFont}`;
  ctx.fillText(formatDuration(session.elapsedMs, true), width / 2, timeBoxY + 248);

  const timeRange = `Início ${formatClockTime(session.startedAt)}${
    session.finishedAt ? `  •  Fim ${formatClockTime(session.finishedAt)}` : ''
  }`;
  ctx.fillStyle = '#A1A1AA';
  ctx.font = `600 28px ${sansFont}`;
  ctx.fillText(timeRange, width / 2, timeBoxY + 314);

  // 5. Three Summary Stat Plates
  const statY = 1178;
  const statGap = 22;
  const statW = (cardW - statGap * 2) / 3;
  const statH = 178;
  const stats = [
    { value: String(metrics.completedReps), label: 'REPETIÇÕES', color: '#FAFAFA' },
    { value: modeConfig.runDistance, label: '2× CORRIDA', color: '#FAFAFA' },
    { value: `${metrics.progressPercent}%`, label: 'CONCLUÍDO', color: '#34D399' },
  ];

  stats.forEach((stat, idx) => {
    const sx = cardX + idx * (statW + statGap);
    drawRoundedRect(ctx, sx, statY, statW, statH, 28);
    ctx.fillStyle = 'rgba(9, 9, 11, 0.78)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = goldStroke;
    ctx.stroke();

    ctx.fillStyle = stat.color;
    ctx.font = `800 72px ${displayFont}`;
    ctx.fillText(stat.value, sx + statW / 2, statY + 94);

    ctx.fillStyle = '#E4E4E7';
    ctx.font = `700 24px ${sansFont}`;
    ctx.fillText(stat.label, sx + statW / 2, statY + 144);
  });

  // 6. Workout Volume Strip Card
  const detailY = 1392;
  const detailH = 160;
  drawRoundedRect(ctx, cardX, detailY, cardW, detailH, 28);
  ctx.fillStyle = 'rgba(28, 22, 9, 0.74)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = goldStroke;
  ctx.stroke();

  const isHalf = session.mode === 'meio_murph';
  ctx.fillStyle = '#FAFAFA';
  ctx.font = `700 34px ${sansFont}`;
  ctx.fillText(
    isHalf
      ? '50 Pull-ups  •  100 Push-ups  •  150 Air Squats'
      : '100 Pull-ups  •  200 Push-ups  •  300 Air Squats',
    width / 2,
    detailY + 68,
  );
  ctx.fillStyle = '#F5C518';
  ctx.font = `700 32px ${sansFont}`;
  ctx.fillText(
    `+ 2× Corrida ${modeConfig.runDistance}`,
    width / 2,
    detailY + 124,
  );

  // 7. Date Footer right below the background's "BE YOUR OWN HERO" yellow brush banner
  const todayFormatted = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(session.finishedAt ?? session.startedAt));

  const footerText = `Echo Box  •  ${todayFormatted}`;
  const footerY = 1762;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#E4E4E7';
  ctx.font = `600 27px ${sansFont}`;
  ctx.fillText(footerText, width / 2, footerY);

  const textWidth = ctx.measureText(footerText).width;
  const lineGap = 24;
  const lineWidth = 64;
  const lineY = footerY - 9;

  ctx.fillStyle = '#F5C518';
  drawRoundedRect(ctx, width / 2 - textWidth / 2 - lineGap - lineWidth, lineY, lineWidth, 4, 2);
  ctx.fill();
  drawRoundedRect(ctx, width / 2 + textWidth / 2 + lineGap, lineY, lineWidth, 4, 2);
  ctx.fill();
  ctx.restore();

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
