import { jsPDF } from 'jspdf';
import {
  StereotypeType,
  TransmediaPosterArtifact,
  TransmediaRadioArtifact,
} from '../types/story';

const STEREOTYPE_LABELS: Record<StereotypeType, string> = {
  belleza: 'Estereotipos de belleza',
  raza: 'Racialización y alteridad',
  clase_social: 'Estereotipos de clase social',
  genero: 'Estereotipos de género',
};

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1200);
}

export function downloadTextFile(text: string, fileName: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  downloadBlob(blob, fileName);
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  if (parts.length < 2) {
    throw new Error('Los datos del archivo no tienen formato Data URL válido.');
  }
  const mimeMatch = parts[0].match(/data:([^;]+);base64/i);
  const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
}

export function buildRadioScriptText(artifact: TransmediaRadioArtifact): string {
  const linesText = artifact.lines
    .map((line, index) => {
      const pause = line.pauseNote ? `\n   [Pausa/Ritmo: ${line.pauseNote}]` : '';
      return `${index + 1}. ${line.speakerName} (${line.actingInstruction}):\n   "${line.text}"${pause}`;
    })
    .join('\n\n');

  const sfxBlock =
    artifact.sfxCues && artifact.sfxCues.length > 0
      ? `EFECTOS SONOROS SUGERIDOS:\n${artifact.sfxCues.map((c) => `- ${c}`).join('\n')}\n\n`
      : '';

  const wordCount =
    artifact.wordCount ??
    artifact.lines.reduce(
      (sum, l) => sum + (l.text.trim() ? l.text.trim().split(/\s+/).length : 0),
      0,
    );

  return [
    '============================================================',
    'SHREK: UN REINO SIN ETIQUETAS · GUION DE CUÑA RADIAL',
    '============================================================',
    `Grupo: ${artifact.groupId || 'Grupo1'}`,
    `Campaña: ${artifact.campaignName || 'Reino sin Etiquetas'}`,
    `Título: ${artifact.title}`,
    artifact.communicativeGoal ? `Objetivo comunicativo: ${artifact.communicativeGoal}` : '',
    `Estereotipo cuestionado: ${STEREOTYPE_LABELS[artifact.stereotype]}`,
    `Estilo narrativo: ${artifact.narrativeStyle || 'humor_critico'}`,
    `Duración estimada: ${artifact.durationHint} (${wordCount} palabras)`,
    '',
    artifact.studentIdeas ? `IDEA Y POSTURA DEL GRUPO:\n${artifact.studentIdeas}\n` : '',
    'GUION DE INTERVENCIONES:',
    linesText,
    '',
    sfxBlock +
      (artifact.musicSuggestion ? `MÚSICA DE FONDO SUGERIDA: ${artifact.musicSuggestion}\n` : ''),
    artifact.montageNotes ? `INDICACIONES PARA EL MONTAJE:\n${artifact.montageNotes}\n` : '',
    artifact.criticalMessage ? `MENSAJE CRÍTICO:\n${artifact.criticalMessage}\n` : '',
    `LEMA: ${artifact.slogan}`,
    artifact.reflectionCall ? `LLAMADO A LA REFLEXIÓN:\n${artifact.reflectionCall}` : '',
    '============================================================',
  ]
    .filter((line) => line !== undefined && line !== '')
    .join('\n');
}

export function generateRadioScriptPdfBlob(artifact: TransmediaRadioArtifact): Blob {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const maxWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const wordCount =
    artifact.wordCount ??
    artifact.lines.reduce(
      (sum, l) => sum + (l.text.trim() ? l.text.trim().split(/\s+/).length : 0),
      0,
    );

  // Header Banner
  doc.setFillColor(46, 93, 58);
  doc.roundedRect(margin, y - 6, maxWidth, 22, 3, 3, 'F');
  doc.setTextColor(255, 248, 232);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('SHREK: UN REINO SIN ETIQUETAS · CUÑA RADIAL', margin + 5, y + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Grupo: ${artifact.groupId || 'Grupo1'}  |  ${STEREOTYPE_LABELS[artifact.stereotype]}  |  ${artifact.durationHint} (${wordCount} pal.)`,
    margin + 5,
    y + 10,
  );
  y += 24;

  // Title & Campaign
  doc.setTextColor(45, 29, 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(artifact.title, maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 6.5 + 2;

  if (artifact.campaignName) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(122, 79, 27);
    doc.text(artifact.campaignName, margin, y);
    y += 5.5;
  }

  if (artifact.communicativeGoal?.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(55, 40, 22);
    const goalLines = doc.splitTextToSize(`Objetivo: ${artifact.communicativeGoal.trim()}`, maxWidth);
    doc.text(goalLines, margin, y);
    y += goalLines.length * 4.4 + 2;
  }

  if (artifact.studentIdeas?.trim()) {
    ensureSpace(18);
    doc.setFillColor(248, 240, 220);
    const ideaLines = doc.splitTextToSize(`Ideas del grupo: ${artifact.studentIdeas.trim()}`, maxWidth - 8);
    const boxH = ideaLines.length * 4.8 + 6;
    doc.roundedRect(margin, y, maxWidth, boxH, 2, 2, 'F');
    doc.setTextColor(65, 45, 24);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(ideaLines, margin + 4, y + 5);
    y += boxH + 5;
  }

  // Lines
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(46, 93, 58);
  doc.text('GUION DE INTERVENCIONES', margin, y);
  y += 6;

  for (const line of artifact.lines) {
    const bodyLines = doc.splitTextToSize(line.text, maxWidth - 6);
    const actingLines = doc.splitTextToSize(`(${line.actingInstruction})`, maxWidth - 6);
    const pauseLines = line.pauseNote
      ? doc.splitTextToSize(`Pausa/Ritmo: ${line.pauseNote}`, maxWidth - 6)
      : [];
    const blockHeight =
      7 + actingLines.length * 4.2 + bodyLines.length * 5 + pauseLines.length * 4 + 4;
    ensureSpace(blockHeight);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(45, 29, 14);
    doc.text(`${line.speakerName}:`, margin + 2, y);
    y += 4.5;

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.8);
    doc.setTextColor(122, 79, 27);
    doc.text(actingLines, margin + 2, y);
    y += actingLines.length * 4.2 + 1;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(28, 22, 16);
    doc.text(bodyLines, margin + 2, y);
    y += bodyLines.length * 5 + 1;

    if (pauseLines.length > 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(46, 93, 58);
      doc.text(pauseLines, margin + 2, y);
      y += pauseLines.length * 4 + 1;
    }
    y += 3;
  }

  if (artifact.sfxCues && artifact.sfxCues.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(90, 59, 24);
    doc.text('Música y efectos sonoros sugeridos:', margin, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    const cues = doc.splitTextToSize(
      `${artifact.sfxCues.join(' · ')}${artifact.musicSuggestion ? ` | Música: ${artifact.musicSuggestion}` : ''}`,
      maxWidth,
    );
    doc.text(cues, margin, y);
    y += cues.length * 4.5 + 4;
  }

  if (artifact.montageNotes?.trim()) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(46, 93, 58);
    doc.text('Indicaciones para el montaje:', margin, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(28, 22, 16);
    const mLines = doc.splitTextToSize(artifact.montageNotes.trim(), maxWidth);
    doc.text(mLines, margin, y);
    y += mLines.length * 4.5 + 4;
  }

  ensureSpace(24);
  doc.setFillColor(244, 212, 130);
  const sloganLines = doc.splitTextToSize(`LEMA: "${artifact.slogan}"`, maxWidth - 8);
  const msgLines = artifact.criticalMessage
    ? doc.splitTextToSize(artifact.criticalMessage, maxWidth - 8)
    : [];
  const footerBoxH = sloganLines.length * 5.2 + msgLines.length * 4.6 + 9;
  doc.roundedRect(margin, y, maxWidth, footerBoxH, 2.5, 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(45, 29, 14);
  doc.text(sloganLines, margin + 4, y + 6);
  if (msgLines.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.text(msgLines, margin + 4, y + 6 + sloganLines.length * 5.2 + 1);
  }

  return doc.output('blob');
}

export function generatePosterPdfBlob(
  pngDataUrl: string,
  artifact: TransmediaPosterArtifact,
): Blob {
  const isBanner = artifact.aspectMode !== 'cartel';
  const doc = new jsPDF({
    orientation: isBanner ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(45, 29, 14);
  doc.text(
    `${artifact.groupId || 'Grupo1'} · ${artifact.campaignName || 'Campaña Reino sin Etiquetas'}`,
    margin,
    14,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 70, 35);
  doc.text(
    `${STEREOTYPE_LABELS[artifact.stereotype]} · ${artifact.headline}`,
    margin,
    20,
  );

  if (isBanner) {
    // 1800x945 (1200x630 aspect) landscape banner
    const imgWidth = maxWidth;
    const imgHeight = Math.round(imgWidth * (630 / 1200));
    doc.addImage(pngDataUrl, 'PNG', margin, 26, imgWidth, imgHeight);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.2);
    doc.setTextColor(45, 29, 14);
    const extraReflection = artifact.reflectionMessage ? ` | Reflexión: ${artifact.reflectionMessage}` : '';
    const caption = doc.splitTextToSize(
      `Eslogan: "${artifact.slogan}" — ${artifact.bodyMessage}${extraReflection}`,
      maxWidth,
    );
    doc.text(caption, margin, 26 + imgHeight + 8);
  } else {
    const imgWidth = 172;
    const imgHeight = Math.round(imgWidth * (840 / 640));
    const imgX = (pageWidth - imgWidth) / 2;
    doc.addImage(pngDataUrl, 'PNG', imgX, 25, imgWidth, imgHeight);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(45, 29, 14);
    const caption = doc.splitTextToSize(
      `Lema: "${artifact.slogan}" — ${artifact.bodyMessage}`,
      maxWidth,
    );
    doc.text(caption, margin, 25 + imgHeight + 8);
  }

  return doc.output('blob');
}
