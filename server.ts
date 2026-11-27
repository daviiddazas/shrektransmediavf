import 'dotenv/config';
import crypto from 'crypto';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { transformWavBuffer } from './src/audio/pitchProcessor';
import { VoiceRegister } from './src/types/story';

const PORT = Number(process.env.PORT || 3000);
const TEXT_MODEL = 'gemini-4-hydrogen';
const TTS_MODEL = 'gemini-3.8-flash-tts';
const TTS_LITE_MODEL = 'gemini-3.8-flash-lite-tts';
const VALID_VOICES = new Set([
  'Puck',
  'Charon',
  'Kore',
  'Fenrir',
  'Zephyr',
  'Aoede',
  'Leda',
  'Despina',
  'Orus',
  'Algenib',
  'Achird',
]);
const CORE_VOICE_FALLBACK: Record<string, CoreVoiceName> = {
  Aoede: 'Kore',
  Leda: 'Kore',
  Despina: 'Kore',
  Orus: 'Charon',
  Algenib: 'Fenrir',
  Achird: 'Puck',
};
const CACHE_DIR = '/tmp/shrek-tts-cache';
const MAX_MEM_CACHE = 80;

type CoreVoiceName = 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
type VoiceName =
  | CoreVoiceName
  | 'Aoede'
  | 'Leda'
  | 'Despina'
  | 'Orus'
  | 'Algenib'
  | 'Achird';

interface ArchetypeDefault {
  voiceId: string;
  voiceName: VoiceName;
  gender: 'masculino' | 'femenino';
  register: VoiceRegister;
  pitch: number;
  rate: number;
  style: string;
  defaultActingInstruction: string;
}

const ARCHETYPE_DEFAULTS: Record<string, ArchetypeDefault> = {
  narrador: {
    voiceId: 'VOICE_NARRATOR',
    voiceName: 'Charon',
    gender: 'masculino',
    register: 'grave',
    pitch: 0.80,
    rate: 1.00,
    style:
      'Voz masculina adulta de registro grave, cálida, clara y perfectamente articulada en español latinoamericano natural y neutral. Mantiene siempre exactamente la misma identidad vocal y un ritmo oral fluido y natural de narrador cinematográfico.',
    defaultActingInstruction:
      'Narración de cuento fluida, natural y expresiva con ritmo constante.',
  },
  shrek: {
    voiceId: 'VOICE_SHREK',
    voiceName: 'Fenrir',
    gender: 'masculino',
    register: 'grave',
    pitch: 0.76,
    rate: 1.06,
    style:
      'Voz masculina adulta de registro grave moderado, cálida y ágil (nunca pesada, cavernosa ni demasiado gruesa) en español latinoamericano natural. Muy expresiva, simpática y divertida, con humor irónico juguetón, ritmo conversacional vivo y ternura espontánea.',
    defaultActingInstruction:
      'Habla con tono expresivo, divertido y ritmo ágil; combina humor pícaro de ogro simpático con calidez natural.',
  },
  burro: {
    voiceId: 'VOICE_DONKEY',
    voiceName: 'Puck',
    gender: 'masculino',
    register: 'agudo',
    pitch: 1.78,
    rate: 1.24,
    style:
      'Voz masculina de registro AGUDO, brillante, muy expresiva y ligeramente nasal en español latinoamericano natural. Ritmo muy rápido, entusiasmo desbordante, espontaneidad, sorpresa, humor e inflexiones altas incluso en frases cortas.',
    defaultActingInstruction:
      'Voz aguda con ritmo muy ágil, energía alta, entonación ascendente de entusiasmo y humor espontáneo.',
  },
  fiona: {
    voiceId: 'VOICE_FIONA',
    voiceName: 'Aoede',
    gender: 'femenino',
    register: 'medio-alto',
    pitch: 1.56,
    rate: 1.02,
    style:
      'Voz claramente FEMENINA de mujer adulta joven, registro medio-alto luminoso, cálida, melodiosa, firme y muy expresiva en español latinoamericano natural. Suena inequívocamente como una mujer segura, inteligente y valiente.',
    defaultActingInstruction:
      'Tono femenino claro, cercano y decidido; alterna dulzura luminosa y determinación valiente.',
  },
  gato: {
    voiceId: 'VOICE_PUSS',
    voiceName: 'Orus',
    gender: 'masculino',
    register: 'medio',
    pitch: 0.94,
    rate: 0.94,
    style:
      'Voz masculina de registro medio, aterciopelada, teatral, elegante y con dicción precisa en español latinoamericano natural y neutral. Interpretación dramática en su justa medida, persuasiva, aventurera, pícara y segura.',
    defaultActingInstruction:
      'Interpretación teatral, elegante y segura en español latinoamericano neutral; toque pícaro.',
  },
  farquaad: {
    voiceId: 'VOICE_FARQUAAD',
    voiceName: 'Puck',
    gender: 'masculino',
    register: 'medio-alto',
    pitch: 1.24,
    rate: 1.08,
    style:
      'Voz masculina de registro medio-agudo, algo apretada, nasal y con pronunciación rígida en español latinoamericano natural. Tono autoritario, presumido, mandón y exageradamente formal.',
    defaultActingInstruction:
      'Dicción tensa y exacta; tono autoritario, rígido y exageradamente formal.',
  },
  hada: {
    voiceId: 'VOICE_FAIRY_GODMOTHER',
    voiceName: 'Kore',
    gender: 'femenino',
    register: 'medio-alto',
    pitch: 1.44,
    rate: 0.96,
    style:
      'Voz inequívocamente FEMENINA madura, soprano-mezzo brillante, glamorosa, melosa y envolvente en español latinoamericano natural. Proyecta dulzura teatral por fuera y firmeza calculadora e ironía por debajo.',
    defaultActingInstruction:
      'Voz femenina melosa, glamorosa y controlada en la superficie, con ironía fina y firmeza persuasiva debajo.',
  },
  principe: {
    voiceId: 'VOICE_CHARMING',
    voiceName: 'Achird',
    gender: 'masculino',
    register: 'medio-alto',
    pitch: 1.08,
    rate: 0.96,
    style:
      'Voz masculina limpia, brillante y afectada en español latinoamericano natural. Transmite vanidad, presunción, exceso de confianza y entonación exageradamente elegante.',
    defaultActingInstruction:
      'Entonación brillante, confiada y exageradamente elegante; dramatismo vanidoso y sonrisa ensayada.',
  },
  jengibre: {
    voiceId: 'VOICE_GINGY',
    voiceName: 'Leda',
    gender: 'masculino',
    register: 'muy-agudo',
    pitch: 2.08,
    rate: 1.28,
    style:
      'Voz BIEN AGUDA, finísima, chillona, veloz y chispeante de personaje diminuto en español latinoamericano natural. Combina tono muy alto, rapidez nerviosa, valentía frente al peligro y humor desbordante.',
    defaultActingInstruction:
      'Tono bien agudo y rápido; mezcla tensión nerviosa con valentía desafiante y chispa cómica.',
  },
  pinocho: {
    voiceId: 'VOICE_PINOCCHIO',
    voiceName: 'Zephyr',
    gender: 'masculino',
    register: 'agudo',
    pitch: 1.66,
    rate: 1.12,
    style:
      'Voz masculina juvenil de registro AGUDO, inquieta, nerviosa, ingenua y muy expresiva en español latinoamericano natural. Suena como un muñeco de madera espontáneo que duda cuando miente pero habla con ternura honesta.',
    defaultActingInstruction:
      'Tono juvenil inquieto, espontáneo y con ligera inseguridad al intentar decir la verdad.',
  },
  dragona: {
    voiceId: 'VOICE_DRAGON',
    voiceName: 'Despina',
    gender: 'femenino',
    register: 'grave',
    pitch: 0.86,
    rate: 0.94,
    style:
      'Voz FEMENINA poderosa y resonante, registro contralto grave pero claramente femenino en español latinoamericano natural. Fuerza majestuosa, ternura protectora y dignidad serena.',
    defaultActingInstruction:
      'Tono femenino grave, imponente y cálido, con fuerza protectora.',
  },
  lobo: {
    voiceId: 'VOICE_WOLF',
    voiceName: 'Algenib',
    gender: 'masculino',
    register: 'medio',
    pitch: 0.96,
    rate: 1.00,
    style:
      'Voz masculina de registro medio-bajo, relajada, tranquila y levemente irónica en español latinoamericano natural. Suena cómodo y sensato.',
    defaultActingInstruction:
      'Ritmo relajado, entonación tranquila y humor sutil.',
  },
  cerditos: {
    voiceId: 'VOICE_THREE_PIGS',
    voiceName: 'Achird',
    gender: 'masculino',
    register: 'agudo',
    pitch: 1.54,
    rate: 1.14,
    style:
      'Voz masculina juvenil de registro medio-agudo, vivaz, solidaria y expresiva en español latinoamericano natural, con ritmo ágil y entusiasmo colectivo.',
    defaultActingInstruction:
      'Tono agudo amigable, ritmo vivaz y complicidad solidaria.',
  },
};

const CHARACTER_DISPLAY_NAMES: Record<string, string> = {
  narrador: 'Narrador',
  shrek: 'Shrek',
  burro: 'Burro',
  fiona: 'Princesa Fiona',
  gato: 'Gato con Botas',
  farquaad: 'Lord Farquaad',
  hada: 'Hada Madrina',
  principe: 'Príncipe Encantador',
  jengibre: 'Jengibre (Jengi)',
  pinocho: 'Pinocho',
  dragona: 'Dragona',
  lobo: 'Lobo Feroz',
  cerditos: 'Tres Cerditos',
};

const memAudioCache = new Map<string, Buffer>();

function ensureCacheDir(): void {
  try {
    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
  } catch {
    // Non-fatal if filesystem cache cannot be created
  }
}

function buildAudioCacheKey(payload: Record<string, unknown>): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

function getCachedWav(key: string): Buffer | null {
  const mem = memAudioCache.get(key);
  if (mem) {
    // Refresh LRU order
    memAudioCache.delete(key);
    memAudioCache.set(key, mem);
    return mem;
  }
  try {
    const filePath = path.join(CACHE_DIR, `${key}.wav`);
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      if (buf.length > 44) {
        memAudioCache.set(key, buf);
        return buf;
      }
    }
  } catch {
    // Ignore disk read error
  }
  return null;
}

function setCachedWav(key: string, buf: Buffer): void {
  if (buf.length <= 44) return;
  if (memAudioCache.size >= MAX_MEM_CACHE) {
    const oldest = memAudioCache.keys().next().value;
    if (oldest) memAudioCache.delete(oldest);
  }
  memAudioCache.set(key, buf);
  try {
    ensureCacheDir();
    fs.writeFileSync(path.join(CACHE_DIR, `${key}.wav`), buf);
  } catch {
    // Non-fatal
  }
}

function estimateWavDurationMs(wavBuffer: Buffer): number {
  if (wavBuffer.length <= 44) return 0;
  // Gemini TTS unary WAV default: 24kHz, mono, 16-bit LE = 48,000 bytes/sec
  const pcmBytes = wavBuffer.length - 44;
  return Math.round((pcmBytes / 48000) * 1000);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeVoiceName(raw: unknown, fallback: VoiceName = 'Fenrir'): VoiceName {
  if (typeof raw === 'string' && VALID_VOICES.has(raw)) {
    return raw as VoiceName;
  }
  return fallback;
}

function mapLabelToKey(label: string): string {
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

function buildComposedStyle(
  baseStyle: string,
  actingInstruction?: string,
  expressivity = 0.8,
  rate = 1.0,
  characterKey?: string,
): string {
  const isNarrator = characterKey === 'narrador';
  const cleanBase = baseStyle.trim();
  const cleanActing = (actingInstruction ?? '').trim();
  const pacingHint = isNarrator
    ? 'Ritmo narrativo oral fluido, ágil y natural, nunca lento ni arrastrado; pausas breves únicamente según la puntuación.'
    : rate <= 0.88
      ? 'Ritmo pausado y contenido.'
      : rate >= 1.15
        ? 'Ritmo ágil y rápido.'
        : 'Ritmo conversacional natural.';
  const exprHint =
    expressivity >= 0.85
      ? 'Alta expresividad emocional, inflexiones vivas y pausas orgánicas.'
      : expressivity <= 0.55
        ? 'Expresividad sobria y medida.'
        : 'Expresividad equilibrada y natural.';

  return [
    cleanBase,
    cleanActing ? `Dirección de escena para esta línea: ${cleanActing}.` : '',
    pacingHint,
    exprHint,
    'Habla en español latinoamericano natural. No leas descripciones, nombres de personaje ni acotaciones entre paréntesis; úsalas solo para modular la actuación.',
  ]
    .filter(Boolean)
    .join(' ');
}

interface ParsedLine {
  speakerLabel: string;
  characterKey: string;
  stageDirection: string;
  dialogue: string;
}

function parseScriptLines(script: string): ParsedLine[] {
  const lines = script
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const out: ParsedLine[] = [];
  for (const line of lines) {
    if (line.startsWith('[')) continue;
    const idx = line.indexOf(':');
    if (idx <= 0) {
      out.push({
        speakerLabel: 'Narrador',
        characterKey: 'narrador',
        stageDirection: '',
        dialogue: line,
      });
      continue;
    }
    const speakerLabel = line.slice(0, idx).trim();
    const rest = line.slice(idx + 1).trim();
    const match = rest.match(/^\(([^)]+)\)\s*(.*)$/);
    const stageDirection = match ? match[1].trim() : '';
    const dialogue = match ? match[2].trim() : rest;
    if (!dialogue) continue;
    out.push({
      speakerLabel,
      characterKey: mapLabelToKey(speakerLabel),
      stageDirection,
      dialogue,
    });
  }
  return out;
}

function mergeWavBuffersServer(clips: Buffer[]): Buffer {
  const valid = clips.filter((c) => c.length > 44);
  if (valid.length === 0) return Buffer.alloc(0);
  if (valid.length === 1) return valid[0];

  const headerSize = 44;
  const totalPcm = valid.reduce((acc, buf) => acc + (buf.length - headerSize), 0);
  const out = Buffer.alloc(headerSize + totalPcm);
  valid[0].copy(out, 0, 0, headerSize);

  let offset = headerSize;
  for (const buf of valid) {
    buf.copy(out, offset, headerSize);
    offset += buf.length - headerSize;
  }

  out.writeUInt32LE(36 + totalPcm, 4);
  out.writeUInt32LE(totalPcm, 40);
  return out;
}

function resolveFallbackCoreVoice(voiceName: VoiceName): CoreVoiceName {
  return CORE_VOICE_FALLBACK[voiceName] ?? (VALID_VOICES.has(voiceName) ? (voiceName as CoreVoiceName) : 'Kore');
}

async function callGeminiTtsOnce(
  ai: GoogleGenAI,
  model: string,
  text: string,
  style: string,
  voiceName: VoiceName,
): Promise<Buffer> {
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text,
            speechMetadata: {
              style,
            },
          } as unknown as { text: string },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });

  const candidate = response.candidates?.[0];
  const parts = candidate?.content?.parts ?? [];
  for (const part of parts) {
    const inline = (part as { inlineData?: { data?: string } }).inlineData;
    if (inline?.data) {
      return Buffer.from(inline.data, 'base64');
    }
  }
  const finishReason = candidate?.finishReason ?? 'UNKNOWN';
  throw new Error(`El modelo no devolvió audio (motivo: ${finishReason}).`);
}

async function synthesizeSingleClip(
  ai: GoogleGenAI,
  text: string,
  style: string,
  voiceName: VoiceName,
  preferredModel: string = TTS_LITE_MODEL,
): Promise<{ buffer: Buffer; cached: boolean; usedModel: string; usedVoice: VoiceName }> {
  const cacheKey = buildAudioCacheKey({
    v: 3,
    model: preferredModel,
    voiceName,
    style,
    text,
  });
  const cached = getCachedWav(cacheKey);
  if (cached) {
    return { buffer: cached, cached: true, usedModel: preferredModel, usedVoice: voiceName };
  }

  const candidateModels =
    preferredModel === TTS_MODEL ? [TTS_MODEL, TTS_LITE_MODEL] : [TTS_LITE_MODEL];
  const candidateVoices: VoiceName[] =
    voiceName in CORE_VOICE_FALLBACK
      ? [voiceName, resolveFallbackCoreVoice(voiceName)]
      : [voiceName];

  let lastErr: unknown;
  for (const model of candidateModels) {
    for (const vName of candidateVoices) {
      try {
        const buf = await callGeminiTtsOnce(ai, model, text, style, vName);
        setCachedWav(cacheKey, buf);
        return { buffer: buf, cached: false, usedModel: model, usedVoice: vName };
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        // If quota exhausted on flagship model, break inner voice loop to try Lite model immediately
        if (/429|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
          break;
        }
        // If voice name wasn't accepted, continue inner loop to core fallback voice; otherwise retry once
        if (!/voice|400|INVALID_ARGUMENT|not found/i.test(msg)) {
          await new Promise((r) => setTimeout(r, 300));
        }
      }
    }
  }
  throw lastErr;
}

async function synthesizeDualSpeakerScene(
  ai: GoogleGenAI,
  lines: Array<{
    speaker: string;
    text: string;
    style: string;
    voiceName: VoiceName;
  }>,
): Promise<{ buffer: Buffer; cached: boolean }> {
  const speakerMap = new Map<string, VoiceName>();
  for (const l of lines) {
    if (!speakerMap.has(l.speaker)) {
      speakerMap.set(l.speaker, l.voiceName);
    }
  }
  if (speakerMap.size !== 2) {
    throw new Error('multiSpeakerVoiceConfig requiere exactamente 2 interlocutores.');
  }

  const cacheKey = buildAudioCacheKey({
    v: 2,
    kind: 'dual',
    model: TTS_MODEL,
    lines,
  });
  const cached = getCachedWav(cacheKey);
  if (cached) {
    return { buffer: cached, cached: true };
  }

  const speakerVoiceConfigs = Array.from(speakerMap.entries()).map(([speaker, voiceName]) => ({
    speaker,
    voiceConfig: {
      prebuiltVoiceConfig: { voiceName: resolveFallbackCoreVoice(voiceName) },
    },
  }));

  const parts = lines.map((line) => ({
    text: `${line.speaker}: ${line.text}`,
    speechMetadata: {
      speaker: line.speaker,
      style: line.style,
    },
  })) as unknown as Array<{ text: string }>;

  const response = await ai.models.generateContent({
    model: TTS_MODEL,
    contents: [
      {
        role: 'user',
        parts,
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        multiSpeakerVoiceConfig: {
          speakerVoiceConfigs,
        },
      },
    },
  });

  const candidate = response.candidates?.[0];
  const respParts = candidate?.content?.parts ?? [];
  for (const part of respParts) {
    const inline = (part as { inlineData?: { data?: string } }).inlineData;
    if (inline?.data) {
      const buf = Buffer.from(inline.data, 'base64');
      setCachedWav(cacheKey, buf);
      return { buffer: buf, cached: false };
    }
  }
  const finishReason = candidate?.finishReason ?? 'UNKNOWN';
  throw new Error(`El modelo dual no devolvió audio (motivo: ${finishReason}).`);
}

function extractErrorStatusAndMessage(err: unknown): {
  status: number;
  message: string;
} {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : 'Error inesperado al generar voz con Gemini API.';

  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return {
      status: 429,
      message:
        'Se alcanzó temporalmente el límite diario gratuito de Gemini TTS. Las voces locales expresivas y los audios ya guardados en caché siguen funcionando con normalidad.',
    };
  }
  return { status: 502, message: raw };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/voice-design/status', (_req: Request, res: Response) => {
    res.json({
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: TTS_MODEL,
      liteModel: TTS_LITE_MODEL,
      cacheCount: memAudioCache.size,
      voices: Object.fromEntries(
        Object.entries(ARCHETYPE_DEFAULTS).map(([key, def]) => [
          key,
          { voiceId: def.voiceId, voiceName: def.voiceName },
        ]),
      ),
    });
  });

  app.post('/api/voice-design/generate', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Falta la clave GEMINI_API_KEY en el servidor. Configúrala en Secrets para generar voces con Gemini API.',
      });
      return;
    }

    const {
      text,
      voicePrompt,
      voiceName,
      archetypeName,
      voiceId,
      characterId,
      actingInstruction,
      expressivity,
      rate,
      useLiteModel,
    } = (req.body ?? {}) as Record<string, unknown>;

    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'Debes escribir un texto para generar la voz.' });
      return;
    }
    if (text.length > 1600) {
      res.status(400).json({ error: 'El texto supera el límite de 1600 caracteres.' });
      return;
    }

    const charKey = typeof characterId === 'string' ? characterId : 'shrek';
    const def = ARCHETYPE_DEFAULTS[charKey] ?? ARCHETYPE_DEFAULTS.shrek;
    const baseStyle =
      typeof voicePrompt === 'string' && voicePrompt.trim()
        ? voicePrompt.trim().slice(0, 1200)
        : def.style;
    const chosenVoice = sanitizeVoiceName(voiceName, def.voiceName);
    const acting =
      typeof actingInstruction === 'string' && actingInstruction.trim()
        ? actingInstruction.trim().slice(0, 500)
        : def.defaultActingInstruction;
    const exprNum = typeof expressivity === 'number' ? expressivity : 0.8;
    const rateNum = charKey === 'narrador' ? 1.0 : (typeof rate === 'number' ? rate : def.rate);
    // Default to high-throughput gemini-3.8-flash-lite-tts unless flagship explicitly requested
    const model = useLiteModel === false ? TTS_MODEL : TTS_LITE_MODEL;

    const fullStyle = buildComposedStyle(baseStyle, acting, exprNum, rateNum, charKey);

    try {
      const { buffer, cached, usedModel, usedVoice } = await synthesizeSingleClip(
        ai,
        text.trim(),
        fullStyle,
        chosenVoice,
        model,
      );
      const audioBase64 = buffer.toString('base64');
      res.json({
        model: usedModel,
        voiceId: typeof voiceId === 'string' ? voiceId : def.voiceId,
        archetypeName: typeof archetypeName === 'string' ? archetypeName : '',
        voiceName: usedVoice,
        mimeType: 'audio/wav',
        cached,
        durationMs: estimateWavDurationMs(buffer),
        audioBase64,
        dataUrl: `data:audio/wav;base64,${audioBase64}`,
      });
    } catch (err) {
      const info = extractErrorStatusAndMessage(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  app.post('/api/voice-design/scene', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Falta la clave GEMINI_API_KEY en el servidor. Configúrala en Secrets para interpretar la escena con Gemini API.',
      });
      return;
    }

    const { mode, styleInstructions, script, profiles } = (req.body ?? {}) as {
      mode?: string;
      styleInstructions?: unknown;
      script?: unknown;
      profiles?: Record<
        string,
        {
          voicePrompt?: string;
          geminiVoiceName?: string;
          defaultActingInstruction?: string;
          expressivity?: number;
          rate?: number;
        }
      >;
    };

    if (typeof script !== 'string' || !script.trim()) {
      res.status(400).json({ error: 'El guion de escena no puede estar vacío.' });
      return;
    }
    if (script.length > 3500) {
      res.status(400).json({ error: 'El guion supera el límite de 3500 caracteres.' });
      return;
    }

    const cleanInstructions =
      typeof styleInstructions === 'string' && styleInstructions.trim()
        ? styleInstructions.trim().slice(0, 1200)
        : 'Actúa como un director y elenco de doblaje en español latinoamericano natural. No leas las acotaciones entre paréntesis; úsalas solo para modular el tono de voz.';

    try {
      if (mode === 'multi_cast') {
        const parsedLines = parseScriptLines(script).slice(0, 15);
        if (parsedLines.length === 0) {
          res.status(400).json({ error: 'No se encontraron líneas válidas en el guion.' });
          return;
        }

        const uniqueSpeakers = new Set(parsedLines.map((l) => l.characterKey));
        // Use native dual-speaker multiSpeakerVoiceConfig when exactly 2 distinct characters converse
        if (uniqueSpeakers.size === 2) {
          try {
            const dualLines = parsedLines.map((line) => {
              const fallback = ARCHETYPE_DEFAULTS[line.characterKey] ?? ARCHETYPE_DEFAULTS.narrador;
              const custom = profiles?.[line.characterKey];
              const voiceName = sanitizeVoiceName(custom?.geminiVoiceName, fallback.voiceName);
              const baseStyle =
                typeof custom?.voicePrompt === 'string' && custom.voicePrompt.trim()
                  ? custom.voicePrompt.trim()
                  : fallback.style;
              const style = buildComposedStyle(
                baseStyle,
                line.stageDirection || custom?.defaultActingInstruction || fallback.defaultActingInstruction,
                custom?.expressivity ?? 0.82,
                custom?.rate ?? 1.0,
              );
              return {
                speaker: line.speakerLabel,
                text: line.dialogue,
                style,
                voiceName,
              };
            });
            const { buffer, cached } = await synthesizeDualSpeakerScene(ai, dualLines);
            const audioBase64 = buffer.toString('base64');
            res.json({
              model: TTS_MODEL,
              mode: 'dual_speaker_native',
              lineCount: parsedLines.length,
              cached,
              mimeType: 'audio/wav',
              durationMs: estimateWavDurationMs(buffer),
              audioBase64,
              dataUrl: `data:audio/wav;base64,${audioBase64}`,
            });
            return;
          } catch {
            // Fall through gracefully to per-line stitched synthesis if dual-speaker config fails
          }
        }

        const clips: Buffer[] = [];
        const segments: Array<{
          index: number;
          speaker: string;
          characterId: string;
          text: string;
          startMs: number;
          endMs: number;
        }> = [];
        let cursorMs = 0;

        for (let i = 0; i < parsedLines.length; i++) {
          const line = parsedLines[i];
          const fallback = ARCHETYPE_DEFAULTS[line.characterKey] ?? ARCHETYPE_DEFAULTS.narrador;
          const customProfile = profiles?.[line.characterKey] as
            | {
                voicePrompt?: string;
                geminiVoiceName?: string;
                defaultActingInstruction?: string;
                expressivity?: number;
                rate?: number;
                pitch?: number;
                gender?: 'masculino' | 'femenino';
                register?: VoiceRegister;
              }
            | undefined;
          const baseStyle =
            typeof customProfile?.voicePrompt === 'string' && customProfile.voicePrompt.trim()
              ? customProfile.voicePrompt.trim()
              : fallback.style;
          const voiceName = sanitizeVoiceName(customProfile?.geminiVoiceName, fallback.voiceName);
          const fullStyle = buildComposedStyle(
            baseStyle,
            line.stageDirection || customProfile?.defaultActingInstruction || cleanInstructions,
            customProfile?.expressivity ?? 0.82,
            line.characterKey === 'narrador' ? 1.0 : (customProfile?.rate ?? fallback.rate),
            line.characterKey,
          );

          const { buffer: rawBuf } = await synthesizeSingleClip(
            ai,
            line.dialogue,
            fullStyle,
            voiceName,
            TTS_LITE_MODEL,
          );
          const sculptedBuf = Buffer.from(
            transformWavBuffer(new Uint8Array(rawBuf), {
              pitch: customProfile?.pitch ?? fallback.pitch,
              rate: customProfile?.rate ?? fallback.rate,
              gender: customProfile?.gender ?? fallback.gender,
              register: customProfile?.register ?? fallback.register,
            }),
          );
          const dur = estimateWavDurationMs(sculptedBuf);
          segments.push({
            index: i,
            speaker: line.speakerLabel,
            characterId: line.characterKey,
            text: line.dialogue,
            startMs: cursorMs,
            endMs: cursorMs + dur,
          });
          cursorMs += dur;
          clips.push(sculptedBuf);
        }

        const merged = mergeWavBuffersServer(clips);
        const audioBase64 = merged.toString('base64');
        res.json({
          model: TTS_LITE_MODEL,
          mode: 'multi_cast',
          lineCount: parsedLines.length,
          mimeType: 'audio/wav',
          durationMs: cursorMs,
          segments,
          audioBase64,
          dataUrl: `data:audio/wav;base64,${audioBase64}`,
        });
        return;
      }

      const fullPrompt = script.includes('[Guion]')
        ? `${cleanInstructions}\n${script.trim()}`
        : `${cleanInstructions}\n[Guion]\n${script.trim()}`;

      const { buffer, cached, usedModel } = await synthesizeSingleClip(
        ai,
        fullPrompt,
        'Director y narrador principal con identidad vocal fija (Charon, cálida y ritmo oral fluido). Da a cada personaje un cambio notorio pero orgánico según su género, registro, ritmo y calidez. Lee únicamente los diálogos; jamás leas nombres de personajes ni texto entre paréntesis o corchetes.',
        'Charon',
        TTS_MODEL,
      );
      const audioBase64 = buffer.toString('base64');
      res.json({
        model: usedModel,
        mode: 'single_actor',
        cached,
        mimeType: 'audio/wav',
        durationMs: estimateWavDurationMs(buffer),
        audioBase64,
        dataUrl: `data:audio/wav;base64,${audioBase64}`,
      });
    } catch (err) {
      const info = extractErrorStatusAndMessage(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  app.post('/api/voice-design/compare-all', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Falta la clave GEMINI_API_KEY en el servidor. Usa el modo comparativo local en el Estudio de Voces o configura GEMINI_API_KEY.',
      });
      return;
    }

    const { lines, profiles } = (req.body ?? {}) as {
      lines?: Array<{
        characterId: string;
        voiceId?: string;
        speakerName?: string;
        text: string;
        actingInstruction?: string;
      }>;
      profiles?: Record<
        string,
        {
          voiceId?: string;
          voicePrompt?: string;
          geminiVoiceName?: string;
          defaultActingInstruction?: string;
          expressivity?: number;
          rate?: number;
          pitch?: number;
          gender?: 'masculino' | 'femenino';
          register?: VoiceRegister;
        }
      >;
    };

    if (!Array.isArray(lines) || lines.length === 0) {
      res.status(400).json({ error: 'Se requiere la lista de líneas comparativas.' });
      return;
    }

    try {
      const clips: Buffer[] = [];
      const segments: Array<{
        characterId: string;
        voiceId: string;
        speakerName: string;
        text: string;
        startMs: number;
        endMs: number;
        cached: boolean;
      }> = [];
      let cursorMs = 0;

      for (const item of lines.slice(0, 13)) {
        const charKey = item.characterId in ARCHETYPE_DEFAULTS ? item.characterId : 'narrador';
        const fallback = ARCHETYPE_DEFAULTS[charKey];
        const custom = profiles?.[charKey];
        const voiceName = sanitizeVoiceName(custom?.geminiVoiceName, fallback.voiceName);
        const baseStyle =
          typeof custom?.voicePrompt === 'string' && custom.voicePrompt.trim()
            ? custom.voicePrompt.trim()
            : fallback.style;
        const acting =
          item.actingInstruction ||
          custom?.defaultActingInstruction ||
          fallback.defaultActingInstruction;
        const fullStyle = buildComposedStyle(
          baseStyle,
          acting,
          custom?.expressivity ?? 0.85,
          charKey === 'narrador' ? 1.0 : (custom?.rate ?? fallback.rate),
          charKey,
        );

        const { buffer: rawBuf, cached } = await synthesizeSingleClip(
          ai,
          item.text.trim(),
          fullStyle,
          voiceName,
          TTS_LITE_MODEL,
        );
        const sculptedBuf = Buffer.from(
          transformWavBuffer(new Uint8Array(rawBuf), {
            pitch: custom?.pitch ?? fallback.pitch,
            rate: custom?.rate ?? fallback.rate,
            gender: custom?.gender ?? fallback.gender,
            register: custom?.register ?? fallback.register,
          }),
        );
        const dur = estimateWavDurationMs(sculptedBuf);
        segments.push({
          characterId: charKey,
          voiceId: item.voiceId || custom?.voiceId || fallback.voiceId,
          speakerName: item.speakerName || charKey,
          text: item.text.trim(),
          startMs: cursorMs,
          endMs: cursorMs + dur,
          cached,
        });
        cursorMs += dur;
        clips.push(sculptedBuf);
      }

      const merged = mergeWavBuffersServer(clips);
      const audioBase64 = merged.toString('base64');
      res.json({
        model: TTS_LITE_MODEL,
        mimeType: 'audio/wav',
        totalDurationMs: cursorMs,
        segments,
        audioBase64,
        dataUrl: `data:audio/wav;base64,${audioBase64}`,
      });
    } catch (err) {
      const info = extractErrorStatusAndMessage(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  app.post('/api/dialogue/generate', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Falta la clave GEMINI_API_KEY en el servidor. Configúrala en Secrets para generar diálogos dinámicos con Gemini.',
      });
      return;
    }

    const {
      characterId,
      speakerDisplayName,
      stationTitle,
      stationKind,
      stationContext,
      stereotypeFocus,
      interactionCount,
    } = (req.body ?? {}) as Record<string, unknown>;

    const validCharKey =
      typeof characterId === 'string' && characterId in ARCHETYPE_DEFAULTS
        ? characterId
        : 'shrek';
    const def = ARCHETYPE_DEFAULTS[validCharKey];
    const cleanSpeaker =
      typeof speakerDisplayName === 'string' && speakerDisplayName.trim()
        ? speakerDisplayName.trim().slice(0, 60)
        : validCharKey;
    const cleanTitle =
      typeof stationTitle === 'string' ? stationTitle.trim().slice(0, 140) : 'Muy Muy Lejano';
    const cleanContext =
      typeof stationContext === 'string' ? stationContext.trim().slice(0, 600) : '';
    const countNum = typeof interactionCount === 'number' ? interactionCount : 1;

    try {
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `Genera UNA intervención breve (2 a 3 oraciones, máximo 240 caracteres) en español latinoamericano natural del personaje "${cleanSpeaker}" (${validCharKey}) para un recorrido educativo sobre Shrek y los estereotipos.
Estación actual: ${cleanTitle} (${String(stationKind ?? 'historia')}).
Contexto educativo: ${cleanContext}
Enfoque temático: ${String(stereotypeFocus ?? 'belleza, raza y clase social')}.
Número de interacción del estudiante en esta estación: ${countNum} (haz que varíe y reaccione de forma fresca sin repetir frases típicas).
Mantén la personalidad fiel del personaje de Shrek y devuelve JSON válido.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Eres guionista pedagógico y director de voces de Shrek en español latinoamericano natural. Nunca rompas personaje ni incluyas acotaciones dentro del texto del diálogo.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              dialogue: {
                type: Type.STRING,
                description: 'Diálogo directo en español latinoamericano natural, sin acotaciones entre paréntesis.',
              },
              actingInstruction: {
                type: Type.STRING,
                description: 'Breve dirección actoral para voz TTS.',
              },
            },
            required: ['dialogue', 'actingInstruction'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        dialogue?: string;
        actingInstruction?: string;
      };
      if (!parsed.dialogue || !parsed.dialogue.trim()) {
        throw new Error('Gemini no devolvió un diálogo válido.');
      }

      res.json({
        characterId: validCharKey,
        speakerName: cleanSpeaker,
        dialogue: parsed.dialogue.trim(),
        actingInstruction:
          parsed.actingInstruction?.trim() || def.defaultActingInstruction,
      });
    } catch (err) {
      const info = extractErrorStatusAndMessage(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  app.post('/api/transmedia/titles', async (req: Request, res: Response) => {
    const { groupId, productType, stereotype, characters, studentIdeas } = (req.body ?? {}) as {
      groupId?: string;
      productType?: string;
      stereotype?: string;
      characters?: string[];
      studentIdeas?: string;
    };

    if (typeof groupId !== 'string' || !groupId.trim()) {
      res.status(400).json({ error: 'Ingresa el identificador de grupo antes de sugerir títulos.' });
      return;
    }

    const allowedStereotypes: Record<string, string> = {
      belleza: 'Estereotipos de belleza',
      raza: 'Racialización y alteridad',
      clase_social: 'Estereotipos de clase social',
      genero: 'Estereotipos de género',
    };
    const stereoKey =
      typeof stereotype === 'string' && stereotype in allowedStereotypes ? stereotype : 'belleza';
    const selectedChars = Array.isArray(characters)
      ? characters.filter((c) => typeof c === 'string' && c in ARCHETYPE_DEFAULTS).slice(0, 5)
      : ['shrek', 'fiona'];
    const ideasSnippet = (studentIdeas ?? '').trim().slice(0, 600);
    const isPoster = productType === 'poster';

    const deterministicTitles = isPoster
      ? [
          `Muy Muy Lejano sin etiquetas (${groupId.trim()})`,
          `Más allá del espejo · ${allowedStereotypes[stereoKey]}`,
          `Descubre el reino real con ${groupId.trim()}`,
        ]
      : [
          `Muy Muy Lejano al aire (${groupId.trim()})`,
          `Cambia la mirada · ${allowedStereotypes[stereoKey]}`,
          `¡Visita Muy Muy Lejano sin prejuicios!`,
        ];

    const ai = getGeminiClient();
    if (!ai) {
      res.json({ titles: deterministicTitles, source: 'deterministic_template' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `Propón exactamente 3 títulos creativos, breves y memorables en español latinoamericano para ${
          isPoster ? 'una pieza publicitaria tipo banner que promociona el Reino de Muy Muy Lejano' : 'una cuña radial educativa que promociona el Reino de Muy Muy Lejano'
        } del proyecto "Shrek: Un Reino sin Etiquetas".
Grupo: ${groupId.trim()}
Estereotipo a cuestionar: ${allowedStereotypes[stereoKey]}
Personajes: ${selectedChars.join(', ')}
Ideas propias del grupo: ${ideasSnippet || 'Invitar a visitar Muy Muy Lejano cuestionando estereotipos y valorando la diversidad.'}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titles: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['titles'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim()) as { titles?: string[] };
      const clean = (parsed.titles ?? [])
        .map((t) => (typeof t === 'string' ? t.trim() : ''))
        .filter(Boolean)
        .slice(0, 3);
      res.json({
        titles: clean.length > 0 ? clean : deterministicTitles,
        source: 'gemini',
      });
    } catch {
      res.json({ titles: deterministicTitles, source: 'deterministic_template' });
    }
  });

  app.post('/api/transmedia/radio', async (req: Request, res: Response) => {
    const {
      groupId,
      stereotype,
      characters,
      stationSummary,
      studentIdeas,
      customTitle,
      narrativeStyle,
    } = (req.body ?? {}) as {
      groupId?: string;
      stereotype?: string;
      characters?: string[];
      stationSummary?: string;
      studentIdeas?: string;
      customTitle?: string;
      narrativeStyle?: string;
    };

    if (typeof groupId !== 'string' || !groupId.trim()) {
      res.status(400).json({ error: 'Debes indicar tu identificador de grupo (ej. Grupo1).' });
      return;
    }

    const cleanGroup = groupId.trim().slice(0, 48);
    const allowedStereotypes: Record<string, string> = {
      belleza: 'Estereotipos de belleza e ideales físicos impuestos',
      raza: 'Estereotipos de racialización, especie y alteridad',
      clase_social: 'Estereotipos de clase social, títulos y estatus económico',
      genero: 'Estereotipos de género y roles asignados',
    };
    const stereoKey =
      typeof stereotype === 'string' && stereotype in allowedStereotypes
        ? stereotype
        : 'belleza';
    const selectedChars = Array.isArray(characters)
      ? characters.filter((c) => typeof c === 'string' && c in ARCHETYPE_DEFAULTS).slice(0, 5)
      : ['shrek', 'burro'];
    if (selectedChars.length === 0) selectedChars.push('shrek', 'burro');

    const cleanIdeas = (studentIdeas ?? '').trim().slice(0, 800);
    const cleanTitle = (customTitle ?? '').trim().slice(0, 120);
    const styleLabel = (narrativeStyle ?? 'humor_critico').trim();

    const countLineWords = (lines: Array<{ text: string }>) =>
      lines.reduce((acc, l) => acc + (l.text.trim() ? l.text.trim().split(/\s+/).length : 0), 0);

    const clampRadioLinesToWindow = <
      T extends { characterId: string; speakerName: string; actingInstruction: string; text: string },
    >(
      inputLines: T[],
    ): { lines: T[]; wordCount: number } => {
      const cloned = inputLines.map((l) => ({ ...l, text: l.text.trim() })).filter((l) => l.text);
      let total = countLineWords(cloned);

      // Trim longest lines cleanly if exceeding 70 words
      while (total > 70 && cloned.length > 0) {
        let longestIdx = 0;
        let maxW = 0;
        cloned.forEach((l, i) => {
          const w = l.text.split(/\s+/).length;
          if (w > maxW) {
            maxW = w;
            longestIdx = i;
          }
        });
        const words = cloned[longestIdx].text.split(/\s+/);
        if (words.length <= 5) break;
        const removeCount = Math.min(total - 68, words.length - 5);
        const kept = words.slice(0, words.length - removeCount).join(' ').replace(/[,:;]+$/, '');
        cloned[longestIdx].text = /[.!?]$/.test(kept) ? kept : `${kept}.`;
        total = countLineWords(cloned);
      }

      // Pad slightly if under 30 words
      if (total < 30) {
        cloned.push({
          characterId: 'narrador',
          speakerName: 'Narrador',
          actingInstruction: ARCHETYPE_DEFAULTS.narrador.defaultActingInstruction,
          text: '¡Visita Muy Muy Lejano y descubre un reino libre de etiquetas y prejuicios! ¿Y tú, cómo eliges mirar hoy?',
        } as T);
        total = countLineWords(cloned);
      }

      return { lines: cloned, wordCount: total };
    };

    const buildFallbackRadio = () => {
      const lead = selectedChars[0] ?? 'shrek';
      const second = selectedChars[1] ?? lead;
      const ideaPhrase = cleanIdeas
        ? cleanIdeas.split(/[.!?]/)[0].trim().split(/\s+/).slice(0, 14).join(' ')
        : '';
      const rawLines = [
        {
          characterId: 'narrador',
          speakerName: 'Narrador',
          actingInstruction: ARCHETYPE_DEFAULTS.narrador.defaultActingInstruction,
          text: `¡Visita Muy Muy Lejano! Desde el pantano hasta Duloc, dejamos atrás los prejuicios sobre ${allowedStereotypes[stereoKey].toLowerCase()}.`,
        },
        {
          characterId: lead,
          speakerName: CHARACTER_DISPLAY_NAMES[lead] || lead,
          actingInstruction: ARCHETYPE_DEFAULTS[lead].defaultActingInstruction,
          text: ideaPhrase
            ? `${ideaPhrase}. Aquí cada personaje vale por quién es, no por una etiqueta.`
            : 'Nuestras chimichangas, clases y sonrisas te esperan sin juzgar tu apariencia ni tu origen.',
        },
        {
          characterId: second,
          speakerName: CHARACTER_DISPLAY_NAMES[second] || second,
          actingInstruction: ARCHETYPE_DEFAULTS[second].defaultActingInstruction,
          text: '¿Y si hoy miras más allá de los cuentos de siempre? ¡Te esperamos en Muy Muy Lejano!',
        },
      ];
      const { lines, wordCount } = clampRadioLinesToWindow(rawLines);
      const title = cleanTitle || `Muy Muy Lejano sin Etiquetas · ${cleanGroup}`;
      const slogan = 'Visita Muy Muy Lejano: donde las historias se viven sin prejuicios.';
      const fullScriptText = lines.map((l) => `${l.speakerName}: ${l.text}`).join('\n');
      return {
        groupId: cleanGroup,
        campaignName: `Campaña ${cleanGroup} · Reino sin Etiquetas`,
        stereotype: stereoKey,
        characters: selectedChars,
        studentIdeas: cleanIdeas,
        narrativeStyle: styleLabel,
        title,
        introNarration: lines[0].text,
        fullScriptText,
        sfxCues: [
          '[SFX: Fanfarria breve de bienvenida al reino (2 s)]',
          '[SFX: Ambiente alegre de mercado y chimichangas]',
        ],
        musicSuggestion:
          'Música acústica alegre y de aventura fantástica en volumen suave (-18 dB bajo la voz)',
        montageNotes:
          '1) Abre con fanfarria suave 2 segundos; 2) Baja música a fondo claro para que las voces se entiendan nítidamente; 3) Inserta efecto de mercado entre la intervención 1 y 2; 4) Cierra en 25–30 segundos con subida breve de música.',
        criticalMessage:
          cleanIdeas ||
          `Cuestionar los ${allowedStereotypes[stereoKey].toLowerCase()} invita a visitar y valorar Muy Muy Lejano con respeto.`,
        slogan,
        reflectionCall: 'Y tú, ¿qué prejuicio vas a dejar atrás al visitar el reino?',
        durationHint: '25 a 30 segundos',
        wordCount,
        lines,
        source: 'deterministic_template',
      };
    };

    const ai = getGeminiClient();
    if (!ai) {
      res.json(buildFallbackRadio());
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `Crea una CUÑA RADIAL educativa y creativa para promocionar el Reino de Muy Muy Lejano (el puesto de chimichangas del Ogro Cocinillas, las clases de Shrek o visitas al Castillo de Duloc), cuestionando el estereotipo elegido.
Grupo estudiantil: ${cleanGroup}
Estereotipo a cuestionar: "${allowedStereotypes[stereoKey]}"
Estilo narrativo: ${styleLabel}
Título propuesto por el grupo: ${cleanTitle || '(genera uno atractivo y breve)'}
Idea y postura propia del grupo (úsalas directamente en el guion): ${cleanIdeas || 'Promover el reino cuestionando estereotipos con respeto.'}
Personajes seleccionados (usa SOLO estos characterId o "narrador"): ${selectedChars.join(', ')}
Contexto: ${(stationSummary ?? '').slice(0, 350)}

REGLAS OBLIGATORIAS DE EXTENSIÓN:
- El texto total hablado sumando todas las líneas ("lines") DEBE tener ESTRICTAMENTE entre 38 y 62 palabras (nunca menos de 30 ni más de 70 palabras).
- Duración estimada obligatoria: "25 a 30 segundos".
- Incluye 3 o 4 intervenciones cortas, participación coherente de los personajes elegidos, promoción de Muy Muy Lejano, cuestionamiento del estereotipo y una pregunta o invitación final que haga reflexionar al oyente.
- Incluye sugerencia de música de fondo suave, efectos sonoros que no tapen la voz e indicaciones claras de montaje.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Eres productor creativo de radio educativa y guionista de Shrek en español latinoamericano. Cumple estrictamente el rango de 30 a 70 palabras totales en las líneas habladas. Devuelve JSON válido.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              campaignName: { type: Type.STRING },
              title: { type: Type.STRING },
              introNarration: { type: Type.STRING },
              sfxCues: { type: Type.ARRAY, items: { type: Type.STRING } },
              musicSuggestion: { type: Type.STRING },
              montageNotes: { type: Type.STRING },
              criticalMessage: { type: Type.STRING },
              slogan: { type: Type.STRING },
              reflectionCall: { type: Type.STRING },
              durationHint: { type: Type.STRING },
              lines: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    characterId: { type: Type.STRING },
                    speakerName: { type: Type.STRING },
                    actingInstruction: { type: Type.STRING },
                    text: { type: Type.STRING },
                  },
                  required: ['characterId', 'speakerName', 'actingInstruction', 'text'],
                },
              },
            },
            required: [
              'campaignName',
              'title',
              'introNarration',
              'sfxCues',
              'musicSuggestion',
              'montageNotes',
              'criticalMessage',
              'slogan',
              'reflectionCall',
              'durationHint',
              'lines',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        campaignName?: string;
        title?: string;
        introNarration?: string;
        sfxCues?: string[];
        musicSuggestion?: string;
        montageNotes?: string;
        criticalMessage?: string;
        slogan?: string;
        reflectionCall?: string;
        durationHint?: string;
        lines?: Array<{
          characterId?: string;
          speakerName?: string;
          actingInstruction?: string;
          text?: string;
        }>;
      };

      const mappedLines = (parsed.lines ?? [])
        .filter((l) => l && typeof l.text === 'string' && l.text.trim())
        .slice(0, 5)
        .map((l, idx) => {
          const cid =
            l.characterId && l.characterId in ARCHETYPE_DEFAULTS
              ? l.characterId
              : selectedChars[idx % selectedChars.length];
          return {
            characterId: cid,
            speakerName: l.speakerName?.trim() || CHARACTER_DISPLAY_NAMES[cid] || cid,
            actingInstruction:
              cid === 'narrador'
                ? ARCHETYPE_DEFAULTS.narrador.defaultActingInstruction
                : l.actingInstruction?.trim() || ARCHETYPE_DEFAULTS[cid].defaultActingInstruction,
            text: l.text!.trim(),
          };
        });

      if (mappedLines.length === 0) {
        res.json(buildFallbackRadio());
        return;
      }

      const { lines: safeLines, wordCount } = clampRadioLinesToWindow(mappedLines);
      const fullScriptText = safeLines.map((l) => `${l.speakerName}: ${l.text}`).join('\n');

      res.json({
        groupId: cleanGroup,
        campaignName: parsed.campaignName?.trim() || `Campaña ${cleanGroup} · Reino sin Etiquetas`,
        stereotype: stereoKey,
        characters: selectedChars,
        studentIdeas: cleanIdeas,
        narrativeStyle: styleLabel,
        title: cleanTitle || parsed.title?.trim() || `Muy Muy Lejano sin Etiquetas · ${cleanGroup}`,
        introNarration: parsed.introNarration?.trim() || safeLines[0].text,
        fullScriptText,
        sfxCues: Array.isArray(parsed.sfxCues) ? parsed.sfxCues.slice(0, 4) : [],
        musicSuggestion:
          parsed.musicSuggestion?.trim() ||
          'Música acústica alegre y envolvente a bajo volumen para no tapar la voz',
        montageNotes:
          parsed.montageNotes?.trim() ||
          'Inicia con 2 s de sintonía, baja la música de fondo durante las voces, intercala efectos breves entre frases y cierra en 25–30 segundos.',
        criticalMessage:
          parsed.criticalMessage?.trim() || 'Cuestionemos las etiquetas antes de juzgar.',
        slogan: parsed.slogan?.trim() || 'Visita Muy Muy Lejano sin prejuicios.',
        reflectionCall:
          parsed.reflectionCall?.trim() || '¿Y tú, qué etiqueta vas a cuestionar hoy?',
        durationHint: '25 a 30 segundos',
        wordCount,
        lines: safeLines,
        source: 'gemini',
      });
    } catch {
      res.json(buildFallbackRadio());
    }
  });

  app.post('/api/transmedia/poster', async (req: Request, res: Response) => {
    const {
      groupId,
      stereotype,
      characters,
      stationSummary,
      studentIdeas,
      customTitle,
      colorScheme,
      graphicStyle,
      layoutStyle,
      characterPlacement,
      typography,
      motif,
      backgroundImageUrl,
      aspectMode,
    } = (req.body ?? {}) as {
      groupId?: string;
      stereotype?: string;
      characters?: string[];
      stationSummary?: string;
      studentIdeas?: string;
      customTitle?: string;
      colorScheme?: {
        bgTop?: string;
        bgBottom?: string;
        accent?: string;
        ink?: string;
        badgeBg?: string;
      };
      graphicStyle?: string;
      layoutStyle?: string;
      characterPlacement?: string;
      typography?: string;
      motif?: string;
      backgroundImageUrl?: string;
      aspectMode?: 'banner' | 'cartel';
    };

    if (typeof groupId !== 'string' || !groupId.trim()) {
      res.status(400).json({ error: 'Debes indicar tu identificador de grupo (ej. Grupo1).' });
      return;
    }

    const cleanGroup = groupId.trim().slice(0, 48);
    const allowedStereotypes: Record<string, string> = {
      belleza: 'Estereotipos de belleza e ideales físicos impuestos',
      raza: 'Estereotipos de racialización, especie y alteridad',
      clase_social: 'Estereotipos de clase social, títulos y estatus económico',
      genero: 'Estereotipos de género y roles asignados',
    };
    const stereoKey =
      typeof stereotype === 'string' && stereotype in allowedStereotypes
        ? stereotype
        : 'belleza';
    const selectedChars = Array.isArray(characters)
      ? characters.filter((c) => typeof c === 'string' && c in ARCHETYPE_DEFAULTS).slice(0, 5)
      : ['fiona', 'shrek'];
    if (selectedChars.length === 0) selectedChars.push('fiona', 'shrek');

    const cleanIdeas = (studentIdeas ?? '').trim().slice(0, 800);
    const cleanTitle = (customTitle ?? '').trim().slice(0, 100);
    const validMotifs = new Set(['mirror', 'crown', 'swamp', 'lantern', 'scroll']);
    const chosenMotif = validMotifs.has(motif ?? '') ? motif! : 'mirror';
    const safeHex = (val: unknown, fallback: string) =>
      typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;

    const preferredPalette = {
      bgTop: safeHex(colorScheme?.bgTop, '#1f422b'),
      bgBottom: safeHex(colorScheme?.bgBottom, '#122217'),
      accent: safeHex(colorScheme?.accent, '#e8b944'),
      ink: safeHex(colorScheme?.ink, '#faf3e1'),
      badgeBg: safeHex(colorScheme?.badgeBg, '#7a4f1b'),
    };

    const buildFallbackPoster = () => ({
      groupId: cleanGroup,
      campaignName: `Campaña ${cleanGroup} · Reino sin Etiquetas`,
      stereotype: stereoKey,
      characters: selectedChars,
      studentIdeas: cleanIdeas,
      headline: cleanTitle || '¡VEN A MUY MUY LEJANO SIN ETIQUETAS!',
      slogan: 'Descubre un reino donde cada historia vale más allá de los prejuicios.',
      bodyMessage:
        cleanIdeas.slice(0, 140) ||
        `En Muy Muy Lejano, ${cleanGroup} desafía los ${allowedStereotypes[stereoKey].toLowerCase()} e invita a disfrutar del reino con respeto.`,
      characterQuote: '«La verdadera magia empieza cuando miras sin prejuicios.»',
      motif: chosenMotif,
      graphicStyle: graphicStyle || 'ilustracion_cuento',
      layoutStyle: layoutStyle || 'hero_top',
      characterPlacement: characterPlacement || 'center',
      typography: typography || 'classic_serif',
      backgroundImageUrl: typeof backgroundImageUrl === 'string' ? backgroundImageUrl : '',
      aspectMode: aspectMode === 'cartel' ? 'cartel' : 'banner',
      palette: preferredPalette,
      source: 'deterministic_template',
    });

    const ai = getGeminiClient();
    if (!ai) {
      res.json(buildFallbackPoster());
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: TEXT_MODEL,
        contents: `Diseña los textos y el concepto editorial de una PIEZA PUBLICITARIA TIPO BANNER para el grupo "${cleanGroup}" que promociona el Reino de Muy Muy Lejano (chimichangas del Ogro Cocinillas, clases de Shrek o Castillo de Duloc) y cuestiona estereotipos.
Personajes seleccionados: ${selectedChars.join(', ')}
Estereotipo cuestionado: "${allowedStereotypes[stereoKey]}"
Estilo gráfico: ${graphicStyle || 'ilustracion_cuento'}
Título deseado por el grupo: ${cleanTitle || '(genera uno publicitario potente de máximo 8 palabras)'}
Ideas propias del grupo (intégrelas directamente en el mensaje central y el eslogan): ${cleanIdeas || 'Promocionar Muy Muy Lejano desafiando prejuicios con respeto y diversidad.'}
Contexto de la estación: ${(stationSummary ?? '').slice(0, 350)}
Devuelve titular breve de impacto (máximo 8 palabras), eslogan anti-prejuicios (máximo 12 palabras), mensaje principal promocional (máximo 24 palabras), frase breve de un personaje elegido y paleta de colores contrastada.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Eres director de arte y redactor publicitario pedagógico de campañas en el universo de Shrek en español latinoamericano. Devuelve JSON válido.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              slogan: { type: Type.STRING },
              bodyMessage: { type: Type.STRING },
              characterQuote: { type: Type.STRING },
              motif: {
                type: Type.STRING,
                description: 'Uno de: mirror, crown, swamp, lantern, scroll',
              },
              palette: {
                type: Type.OBJECT,
                properties: {
                  bgTop: { type: Type.STRING },
                  bgBottom: { type: Type.STRING },
                  accent: { type: Type.STRING },
                  ink: { type: Type.STRING },
                  badgeBg: { type: Type.STRING },
                },
                required: ['bgTop', 'bgBottom', 'accent', 'ink', 'badgeBg'],
              },
            },
            required: ['headline', 'slogan', 'bodyMessage', 'characterQuote', 'motif', 'palette'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        headline?: string;
        slogan?: string;
        bodyMessage?: string;
        characterQuote?: string;
        motif?: string;
        palette?: {
          bgTop?: string;
          bgBottom?: string;
          accent?: string;
          ink?: string;
          badgeBg?: string;
        };
      };

      res.json({
        groupId: cleanGroup,
        campaignName: `Campaña ${cleanGroup} · Reino sin Etiquetas`,
        stereotype: stereoKey,
        characters: selectedChars,
        studentIdeas: cleanIdeas,
        headline: cleanTitle || parsed.headline?.trim() || '¡VEN A MUY MUY LEJANO SIN ETIQUETAS!',
        slogan:
          parsed.slogan?.trim() || 'Descubre un reino donde ninguna etiqueta define tu valor.',
        bodyMessage:
          parsed.bodyMessage?.trim() ||
          'En Muy Muy Lejano celebramos la diversidad más allá de las apariencias, el origen, el género o la clase social.',
        characterQuote:
          parsed.characterQuote?.trim() ||
          '«Somos mucho más que la primera impresión.»',
        motif: validMotifs.has(motif ?? '') ? motif : validMotifs.has(parsed.motif ?? '') ? parsed.motif : 'mirror',
        graphicStyle: graphicStyle || 'ilustracion_cuento',
        layoutStyle: layoutStyle || 'hero_top',
        characterPlacement: characterPlacement || 'center',
        typography: typography || 'classic_serif',
        backgroundImageUrl: typeof backgroundImageUrl === 'string' ? backgroundImageUrl : '',
        aspectMode: aspectMode === 'cartel' ? 'cartel' : 'banner',
        palette: colorScheme
          ? preferredPalette
          : {
              bgTop: safeHex(parsed.palette?.bgTop, '#1f422b'),
              bgBottom: safeHex(parsed.palette?.bgBottom, '#122217'),
              accent: safeHex(parsed.palette?.accent, '#e8b944'),
              ink: safeHex(parsed.palette?.ink, '#faf3e1'),
              badgeBg: safeHex(parsed.palette?.badgeBg, '#7a4f1b'),
            },
        source: 'gemini',
      });
    } catch {
      res.json(buildFallbackPoster());
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build no encontrado. Ejecuta npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor Shrek Transmedia escuchando en http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('No se pudo iniciar el servidor:', err);
  process.exit(1);
});
