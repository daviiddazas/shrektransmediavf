import { CHARACTER_REGISTRY } from '../data/characterRegistry';
import {
  CharacterId,
  PosterCreativeAnalysis,
  RadioScriptLine,
  StereotypeType,
  TransmediaPosterArtifact,
  TransmediaRadioArtifact,
} from '../types/story';

export type SafeApiErrorCode =
  | 'HTTP_ERROR'
  | 'RATE_LIMITED'
  | 'HTML_RESPONSE'
  | 'EMPTY_RESPONSE'
  | 'INVALID_JSON'
  | 'INVALID_SCHEMA'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'ABORTED';

export interface SafeJsonParseSuccess<T = unknown> {
  ok: true;
  data: T;
  status: number;
}

export interface SafeJsonParseFailure {
  ok: false;
  code: SafeApiErrorCode;
  status: number;
  retryable: boolean;
  userMessage: string;
  diagnostic: string;
}

export type SafeJsonParseResult<T = unknown> = SafeJsonParseSuccess<T> | SafeJsonParseFailure;

export const FRIENDLY_GENERATION_ERROR =
  'No fue posible generar tu producto en este momento. Tus elecciones y tu texto siguen disponibles. Puedes intentarlo nuevamente.';

export const FRIENDLY_RATE_LIMIT_ERROR =
  'El servicio creativo está atendiendo muchas solicitudes en este momento. Espera unos segundos e inténtalo nuevamente; tu texto y tus elecciones siguen guardados.';

export const FRIENDLY_TIMEOUT_ERROR =
  'La generación tardó más de lo esperado. Tus elecciones y tu texto siguen disponibles; puedes intentarlo nuevamente.';

export const FRIENDLY_ABORTED_ERROR =
  'Generación cancelada. Tus elecciones y tu texto siguen disponibles.';

const VALID_CHARACTER_IDS = new Set<string>(Object.keys(CHARACTER_REGISTRY));
const VALID_STEREOTYPES = new Set<StereotypeType>(['belleza', 'raza', 'clase_social', 'genero']);
const VALID_MOTIFS = new Set(['mirror', 'crown', 'swamp', 'lantern', 'scroll']);

function isHtmlLikeBody(rawText: string, contentType: string | null): boolean {
  const ct = (contentType ?? '').toLowerCase();
  const sample = rawText.trim().slice(0, 320).toLowerCase();
  if (ct.includes('text/html') || ct.includes('application/xhtml')) {
    return true;
  }
  return (
    sample.startsWith('<!doctype') ||
    sample.startsWith('<html') ||
    sample.startsWith('<head') ||
    sample.startsWith('<body') ||
    sample.includes('the page could not') ||
    sample.includes('the page cannot') ||
    /^cannot (get|post|put|delete)\s+/i.test(sample)
  );
}

/**
 * Pure parser that validates HTTP status, Content-Type, empty bodies, HTML error pages,
 * and JSON syntax without ever throwing an uncaught SyntaxError like "Unexpected token 'T'".
 */
export function parseSafeJsonBody(
  rawText: string,
  contentType: string | null,
  status: number,
): SafeJsonParseResult<unknown> {
  const trimmed = rawText.trim();

  if (!trimmed) {
    return {
      ok: false,
      code: 'EMPTY_RESPONSE',
      status,
      retryable: status === 0 || status >= 500 || status === 429,
      userMessage: FRIENDLY_GENERATION_ERROR,
      diagnostic: `Respuesta vacía del servidor (HTTP ${status}).`,
    };
  }

  if (isHtmlLikeBody(trimmed, contentType)) {
    return {
      ok: false,
      code: 'HTML_RESPONSE',
      status,
      retryable: status === 502 || status === 503 || status === 504,
      userMessage: FRIENDLY_GENERATION_ERROR,
      diagnostic: `El servidor devolvió HTML o texto de página no encontrada en lugar de JSON (HTTP ${status}, Content-Type: ${contentType || 'desconocido'}).`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      code: 'INVALID_JSON',
      status,
      retryable: status >= 500,
      userMessage: FRIENDLY_GENERATION_ERROR,
      diagnostic: `Contenido no válido como JSON (HTTP ${status}, Content-Type: ${contentType || 'desconocido'}).`,
    };
  }

  if (status < 200 || status >= 300) {
    const serverErrorMsg =
      parsed &&
      typeof parsed === 'object' &&
      'error' in parsed &&
      typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error.trim()
        : '';

    const isRateLimit = status === 429;
    return {
      ok: false,
      code: isRateLimit ? 'RATE_LIMITED' : 'HTTP_ERROR',
      status,
      retryable: isRateLimit || status === 502 || status === 503 || status === 504,
      userMessage: isRateLimit
        ? FRIENDLY_RATE_LIMIT_ERROR
        : serverErrorMsg || FRIENDLY_GENERATION_ERROR,
      diagnostic: serverErrorMsg || `Error HTTP ${status}`,
    };
  }

  if (
    parsed &&
    typeof parsed === 'object' &&
    'ok' in parsed &&
    (parsed as { ok?: unknown }).ok === false
  ) {
    const msg =
      'error' in parsed && typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error.trim()
        : FRIENDLY_GENERATION_ERROR;
    return {
      ok: false,
      code: 'HTTP_ERROR',
      status,
      retryable: false,
      userMessage: msg || FRIENDLY_GENERATION_ERROR,
      diagnostic: msg || 'La API informó ok:false',
    };
  }

  return { ok: true, data: parsed, status };
}

export async function parseSafeHttpResponse(
  res: Response,
): Promise<SafeJsonParseResult<unknown>> {
  const contentType = res.headers.get('content-type');
  let rawText = '';
  try {
    rawText = await res.text();
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      status: res.status,
      retryable: true,
      userMessage: FRIENDLY_GENERATION_ERROR,
      diagnostic: 'No se pudo leer el cuerpo de la respuesta HTTP.',
    };
  }
  return parseSafeJsonBody(rawText, contentType, res.status);
}

function asNonEmptyString(val: unknown): string | null {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : null;
}

function asHexColor(val: unknown): string | null {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())
    ? val.trim()
    : null;
}

export function validateTitlesResponse(
  raw: unknown,
): { ok: true; titles: string[] } | { ok: false; reason: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: 'La respuesta de títulos no es un objeto válido.' };
  }
  const obj = raw as { titles?: unknown };
  if (!Array.isArray(obj.titles)) {
    return { ok: false, reason: 'La respuesta no contiene una lista de títulos.' };
  }
  const clean = obj.titles
    .map((item) => asNonEmptyString(item))
    .filter((item): item is string => Boolean(item))
    .slice(0, 3);
  if (clean.length === 0) {
    return { ok: false, reason: 'La lista de títulos recibida está vacía.' };
  }
  return { ok: true, titles: clean };
}

export function validateRadioArtifactResponse(
  raw: unknown,
): { ok: true; data: TransmediaRadioArtifact } | { ok: false; reason: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: 'El producto radial recibido no es un objeto válido.' };
  }
  const obj = raw as Record<string, unknown>;
  const title = asNonEmptyString(obj.title);
  const campaignName = asNonEmptyString(obj.campaignName);
  const slogan = asNonEmptyString(obj.slogan);
  const musicSuggestion = asNonEmptyString(obj.musicSuggestion);
  const montageNotes = asNonEmptyString(obj.montageNotes);
  const reflectionCall = asNonEmptyString(obj.reflectionCall);
  const durationHint = asNonEmptyString(obj.durationHint) || '25 a 30 segundos';

  if (!title || !campaignName || !slogan || !musicSuggestion || !montageNotes || !reflectionCall) {
    return {
      ok: false,
      reason: 'El guion radial recibido está incompleto en campos obligatorios.',
    };
  }

  const rawStereotype = typeof obj.stereotype === 'string' ? (obj.stereotype as StereotypeType) : null;
  if (!rawStereotype || !VALID_STEREOTYPES.has(rawStereotype)) {
    return { ok: false, reason: 'El estereotipo de la cuña radial no es válido.' };
  }

  if (!Array.isArray(obj.characters) || obj.characters.length === 0) {
    return { ok: false, reason: 'La cuña radial no incluye personajes válidos.' };
  }
  const characters = obj.characters.filter(
    (c): c is CharacterId => typeof c === 'string' && VALID_CHARACTER_IDS.has(c),
  );
  if (characters.length === 0) {
    return { ok: false, reason: 'Los personajes de la cuña radial no son reconocidos.' };
  }

  if (!Array.isArray(obj.lines) || obj.lines.length === 0) {
    return { ok: false, reason: 'El guion radial no incluye intervenciones.' };
  }

  const lines: RadioScriptLine[] = [];
  for (const item of obj.lines) {
    if (!item || typeof item !== 'object') continue;
    const lineObj = item as Record<string, unknown>;
    const cid = typeof lineObj.characterId === 'string' ? lineObj.characterId : '';
    const text = asNonEmptyString(lineObj.text);
    const speakerName = asNonEmptyString(lineObj.speakerName);
    const actingInstruction = asNonEmptyString(lineObj.actingInstruction);
    if (!VALID_CHARACTER_IDS.has(cid) || !text || !speakerName || !actingInstruction) {
      return { ok: false, reason: 'Una intervención del guion radial está incompleta.' };
    }
    lines.push({
      characterId: cid as CharacterId,
      speakerName,
      actingInstruction,
      text,
      pauseNote: asNonEmptyString(lineObj.pauseNote) ?? undefined,
    });
  }

  if (lines.length === 0) {
    return { ok: false, reason: 'El guion radial no tiene intervenciones válidas.' };
  }

  const sfxCues = Array.isArray(obj.sfxCues)
    ? obj.sfxCues
        .map((c) => asNonEmptyString(c))
        .filter((c): c is string => Boolean(c))
    : [];

  return {
    ok: true,
    data: {
      groupId: asNonEmptyString(obj.groupId) ?? undefined,
      campaignName,
      communicativeGoal: asNonEmptyString(obj.communicativeGoal) ?? undefined,
      stereotype: rawStereotype,
      characters,
      studentIdeas: typeof obj.studentIdeas === 'string' ? obj.studentIdeas : '',
      narrativeStyle:
        typeof obj.narrativeStyle === 'string'
          ? (obj.narrativeStyle as TransmediaRadioArtifact['narrativeStyle'])
          : 'humor_critico',
      title,
      introNarration: asNonEmptyString(obj.introNarration) ?? lines[0].text,
      fullScriptText:
        asNonEmptyString(obj.fullScriptText) ??
        lines.map((l) => `${l.speakerName}: ${l.text}`).join('\n'),
      sfxCues,
      musicSuggestion,
      montageNotes,
      criticalMessage: asNonEmptyString(obj.criticalMessage) ?? undefined,
      slogan,
      reflectionCall,
      durationHint,
      wordCount: typeof obj.wordCount === 'number' ? obj.wordCount : undefined,
      lines,
      source: 'gemini',
    },
  };
}

export function validatePosterArtifactResponse(
  raw: unknown,
): { ok: true; data: TransmediaPosterArtifact } | { ok: false; reason: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, reason: 'La pieza publicitaria recibida no es un objeto válido.' };
  }
  const obj = raw as Record<string, unknown>;
  const campaignName = asNonEmptyString(obj.campaignName);
  const headline = asNonEmptyString(obj.headline);
  const slogan = asNonEmptyString(obj.slogan);
  const bodyMessage = asNonEmptyString(obj.bodyMessage);
  const characterQuote = asNonEmptyString(obj.characterQuote);
  const visualComposition = asNonEmptyString(obj.visualComposition);
  const designNotes = asNonEmptyString(obj.designNotes);
  const reflectionMessage = asNonEmptyString(obj.reflectionMessage);

  if (
    !campaignName ||
    !headline ||
    !slogan ||
    !bodyMessage ||
    !characterQuote ||
    !visualComposition ||
    !designNotes ||
    !reflectionMessage
  ) {
    return {
      ok: false,
      reason: 'La propuesta del banner está incompleta en campos editoriales o de diseño.',
    };
  }

  const rawStereotype = typeof obj.stereotype === 'string' ? (obj.stereotype as StereotypeType) : null;
  if (!rawStereotype || !VALID_STEREOTYPES.has(rawStereotype)) {
    return { ok: false, reason: 'El estereotipo del banner no es válido.' };
  }

  if (!Array.isArray(obj.characters) || obj.characters.length === 0) {
    return { ok: false, reason: 'El banner no incluye personajes seleccionados.' };
  }
  const characters = obj.characters.filter(
    (c): c is CharacterId => typeof c === 'string' && VALID_CHARACTER_IDS.has(c),
  );
  if (characters.length === 0) {
    return { ok: false, reason: 'Los personajes del banner no son válidos.' };
  }

  const rawPalette = obj.palette && typeof obj.palette === 'object'
    ? (obj.palette as Record<string, unknown>)
    : null;
  const bgTop = asHexColor(rawPalette?.bgTop);
  const bgBottom = asHexColor(rawPalette?.bgBottom);
  const accent = asHexColor(rawPalette?.accent);
  const ink = asHexColor(rawPalette?.ink);
  const badgeBg = asHexColor(rawPalette?.badgeBg);
  if (!bgTop || !bgBottom || !accent || !ink || !badgeBg) {
    return { ok: false, reason: 'La paleta de colores del banner no es válida.' };
  }

  const secondaryMessages = Array.isArray(obj.secondaryMessages)
    ? obj.secondaryMessages
        .map((m) => asNonEmptyString(m))
        .filter((m): m is string => Boolean(m))
        .slice(0, 3)
    : [];

  let creativeAnalysis: PosterCreativeAnalysis | undefined;
  if (obj.creativeAnalysis && typeof obj.creativeAnalysis === 'object') {
    const ca = obj.creativeAnalysis as Record<string, unknown>;
    const communicativeIntent = asNonEmptyString(ca.communicativeIntent);
    const questionedPrejudice = asNonEmptyString(ca.questionedPrejudice);
    const targetAudience = asNonEmptyString(ca.targetAudience);
    const intendedEmotion = asNonEmptyString(ca.intendedEmotion);
    if (communicativeIntent && questionedPrejudice && targetAudience && intendedEmotion) {
      creativeAnalysis = {
        communicativeIntent,
        questionedPrejudice,
        targetAudience,
        intendedEmotion,
      };
    }
  }

  const rawMotif = typeof obj.motif === 'string' && VALID_MOTIFS.has(obj.motif)
    ? (obj.motif as TransmediaPosterArtifact['motif'])
    : 'mirror';

  return {
    ok: true,
    data: {
      groupId: asNonEmptyString(obj.groupId) ?? undefined,
      campaignName,
      stereotype: rawStereotype,
      characters,
      studentIdeas: typeof obj.studentIdeas === 'string' ? obj.studentIdeas : '',
      headline,
      slogan,
      bodyMessage,
      secondaryMessages,
      characterQuote,
      reflectionMessage,
      visualComposition,
      designNotes,
      creativeAnalysis,
      palette: { bgTop, bgBottom, accent, ink, badgeBg },
      motif: rawMotif,
      graphicStyle:
        typeof obj.graphicStyle === 'string'
          ? (obj.graphicStyle as TransmediaPosterArtifact['graphicStyle'])
          : 'ilustracion_cuento',
      layoutStyle:
        typeof obj.layoutStyle === 'string'
          ? (obj.layoutStyle as TransmediaPosterArtifact['layoutStyle'])
          : 'hero_top',
      characterPlacement:
        obj.characterPlacement === 'spread' || obj.characterPlacement === 'badge'
          ? obj.characterPlacement
          : 'center',
      typography:
        typeof obj.typography === 'string'
          ? (obj.typography as TransmediaPosterArtifact['typography'])
          : 'classic_serif',
      backgroundImageUrl:
        typeof obj.backgroundImageUrl === 'string' ? obj.backgroundImageUrl : '',
      aspectMode: obj.aspectMode === 'cartel' ? 'cartel' : 'banner',
      source: 'gemini',
    },
  };
}

export interface PostJsonRetryOptions<T> {
  validator: (raw: unknown) => { ok: true; data: T } | { ok: false; reason: string };
  timeoutMs?: number;
  maxRetries?: number;
  signal?: AbortSignal;
  onStageChange?: (stageMessage: string) => void;
}

function waitMs(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export async function postJsonWithRetry<T>(
  url: string,
  payload: Record<string, unknown>,
  options: PostJsonRetryOptions<T>,
): Promise<SafeJsonParseResult<T>> {
  const timeoutMs = options.timeoutMs ?? 32_000;
  const maxRetries = Math.min(3, Math.max(0, options.maxRetries ?? 2));
  let lastFailure: SafeJsonParseFailure = {
    ok: false,
    code: 'NETWORK_ERROR',
    status: 0,
    retryable: false,
    userMessage: FRIENDLY_GENERATION_ERROR,
    diagnostic: 'Sin intentos ejecutados.',
  };

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (options.signal?.aborted) {
      return {
        ok: false,
        code: 'ABORTED',
        status: 0,
        retryable: false,
        userMessage: FRIENDLY_ABORTED_ERROR,
        diagnostic: 'Solicitud cancelada por el usuario.',
      };
    }

    if (attempt > 0) {
      options.onStageChange?.(
        `Reintentando conexión con el estudio creativo (intento ${attempt + 1} de ${maxRetries + 1})...`,
      );
      try {
        await waitMs(850 * Math.pow(2, attempt - 1), options.signal);
      } catch {
        return {
          ok: false,
          code: 'ABORTED',
          status: 0,
          retryable: false,
          userMessage: FRIENDLY_ABORTED_ERROR,
          diagnostic: 'Solicitud cancelada durante la espera de reintento.',
        };
      }
    }

    const attemptController = new AbortController();
    let timedOut = false;
    const onExternalAbort = () => attemptController.abort();
    options.signal?.addEventListener('abort', onExternalAbort, { once: true });
    const timeoutId = setTimeout(() => {
      timedOut = true;
      attemptController.abort();
    }, timeoutMs);

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        signal: attemptController.signal,
      });

      const parsed = await parseSafeHttpResponse(res);
      if (!parsed.ok) {
        lastFailure = parsed;
        console.warn(`[Station4 API] ${url} fallo (${parsed.code}): ${parsed.diagnostic}`);
        if (parsed.retryable && attempt < maxRetries) {
          continue;
        }
        return parsed;
      }

      const validated = options.validator(parsed.data);
      if (!validated.ok) {
        console.warn(`[Station4 API] ${url} esquema inválido: ${validated.reason}`);
        lastFailure = {
          ok: false,
          code: 'INVALID_SCHEMA',
          status: parsed.status,
          retryable: attempt < maxRetries,
          userMessage: FRIENDLY_GENERATION_ERROR,
          diagnostic: validated.reason,
        };
        if (attempt < maxRetries) {
          continue;
        }
        return lastFailure;
      }

      return {
        ok: true,
        data: validated.data,
        status: parsed.status,
      };
    } catch (err) {
      if (options.signal?.aborted && !timedOut) {
        return {
          ok: false,
          code: 'ABORTED',
          status: 0,
          retryable: false,
          userMessage: FRIENDLY_ABORTED_ERROR,
          diagnostic: 'Solicitud cancelada por el usuario.',
        };
      }
      if (timedOut) {
        lastFailure = {
          ok: false,
          code: 'TIMEOUT',
          status: 408,
          retryable: attempt < maxRetries,
          userMessage: FRIENDLY_TIMEOUT_ERROR,
          diagnostic: `Tiempo de espera agotado (${timeoutMs} ms).`,
        };
      } else {
        const msg = err instanceof Error ? err.message : String(err);
        lastFailure = {
          ok: false,
          code: 'NETWORK_ERROR',
          status: 0,
          retryable: attempt < maxRetries,
          userMessage: FRIENDLY_GENERATION_ERROR,
          diagnostic: `Error de red: ${msg}`,
        };
      }
      console.warn(`[Station4 API] ${url} error de intento ${attempt + 1}: ${lastFailure.diagnostic}`);
      if (lastFailure.retryable && attempt < maxRetries) {
        continue;
      }
      return lastFailure;
    } finally {
      clearTimeout(timeoutId);
      options.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  return lastFailure;
}
