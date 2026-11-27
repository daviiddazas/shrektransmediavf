import { getCharacterImageUrl } from '../data/characterRegistry';
import { DEFAULT_BOOK_WORLDS, DEFAULT_STORY_CONFIG } from '../data/defaultStoryData';
import {
  BookWorld2D,
  CharacterId,
  StoryConfig,
  StoryStation,
  WorldPoint,
} from '../types/story';

export const STORAGE_KEY = 'shrek_cuatro_mundos_config_v2';
export const STUDENT_REFLECTION_STORAGE_KEY = 'shrek_student_reflection_v1';
export const PADLET_SHARE_URL =
  'https://padlet.com/chiquiidanii/cuna-radial-pieza-publicitaria-s025uc4xn8d6b0l3wxih';
export const PADLET_EMBED_URL = 'https://padlet.com/embed/s025uc4xn8d6b0l3wxih';

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function countRadioScriptWords(lines: Array<{ text: string }>): number {
  return lines.reduce((sum, line) => sum + countWords(line.text || ''), 0);
}

export const BOARD_BOUNDS = {
  minX: -21.5,
  maxX: 21.5,
  minZ: -13.0,
  maxZ: 13.0,
} as const;

export function clampToBoard(point: WorldPoint): WorldPoint {
  return {
    x: Math.max(BOARD_BOUNDS.minX, Math.min(BOARD_BOUNDS.maxX, point.x)),
    z: Math.max(BOARD_BOUNDS.minZ, Math.min(BOARD_BOUNDS.maxZ, point.z)),
  };
}

/**
 * Deterministic terrain elevation across the 3D storybook board.
 * Sculpted gently around the 5 stations of Mundo 3.
 */
export function getGroundHeightAt(x: number, z: number): number {
  // Swamp entrance near Station 1 (-16.5, 7.5)
  const swampDist = Math.hypot(x + 16.5, z - 7.5);
  const swampDip = swampDist < 5.2 ? -0.16 * (1 - swampDist / 5.2) : 0;

  // River channel curving vertically near x = -3.8..2.0
  const riverCenterX = -3.8 + Math.sin(z * 0.22) * 1.9;
  const distToRiver = Math.abs(x - riverCenterX);
  const riverDip =
    distToRiver < 1.75 ? -0.34 * Math.cos((distToRiver / 1.75) * (Math.PI / 2)) : 0;

  // Bosque Encantado hill near Station 2 (-7.5, -6.5)
  const forestDist = Math.hypot(x + 7.5, z + 6.5);
  const forestHill = forestDist < 4.2 ? 0.26 * (1 - forestDist / 4.2) : 0;

  // Duloc plaza terrace near Station 3 (0.5, 5.5)
  const dulocDist = Math.hypot(x - 0.5, z - 5.5);
  const dulocHill = dulocDist < 3.6 ? 0.22 * (1 - dulocDist / 3.6) : 0;

  // Far Far Away Transmedia hill near (9.5, -5.5)
  const workshopDist = Math.hypot(x - 9.5, z + 5.5);
  const workshopHill = workshopDist < 4.4 ? 0.28 * (1 - workshopDist / 4.4) : 0;

  // Final Reflection overlook near (16.5, 6.5)
  const overlookDist = Math.hypot(x - 16.5, z - 6.5);
  const overlookHill = overlookDist < 4.2 ? 0.24 * (1 - overlookDist / 4.2) : 0;

  const meadow = Math.sin(x * 0.16) * Math.cos(z * 0.19) * 0.09;

  return Math.max(
    -0.42,
    meadow + swampDip + riverDip + forestHill + dulocHill + workshopHill + overlookHill,
  );
}

export interface MovementStepResult {
  position: WorldPoint;
  heading: number;
  distanceMoved: number;
  arrived: boolean;
}

export function computeMovementStep(
  current: WorldPoint,
  target: WorldPoint,
  currentHeading: number,
  speed: number,
  dt: number,
  arrivalThreshold = 0.22,
): MovementStepResult {
  const clampedDt = Math.min(Math.max(dt, 0), 0.05);
  const dx = target.x - current.x;
  const dz = target.z - current.z;
  const dist = Math.hypot(dx, dz);

  if (dist <= arrivalThreshold || clampedDt === 0) {
    return {
      position: clampToBoard(target),
      heading: currentHeading,
      distanceMoved: 0,
      arrived: true,
    };
  }

  const maxStep = speed * clampedDt;
  const stepDist = Math.min(dist, maxStep);
  const nx = dx / dist;
  const nz = dz / dist;

  const nextPos = clampToBoard({
    x: current.x + nx * stepDist,
    z: current.z + nz * stepDist,
  });

  const targetHeading = Math.atan2(nx, nz);
  return {
    position: nextPos,
    heading: targetHeading,
    distanceMoved: stepDist,
    arrived: dist - stepDist <= arrivalThreshold,
  };
}

export function findNearestStation(
  position: WorldPoint,
  stations: StoryStation[],
  maxDistance = 2.4,
): StoryStation | null {
  let best: StoryStation | null = null;
  let bestDist = maxDistance;
  for (const station of stations) {
    const d = Math.hypot(
      position.x - station.worldPosition.x,
      position.z - station.worldPosition.z,
    );
    if (d <= bestDist) {
      bestDist = d;
      best = station;
    }
  }
  return best;
}

export function findNearestWorld2D(
  playerPos: { x: number; y: number },
  worlds: BookWorld2D[],
  maxDistancePct = 11.5,
): BookWorld2D | null {
  let best: BookWorld2D | null = null;
  let bestDist = maxDistancePct;
  for (const world of worlds) {
    const d = Math.hypot(
      playerPos.x - world.position.x,
      playerPos.y - world.position.y,
    );
    if (d <= bestDist) {
      bestDist = d;
      best = world;
    }
  }
  return best;
}

export function catmullRomPoint(
  p0: WorldPoint,
  p1: WorldPoint,
  p2: WorldPoint,
  p3: WorldPoint,
  t: number,
): WorldPoint {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    z:
      0.5 *
      (2 * p1.z +
        (-p0.z + p2.z) * t +
        (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
        (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3),
  };
}

export function sampleStationSpline(
  stations: StoryStation[],
  subdivisionsPerSegment = 14,
): WorldPoint[] {
  if (stations.length === 0) return [];
  if (stations.length === 1) return [{ ...stations[0].worldPosition }];

  const pts = stations.map((s) => s.worldPosition);
  const result: WorldPoint[] = [];

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let step = 0; step < subdivisionsPerSegment; step++) {
      result.push(catmullRomPoint(p0, p1, p2, p3, step / subdivisionsPerSegment));
    }
  }
  result.push({ ...pts[pts.length - 1] });
  return result;
}

export interface VideoRenderInfo {
  kind: 'none' | 'youtube' | 'vimeo' | 'direct' | 'external';
  src: string;
}

export function parseVideoUrl(rawUrl: string): VideoRenderInfo {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { kind: 'none', src: '' };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();

    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      let videoId = '';
      if (host.includes('youtu.be')) {
        videoId = parsed.pathname.replace('/', '').split('/')[0];
      } else if (parsed.pathname.includes('/shorts/')) {
        videoId = parsed.pathname.split('/shorts/')[1]?.split('/')[0] ?? '';
      } else if (parsed.pathname.includes('/embed/')) {
        videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] ?? '';
      } else {
        videoId = parsed.searchParams.get('v') ?? '';
      }
      if (videoId) {
        return {
          kind: 'youtube',
          src: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?rel=0`,
        };
      }
    }

    if (host.includes('vimeo.com')) {
      const parts = parsed.pathname.split('/').filter(Boolean);
      const vimeoId = parts[parts.length - 1];
      if (vimeoId && /^\d+$/.test(vimeoId)) {
        return {
          kind: 'vimeo',
          src: `https://player.vimeo.com/video/${vimeoId}`,
        };
      }
    }

    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return { kind: 'direct', src: trimmed };
    }

    return { kind: 'external', src: trimmed };
  } catch {
    return { kind: 'none', src: '' };
  }
}

export interface ConfigValidationResult {
  ok: boolean;
  config?: StoryConfig;
  error?: string;
}

const LEGACY_DEFAULT_WORLD_IMAGES = new Set<string>([
  'https://github.com/daviiddazas/Shreck2/blob/main/shreck.webp?raw=true',
  'https://github.com/daviiddazas/Shreck2/blob/main/Gato.jpg?raw=true',
  'https://github.com/daviiddazas/Shreck2/blob/main/1.jpg?raw=true',
  'https://github.com/daviiddazas/Shreck2/blob/main/bebes.jpg?raw=true',
  'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/shreck.webp',
  'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Gato.jpg',
  'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/1.jpg',
  'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/bebes.jpg',
]);

const LEGACY_DEFAULT_STATION_IMAGES = new Set<string>([
  'https://github.com/daviiddazas/Shreck2/blob/main/1.jpg?raw=true',
  'https://github.com/daviiddazas/Shreck2/blob/main/fiona.jpg?raw=true',
  'https://github.com/daviiddazas/Shreck2/blob/main/Gato.jpg?raw=true',
  'https://github.com/daviiddazas/Shreck2/blob/main/ada.jpg?raw=true',
  'https://github.com/daviiddazas/Shreck2/blob/main/bebes.jpg?raw=true',
  'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/1.jpg',
  'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/fiona.jpg',
  'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/Gato.jpg',
  'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/ada.jpg',
  'https://raw.githubusercontent.com/daviiddazas/Shreck2/main/bebes.jpg',
]);

export function upgradeGithubBlobImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.toLowerCase() === 'github.com' && parsed.pathname.includes('/blob/')) {
      const match = parsed.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
      if (match) {
        return `https://raw.githubusercontent.com/${match[1]}/${match[2]}/${match[3]}`;
      }
    }
  } catch {
    return trimmed;
  }
  return trimmed;
}

function sanitizeBookWorlds(incoming: unknown, upgradeDefaultImages: boolean): BookWorld2D[] {
  if (!Array.isArray(incoming)) {
    return structuredClone(DEFAULT_BOOK_WORLDS);
  }
  return DEFAULT_BOOK_WORLDS.map((def, idx) => {
    const inc = incoming[idx] as Partial<BookWorld2D> | undefined;
    if (!inc || typeof inc !== 'object') return structuredClone(def);
    const useNewOfficialImage =
      upgradeDefaultImages &&
      typeof inc.imageUrl === 'string' &&
      LEGACY_DEFAULT_WORLD_IMAGES.has(inc.imageUrl.trim());
    return {
      ...def,
      title: typeof inc.title === 'string' && inc.title.trim() ? inc.title.trim() : def.title,
      subtitle:
        typeof inc.subtitle === 'string' && inc.subtitle.trim()
          ? inc.subtitle.trim()
          : def.subtitle,
      shortDescription:
        typeof inc.shortDescription === 'string'
          ? inc.shortDescription
          : def.shortDescription,
      educationalInfo:
        typeof inc.educationalInfo === 'string' ? inc.educationalInfo : def.educationalInfo,
      highlights: Array.isArray(inc.highlights)
        ? inc.highlights.filter((h): h is string => typeof h === 'string')
        : def.highlights,
      imageUrl: useNewOfficialImage
        ? def.imageUrl
        : typeof inc.imageUrl === 'string' && inc.imageUrl.trim()
          ? upgradeGithubBlobImageUrl(inc.imageUrl)
          : def.imageUrl,
      interactionLabel: def.interactionLabel,
      isPortalTo3D: def.id === 3,
      characterDialogue:
        typeof inc.characterDialogue === 'string'
          ? inc.characterDialogue
          : def.characterDialogue,
    };
  });
}

export function validateStoryConfigJson(rawJson: string): ConfigValidationResult {
  try {
    const parsed = JSON.parse(rawJson) as Partial<StoryConfig>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'El archivo JSON no contiene un objeto válido.' };
    }
    if (!Array.isArray(parsed.stations) || parsed.stations.length === 0) {
      return { ok: false, error: 'La configuración debe incluir al menos una estación.' };
    }

    const parsedVersion = parsed.version ?? 1;
    const isLegacy10StationSchema = parsedVersion < 7 && parsed.stations.length === 10;
    const shouldSwapLegacy2And3 =
      parsedVersion < 8 &&
      parsed.stations.length >= 3 &&
      parsed.stations[1]?.stationKind === 'aprendizajes' &&
      parsed.stations[2]?.stationKind === 'historia';

    const sanitizedStations: StoryStation[] = DEFAULT_STORY_CONFIG.stations.map((def, idx) => {
      let incoming = isLegacy10StationSchema ? undefined : parsed.stations?.[idx];
      if (shouldSwapLegacy2And3 && idx === 1) {
        incoming = parsed.stations?.[2];
      } else if (shouldSwapLegacy2And3 && idx === 2) {
        incoming = parsed.stations?.[1];
      }
      if (!incoming || typeof incoming !== 'object') return structuredClone(def);
      const useNewDefaultImage =
        parsedVersion < 8 &&
        typeof incoming.imageUrl === 'string' &&
        LEGACY_DEFAULT_STATION_IMAGES.has(incoming.imageUrl.trim());
      const incomingTitleNorm = (incoming.canvasTitle ?? '').trim().toUpperCase();
      const normalizedCanvasTitle =
        shouldSwapLegacy2And3 && idx === 1 && incomingTitleNorm.includes('3.')
          ? def.canvasTitle
          : shouldSwapLegacy2And3 && idx === 2 && incomingTitleNorm.includes('2.')
            ? def.canvasTitle
            : typeof incoming.canvasTitle === 'string' && incoming.canvasTitle.trim()
              ? incoming.canvasTitle.trim()
              : def.canvasTitle;
      const incomingRealmNorm = (incoming.realmName ?? '').trim();
      const normalizedRealmName =
        shouldSwapLegacy2And3 && (incomingRealmNorm.includes('Estación 3') || incomingRealmNorm.includes('Estación 2'))
          ? def.realmName
          : incomingRealmNorm || def.realmName;

      const useDefPedagogicalCopy = parsedVersion < 9;

      return {
        ...def,
        canvasTitle: normalizedCanvasTitle,
        realmName: normalizedRealmName,
        narratorIntro:
          typeof incoming.narratorIntro === 'string'
            ? incoming.narratorIntro
            : def.narratorIntro,
        narratorActingInstruction:
          typeof incoming.narratorActingInstruction === 'string'
            ? incoming.narratorActingInstruction
            : def.narratorActingInstruction,
        modalTitle: useDefPedagogicalCopy
          ? def.modalTitle
          : typeof incoming.modalTitle === 'string' && incoming.modalTitle.trim()
            ? incoming.modalTitle.trim()
            : def.modalTitle,
        modalSummary: useDefPedagogicalCopy
          ? def.modalSummary
          : typeof incoming.modalSummary === 'string'
            ? incoming.modalSummary
            : def.modalSummary,
        imageUrl: useNewDefaultImage
          ? def.imageUrl
          : typeof incoming.imageUrl === 'string' && incoming.imageUrl.trim()
            ? upgradeGithubBlobImageUrl(incoming.imageUrl)
            : def.imageUrl,
        videoUrl: typeof incoming.videoUrl === 'string' ? incoming.videoUrl : def.videoUrl,
        learningObjective: useDefPedagogicalCopy
          ? def.learningObjective
          : typeof incoming.learningObjective === 'string'
            ? incoming.learningObjective
            : def.learningObjective,
        welcomeMessage: useDefPedagogicalCopy
          ? def.welcomeMessage
          : typeof incoming.welcomeMessage === 'string'
            ? incoming.welcomeMessage
            : def.welcomeMessage,
        keyConcepts: useDefPedagogicalCopy
          ? def.keyConcepts
          : Array.isArray(incoming.keyConcepts)
            ? incoming.keyConcepts.filter((k): k is string => typeof k === 'string')
            : def.keyConcepts,
        stereotypeAxes: useDefPedagogicalCopy
          ? def.stereotypeAxes
          : Array.isArray(incoming.stereotypeAxes)
            ? incoming.stereotypeAxes
            : def.stereotypeAxes,
        shrekExamples: useDefPedagogicalCopy
          ? def.shrekExamples
          : Array.isArray(incoming.shrekExamples)
            ? incoming.shrekExamples.filter((k): k is string => typeof k === 'string')
            : def.shrekExamples,
        guidingQuestion: useDefPedagogicalCopy
          ? def.guidingQuestion
          : typeof incoming.guidingQuestion === 'string'
            ? incoming.guidingQuestion
            : def.guidingQuestion,
        storyNarration: useDefPedagogicalCopy
          ? def.storyNarration
          : typeof incoming.storyNarration === 'string'
            ? incoming.storyNarration
            : def.storyNarration,
        characterParticipation: useDefPedagogicalCopy
          ? def.characterParticipation
          : typeof incoming.characterParticipation === 'string'
            ? incoming.characterParticipation
            : def.characterParticipation,
        stereotypeConflict: useDefPedagogicalCopy
          ? def.stereotypeConflict
          : typeof incoming.stereotypeConflict === 'string'
            ? incoming.stereotypeConflict
            : def.stereotypeConflict,
        reflectionQuestions: useDefPedagogicalCopy
          ? def.reflectionQuestions
          : Array.isArray(incoming.reflectionQuestions)
            ? incoming.reflectionQuestions.filter((k): k is string => typeof k === 'string')
            : def.reflectionQuestions,
        radioIntro: useDefPedagogicalCopy
          ? def.radioIntro
          : typeof incoming.radioIntro === 'string'
            ? incoming.radioIntro
            : def.radioIntro,
        posterIntro: useDefPedagogicalCopy
          ? def.posterIntro
          : typeof incoming.posterIntro === 'string'
            ? incoming.posterIntro
            : def.posterIntro,
        finalMessage: useDefPedagogicalCopy
          ? def.finalMessage
          : typeof incoming.finalMessage === 'string'
            ? incoming.finalMessage
            : def.finalMessage,
        threeStereotypesSummary: useDefPedagogicalCopy
          ? def.threeStereotypesSummary
          : Array.isArray(incoming.threeStereotypesSummary)
            ? incoming.threeStereotypesSummary.filter((k): k is string => typeof k === 'string')
            : def.threeStereotypesSummary,
        criticalQuestion: useDefPedagogicalCopy
          ? def.criticalQuestion
          : typeof incoming.criticalQuestion === 'string'
            ? incoming.criticalQuestion
            : def.criticalQuestion,
        intervention: (() => {
          const mergedIntervention = {
            ...def.intervention,
            ...(incoming.intervention && typeof incoming.intervention === 'object'
              ? {
                  characterId: incoming.intervention.characterId ?? def.intervention.characterId,
                  characterName:
                    typeof incoming.intervention.characterName === 'string' &&
                    incoming.intervention.characterName.trim()
                      ? incoming.intervention.characterName.trim()
                      : def.intervention.characterName,
                  dialogue:
                    typeof incoming.intervention.dialogue === 'string'
                      ? incoming.intervention.dialogue
                      : def.intervention.dialogue,
                  actingInstruction:
                    typeof incoming.intervention.actingInstruction === 'string'
                      ? incoming.intervention.actingInstruction
                      : def.intervention.actingInstruction,
                  portraitUrl:
                    typeof incoming.intervention.portraitUrl === 'string'
                      ? upgradeGithubBlobImageUrl(incoming.intervention.portraitUrl)
                      : def.intervention.portraitUrl,
                  customAudioUrl:
                    typeof incoming.intervention.customAudioUrl === 'string'
                      ? incoming.intervention.customAudioUrl
                      : def.intervention.customAudioUrl,
                }
              : {}),
          };
          if (
            parsedVersion < 11 &&
            (!mergedIntervention.portraitUrl ||
              mergedIntervention.portraitUrl.includes('/Shreck2/'))
          ) {
            mergedIntervention.portraitUrl = getCharacterImageUrl(mergedIntervention.characterId);
          }
          return mergedIntervention;
        })(),
        dialogueTurns: Array.isArray(incoming.dialogueTurns)
          ? incoming.dialogueTurns.map((turn) => {
              if (!turn || typeof turn !== 'object') return turn;
              const upgraded =
                typeof turn.portraitUrl === 'string'
                  ? upgradeGithubBlobImageUrl(turn.portraitUrl)
                  : '';
              const cid = turn.characterId ?? def.intervention.characterId;
              const portraitUrl =
                parsedVersion < 11 && (!upgraded || upgraded.includes('/Shreck2/'))
                  ? getCharacterImageUrl(cid)
                  : upgraded || getCharacterImageUrl(cid);
              return { ...turn, portraitUrl };
            })
          : def.dialogueTurns,
      };
    });

    const isLegacyVoiceVersion = (parsed.version ?? 1) < DEFAULT_STORY_CONFIG.version;
    const mergedVoices = structuredClone(DEFAULT_STORY_CONFIG.characterVoices);
    if (parsed.characterVoices && typeof parsed.characterVoices === 'object') {
      for (const [key, defVoice] of Object.entries(DEFAULT_STORY_CONFIG.characterVoices)) {
        const cid = key as keyof typeof mergedVoices;
        const inc = (parsed.characterVoices as Record<string, Partial<typeof defVoice>>)[key];
        if (inc && typeof inc === 'object') {
          mergedVoices[cid] = isLegacyVoiceVersion
            ? {
                ...defVoice,
                customAudioUrl:
                  typeof inc.customAudioUrl === 'string'
                    ? inc.customAudioUrl
                    : defVoice.customAudioUrl,
                generatedAudioDataUrl:
                  typeof inc.generatedAudioDataUrl === 'string'
                    ? inc.generatedAudioDataUrl
                    : defVoice.generatedAudioDataUrl,
                generatedAudioText:
                  typeof inc.generatedAudioText === 'string'
                    ? inc.generatedAudioText
                    : defVoice.generatedAudioText,
              }
            : {
                ...defVoice,
                ...inc,
                voiceId: defVoice.voiceId,
              };
        }
      }
    }

    const merged: StoryConfig = {
      ...DEFAULT_STORY_CONFIG,
      version: DEFAULT_STORY_CONFIG.version,
      bookTitle:
        typeof parsed.bookTitle === 'string' && parsed.bookTitle.trim()
          ? parsed.bookTitle.trim()
          : DEFAULT_STORY_CONFIG.bookTitle,
      bookSubtitle:
        typeof parsed.bookSubtitle === 'string' && parsed.bookSubtitle.trim()
          ? parsed.bookSubtitle.trim()
          : DEFAULT_STORY_CONFIG.bookSubtitle,
      coverTagline:
        typeof parsed.coverTagline === 'string'
          ? parsed.coverTagline
          : DEFAULT_STORY_CONFIG.coverTagline,
      openingNarration:
        typeof parsed.openingNarration === 'string'
          ? parsed.openingNarration
          : DEFAULT_STORY_CONFIG.openingNarration,
      bookWorlds: sanitizeBookWorlds(parsed.bookWorlds, parsedVersion < 8),
      stations: sanitizedStations,
      characterVoices: mergedVoices,
      audioSettings: {
        ...DEFAULT_STORY_CONFIG.audioSettings,
        ...(parsed.audioSettings ?? {}),
        ...(isLegacyVoiceVersion
          ? { geminiBoardEnabled: DEFAULT_STORY_CONFIG.audioSettings.geminiBoardEnabled }
          : {}),
      },
    };

    return { ok: true, config: merged };
  } catch {
    return { ok: false, error: 'El archivo seleccionado no tiene formato JSON válido.' };
  }
}

export interface ScreenplayLine {
  speakerLabel: string;
  characterId: CharacterId;
  stageDirection: string;
  dialogue: string;
}

export function mapSpeakerToCharacterId(label: string): CharacterId {
  const norm = label.trim().toLowerCase();
  if (/ogro|shrek/.test(norm)) return 'shrek';
  if (/compa|burro|asno/.test(norm)) return 'burro';
  if (/princesa|fiona/.test(norm)) return 'fiona';
  if (/gato|espadach/.test(norm)) return 'gato';
  if (/farquaad|lord/.test(norm)) return 'farquaad';
  if (/hada/.test(norm)) return 'hada';
  if (/encantador|pr[ií]ncipe/.test(norm)) return 'principe';
  if (/jengi|galleta/.test(norm)) return 'jengibre';
  if (/pinocho|muñec|madera/.test(norm)) return 'pinocho';
  if (/dragon/.test(norm)) return 'dragona';
  if (/lobo/.test(norm)) return 'lobo';
  if (/cerdit|puerquit|cochinit|tres/.test(norm)) return 'cerditos';
  return 'narrador';
}

export function parseScreenplayLines(script: string): ScreenplayLine[] {
  const lines = script
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: ScreenplayLine[] = [];
  for (const line of lines) {
    if (line.startsWith('[')) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) {
      parsed.push({
        speakerLabel: 'Narrador',
        characterId: 'narrador',
        stageDirection: '',
        dialogue: line,
      });
      continue;
    }
    const speakerLabel = line.slice(0, colonIdx).trim();
    const rest = line.slice(colonIdx + 1).trim();
    const dirMatch = rest.match(/^\(([^)]+)\)\s*(.*)$/);
    const stageDirection = dirMatch ? dirMatch[1].trim() : '';
    const dialogue = dirMatch ? dirMatch[2].trim() : rest;
    if (!dialogue) continue;
    parsed.push({
      speakerLabel,
      characterId: mapSpeakerToCharacterId(speakerLabel),
      stageDirection,
      dialogue,
    });
  }
  return parsed;
}

export function buildSingleActorScenePrompt(
  styleInstructions: string,
  script: string,
): string {
  const cleanInstructions = styleInstructions.trim();
  const cleanScript = script.trim();
  if (cleanScript.includes('[Guion]')) {
    return `${cleanInstructions}\n${cleanScript}`.trim();
  }
  return `${cleanInstructions}\n[Guion]\n${cleanScript}`.trim();
}

export function mergeWavBuffers(wavClips: Uint8Array[]): Uint8Array {
  const valid = wavClips.filter((c) => c.byteLength > 44);
  if (valid.length === 0) return new Uint8Array(0);
  if (valid.length === 1) return new Uint8Array(valid[0]);

  const headerSize = 44;
  let totalPcmBytes = 0;
  for (const clip of valid) {
    totalPcmBytes += clip.byteLength - headerSize;
  }

  const out = new Uint8Array(headerSize + totalPcmBytes);
  out.set(valid[0].subarray(0, headerSize), 0);

  let offset = headerSize;
  for (const clip of valid) {
    const pcm = clip.subarray(headerSize);
    out.set(pcm, offset);
    offset += pcm.byteLength;
  }

  const view = new DataView(out.buffer);
  view.setUint32(4, 36 + totalPcmBytes, true);
  view.setUint32(40, totalPcmBytes, true);
  return out;
}

export interface NormalizedImageResult {
  ok: boolean;
  url: string;
  error?: string;
}

export function normalizePublicImageUrl(rawUrl: string): NormalizedImageResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      ok: false,
      url: '',
      error: 'Ingresa el enlace público de una imagen (https://...).',
    };
  }
  if (trimmed.startsWith('/')) {
    return { ok: true, url: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        ok: false,
        url: '',
        error: 'El enlace debe comenzar con https:// o http://.',
      };
    }
    if (parsed.hostname.toLowerCase() === 'github.com' && parsed.pathname.includes('/blob/')) {
      return { ok: true, url: upgradeGithubBlobImageUrl(parsed.toString()) };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return {
      ok: false,
      url: '',
      error: 'El enlace ingresado no es una URL válida.',
    };
  }
}

export interface DialogueCameraFraming {
  target: { x: number; y: number; z: number };
  position: { x: number; y: number; z: number };
}

export function computeDialogueCameraFraming(
  shrekPos: WorldPoint,
  companionPos: WorldPoint | null,
  shrekGroundY: number,
  companionGroundY: number,
  inConversation: boolean,
): DialogueCameraFraming {
  if (!inConversation) {
    return {
      target: { x: shrekPos.x, y: shrekGroundY + 0.8, z: shrekPos.z },
      position: { x: shrekPos.x + 2.2, y: 14.0, z: shrekPos.z + 14.5 },
    };
  }

  if (!companionPos) {
    return {
      target: { x: shrekPos.x, y: shrekGroundY + 0.92, z: shrekPos.z },
      position: { x: shrekPos.x + 1.2, y: shrekGroundY + 6.4, z: shrekPos.z + 8.4 },
    };
  }

  const midX = (shrekPos.x + companionPos.x) * 0.5;
  const midZ = (shrekPos.z + companionPos.z) * 0.5;
  const midY = (shrekGroundY + companionGroundY) * 0.5 + 0.85;

  return {
    target: { x: midX, y: midY, z: midZ },
    position: { x: midX + 1.15, y: midY + 6.0, z: midZ + 8.2 },
  };
}

export function sanitizeProductFilenamePrefix(rawGroup?: string): string {
  const cleaned = (rawGroup ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '')
    .trim();
  return cleaned || 'Grupo1';
}

export const NARRATION_TIMING = {
  pauseAfterNarratorMs: 450,
  pauseBetweenTurnsMs: 420,
  pauseAfterCompanionMs: 150,
  startWatchdogMs: 4200,
  maxClipDurationMs: 32000,
  silentNarratorHoldMs: 3200,
  silentCompanionHoldMs: 4800,
} as const;

export function getStationsToPrefetch(
  stations: StoryStation[],
  targetStationId: number,
): StoryStation[] {
  const idx = stations.findIndex((s) => s.id === targetStationId);
  if (idx < 0) return [];
  const result: StoryStation[] = [stations[idx]];
  if (idx + 1 < stations.length) {
    result.push(stations[idx + 1]);
  }
  return result;
}
