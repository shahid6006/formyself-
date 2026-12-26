import type { RoutineAnalytics } from './timeEngine';

export interface ReportCardPayload {
  todayKey: string;
  todayCompleted: number;
  todayTotal: number;
  todayPercent: number;
  analytics: RoutineAnalytics;
}

function roundRect(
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

/**
 * Generates and downloads a sleek 1080×1350 OLED Discipline Report Card PNG
 * directly via HTML5 Canvas (100% offline, zero external assets).
 */
export function downloadDisciplineReportPNG(payload: ReportCardPayload): boolean {
  try {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    // Pure OLED black base
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    // Subtle Indigo / Cyan ambient top glow
    const grad = ctx.createRadialGradient(W * 0.5, 160, 40, W * 0.5, 160, 680);
    grad.addColorStop(0, 'rgba(99, 102, 241, 0.28)');
    grad.addColorStop(0.5, 'rgba(6, 182, 212, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle outer hairline card frame
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 2;
    roundRect(ctx, 56, 56, W - 112, H - 112, 44);
    ctx.stroke();

    // Header Devil Emblem + brand + date
    ctx.save();
    ctx.translate(108, 108);
    ctx.scale(0.088, 0.088);
    ctx.translate(-114, -96);
    ctx.beginPath();
    ctx.moveTo(114, 96);
    ctx.quadraticCurveTo(112, 180, 166, 232);
    ctx.lineTo(154, 274);
    ctx.lineTo(256, 414);
    ctx.lineTo(358, 274);
    ctx.lineTo(346, 232);
    ctx.quadraticCurveTo(400, 180, 398, 96);
    ctx.lineTo(308, 170);
    ctx.lineTo(256, 156);
    ctx.lineTo(204, 170);
    ctx.closePath();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 28;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#F4F5F7';
    ctx.font = '700 40px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('Cadence', 148, 146);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.font = '500 26px ui-monospace, SFMono-Regular, Menlo, monospace';
    const dateWidth = ctx.measureText(payload.todayKey).width;
    ctx.fillText(payload.todayKey, W - 108 - dateWidth, 146);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.font = '500 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('DISCIPLINE & STRICT TIME-WINDOW REPORT', 108, 194);

    // Center Completion Ring
    const cx = W / 2;
    const cy = 470;
    const radius = 164;

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 26;
    ctx.stroke();

    const pct = Math.max(0, Math.min(100, payload.todayPercent));
    const startA = -Math.PI / 2;
    const endA = startA + (Math.PI * 2 * pct) / 100;

    const ringGrad = ctx.createLinearGradient(cx - radius, cy, cx + radius, cy);
    ringGrad.addColorStop(0, '#6366f1');
    ringGrad.addColorStop(1, '#06b6d4');

    ctx.beginPath();
    ctx.arc(cx, cy, radius, startA, endA);
    ctx.strokeStyle = pct >= 80 ? '#10b981' : ringGrad;
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 92px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${pct}%`, cx, cy + 20);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.font = '500 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(
      `Today: ${payload.todayCompleted} / ${payload.todayTotal} windows completed`,
      cx,
      cy + 74
    );

    // Stat cards grid (2x2)
    ctx.textAlign = 'left';
    const cardX = [108, 558];
    const cardY = [720, 916];
    const cardW = 414;
    const cardH = 166;

    const drawStatCard = (x: number, y: number, label: string, value: string, sub: string, accent: string) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      roundRect(ctx, x, y, cardW, cardH, 28);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.50)';
      ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(label, x + 32, y + 50);

      ctx.fillStyle = accent;
      ctx.font = '700 52px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(value, x + 32, y + 114);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '400 21px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(sub, x + 32, y + 144);
    };

    drawStatCard(
      cardX[0],
      cardY[0],
      '7-Day Discipline',
      `${payload.analytics.score7d}%`,
      'Rolling weekly average',
      '#6366f1'
    );
    drawStatCard(
      cardX[1],
      cardY[0],
      '30-Day Discipline',
      `${payload.analytics.score30d}%`,
      'Full rolling month',
      '#06b6d4'
    );
    drawStatCard(
      cardX[0],
      cardY[1],
      'Current Streak',
      `${payload.analytics.currentStreak}d`,
      `Best streak: ${payload.analytics.bestStreak}d`,
      '#f59e0b'
    );
    drawStatCard(
      cardX[1],
      cardY[1],
      'Top Miss Reason',
      payload.analytics.topMissReason ? payload.analytics.topMissReason.reason : 'None',
      payload.analytics.topMissReason
        ? `${payload.analytics.topMissReason.count} missed log${payload.analytics.topMissReason.count === 1 ? '' : 's'}`
        : 'Zero reasons logged',
      payload.analytics.topMissReason ? '#fb7185' : '#10b981'
    );

    // Bottom slot highlights strip
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    roundRect(ctx, 108, 1118, W - 216, 128, 28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('STRONGEST SLOT', 144, 1164);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const strongLabel = payload.analytics.strongestSlot
      ? `${payload.analytics.strongestSlot.title} (${payload.analytics.strongestSlot.pct}%)`
      : '—';
    ctx.fillText(strongLabel.slice(0, 26), 144, 1208);

    ctx.fillStyle = '#fb7185';
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('WEAKEST SLOT', 576, 1164);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const weakLabel = payload.analytics.weakestSlot
      ? `${payload.analytics.weakestSlot.title} (${payload.analytics.weakestSlot.pct}%)`
      : '—';
    ctx.fillText(weakLabel.slice(0, 26), 576, 1208);

    // Download PNG
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `cadence-report-${payload.todayKey}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return true;
  } catch {
    return false;
  }
}
