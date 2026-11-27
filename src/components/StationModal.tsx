import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  Loader2,
  Save,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { GENERATED_TEXTURES } from '../three/proceduralTextures';
import {
  CharacterId,
  StoryStation,
  TransmediaPosterArtifact,
  TransmediaRadioArtifact,
} from '../types/story';
import {
  PADLET_EMBED_URL,
  PADLET_SHARE_URL,
  parseVideoUrl,
} from '../utils/storyLogic';
import { Station4TransmediaSlideDeck } from './Station4TransmediaSlideDeck';

interface StationModalProps {
  station: StoryStation | null;
  studentReflection: string;
  onChangeStudentReflection: (text: string) => void;
  onSaveStudentReflection: () => void;
  reflectionSavedAt: number | null;
  radioArtifact: TransmediaRadioArtifact | null;
  posterArtifact: TransmediaPosterArtifact | null;
  onUpdateRadioArtifact: (artifact: TransmediaRadioArtifact | null) => void;
  onUpdatePosterArtifact: (artifact: TransmediaPosterArtifact | null) => void;
  onSpeakCharacter?: (
    characterId: CharacterId,
    speakerName: string,
    dialogue: string,
    actingInstruction?: string,
  ) => void;
  onGenerateDynamicDialogue?: (station: StoryStation, characterId: CharacterId) => void;
  dynamicLoading?: boolean;
  onClose: () => void;
}

function renderFormattedInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedParagraphs(
  text: string | undefined,
  paragraphClassName: string,
): React.ReactNode {
  if (!text) return null;
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return paragraphs.map((para, idx) => (
    <p key={idx} className={paragraphClassName}>
      {renderFormattedInline(para)}
    </p>
  ));
}

export const StationModal: React.FC<StationModalProps> = ({
  station,
  studentReflection,
  onChangeStudentReflection,
  onSaveStudentReflection,
  reflectionSavedAt,
  radioArtifact,
  posterArtifact,
  onUpdateRadioArtifact,
  onUpdatePosterArtifact,
  onSpeakCharacter,
  onGenerateDynamicDialogue,
  dynamicLoading = false,
  onClose,
}) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgLoaded(false);
    setImgError(false);
  }, [station?.id, station?.imageUrl]);

  useEffect(() => {
    if (!station) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [station, onClose]);

  if (!station) return null;

  const videoInfo = parseVideoUrl(station.videoUrl);
  const hasVideo = videoInfo.kind !== 'none';
  const isWideWorkshop =
    station.stationKind === 'transmedia' || station.stationKind === 'reflexion';

  return (
    <aside
      role="region"
      aria-labelledby="station-modal-title"
      data-testid="station-modal"
      className={`parchment-panel relative z-20 w-full ${
        isWideWorkshop
          ? 'sm:w-[440px] md:w-[520px] lg:w-[600px]'
          : 'sm:w-[400px] md:w-[460px] lg:w-[520px]'
      } max-h-[55vh] sm:max-h-full sm:h-full shrink-0 overflow-y-auto border-t sm:border-t-0 sm:border-l border-[#8e6a3a]/50 shadow-2xl`}
    >
      <div className="p-4 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#7b582e] dark:text-amber-300/85">
              {station.realmName}
            </p>
            <h2
              id="station-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#2d1d0e] dark:text-amber-100 mt-0.5"
            >
              {station.modalTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded-lg text-[#5d4024] dark:text-amber-200/80 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Official Image Frame */}
        <div className="relative w-full aspect-[16/10] rounded-lg overflow-hidden border border-[#8e6a3a]/40 bg-[#efe2c4] dark:bg-gradient-to-b dark:from-[#5c4833] dark:to-[#2b2016]">
          {(!imgLoaded || imgError) && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center"
              style={{
                backgroundImage: `linear-gradient(135deg, rgba(28, 52, 34, 0.85), rgba(68, 44, 22, 0.88)), url(${GENERATED_TEXTURES.coverCrest})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              <Sparkles className="w-7 h-7 text-amber-300" aria-hidden="true" />
              <span className="font-display text-sm font-bold text-amber-100 tracking-wide">
                {station.realmName}
              </span>
              <span className="font-story italic text-xs text-amber-200/85">
                {imgError
                  ? 'No se pudo cargar esa imagen pública'
                  : station.intervention.characterName}
              </span>
            </div>
          )}

          {station.imageUrl && !imgError && (
            <img
              src={station.imageUrl}
              alt={station.modalTitle}
              referrerPolicy="no-referrer"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className={`relative z-10 w-full h-full object-contain transition-opacity duration-300 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>

        {/* ESTACIÓN 1: INTRODUCCIÓN */}
        {station.stationKind === 'introduccion' && (
          <div className="space-y-3 p-4 rounded-xl bg-white/55 dark:bg-black/25 border border-[#8e6a3a]/30">
            {renderFormattedParagraphs(
              station.modalSummary,
              'font-story text-sm sm:text-[15px] leading-relaxed text-[#2d1d0e] dark:text-amber-50/95',
            )}
            {renderFormattedParagraphs(
              station.learningObjective,
              'font-story text-sm sm:text-[15px] leading-relaxed text-[#2d1d0e] dark:text-amber-50/90',
            )}
          </div>
        )}

        {/* ESTACIÓN 2: HISTORIA */}
        {station.stationKind === 'historia' && (
          <div className="space-y-3 p-4 rounded-xl bg-white/55 dark:bg-black/25 border border-[#8e6a3a]/30">
            {renderFormattedParagraphs(
              station.modalSummary,
              'font-story text-sm sm:text-[15px] leading-relaxed text-[#2d1d0e] dark:text-amber-50/95',
            )}
            {renderFormattedParagraphs(
              station.storyNarration,
              'font-story text-sm sm:text-[15px] leading-relaxed text-[#2d1d0e] dark:text-amber-50/90',
            )}
          </div>
        )}

        {/* ESTACIÓN 3: APRENDIZAJES */}
        {station.stationKind === 'aprendizajes' && (
          <div className="space-y-3 p-4 rounded-xl bg-white/55 dark:bg-black/25 border border-[#8e6a3a]/30">
            {renderFormattedParagraphs(
              station.modalSummary,
              'font-story text-sm sm:text-[15px] leading-relaxed text-[#2d1d0e] dark:text-amber-50/95',
            )}
            {renderFormattedParagraphs(
              station.guidingQuestion,
              'font-story text-sm sm:text-[15px] leading-relaxed text-[#2d1d0e] dark:text-amber-50/90',
            )}
          </div>
        )}

        {/* ESTACIÓN 4: ACTIVIDAD TRANSMEDIA */}
        {station.stationKind === 'transmedia' && (
          <div className="space-y-4">
            <div className="space-y-2.5 p-4 rounded-xl bg-white/55 dark:bg-black/25 border border-[#8e6a3a]/30">
              {renderFormattedParagraphs(
                station.modalSummary,
                'font-story text-sm sm:text-[15px] leading-relaxed text-[#2d1d0e] dark:text-amber-50/95',
              )}
            </div>

            <Station4TransmediaSlideDeck
              station={station}
              radioArtifact={radioArtifact}
              posterArtifact={posterArtifact}
              onUpdateRadioArtifact={onUpdateRadioArtifact}
              onUpdatePosterArtifact={onUpdatePosterArtifact}
            />
          </div>
        )}

        {/* ESTACIÓN 5: REFLEXIÓN FINAL + PADLET COLABORATIVO EN TIEMPO REAL */}
        {station.stationKind === 'reflexion' && (
          <div className="space-y-4">
            <div className="space-y-3 p-4 rounded-xl bg-white/55 dark:bg-black/25 border border-[#8e6a3a]/30">
              {renderFormattedParagraphs(
                station.modalSummary,
                'font-story text-sm sm:text-[15px] leading-relaxed text-[#2d1d0e] dark:text-amber-50/95',
              )}
              {renderFormattedParagraphs(
                station.finalMessage,
                'font-story text-sm sm:text-[15px] leading-relaxed text-[#2d1d0e] dark:text-amber-50/90',
              )}
            </div>

            <div className="p-4 rounded-xl bg-amber-600/12 border-2 border-amber-700/35 space-y-2.5">
              <p className="text-xs font-display font-bold uppercase tracking-wide text-[#744813] dark:text-amber-300">
                Pregunta central de reflexión:
              </p>
              <p className="font-story text-sm sm:text-[15px] font-semibold leading-relaxed text-[#3a240d] dark:text-amber-100">
                {station.criticalQuestion}
              </p>

              <label className="block space-y-1.5 pt-1">
                <span className="text-[11px] font-semibold text-[#5a3b18] dark:text-amber-200/85">
                  Escribe tu reflexión personal (se guarda en este navegador):
                </span>
                <textarea
                  data-testid="student-reflection-textarea"
                  rows={4}
                  value={studentReflection}
                  onChange={(e) => onChangeStudentReflection(e.target.value)}
                  placeholder="Comparte qué prejuicio aprendiste a cuestionar y qué acciones puedes practicar en tu entorno..."
                  className="w-full px-3 py-2 rounded-lg border border-[#8e6a3a]/45 bg-white/95 dark:bg-black/40 text-xs sm:text-sm"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid="btn-save-reflection"
                  onClick={onSaveStudentReflection}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Guardar reflexión</span>
                </button>

                {reflectionSavedAt && (
                  <span
                    data-testid="reflection-saved-badge"
                    className="text-xs font-semibold text-emerald-800 dark:text-emerald-300"
                  >
                    Reflexión guardada
                  </span>
                )}
              </div>
            </div>

            {/* Muro Padlet Colaborativo */}
            <section
              aria-label="EL REINO QUE CONSTRUIMOS ENTRE TODOS"
              data-testid="station5-padlet-section"
              className="p-4 rounded-xl bg-white/60 dark:bg-black/30 border-2 border-[#2e5d3a]/40 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#21472b] dark:text-emerald-300 tracking-wide">
                    EL REINO QUE CONSTRUIMOS ENTRE TODOS
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#3a2815] dark:text-amber-100/90">
                    Explora en tiempo real las cuñas radiales y piezas publicitarias compartidas por todo el curso en nuestro tablero oficial de Padlet.
                  </p>
                </div>

                <a
                  href={PADLET_SHARE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="btn-open-padlet-station5"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-[#241404] bg-gradient-to-b from-[#ffe28a] to-[#d99d26] hover:brightness-105 border border-[#a87518] shadow cursor-pointer shrink-0"
                >
                  <span>ABRIR PADLET</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              <div className="w-full h-[460px] sm:h-[608px] rounded-xl overflow-hidden border border-[#8e6a3a]/45 bg-white">
                <iframe
                  src={PADLET_EMBED_URL}
                  title="Padlet colaborativo: El reino que construimos entre todos"
                  allow="camera;microphone;geolocation;display-capture;clipboard-write"
                  loading="lazy"
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'block',
                    padding: 0,
                    margin: 0,
                    border: 'none',
                  }}
                />
              </div>

              <p className="text-[11px] text-[#6d4f2a] dark:text-amber-200/80">
                Si tu navegador o red educativa bloquea la vista incrustada de Padlet por políticas de seguridad, utiliza el botón{' '}
                <a
                  href={PADLET_SHARE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline hover:text-[#2e5d3a]"
                >
                  ABRIR PADLET
                </a>{' '}
                para ver y publicar directamente en una pestaña nueva.
              </p>
            </section>
          </div>
        )}

        {/* Voice / Dynamic Gemini AI Character Interaction Strip */}
        <div className="p-3 rounded-xl border border-[#8e6a3a]/30 bg-black/5 dark:bg-white/5 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs">
            <span className="font-bold text-[#6f4419] dark:text-amber-300">
              {station.intervention.characterName}:
            </span>{' '}
            <span className="font-story italic">“{station.intervention.dialogue}”</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSpeakCharacter && (
              <button
                type="button"
                onClick={() =>
                  onSpeakCharacter(
                    station.intervention.characterId,
                    station.intervention.characterName,
                    station.intervention.dialogue,
                    station.intervention.actingInstruction,
                  )
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white/80 dark:bg-white/10 hover:bg-white cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#2e5d3a]" aria-hidden="true" />
                <span>Escuchar personaje</span>
              </button>
            )}

            {onGenerateDynamicDialogue && (
              <button
                type="button"
                disabled={dynamicLoading}
                onClick={() =>
                  onGenerateDynamicDialogue(station, station.intervention.characterId)
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#261607] bg-[#f4d482] hover:bg-[#fae099] border border-[#c9922c] cursor-pointer disabled:opacity-60"
              >
                {dynamicLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Nueva frase IA</span>
              </button>
            )}
          </div>
        </div>

        {/* Optional Video */}
        {hasVideo && (
          <div className="rounded-lg overflow-hidden border border-[#8e6a3a]/35 bg-black">
            {videoInfo.kind === 'youtube' || videoInfo.kind === 'vimeo' ? (
              <div className="aspect-video w-full">
                <iframe
                  src={videoInfo.src}
                  title={`Video de ${station.modalTitle}`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : videoInfo.kind === 'direct' ? (
              <video
                src={videoInfo.src}
                controls
                className="w-full aspect-video bg-black"
              />
            ) : (
              <a
                href={videoInfo.src}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-amber-200 hover:bg-white/5"
              >
                <span>Abrir video en nueva pestaña</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        {/* Footer Close */}
        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wide text-[#fff8e8] bg-[#2e5d3a] hover:bg-[#387147] border border-[#7ea966]/60 shadow-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Cerrar y continuar
          </button>
        </div>
      </div>
    </aside>
  );
};
