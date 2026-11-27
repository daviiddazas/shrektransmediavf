import { CHARACTER_REGISTRY } from '../data/characterRegistry';
import { CharacterId, StereotypeType, TransmediaPosterArtifact } from '../types/story';

const STEREOTYPE_BADGE_LABELS: Record<StereotypeType, string> = {
  belleza: 'CONTRA LOS ESTEREOTIPOS DE BELLEZA',
  raza: 'CONTRA LA RACIALIZACIÓN Y ALTERIDAD',
  clase_social: 'CONTRA LOS ESTEREOTIPOS DE CLASE SOCIAL',
  genero: 'CONTRA LOS ESTEREOTIPOS DE GÉNERO',
};

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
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
  const entry = CHARACTER_REGISTRY[cid] ?? CHARACTER_REGISTRY.shrek;
  ctx.save();

  // Outer drop shadow for medallion depth
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = entry.badgeColor;
  ctx.fill();
  ctx.restore();

  if (photo && photo.complete && photo.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
    ctx.clip();
    drawCoverImage(ctx, photo, cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();
  } else {
    // Neutral heraldic monogram fallback for THIS exact character (never another character's image)
    const crestGrad = ctx.createRadialGradient(
      cx - radius * 0.25,
      cy - radius * 0.25,
      radius * 0.1,
      cx,
      cy,
      radius,
    );
    crestGrad.addColorStop(0, entry.badgeColor);
    crestGrad.addColorStop(1, '#1a120b');
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 2, 0, Math.PI * 2);
    ctx.fillStyle = crestGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - 10, 0, Math.PI * 2);
    ctx.strokeStyle = `${accent}66`;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#fff8e8';
    ctx.font = `bold ${Math.round(radius * 0.56)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(entry.initials, cx, cy);
    ctx.textBaseline = 'alphabetic';
  }

  // Double metallic/accent ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.35)';
  ctx.stroke();

  // Character name nameplate underneath
  const label = entry.displayName.slice(0, 18);
  ctx.font = 'bold 11.5px "Plus Jakarta Sans", sans-serif';
  const measuredW = ctx.measureText(label).width + 22;
  const badgeW = Math.max(radius * 1.9, Math.min(measuredW, 176));
  const badgeY = cy + radius * 0.78;

  ctx.fillStyle = 'rgba(14, 10, 6, 0.92)';
  ctx.beginPath();
  ctx.roundRect(cx - badgeW / 2, badgeY, badgeW, 23, 9);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#faf0d7';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, badgeY + 15.5);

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
  ctx.lineWidth = 2.6;

  if (motif === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-40, 16);
    ctx.lineTo(-46, -16);
    ctx.lineTo(-18, 2);
    ctx.lineTo(0, -24);
    ctx.lineTo(18, 2);
    ctx.lineTo(46, -16);
    ctx.lineTo(40, 16);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
  } else if (motif === 'swamp') {
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 13, 32, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -10, 14, 0, Math.PI * 2);
    ctx.stroke();
  } else if (motif === 'lantern') {
    ctx.strokeRect(-20, -24, 40, 48);
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'scroll') {
    ctx.strokeRect(-30, -24, 60, 48);
    ctx.beginPath();
    ctx.arc(-30, -24, 7, 0, Math.PI * 2);
    ctx.arc(30, 24, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 44, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 34, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.24;
    ctx.fill();
  }
  ctx.restore();
}

function drawSecondaryChips(
  ctx: CanvasRenderingContext2D,
  chips: string[],
  centerX: number,
  y: number,
  maxTotalWidth: number,
  accent: string,
  ink: string,
  align: 'center' | 'left',
): void {
  const clean = chips.map((c) => c.trim()).filter(Boolean).slice(0, 2);
  if (clean.length === 0) return;

  ctx.save();
  ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
  const gap = 12;
  const maxChipW = clean.length === 1 ? maxTotalWidth : Math.floor((maxTotalWidth - gap) / 2);

  const prepared = clean.map((raw) => {
    let txt = raw;
    while (txt.length > 8 && ctx.measureText(txt).width + 24 > maxChipW) {
      txt = `${txt.slice(0, -4).trim()}…`;
    }
    const w = Math.min(maxChipW, ctx.measureText(txt).width + 26);
    return { txt, w };
  });

  const totalW = prepared.reduce((acc, item) => acc + item.w, 0) + (prepared.length - 1) * gap;
  let curX = align === 'center' ? centerX - totalW / 2 : centerX;

  for (const item of prepared) {
    ctx.fillStyle = 'rgba(20, 15, 10, 0.72)';
    ctx.beginPath();
    ctx.roundRect(curX, y, item.w, 26, 8);
    ctx.fill();
    ctx.strokeStyle = `${accent}aa`;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.fillText(item.txt, curX + item.w / 2, y + 17);
    curX += item.w + gap;
  }

  ctx.restore();
}

function loadCorsImage(url: string): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined' || !url.trim()) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    // Root-relative assets in same origin don't require crossOrigin, remote GitHub URLs do
    if (/^https?:\/\//i.test(url)) {
      img.crossOrigin = 'anonymous';
    }
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, 4500);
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

  // 1. Background gradient + optional Shrek scenery + high-contrast editorial scrim
  const grad = ctx.createLinearGradient(0, 0, isLandscapeBanner ? width : 0, height);
  grad.addColorStop(0, palette.bgTop);
  grad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (bgImage && bgImage.complete && bgImage.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.44;
    drawCoverImage(ctx, bgImage, 0, 0, width, height);
    ctx.restore();

    const scrim = ctx.createLinearGradient(0, 0, isLandscapeBanner ? width : 0, height);
    scrim.addColorStop(0, `${palette.bgTop}d6`);
    scrim.addColorStop(0.52, `${palette.bgBottom}bf`);
    scrim.addColorStop(1, `${palette.bgBottom}eb`);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle vignette for studio agency depth
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.25,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.72,
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Graphic style atmospheric textures
  ctx.save();
  ctx.fillStyle = palette.accent;
  if (graphicStyle === 'grabado_satirico') {
    ctx.globalAlpha = 0.07;
    for (let yLine = 30; yLine < height - 30; yLine += 12) {
      ctx.fillRect(28, yLine, width - 56, 1);
    }
  } else if (graphicStyle === 'editorial_critico') {
    ctx.globalAlpha = 0.16;
    ctx.fillRect(28, 76, width - 56, 3);
    ctx.fillRect(28, height - 66, width - 56, 3);
  } else if (graphicStyle === 'campana_juvenil') {
    ctx.globalAlpha = 0.11;
    ctx.beginPath();
    ctx.arc(width - 90, 120, 125, 0, Math.PI * 2);
    ctx.arc(90, height - 110, 140, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.globalAlpha = 0.065;
    const cxRay = isLandscapeBanner ? width * 0.72 : width / 2;
    const cyRay = isLandscapeBanner ? height * 0.45 : 290;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cxRay, cyRay);
      ctx.lineTo(cxRay + Math.cos(a) * 680, cyRay + Math.sin(a) * 680);
      ctx.lineTo(cxRay + Math.cos(a + 0.11) * 680, cyRay + Math.sin(a + 0.11) * 680);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // 2. Ornate double border
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = graphicStyle === 'editorial_critico' ? 4.5 : 3.5;
  ctx.strokeRect(16, 16, width - 32, height - 32);
  ctx.lineWidth = 1.25;
  ctx.strokeRect(25, 25, width - 50, height - 50);

  const chars = artifact.characters.slice(0, 4);
  const badgeText = STEREOTYPE_BADGE_LABELS[artifact.stereotype];
  const secondaryList = artifact.secondaryMessages ?? [];
  const reflectionText = (artifact.reflectionMessage ?? '').trim();
  const campaignLabel = (artifact.campaignName || 'Reino sin Etiquetas').trim();

  if (isLandscapeBanner) {
    // 1200 x 630 LOGICAL ADVERTISING BANNER (rendered at 1800 x 945 crisp resolution)
    if (layoutStyle === 'split_columns') {
      // Top-left stereotype pill
      ctx.fillStyle = palette.badgeBg;
      ctx.beginPath();
      ctx.roundRect(48, 40, 405, 28, 14);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#fff8e8';
      ctx.font = 'bold 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeText, 48 + 202.5, 58.5);

      ctx.textAlign = 'left';
      ctx.fillStyle = palette.ink;
      ctx.globalAlpha = 0.85;
      ctx.font = 'bold 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(campaignLabel.toUpperCase().slice(0, 32), 466, 58.5);
      ctx.globalAlpha = 1;

      // Headline with crisp drop shadow
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = palette.accent;
      ctx.font = `bold 36px ${displayFontFamily}`;
      const headlineLines = wrapLines(ctx, artifact.headline.toUpperCase(), 616, 2);
      let y = 110;
      for (const line of headlineLines) {
        ctx.fillText(line, 48, y);
        y += 42;
      }
      ctx.restore();

      // Slogan
      ctx.fillStyle = palette.ink;
      ctx.font = `bold 21px ${displayFontFamily}`;
      const sloganLines = wrapLines(ctx, artifact.slogan, 616, 2);
      y += 4;
      for (const line of sloganLines) {
        ctx.fillText(line, 48, y);
        y += 27;
      }

      // Main copy container
      const boxY = Math.max(y + 8, 250);
      const boxH = 148;
      ctx.fillStyle = 'rgba(10, 8, 6, 0.64)';
      ctx.beginPath();
      ctx.roundRect(48, boxY, 618, boxH, 14);
      ctx.fill();
      ctx.strokeStyle = `${palette.accent}cc`;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = palette.ink;
      ctx.font = `16.5px ${bodyFontFamily}`;
      const bodyLines = wrapLines(ctx, artifact.bodyMessage, 580, 4);
      let bY = boxY + 31;
      for (const line of bodyLines) {
        ctx.fillText(line, 66, bY);
        bY += 24;
      }

      // Secondary campaign tags
      if (secondaryList.length > 0) {
        drawSecondaryChips(ctx, secondaryList, 48, boxY + boxH + 14, 618, palette.accent, palette.ink, 'left');
      }

      // Character quote
      ctx.fillStyle = palette.accent;
      ctx.font = `italic 15px ${displayFontFamily}`;
      const qY = secondaryList.length > 0 ? boxY + boxH + 62 : boxY + boxH + 28;
      const qLines = wrapLines(ctx, artifact.characterQuote, 618, 2);
      qLines.forEach((line, idx) => {
        ctx.fillText(line, 48, qY + idx * 20);
      });

      // Right Showcase Panel (no text overlap)
      ctx.fillStyle = 'rgba(10, 8, 6, 0.46)';
      ctx.beginPath();
      ctx.roundRect(692, 40, 460, 502, 18);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      drawMotifEmblem(ctx, artifact.motif, 922, 98, palette.accent, 0.72);
      const cols = chars.length === 1 ? 1 : 2;
      const spacingX = cols === 1 ? 0 : 186;
      const startX = 922 - ((cols - 1) * spacingX) / 2;
      chars.forEach((cid, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cy = chars.length <= 2 ? 320 : 244 + row * 172;
        const radius = chars.length === 1 ? 80 : chars.length === 2 ? 64 : 50;
        drawCharacterMedallion(
          ctx,
          cid,
          startX + col * spacingX,
          cy,
          radius,
          palette.accent,
          charImages[cid] ?? null,
        );
      });
    } else {
      // HERO_TOP or EDITORIAL_BADGE LANDSCAPE BANNER (1200 x 630)
      drawMotifEmblem(ctx, artifact.motif, 96, 98, palette.accent, 0.66);
      drawMotifEmblem(ctx, artifact.motif, width - 96, 98, palette.accent, 0.66);

      // Centered Stereotype + Campaign Header Pill
      const topLabel = `${badgeText} · ${campaignLabel.toUpperCase().slice(0, 28)}`;
      ctx.font = 'bold 11.5px "Plus Jakarta Sans", sans-serif';
      const pillW = Math.min(width - 280, Math.max(480, ctx.measureText(topLabel).width + 44));
      ctx.fillStyle = palette.badgeBg;
      ctx.beginPath();
      ctx.roundRect((width - pillW) / 2, 36, pillW, 28, 14);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#fff8e8';
      ctx.textAlign = 'center';
      ctx.fillText(topLabel, width / 2, 54.5);

      // Headline with crisp shadow
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = palette.accent;
      ctx.font = `bold 38px ${displayFontFamily}`;
      const headlineLines = wrapLines(ctx, artifact.headline.toUpperCase(), width - 250, 2);
      let y = 104;
      for (const line of headlineLines) {
        ctx.fillText(line, width / 2, y);
        y += 42;
      }
      ctx.restore();

      // Character Showcase Row (strictly separated from headline and copy box)
      const radius = charPlacement === 'badge' ? 45 : 52;
      const charRowY = Math.max(y + 38, 212);
      const spreadRange = charPlacement === 'spread' ? 760 : charPlacement === 'badge' ? 490 : 620;
      const spacing =
        chars.length === 1 ? 0 : Math.min(205, spreadRange / Math.max(1, chars.length - 1));
      const startX = width / 2 - ((chars.length - 1) * spacing) / 2;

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

      // Main Editorial Box
      const boxY = charRowY + radius + 36;
      const boxH = secondaryList.length > 0 ? 182 : 154;
      ctx.fillStyle =
        layoutStyle === 'editorial_badge' ? 'rgba(10, 8, 6, 0.78)' : 'rgba(10, 8, 6, 0.62)';
      ctx.beginPath();
      ctx.roundRect(72, boxY, width - 144, boxH, 16);
      ctx.fill();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = palette.ink;
      ctx.font = `bold 21.5px ${displayFontFamily}`;
      const sloganLines = wrapLines(ctx, artifact.slogan, width - 196, 2);
      let tY = boxY + 32;
      for (const line of sloganLines) {
        ctx.fillText(line, width / 2, tY);
        tY += 26;
      }

      ctx.font = `16.5px ${bodyFontFamily}`;
      const bodyLines = wrapLines(ctx, artifact.bodyMessage, width - 196, 3);
      tY += 6;
      for (const line of bodyLines) {
        ctx.fillText(line, width / 2, tY);
        tY += 23;
      }

      if (secondaryList.length > 0) {
        drawSecondaryChips(
          ctx,
          secondaryList,
          width / 2,
          boxY + boxH - 36,
          width - 210,
          palette.accent,
          palette.ink,
          'center',
        );
      }

      // Quote line underneath box
      ctx.fillStyle = palette.accent;
      ctx.font = `italic 15px ${displayFontFamily}`;
      ctx.fillText(artifact.characterQuote.slice(0, 102), width / 2, Math.min(boxY + boxH + 25, 554));
    }

    // Banner Footer with reflection call-to-action + Group tag
    ctx.fillStyle = 'rgba(10, 8, 6, 0.55)';
    ctx.fillRect(26, height - 58, width - 52, 32);

    ctx.fillStyle = palette.ink;
    ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const groupTag = artifact.groupId ? `${artifact.groupId.toUpperCase()} · ` : '';
    const footerCopy = reflectionText
      ? `${groupTag}${reflectionText.slice(0, 74)} · MUY MUY LEJANO`
      : `${groupTag}VISITA MUY MUY LEJANO · SHREK: UN REINO SIN ETIQUETAS`;
    ctx.fillText(footerCopy, width / 2, height - 38);
    return;
  }

  // PORTRAIT CARTEL FALLBACK (640 x 840 logical)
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
    layoutStyle === 'editorial_badge' ? 'rgba(12, 10, 8, 0.7)' : 'rgba(12, 10, 8, 0.5)';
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

function createScaledBannerCanvas(isLandscapeBanner: boolean): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
} {
  const scaleFactor = 1.5; // 1800 x 945 crisp advertising banner
  const canvas = document.createElement('canvas');
  canvas.width = (isLandscapeBanner ? 1200 : 640) * scaleFactor;
  canvas.height = (isLandscapeBanner ? 630 : 840) * scaleFactor;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(scaleFactor, scaleFactor);
  }
  return { canvas, ctx };
}

export function renderPosterToPngDataUrl(artifact: TransmediaPosterArtifact): string {
  if (typeof document === 'undefined') return '';
  const isLandscapeBanner = artifact.aspectMode !== 'cartel';
  const { canvas, ctx } = createScaledBannerCanvas(isLandscapeBanner);
  if (!ctx) return '';

  paintBannerOrPosterCanvas(ctx, artifact, null, {});
  return canvas.toDataURL('image/png');
}

export async function renderBannerToPngDataUrl(
  artifact: TransmediaPosterArtifact,
): Promise<string> {
  if (typeof document === 'undefined') return '';
  const isLandscapeBanner = artifact.aspectMode !== 'cartel';
  const { canvas, ctx } = createScaledBannerCanvas(isLandscapeBanner);
  if (!ctx) return '';

  const chars = artifact.characters.slice(0, 4);
  const bgPromise = artifact.backgroundImageUrl
    ? loadCorsImage(artifact.backgroundImageUrl)
    : Promise.resolve(null);

  const charPromises = chars.map(async (cid) => {
    const entry = CHARACTER_REGISTRY[cid];
    const url = entry?.imageUrl || '';
    const img = url ? await loadCorsImage(url) : null;
    return [cid, img] as const;
  });

  const [bgImg, charEntries] = await Promise.all([bgPromise, Promise.all(charPromises)]);
  const charImages: Record<string, HTMLImageElement | null> = Object.fromEntries(charEntries);

  paintBannerOrPosterCanvas(ctx, artifact, bgImg, charImages);
  try {
    return canvas.toDataURL('image/png');
  } catch {
    // Fallback if a tainted remote image slipped through: preserve character neutral crests without substituting photos
    const { canvas: safeCanvas, ctx: safeCtx } = createScaledBannerCanvas(isLandscapeBanner);
    if (!safeCtx) return '';
    paintBannerOrPosterCanvas(safeCtx, artifact, null, {});
    return safeCanvas.toDataURL('image/png');
  }
}
