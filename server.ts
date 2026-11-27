import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { transformWavBuffer } from './src/audio/pitchProcessor.ts';
import { CHARACTER_REGISTRY } from './src/data/characterRegistry.ts';
import type { CharacterId, VoiceRegister } from './src/types/story.ts';

const PORT = Number(process.env.PORT || 3000);
const TEXT_MODEL = 'gemini-4-hydrogen';
const TEXT_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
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

  const callGeminiStructuredJson = async <T>(params: {
    contents: string;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
    validate: (raw: unknown) => T | null;
    timeoutMs?: number;
  }): Promise<{ ok: true; data: T } | { ok: false; status: number; code: string; error: string }> => {
    const ai = getGeminiClient();
    if (!ai) {
      return {
        ok: false,
        status: 503,
        code: 'AI_NOT_CONFIGURED',
        error:
          'El servicio de generación con Gemini no está configurado en este servidor. Tus elecciones y tu texto siguen disponibles.',
      };
    }

    const timeoutMs = params.timeoutMs ?? 20_000;
    const maxAttempts = 2;
    let lastError: unknown;

    const stripJsonFences = (txt: string) =>
      txt
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

    const runWithModel = async (
      modelName: string,
      thinkingLevel: ThinkingLevel,
      attemptTimeoutMs: number,
    ): Promise<T | null> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), attemptTimeoutMs);
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: params.contents,
          config: {
            abortSignal: controller.signal,
            thinkingConfig: { thinkingLevel },
            systemInstruction: params.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
          },
        });
        clearTimeout(timer);

        const rawText = (response.text ?? '').trim();
        let parsedJson: unknown = null;
        if (rawText) {
          try {
            parsedJson = JSON.parse(stripJsonFences(rawText));
          } catch {
            parsedJson = null;
          }
        }

        const validated = parsedJson ? params.validate(parsedJson) : null;
        if (validated) {
          return validated;
        }

        console.warn('[GeminiStructuredJson] Primary validation failed', {
          modelName,
          hasRawText: Boolean(rawText),
          parsedOk: Boolean(parsedJson),
          rawPreview: rawText.slice(0, 320),
        });

        // One controlled repair attempt if Gemini returned malformed or incomplete JSON
        if (rawText) {
          const repairController = new AbortController();
          const repairTimer = setTimeout(() => repairController.abort(), 16_000);
          try {
            const repaired = await ai.models.generateContent({
              model: modelName,
              contents: `Corrige y completa exclusivamente la estructura JSON solicitada sin omitir ningún campo requerido ni inventar personajes no autorizados. Respuesta previa incompleta:\n${rawText.slice(0, 2000)}`,
              config: {
                abortSignal: repairController.signal,
                thinkingConfig: { thinkingLevel },
                systemInstruction: `${params.systemInstruction} Responde únicamente con un objeto JSON válido acorde al esquema.`,
                responseMimeType: 'application/json',
                responseSchema: params.responseSchema,
              },
            });
            clearTimeout(repairTimer);
            const repairedText = (repaired.text ?? '').trim();
            if (repairedText) {
              const repairedObj = JSON.parse(stripJsonFences(repairedText));
              const validatedRepair = params.validate(repairedObj);
              if (validatedRepair) {
                return validatedRepair;
              }
            }
          } catch (repairErr) {
            clearTimeout(repairTimer);
            lastError = repairErr;
            console.warn('[GeminiStructuredJson] Repair error:', repairErr);
          }
        }

        return null;
      } catch (err) {
        clearTimeout(timer);
        throw err;
      }
    };

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await runWithModel(TEXT_MODEL, ThinkingLevel.LOW, timeoutMs);
        if (result) {
          return { ok: true, data: result };
        }
        lastError = new Error('La respuesta estructurada de Gemini no cumplió el esquema esperado.');
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`[GeminiStructuredJson] Attempt ${attempt} threw:`, msg);
        if (/429|RESOURCE_EXHAUSTED|quota/i.test(msg)) {
          try {
            const liteResult = await runWithModel(
              TEXT_FALLBACK_MODEL,
              ThinkingLevel.MINIMAL,
              18_000,
            );
            if (liteResult) {
              return { ok: true, data: liteResult };
            }
          } catch (liteErr) {
            lastError = liteErr;
            const liteMsg = liteErr instanceof Error ? liteErr.message : String(liteErr);
            console.warn('[GeminiStructuredJson] Fallback model threw:', liteMsg);
          }
          break;
        }
        const isTransient = /500|502|503|504|ETIMEDOUT|ECONNRESET|abort|timeout/i.test(msg);
        if (isTransient && attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 700 * attempt));
          continue;
        }
        break;
      }
    }

    const rawMsg = lastError instanceof Error ? lastError.message : String(lastError ?? '');
    console.error('[GeminiStructuredJson] All attempts failed:', rawMsg);
    if (/429|RESOURCE_EXHAUSTED|quota/i.test(rawMsg)) {
      return {
        ok: false,
        status: 429,
        code: 'RATE_LIMITED',
        error:
          'El servicio creativo está atendiendo muchas solicitudes en este momento. Espera unos segundos e inténtalo nuevamente; tus elecciones y tu texto siguen disponibles.',
      };
    }

    return {
      ok: false,
      status: 502,
      code: 'GENERATION_FAILED',
      error:
        'No fue posible generar tu producto en este momento. Tus elecciones y tu texto siguen disponibles. Puedes intentarlo nuevamente.',
    };
  };

  app.post('/api/transmedia/titles', async (req: Request, res: Response) => {
    const { groupId, productType, stereotype, characters, studentIdeas } = (req.body ?? {}) as {
      groupId?: string;
      productType?: string;
      stereotype?: string;
      characters?: string[];
      studentIdeas?: string;
    };

    if (typeof groupId !== 'string' || !groupId.trim()) {
      res.status(400).json({
        ok: false,
        code: 'VALIDATION_ERROR',
        error: 'Ingresa el identificador de grupo antes de sugerir títulos.',
      });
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
      ? characters.filter((c): c is CharacterId => typeof c === 'string' && c in CHARACTER_REGISTRY).slice(0, 4)
      : (['shrek', 'fiona'] as CharacterId[]);
    if (selectedChars.length === 0) selectedChars.push('shrek', 'fiona');
    const charDescriptions = selectedChars
      .map((cid) => `${CHARACTER_REGISTRY[cid].displayName} (${CHARACTER_REGISTRY[cid].role})`)
      .join(', ');
    const ideasSnippet = (studentIdeas ?? '').trim().slice(0, 600);
    const isPoster = productType === 'poster';

    const result = await callGeminiStructuredJson<{ titles: string[] }>({
      contents: `Propón exactamente 3 títulos creativos, breves y memorables en español latinoamericano para ${
        isPoster
          ? 'una pieza publicitaria tipo banner que promociona el Reino de Muy Muy Lejano'
          : 'una cuña radial educativa que promociona el Reino de Muy Muy Lejano'
      } del proyecto "Shrek: Un Reino sin Etiquetas".
Grupo: ${groupId.trim()}
Estereotipo a cuestionar: ${allowedStereotypes[stereoKey]}
Personajes seleccionados: ${charDescriptions}
Idea y postura original del grupo (consérvala como núcleo del título): ${
        ideasSnippet || 'Invitar a visitar Muy Muy Lejano cuestionando estereotipos y valorando la diversidad.'
      }`,
      systemInstruction:
        'Eres redactor creativo educativo en español latinoamericano. Genera 3 títulos distintos, concretos, libres de prejuicios y fieles a la idea del grupo.',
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
      validate: (raw) => {
        if (!raw || typeof raw !== 'object') return null;
        const obj = raw as { titles?: unknown };
        if (!Array.isArray(obj.titles)) return null;
        const clean = obj.titles
          .map((t) => (typeof t === 'string' ? t.trim() : ''))
          .filter(Boolean)
          .slice(0, 3);
        return clean.length > 0 ? { titles: clean } : null;
      },
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        code: result.code,
        error: result.error,
      });
      return;
    }

    res.json({
      ok: true,
      titles: result.data.titles,
      source: 'gemini',
    });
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
      res.status(400).json({
        ok: false,
        code: 'VALIDATION_ERROR',
        error: 'Debes indicar tu identificador de grupo (ej. Grupo1).',
      });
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
    const selectedChars: CharacterId[] = Array.isArray(characters)
      ? characters.filter((c): c is CharacterId => typeof c === 'string' && c in CHARACTER_REGISTRY).slice(0, 4)
      : ['shrek', 'burro'];
    if (selectedChars.length === 0) selectedChars.push('shrek', 'burro');

    const cleanIdeas = (studentIdeas ?? '').trim().slice(0, 900);
    const cleanTitle = (customTitle ?? '').trim().slice(0, 120);
    const styleLabel = (narrativeStyle ?? 'humor_critico').trim();
    const charContext = selectedChars
      .map(
        (cid) =>
          `- characterId="${cid}" | Nombre: ${CHARACTER_REGISTRY[cid].displayName} | Rol: ${CHARACTER_REGISTRY[cid].role} | Rasgo: ${CHARACTER_REGISTRY[cid].description}`,
      )
      .join('\n');

    const countLineWords = (lines: Array<{ text: string }>) =>
      lines.reduce((acc, l) => acc + (l.text.trim() ? l.text.trim().split(/\s+/).length : 0), 0);

    const clampRadioLinesToWindow = <
      T extends { characterId: string; speakerName: string; actingInstruction: string; text: string; pauseNote?: string },
    >(
      inputLines: T[],
    ): { lines: T[]; wordCount: number } => {
      const cloned = inputLines.map((l) => ({ ...l, text: l.text.trim() })).filter((l) => l.text);
      let total = countLineWords(cloned);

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
        const removeCount = Math.min(total - 66, words.length - 5);
        const kept = words.slice(0, words.length - removeCount).join(' ').replace(/[,:;]+$/, '');
        cloned[longestIdx].text = /[.!?]$/.test(kept) ? kept : `${kept}.`;
        total = countLineWords(cloned);
      }

      if (total < 30 && cloned.length > 0) {
        const closingCid = selectedChars[0] ?? 'narrador';
        cloned.push({
          characterId: closingCid,
          speakerName: CHARACTER_REGISTRY[closingCid].displayName,
          actingInstruction: ARCHETYPE_DEFAULTS[closingCid].defaultActingInstruction,
          text: '¡Visita Muy Muy Lejano y descubre un reino sin etiquetas! ¿Y tú, qué prejuicio dejas atrás hoy?',
          pauseNote: 'Pausa breve de cierre (0.5 s) antes de subir cortina musical.',
        } as T);
        total = countLineWords(cloned);
      }

      return { lines: cloned, wordCount: total };
    };

    const allowedCastSet = new Set<string>([...selectedChars, 'narrador']);

    const result = await callGeminiStructuredJson<{
      campaignName: string;
      title: string;
      communicativeGoal: string;
      introNarration: string;
      sfxCues: string[];
      musicSuggestion: string;
      montageNotes: string;
      criticalMessage: string;
      slogan: string;
      reflectionCall: string;
      durationHint: string;
      lines: Array<{
        characterId: CharacterId;
        speakerName: string;
        actingInstruction: string;
        text: string;
        pauseNote?: string;
      }>;
    }>({
      contents: `Actúa como productor creativo de radio educativa y guionista profesional en español latinoamericano.
Tu tarea NO es reemplazar la idea de los estudiantes, sino INTERPRETAR su postura e intención comunicativa y transformarla en una CUÑA RADIAL profesional, persuasiva, coherente y natural que promocione el Reino de Muy Muy Lejano (chimichangas del Ogro Cocinillas, clases de los jueves de Shrek, Castillo de Duloc) mientras cuestiona el estereotipo elegido.

DATOS DEL GRUPO:
- Grupo: ${cleanGroup}
- Estereotipo a cuestionar: "${allowedStereotypes[stereoKey]}"
- Estilo narrativo elegido: ${styleLabel}
- Título propuesto por el grupo: ${cleanTitle || '(crea uno memorable fiel a su idea)'}
- Idea y postura original del grupo (CONSERVA su postura, sentido e intención, elevando la calidad expresiva): ${
        cleanIdeas || 'Promover Muy Muy Lejano cuestionando este estereotipo con empatía y humor crítico.'
      }

PERSONAJES SELECCIONADOS POR EL GRUPO (usa ÚNICAMENTE estos personajes, más "narrador" solo si hace falta una apertura/cierre breve; NO inventes ni metas personajes no seleccionados):
${charContext}

CONTEXTO NARRATIVO DE LA ESTACIÓN: ${(stationSummary ?? '').slice(0, 350)}

REGLAS OBLIGATORIAS DE PRODUCCIÓN Y EXTENSIÓN:
1. Suma total de palabras habladas en "lines": ESTRICTAMENTE entre 38 y 64 palabras (rango válido 30–70 palabras). A velocidad natural de locución en español (~135-145 palabras/minuto) más micro-pausas orgánicas equivale a 25 a 30 segundos reales, SIN silencios artificiales.
2. Participación natural y fiel a la personalidad de cada personaje elegido (nunca caricaturas ofensivas ni discriminación).
3. Incluye: gancho inicial, desarrollo de la idea del grupo, cuestionamiento claro del estereotipo, promoción concreta de Muy Muy Lejano, eslogan memorable y mensaje final de reflexión.
4. Incluye dirección de audio: música de fondo sugerida (sin tapar voces), efectos sonoros específicos, notas de pausa por intervención e indicaciones claras de montaje.`,
      systemInstruction:
        'Eres productor creativo de radio educativa y director vocal de Shrek: Un Reino sin Etiquetas. Eleva la propuesta del estudiante respetando su idea original. Devuelve únicamente JSON válido conforme al esquema.',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          campaignName: { type: Type.STRING },
          title: { type: Type.STRING },
          communicativeGoal: { type: Type.STRING },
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
                pauseNote: { type: Type.STRING },
              },
              required: ['characterId', 'speakerName', 'actingInstruction', 'text'],
            },
          },
        },
        required: [
          'campaignName',
          'title',
          'communicativeGoal',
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
      validate: (raw) => {
        if (!raw || typeof raw !== 'object') return null;
        const p = raw as Record<string, unknown>;
        const reqStr = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
        const campaignName = reqStr(p.campaignName);
        const title = cleanTitle || reqStr(p.title);
        const communicativeGoal = reqStr(p.communicativeGoal);
        const introNarration = reqStr(p.introNarration);
        const musicSuggestion = reqStr(p.musicSuggestion);
        const montageNotes = reqStr(p.montageNotes);
        const criticalMessage = reqStr(p.criticalMessage);
        const slogan = reqStr(p.slogan);
        const reflectionCall = reqStr(p.reflectionCall);
        if (
          !campaignName ||
          !title ||
          !communicativeGoal ||
          !musicSuggestion ||
          !montageNotes ||
          !criticalMessage ||
          !slogan ||
          !reflectionCall
        ) {
          return null;
        }
        if (!Array.isArray(p.lines) || p.lines.length === 0) return null;

        const mappedLines = p.lines
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .slice(0, 5)
          .map((l, idx) => {
            const rawCid = typeof l.characterId === 'string' ? l.characterId.trim() : '';
            const cid = (
              allowedCastSet.has(rawCid) ? rawCid : selectedChars[idx % selectedChars.length]
            ) as CharacterId;
            const text = reqStr(l.text);
            if (!text) return null;
            return {
              characterId: cid,
              speakerName: CHARACTER_REGISTRY[cid].displayName,
              actingInstruction:
                cid === 'narrador'
                  ? ARCHETYPE_DEFAULTS.narrador.defaultActingInstruction
                  : reqStr(l.actingInstruction) || ARCHETYPE_DEFAULTS[cid].defaultActingInstruction,
              text,
              pauseNote: reqStr(l.pauseNote) || undefined,
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x));

        if (mappedLines.length === 0) return null;
        const sfxCues = Array.isArray(p.sfxCues)
          ? p.sfxCues.map((s) => reqStr(s)).filter(Boolean).slice(0, 4)
          : [];

        return {
          campaignName,
          title,
          communicativeGoal,
          introNarration: introNarration || mappedLines[0].text,
          sfxCues,
          musicSuggestion,
          montageNotes,
          criticalMessage,
          slogan,
          reflectionCall,
          durationHint: '25 a 30 segundos',
          lines: mappedLines,
        };
      },
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        code: result.code,
        error: result.error,
      });
      return;
    }

    const { lines: safeLines, wordCount } = clampRadioLinesToWindow(result.data.lines);
    const fullScriptText = safeLines.map((l) => `${l.speakerName}: ${l.text}`).join('\n');

    res.json({
      ok: true,
      groupId: cleanGroup,
      campaignName: result.data.campaignName,
      communicativeGoal: result.data.communicativeGoal,
      stereotype: stereoKey,
      characters: selectedChars,
      studentIdeas: cleanIdeas,
      narrativeStyle: styleLabel,
      title: result.data.title,
      introNarration: result.data.introNarration,
      fullScriptText,
      sfxCues: result.data.sfxCues,
      musicSuggestion: result.data.musicSuggestion,
      montageNotes: result.data.montageNotes,
      criticalMessage: result.data.criticalMessage,
      slogan: result.data.slogan,
      reflectionCall: result.data.reflectionCall,
      durationHint: '25 a 30 segundos',
      wordCount,
      lines: safeLines,
      source: 'gemini',
    });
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
      respectStudentPalette,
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
      respectStudentPalette?: boolean;
      graphicStyle?: string;
      layoutStyle?: string;
      characterPlacement?: string;
      typography?: string;
      motif?: string;
      backgroundImageUrl?: string;
      aspectMode?: 'banner' | 'cartel';
    };

    if (typeof groupId !== 'string' || !groupId.trim()) {
      res.status(400).json({
        ok: false,
        code: 'VALIDATION_ERROR',
        error: 'Debes indicar tu identificador de grupo (ej. Grupo1).',
      });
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
    const selectedChars: CharacterId[] = Array.isArray(characters)
      ? characters.filter((c): c is CharacterId => typeof c === 'string' && c in CHARACTER_REGISTRY).slice(0, 4)
      : ['fiona', 'shrek'];
    if (selectedChars.length === 0) selectedChars.push('fiona', 'shrek');

    const cleanIdeas = (studentIdeas ?? '').trim().slice(0, 900);
    const cleanTitle = (customTitle ?? '').trim().slice(0, 100);
    const validMotifs = new Set(['mirror', 'crown', 'swamp', 'lantern', 'scroll']);
    const safeHex = (val: unknown, fallback: string) =>
      typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;

    const preferredPalette = {
      bgTop: safeHex(colorScheme?.bgTop, '#1f422b'),
      bgBottom: safeHex(colorScheme?.bgBottom, '#122217'),
      accent: safeHex(colorScheme?.accent, '#e8b944'),
      ink: safeHex(colorScheme?.ink, '#faf3e1'),
      badgeBg: safeHex(colorScheme?.badgeBg, '#7a4f1b'),
    };

    const charContext = selectedChars
      .map(
        (cid) =>
          `- ${CHARACTER_REGISTRY[cid].displayName} (${CHARACTER_REGISTRY[cid].role}): ${CHARACTER_REGISTRY[cid].description}`,
      )
      .join('\n');

    const result = await callGeminiStructuredJson<{
      campaignName: string;
      headline: string;
      slogan: string;
      bodyMessage: string;
      secondaryMessages: string[];
      characterQuote: string;
      reflectionMessage: string;
      visualComposition: string;
      designNotes: string;
      creativeAnalysis: {
        communicativeIntent: string;
        questionedPrejudice: string;
        targetAudience: string;
        intendedEmotion: string;
      };
      motif: string;
      palette: {
        bgTop: string;
        bgBottom: string;
        accent: string;
        ink: string;
        badgeBg: string;
      };
    }>({
      contents: `Actúa como director creativo y redactor publicitario senior diseñando una PIEZA PUBLICITARIA PROFESIONAL TIPO BANNER para promocionar el Reino de Muy Muy Lejano (chimichangas del Ogro Cocinillas, clases de los jueves de Shrek, visitas al Castillo de Duloc) cuestionando el estereotipo seleccionado.

DATOS DEL GRUPO ESTUDIANTIL:
- Grupo: ${cleanGroup}
- Estereotipo cuestionado: "${allowedStereotypes[stereoKey]}"
- Título propuesto por el grupo: ${cleanTitle || '(crea un titular publicitario breve y memorable de 4 a 8 palabras)'}
- Idea y postura original del grupo (CONSERVA su postura, propósito e intención, elevándolos a lenguaje publicitario de alto impacto): ${
        cleanIdeas || 'Promocionar Muy Muy Lejano desafiando prejuicios con respeto, empatía y diversidad.'
      }
- Estilo gráfico elegido: ${graphicStyle || 'ilustracion_cuento'}
- Distribución elegida: ${layoutStyle || 'hero_top'}
- Paleta base elegida por el grupo: bgTop=${preferredPalette.bgTop}, bgBottom=${preferredPalette.bgBottom}, accent=${preferredPalette.accent}, ink=${preferredPalette.ink}, badgeBg=${preferredPalette.badgeBg}

PERSONAJES SELECCIONADOS (NO sustituyas ni inventes otros personajes; la cita debe pertenecer a uno de ellos):
${charContext}

CONTEXTO NARRATIVO DE LA ESTACIÓN: ${(stationSummary ?? '').slice(0, 350)}

REQUISITOS DE DIRECCIÓN CREATIVA:
1. Analiza primero la intención comunicativa, el prejuicio cuestionado, el público objetivo y la emoción deseada ("creativeAnalysis").
2. Redacta un titular corto y potente ("headline", máx. 8 palabras), un eslogan memorable ("slogan", máx. 12 palabras), un mensaje principal persuasivo ("bodyMessage", máx. 26 palabras), exactamente 2 mensajes secundarios de apoyo breves ("secondaryMessages", cada uno máx. 7 palabras), una frase breve atribuida a uno de los personajes seleccionados ("characterQuote") y un mensaje final de reflexión / llamado a la acción ("reflectionMessage", máx. 16 palabras).
3. Describe la composición visual ("visualComposition") y las indicaciones de diseño/contraste ("designNotes").
4. Devuelve una paleta hexadecimal de 5 colores de alto contraste legible ("palette").`,
      systemInstruction:
        'Eres director de arte y redactor publicitario pedagógico en español latinoamericano. Transforma la idea inicial de los estudiantes en una campaña profesional coherente sin reemplazar su intención ni discriminar a los personajes. Devuelve exclusivamente JSON válido.',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          campaignName: { type: Type.STRING },
          headline: { type: Type.STRING },
          slogan: { type: Type.STRING },
          bodyMessage: { type: Type.STRING },
          secondaryMessages: { type: Type.ARRAY, items: { type: Type.STRING } },
          characterQuote: { type: Type.STRING },
          reflectionMessage: { type: Type.STRING },
          visualComposition: { type: Type.STRING },
          designNotes: { type: Type.STRING },
          creativeAnalysis: {
            type: Type.OBJECT,
            properties: {
              communicativeIntent: { type: Type.STRING },
              questionedPrejudice: { type: Type.STRING },
              targetAudience: { type: Type.STRING },
              intendedEmotion: { type: Type.STRING },
            },
            required: [
              'communicativeIntent',
              'questionedPrejudice',
              'targetAudience',
              'intendedEmotion',
            ],
          },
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
        required: [
          'campaignName',
          'headline',
          'slogan',
          'bodyMessage',
          'secondaryMessages',
          'characterQuote',
          'reflectionMessage',
          'visualComposition',
          'designNotes',
          'creativeAnalysis',
          'motif',
          'palette',
        ],
      },
      validate: (raw) => {
        if (!raw || typeof raw !== 'object') return null;
        const p = raw as Record<string, unknown>;
        const reqStr = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : '');
        const campaignName = reqStr(p.campaignName);
        const headline = cleanTitle || reqStr(p.headline);
        const slogan = reqStr(p.slogan);
        const bodyMessage = reqStr(p.bodyMessage);
        const characterQuote = reqStr(p.characterQuote);
        const reflectionMessage = reqStr(p.reflectionMessage);
        const visualComposition = reqStr(p.visualComposition);
        const designNotes = reqStr(p.designNotes);
        if (
          !campaignName ||
          !headline ||
          !slogan ||
          !bodyMessage ||
          !characterQuote ||
          !reflectionMessage ||
          !visualComposition ||
          !designNotes
        ) {
          return null;
        }
        const ca = p.creativeAnalysis && typeof p.creativeAnalysis === 'object'
          ? (p.creativeAnalysis as Record<string, unknown>)
          : null;
        const creativeAnalysis = {
          communicativeIntent: reqStr(ca?.communicativeIntent),
          questionedPrejudice: reqStr(ca?.questionedPrejudice),
          targetAudience: reqStr(ca?.targetAudience),
          intendedEmotion: reqStr(ca?.intendedEmotion),
        };
        if (
          !creativeAnalysis.communicativeIntent ||
          !creativeAnalysis.questionedPrejudice ||
          !creativeAnalysis.targetAudience ||
          !creativeAnalysis.intendedEmotion
        ) {
          return null;
        }
        const secondaryMessages = Array.isArray(p.secondaryMessages)
          ? p.secondaryMessages.map((s) => reqStr(s)).filter(Boolean).slice(0, 3)
          : [];
        const rawPal = p.palette && typeof p.palette === 'object'
          ? (p.palette as Record<string, unknown>)
          : {};
        return {
          campaignName,
          headline,
          slogan,
          bodyMessage,
          secondaryMessages,
          characterQuote,
          reflectionMessage,
          visualComposition,
          designNotes,
          creativeAnalysis,
          motif: validMotifs.has(reqStr(p.motif)) ? reqStr(p.motif) : 'mirror',
          palette: {
            bgTop: safeHex(rawPal.bgTop, preferredPalette.bgTop),
            bgBottom: safeHex(rawPal.bgBottom, preferredPalette.bgBottom),
            accent: safeHex(rawPal.accent, preferredPalette.accent),
            ink: safeHex(rawPal.ink, preferredPalette.ink),
            badgeBg: safeHex(rawPal.badgeBg, preferredPalette.badgeBg),
          },
        };
      },
    });

    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        code: result.code,
        error: result.error,
      });
      return;
    }

    const finalPalette =
      respectStudentPalette === false ? result.data.palette : preferredPalette;

    res.json({
      ok: true,
      groupId: cleanGroup,
      campaignName: result.data.campaignName,
      stereotype: stereoKey,
      characters: selectedChars,
      studentIdeas: cleanIdeas,
      headline: result.data.headline,
      slogan: result.data.slogan,
      bodyMessage: result.data.bodyMessage,
      secondaryMessages: result.data.secondaryMessages,
      characterQuote: result.data.characterQuote,
      reflectionMessage: result.data.reflectionMessage,
      visualComposition: result.data.visualComposition,
      designNotes: result.data.designNotes,
      creativeAnalysis: result.data.creativeAnalysis,
      motif: validMotifs.has(motif ?? '') ? motif : result.data.motif,
      graphicStyle: graphicStyle || 'ilustracion_cuento',
      layoutStyle: layoutStyle || 'hero_top',
      characterPlacement: characterPlacement || 'center',
      typography: typography || 'classic_serif',
      backgroundImageUrl: typeof backgroundImageUrl === 'string' ? backgroundImageUrl : '',
      aspectMode: aspectMode === 'cartel' ? 'cartel' : 'banner',
      palette: finalPalette,
      source: 'gemini',
    });
  });

  // Always return valid JSON for unmatched /api/* routes (never Express HTML 404)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      ok: false,
      code: 'API_ROUTE_NOT_FOUND',
      error: 'La ruta de servicio solicitada no existe.',
    });
  });

  // Global JSON error middleware for /api/* routes
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      console.error('[API Error]', err);
      res.status(500).json({
        ok: false,
        code: 'INTERNAL_API_ERROR',
        error:
          'No fue posible procesar tu solicitud en este momento. Tus elecciones y tu texto siguen disponibles.',
      });
      return;
    }
    next(err);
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
