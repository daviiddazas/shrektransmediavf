import { PROVIDED_SHREK_IMAGES } from '../data/defaultStoryData';
import { ALL_CHARACTER_METADATA } from '../data/voiceProfiles';
import { CharacterId, StereotypeType, TransmediaPosterArtifact } from '../types/story';

const STEREOTYPE_BADGE_LABELS: Record<StereotypeType, string> = {
  belleza: 'CONTRA LOS ESTEREOTIPOS DE BELLEZA',
  raza: 'CONTRA LA RACIALIZACIÓN Y ALTERIDAD',
  clase_social: 'CONTRA LOS ESTEREOTIPOS DE CLASE SOCIAL',
  genero: 'CONTRA LOS ESTEREOTIPOS DE GÉNERO',
};

const CHAR_VISUALS: Record<
  CharacterId,
  { name: string; bg: string; primary: string; detail: string }
> = {
  narrador: { name: 'Narrador', bg: '#4b3423', primary: '#e7c98f', detail: '#fff8e8' },
  shrek: { name: 'Shrek', bg: '#2e5d3a', primary: '#7eb648', detail: '#4b3120' },
  burro: { name: 'Burro', bg: '#5a5049', primary: '#a3988e', detail: '#efe5d6' },
  fiona: { name: 'Fiona', bg: '#1e5c40', primary: '#7eb648', detail: '#d4822a' },
  gato: { name: 'Gato con Botas', bg: '#7b1b20', primary: '#da7d2a', detail: '#f0ca4d' },
  farquaad: { name: 'Lord Farquaad', bg: '#6e1620', primary: '#f1c7a5', detail: '#1a1412' },
  hada: { name: 'Hada Madrina', bg: '#593b94', primary: '#f6d365', detail: '#efe6dc' },
  principe: { name: 'Príncipe', bg: '#2b4887', primary: '#f4ccb0', detail: '#d9a73b' },
  jengibre: { name: 'Jengi', bg: '#6b3f1d', primary: '#ba7437', detail: '#fbf8f1' },
  pinocho: { name: 'Pinocho', bg: '#8a5b2b', primary: '#e3b888', detail: '#e6b93d' },
  dragona: { name: 'Dragona', bg: '#6d163c', primary: '#c84b6b', detail: '#f7b267' },
  lobo: { name: 'Lobo Feroz', bg: '#374151', primary: '#9ca3af', detail: '#f9a8d4' },
  cerditos: { name: 'Tres Cerditos', bg: '#9d174d', primary: '#fbcfe8', detail: '#fef3c7' },
};

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(dw / iw, dh / ih);
  const sw = dw / scale;
  const sh = dh / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawCharacterMedallion(
  ctx: CanvasRenderingContext2D,
  cid: CharacterId,
  cx: number,
  cy: number,
  radius: number,
  accent: string,
  photo?: HTMLImageElement | null,
): void {
  const meta = CHAR_VISUALS[cid] ?? CHAR_VISUALS.shrek;
  const fullName = ALL_CHARACTER_METADATA[cid]?.name ?? meta.name;
  ctx.save();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = meta.bg;
  ctx.fill();

  if (photo && photo.complete && photo.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
    ctx.clip();
    drawCoverImage(ctx, photo, cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();
  } else {
    if (cid === 'shrek' || cid === 'fiona') {
      ctx.fillStyle = meta.primary;
      ctx.beginPath();
      ctx.ellipse(cx - radius * 0.56, cy - radius * 0.25, radius * 0.22, radius * 0.12, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + radius * 0.56, cy - radius * 0.25, radius * 0.22, radius * 0.12, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (cid === 'burro') {
      ctx.fillStyle = meta.primary;
      ctx.beginPath();
      ctx.ellipse(cx - radius * 0.28, cy - radius * 0.55, radius * 0.14, radius * 0.36, -0.25, 0, Math.PI * 2);
      ctx.ellipse(cx + radius * 0.28, cy - radius * 0.55, radius * 0.14, radius * 0.36, 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (cid === 'gato') {
      ctx.fillStyle = '#201815';
      ctx.beginPath();
      ctx.ellipse(cx, cy - radius * 0.35, radius * 0.62, radius * 0.15, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - radius * 0.28, cy - radius * 0.7, radius * 0.56, radius * 0.34);
    } else if (cid === 'pinocho') {
      ctx.fillStyle = meta.detail;
      ctx.beginPath();
      ctx.moveTo(cx - radius * 0.36, cy - radius * 0.28);
      ctx.lineTo(cx, cy - radius * 0.78);
      ctx.lineTo(cx + radius * 0.36, cy - radius * 0.28);
      ctx.closePath();
      ctx.fill();
    } else if (cid === 'dragona') {
      ctx.fillStyle = meta.detail;
      ctx.beginPath();
      ctx.moveTo(cx - radius * 0.3, cy - radius * 0.32);
      ctx.lineTo(cx - radius * 0.48, cy - radius * 0.75);
      ctx.lineTo(cx - radius * 0.1, cy - radius * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + radius * 0.3, cy - radius * 0.32);
      ctx.lineTo(cx + radius * 0.48, cy - radius * 0.75);
      ctx.lineTo(cx + radius * 0.1, cy - radius * 0.42);
      ctx.closePath();
      ctx.fill();
    } else if (cid === 'lobo') {
      ctx.fillStyle = meta.primary;
      ctx.beginPath();
      ctx.moveTo(cx - radius * 0.4, cy - radius * 0.25);
      ctx.lineTo(cx - radius * 0.26, cy - radius * 0.72);
      ctx.lineTo(cx - radius * 0.08, cy - radius * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + radius * 0.4, cy - radius * 0.25);
      ctx.lineTo(cx + radius * 0.26, cy - radius * 0.72);
      ctx.lineTo(cx + radius * 0.08, cy - radius * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = meta.detail;
      ctx.beginPath();
      ctx.ellipse(cx, cy - radius * 0.4, radius * 0.32, radius * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (cid === 'cerditos') {
      ctx.fillStyle = meta.primary;
      ctx.beginPath();
      ctx.arc(cx - radius * 0.32, cy - radius * 0.38, radius * 0.16, 0, Math.PI * 2);
      ctx.arc(cx + radius * 0.32, cy - radius * 0.38, radius * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else if (cid === 'farquaad' || cid === 'principe' || cid === 'hada') {
      ctx.fillStyle = meta.detail;
      ctx.beginPath();
      ctx.arc(cx, cy - radius * 0.18, radius * 0.48, Math.PI, 0);
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(cx, cy + 4, radius * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = meta.primary;
    ctx.fill();

    ctx.fillStyle = '#1d140c';
    ctx.beginPath();
    ctx.arc(cx - radius * 0.15, cy - 2, radius * 0.065, 0, Math.PI * 2);
    ctx.arc(cx + radius * 0.15, cy - 2, radius * 0.065, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy + radius * 0.12, radius * 0.16, 0.15, Math.PI - 0.15);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#1d140c';
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.stroke();

  // Name badge underneath
  const badgeW = Math.max(radius * 2.05, 92);
  ctx.fillStyle = 'rgba(18, 12, 7, 0.9)';
  ctx.beginPath();
  ctx.roundRect(cx - badgeW / 2, cy + radius * 0.78, badgeW, 24, 10);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#faf0d7';
  ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(fullName.slice(0, 16), cx, cy + radius * 0.78 + 16);

  ctx.restore();
}

function drawMotifEmblem(
  ctx: CanvasRenderingContext2D,
  motif: TransmediaPosterArtifact['motif'],
  cx: number,
  cy: number,
  accent: string,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 3;

  if (motif === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-42, 18);
    ctx.lineTo(-48, -16);
    ctx.lineTo(-20, 2);
    ctx.lineTo(0, -26);
    ctx.lineTo(20, 2);
    ctx.lineTo(48, -16);
    ctx.lineTo(42, 18);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.stroke();
  } else if (motif === 'swamp') {
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 14, 34, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -10, 15, 0, Math.PI * 2);
    ctx.stroke();
  } else if (motif === 'lantern') {
    ctx.strokeRect(-22, -26, 44, 52);
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'scroll') {
    ctx.strokeRect(-32, -26, 64, 52);
    ctx.beginPath();
    ctx.arc(-32, -26, 8, 0, Math.PI * 2);
    ctx.arc(32, 26, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 46, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 36, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.25;
    ctx.fill();
  }
  ctx.restore();
}

function loadCorsImage(url: string): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined' || !url.trim()) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 3500);
    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(img);
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    };
    img.src = url;
  });
}

function paintBannerOrPosterCanvas(
  ctx: CanvasRenderingContext2D,
  artifact: TransmediaPosterArtifact,
  bgImage: HTMLImageElement | null,
  charImages: Record<string, HTMLImageElement | null>,
): void {
  const isLandscapeBanner = artifact.aspectMode !== 'cartel';
  const width = isLandscapeBanner ? 1200 : 640;
  const height = isLandscapeBanner ? 630 : 840;

  const { palette } = artifact;
  const typography = artifact.typography ?? 'classic_serif';
  const layoutStyle = artifact.layoutStyle ?? 'hero_top';
  const graphicStyle = artifact.graphicStyle ?? 'ilustracion_cuento';
  const charPlacement = artifact.characterPlacement ?? 'center';

  const displayFontFamily =
    typography === 'bold_display'
      ? '"Impact", "Arial Black", sans-serif'
      : typography === 'editorial_clean'
        ? '"Plus Jakarta Sans", "Helvetica Neue", sans-serif'
        : 'Georgia, "Times New Roman", serif';
  const bodyFontFamily =
    typography === 'classic_serif'
      ? 'Georgia, serif'
      : '"Plus Jakarta Sans", sans-serif';

  // 1. Background gradient + optional Shrek background image with high-contrast scrim
  const grad = ctx.createLinearGradient(0, 0, isLandscapeBanner ? width : 0, height);
  grad.addColorStop(0, palette.bgTop);
  grad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.42;
    drawCoverImage(ctx, bgImage, 0, 0, width, height);
    ctx.restore();

    const scrim = ctx.createLinearGradient(0, 0, isLandscapeBanner ? width : 0, height);
    scrim.addColorStop(0, `${palette.bgTop}cc`);
    scrim.addColorStop(0.55, `${palette.bgBottom}b8`);
    scrim.addColorStop(1, `${palette.bgBottom}e8`);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);
  }

  // Graphic style atmospheric accents
  ctx.save();
  ctx.fillStyle = palette.accent;
  if (graphicStyle === 'grabado_satirico') {
    ctx.globalAlpha = 0.08;
    for (let yLine = 32; yLine < height - 32; yLine += 14) {
      ctx.fillRect(28, yLine, width - 56, 1);
    }
  } else if (graphicStyle === 'editorial_critico') {
    ctx.globalAlpha = 0.14;
    ctx.fillRect(28, 92, width - 56, 5);
    ctx.fillRect(28, height - 86, width - 56, 5);
  } else if (graphicStyle === 'campana_juvenil') {
    ctx.globalAlpha = 0.12;
    ctx.beginPath();
    ctx.arc(width - 95, 130, 120, 0, Math.PI * 2);
    ctx.arc(95, height - 120, 140, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.globalAlpha = 0.07;
    const cxRay = isLandscapeBanner ? width * 0.72 : width / 2;
    const cyRay = isLandscapeBanner ? height * 0.48 : 290;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cxRay, cyRay);
      ctx.lineTo(cxRay + Math.cos(a) * 650, cyRay + Math.sin(a) * 650);
      ctx.lineTo(cxRay + Math.cos(a + 0.14) * 650, cyRay + Math.sin(a + 0.14) * 650);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 2. Ornate medieval/advertising border
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = graphicStyle === 'editorial_critico' ? 5 : 4;
  ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  const chars = artifact.characters.slice(0, 4);
  const badgeText = STEREOTYPE_BADGE_LABELS[artifact.stereotype];

  if (isLandscapeBanner) {
    // 1200 x 630 ADVERTISING BANNER LAYOUT
    if (layoutStyle === 'split_columns') {
      // Left: Text Column (0..660), Right: Characters + Motif Showcase (680..1150)
      ctx.fillStyle = palette.badgeBg;
      ctx.beginPath();
      ctx.roundRect(52, 48, 490, 34, 17);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#fff8e8';
      ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeText, 52 + 245, 70);

      ctx.textAlign = 'left';
      ctx.fillStyle = palette.accent;
      ctx.font = `bold 40px ${displayFontFamily}`;
      const headlineLines = wrapLines(ctx, artifact.headline.toUpperCase(), 620, 3);
      let y = 130;
      for (const line of headlineLines) {
        ctx.fillText(line, 52, y);
        y += 46;
      }

      ctx.fillStyle = palette.ink;
      ctx.font = `bold 23px ${displayFontFamily}`;
      const sloganLines = wrapLines(ctx, artifact.slogan, 620, 2);
      y += 12;
      for (const line of sloganLines) {
        ctx.fillText(line, 52, y);
        y += 30;
      }

      ctx.fillStyle = 'rgba(12, 10, 8, 0.56)';
      ctx.beginPath();
      ctx.roundRect(52, Math.max(y + 10, 330), 620, 140, 14);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = palette.ink;
      ctx.font = `17.5px ${bodyFontFamily}`;
      const bodyLines = wrapLines(ctx, artifact.bodyMessage, 580, 4);
      let bY = Math.max(y + 42, 362);
      for (const line of bodyLines) {
        ctx.fillText(line, 72, bY);
        bY += 26;
      }

      ctx.fillStyle = palette.accent;
      ctx.font = `italic 16px ${displayFontFamily}`;
      const qLines = wrapLines(ctx, artifact.characterQuote, 620, 2);
      let qY = 516;
      for (const line of qLines) {
        ctx.fillText(line, 52, qY);
        qY += 22;
      }

      // Right Showcase Panel
      ctx.fillStyle = 'rgba(12, 10, 8, 0.42)';
      ctx.beginPath();
      ctx.roundRect(700, 52, 448, 494, 18);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2;
      ctx.stroke();

      drawMotifEmblem(ctx, artifact.motif, 924, 118, palette.accent, 0.85);
      const cols = chars.length === 1 ? 1 : 2;
      const spacingX = cols === 1 ? 0 : 178;
      const startX = 924 - ((cols - 1) * spacingX) / 2;
      chars.forEach((cid, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cy = chars.length <= 2 ? 320 : 255 + row * 172;
        drawCharacterMedallion(
          ctx,
          cid,
          startX + col * spacingX,
          cy,
          chars.length <= 2 ? 64 : 52,
          palette.accent,
          charImages[cid] ?? null,
        );
      });
    } else {
      // Hero Top or Editorial Badge Horizontal Banner (centered cinematic banner)
      ctx.fillStyle = palette.badgeBg;
      ctx.beginPath();
      ctx.roundRect(260, 44, width - 520, 34, 17);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#fff8e8';
      ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeText, width / 2, 66);

      // Headline across top
      ctx.fillStyle = palette.accent;
      ctx.font = `bold 42px ${displayFontFamily}`;
      const headlineLines = wrapLines(ctx, artifact.headline.toUpperCase(), width - 140, 2);
      let y = 122;
      for (const line of headlineLines) {
        ctx.fillText(line, width / 2, y);
        y += 46;
      }

      // Motif emblem subtly left & right
      drawMotifEmblem(ctx, artifact.motif, 118, 128, palette.accent, 0.72);
      drawMotifEmblem(ctx, artifact.motif, width - 118, 128, palette.accent, 0.72);

      // Character Row
      const charRowY = Math.max(y + 42, 232);
      const spreadRange = charPlacement === 'spread' ? 760 : charPlacement === 'badge' ? 500 : 620;
      const spacing = chars.length === 1 ? 0 : Math.min(200, spreadRange / Math.max(1, chars.length - 1));
      const startX = width / 2 - ((chars.length - 1) * spacing) / 2;
      const radius = charPlacement === 'badge' ? 48 : 56;
      chars.forEach((cid, idx) => {
        drawCharacterMedallion(
          ctx,
          cid,
          startX + idx * spacing,
          charRowY,
          radius,
          palette.accent,
          charImages[cid] ?? null,
        );
      });

      // Editorial copy box bottom half
      const boxY = charRowY + radius + 44;
      const boxH = 164;
      ctx.fillStyle =
        layoutStyle === 'editorial_badge' ? 'rgba(12, 10, 8, 0.72)' : 'rgba(12, 10, 8, 0.56)';
      ctx.beginPath();
      ctx.roundRect(72, boxY, width - 144, boxH, 16);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = palette.ink;
      ctx.font = `bold 23px ${displayFontFamily}`;
      const sloganLines = wrapLines(ctx, artifact.slogan, width - 200, 2);
      let tY = boxY + 38;
      for (const line of sloganLines) {
        ctx.fillText(line, width / 2, tY);
        tY += 28;
      }

      ctx.font = `17px ${bodyFontFamily}`;
      const bodyLines = wrapLines(ctx, artifact.bodyMessage, width - 200, 3);
      tY += 8;
      for (const line of bodyLines) {
        ctx.fillText(line, width / 2, tY);
        tY += 24;
      }

      ctx.fillStyle = palette.accent;
      ctx.font = `italic 15.5px ${displayFontFamily}`;
      ctx.fillText(artifact.characterQuote.slice(0, 96), width / 2, boxY + boxH + 28);
    }

    // Banner Footer
    ctx.fillStyle = palette.ink;
    ctx.globalAlpha = 0.88;
    ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const groupTag = artifact.groupId ? `${artifact.groupId.toUpperCase()} · ` : '';
    ctx.fillText(
      `${groupTag}VISITA MUY MUY LEJANO · SHREK: UN REINO SIN ETIQUETAS`,
      width / 2,
      height - 40,
    );
    ctx.globalAlpha = 1;
    return;
  }

  // PORTRAIT POSTER FALLBACK (640 x 840)
  ctx.fillStyle = palette.badgeBg;
  ctx.beginPath();
  ctx.roundRect(64, 48, width - 128, 34, 17);
  ctx.fill();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 12.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, width / 2, 69);

  ctx.fillStyle = palette.accent;
  ctx.font = `bold 33px ${displayFontFamily}`;
  const headlineLines = wrapLines(ctx, artifact.headline.toUpperCase(), width - 96, 3);
  let y = 124;
  for (const line of headlineLines) {
    ctx.fillText(line, width / 2, y);
    y += 40;
  }

  const emblemY =
    layoutStyle === 'editorial_badge' ? Math.max(y + 24, 245) : Math.max(y + 38, 265);
  drawMotifEmblem(ctx, artifact.motif, width / 2, emblemY, palette.accent);

  const spreadRange = charPlacement === 'spread' ? 470 : charPlacement === 'badge' ? 340 : 410;
  const spacing = chars.length === 1 ? 0 : Math.min(136, spreadRange / chars.length);
  const startX = width / 2 - ((chars.length - 1) * spacing) / 2;
  const medallionRadius = charPlacement === 'badge' ? 40 : 46;

  chars.forEach((cid, idx) => {
    drawCharacterMedallion(
      ctx,
      cid,
      startX + idx * spacing,
      emblemY + 95,
      medallionRadius,
      palette.accent,
      charImages[cid] ?? null,
    );
  });

  const boxY = emblemY + 184;
  ctx.fillStyle =
    layoutStyle === 'editorial_badge' ? 'rgba(12, 10, 8, 0.62)' : 'rgba(12, 10, 8, 0.44)';
  ctx.beginPath();
  ctx.roundRect(52, boxY, width - 104, 178, 16);
  ctx.fill();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  ctx.font = `bold 21px ${displayFontFamily}`;
  const sloganLines = wrapLines(ctx, artifact.slogan, width - 144, 2);
  let textY = boxY + 42;
  for (const line of sloganLines) {
    ctx.fillText(line, width / 2, textY);
    textY += 28;
  }

  ctx.font = `16px ${bodyFontFamily}`;
  const bodyLines = wrapLines(ctx, artifact.bodyMessage, width - 144, 4);
  textY += 12;
  for (const line of bodyLines) {
    ctx.fillText(line, width / 2, textY);
    textY += 24;
  }

  ctx.fillStyle = palette.accent;
  ctx.font = `italic 16.5px ${displayFontFamily}`;
  const quoteLines = wrapLines(ctx, artifact.characterQuote, width - 116, 2);
  let qY = 725;
  for (const line of quoteLines) {
    ctx.fillText(line, width / 2, qY);
    qY += 23;
  }

  ctx.fillStyle = palette.ink;
  ctx.globalAlpha = 0.85;
  ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
  const groupTag = artifact.groupId ? `${artifact.groupId.toUpperCase()} · ` : '';
  ctx.fillText(
    `${groupTag}SHREK: UN REINO SIN ETIQUETAS · MUY MUY LEJANO`,
    width / 2,
    796,
  );
  ctx.globalAlpha = 1;
}

export function renderPosterToPngDataUrl(artifact: TransmediaPosterArtifact): string {
  if (typeof document === 'undefined') return '';
  const isLandscapeBanner = artifact.aspectMode !== 'cartel';
  const canvas = document.createElement('canvas');
  canvas.width = isLandscapeBanner ? 1200 : 640;
  canvas.height = isLandscapeBanner ? 630 : 840;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  paintBannerOrPosterCanvas(ctx, artifact, null, {});
  return canvas.toDataURL('image/png');
}

export async function renderBannerToPngDataUrl(
  artifact: TransmediaPosterArtifact,
): Promise<string> {
  if (typeof document === 'undefined') return '';
  const isLandscapeBanner = artifact.aspectMode !== 'cartel';
  const canvas = document.createElement('canvas');
  canvas.width = isLandscapeBanner ? 1200 : 640;
  canvas.height = isLandscapeBanner ? 630 : 840;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const chars = artifact.characters.slice(0, 4);
  const bgPromise = artifact.backgroundImageUrl
    ? loadCorsImage(artifact.backgroundImageUrl)
    : Promise.resolve(null);

  const charPromises = chars.map(async (cid) => {
    const meta = ALL_CHARACTER_METADATA[cid];
    const url = meta
      ? PROVIDED_SHREK_IMAGES[meta.portraitKey as keyof typeof PROVIDED_SHREK_IMAGES] || ''
      : '';
    const img = url ? await loadCorsImage(url) : null;
    return [cid, img] as const;
  });

  const [bgImg, charEntries] = await Promise.all([bgPromise, Promise.all(charPromises)]);
  const charImages: Record<string, HTMLImageElement | null> = Object.fromEntries(charEntries);

  paintBannerOrPosterCanvas(ctx, artifact, bgImg, charImages);
  try {
    return canvas.toDataURL('image/png');
  } catch {
    // Fallback if a tainted image slipped through
    paintBannerOrPosterCanvas(ctx, artifact, null, {});
    return canvas.toDataURL('image/png');
  }
}
