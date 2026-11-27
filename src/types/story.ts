export type CharacterId =
  | 'narrador'
  | 'shrek'
  | 'burro'
  | 'fiona'
  | 'gato'
  | 'farquaad'
  | 'hada'
  | 'principe'
  | 'jengibre'
  | 'pinocho'
  | 'dragona'
  | 'lobo'
  | 'cerditos';

export type EmotionTag =
  | 'alegría'
  | 'sorpresa'
  | 'ironía'
  | 'curiosidad'
  | 'preocupación'
  | 'enfado'
  | 'tristeza'
  | 'duda'
  | 'seguridad'
  | 'reflexión'
  | 'entusiasmo';

export type RealmId =
  | 'pantano'
  | 'bosque_encantado'
  | 'duloc'
  | 'castillo_fiona'
  | 'bosque_hadas'
  | 'muy_muy_lejano'
  | 'reino_villanos'
  | 'destino_final';

export type ThemeAtmosphere = 'claro' | 'oscuro';

export type AppPhase = 'title' | 'opening' | 'map2d' | 'portal3d' | 'world3d';

export type StereotypeType = 'belleza' | 'raza' | 'clase_social' | 'genero';

export type StationKind3D =
  | 'introduccion'
  | 'aprendizajes'
  | 'historia'
  | 'transmedia'
  | 'reflexion';

export interface WorldPoint {
  x: number;
  z: number;
}

export type VoiceId =
  | 'VOICE_NARRATOR'
  | 'VOICE_SHREK'
  | 'VOICE_DONKEY'
  | 'VOICE_FIONA'
  | 'VOICE_PUSS'
  | 'VOICE_FARQUAAD'
  | 'VOICE_FAIRY_GODMOTHER'
  | 'VOICE_CHARMING'
  | 'VOICE_GINGY'
  | 'VOICE_PINOCCHIO'
  | 'VOICE_DRAGON'
  | 'VOICE_WOLF'
  | 'VOICE_THREE_PIGS';

export type GeminiVoiceName =
  | 'Puck'
  | 'Charon'
  | 'Kore'
  | 'Fenrir'
  | 'Zephyr'
  | 'Aoede'
  | 'Leda'
  | 'Despina'
  | 'Orus'
  | 'Algenib'
  | 'Achird';

export type VoiceRegister =
  | 'muy-grave'
  | 'grave'
  | 'medio'
  | 'medio-alto'
  | 'agudo'
  | 'muy-agudo';

export interface VoiceProfile {
  characterId: CharacterId;
  voiceId: VoiceId;
  displayName: string;
  gender?: 'masculino' | 'femenino';
  register?: VoiceRegister;
  warmth?: string;
  personalityLabel: string;
  archetypeName: string;
  voicePrompt: string;
  defaultActingInstruction: string;
  geminiVoiceName: GeminiVoiceName;
  pitch: number;
  rate: number;
  volume: number;
  expressivity: number;
  customAudioUrl: string;
  generatedAudioDataUrl?: string;
  generatedAudioText?: string;
}

export interface CharacterIntervention {
  characterId: CharacterId;
  characterName: string;
  dialogue: string;
  actingInstruction?: string;
  portraitUrl: string;
  customAudioUrl: string;
}

export interface DialogueTurn {
  characterId: CharacterId;
  characterName: string;
  dialogue: string;
  actingInstruction: string;
  portraitUrl?: string;
  customAudioUrl?: string;
}

export interface StereotypeAxisContent {
  id: StereotypeType;
  label: string;
  summary: string;
  shrekExample: string;
}

export interface BookWorld2D {
  id: 1 | 2 | 3 | 4;
  number: 1 | 2 | 3 | 4;
  title: string;
  subtitle: string;
  shortDescription: string;
  educationalInfo: string;
  highlights: string[];
  imageUrl: string;
  interactionLabel: string;
  isPortalTo3D: boolean;
  pageSide: 'left' | 'right';
  position: { x: number; y: number };
  characterId: CharacterId;
  characterDialogue: string;
}

export interface StoryStation {
  id: number;
  canvasOrder: number;
  stationKind: StationKind3D;
  canvasTitle: string;
  realmId: RealmId;
  realmName: string;
  worldPosition: WorldPoint;
  narratorIntro: string;
  narratorActingInstruction?: string;
  modalTitle: string;
  modalSummary: string;
  imageUrl: string;
  videoUrl: string;
  intervention: CharacterIntervention;
  dialogueTurns?: DialogueTurn[];
  // Station 1: Introducción
  learningObjective?: string;
  welcomeMessage?: string;
  // Station 2: Aprendizajes
  keyConcepts?: string[];
  stereotypeAxes?: StereotypeAxisContent[];
  shrekExamples?: string[];
  guidingQuestion?: string;
  // Station 3: Historia
  storyNarration?: string;
  characterParticipation?: string;
  stereotypeConflict?: string;
  reflectionQuestions?: string[];
  // Station 4: Actividad Transmedia
  radioIntro?: string;
  posterIntro?: string;
  // Station 5: Reflexión Final
  finalMessage?: string;
  threeStereotypesSummary?: string[];
  criticalQuestion?: string;
}

export interface AudioSettings {
  masterVolume: number;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  autoNarrate: boolean;
  geminiBoardEnabled?: boolean;
  customAmbientMusicUrl: string;
  customDiscoverySfxUrl: string;
}

export interface StoryConfig {
  version: number;
  bookTitle: string;
  bookSubtitle: string;
  coverTagline: string;
  openingNarration: string;
  bookWorlds: BookWorld2D[];
  stations: StoryStation[];
  characterVoices: Record<CharacterId, VoiceProfile>;
  audioSettings: AudioSettings;
}

export interface GalleryResource {
  id: string;
  label: string;
  url: string;
}

export interface ActiveDialogue {
  speakerId: CharacterId;
  voiceId?: VoiceId;
  speakerName: string;
  text: string;
  actingInstruction?: string;
  portraitUrl?: string;
  customAudioUrl?: string;
  isNarrator: boolean;
  stationId?: number;
}

export interface RadioScriptLine {
  characterId: CharacterId;
  speakerName: string;
  actingInstruction: string;
  text: string;
  pauseNote?: string;
}

export type NarrativeStyleType =
  | 'humor_critico'
  | 'narrativo_emotivo'
  | 'entrevista_radial'
  | 'debate_dinamico';

export type PosterGraphicStyleType =
  | 'ilustracion_cuento'
  | 'editorial_critico'
  | 'campana_juvenil'
  | 'grabado_satirico';

export type PosterLayoutStyle = 'hero_top' | 'split_columns' | 'editorial_badge';

export type PosterTypographyStyle = 'classic_serif' | 'bold_display' | 'editorial_clean';

export interface TransmediaRadioArtifact {
  groupId?: string;
  campaignName?: string;
  communicativeGoal?: string;
  stereotype: StereotypeType;
  characters: CharacterId[];
  studentIdeas?: string;
  narrativeStyle?: NarrativeStyleType;
  title: string;
  introNarration?: string;
  fullScriptText?: string;
  sfxCues?: string[];
  musicSuggestion?: string;
  montageNotes?: string;
  criticalMessage?: string;
  slogan: string;
  reflectionCall?: string;
  durationHint: string;
  wordCount?: number;
  lines: RadioScriptLine[];
  audioDataUrl?: string;
  wavAvailable?: boolean;
  source?: 'gemini';
}

export interface PosterCreativeAnalysis {
  communicativeIntent: string;
  questionedPrejudice: string;
  targetAudience: string;
  intendedEmotion: string;
}

export interface TransmediaPosterArtifact {
  groupId?: string;
  campaignName?: string;
  stereotype: StereotypeType;
  characters: CharacterId[];
  studentIdeas?: string;
  headline: string;
  slogan: string;
  bodyMessage: string;
  secondaryMessages?: string[];
  characterQuote: string;
  reflectionMessage?: string;
  visualComposition?: string;
  designNotes?: string;
  creativeAnalysis?: PosterCreativeAnalysis;
  palette: {
    bgTop: string;
    bgBottom: string;
    accent: string;
    ink: string;
    badgeBg: string;
  };
  motif: 'mirror' | 'crown' | 'swamp' | 'lantern' | 'scroll';
  graphicStyle?: PosterGraphicStyleType;
  layoutStyle?: PosterLayoutStyle;
  characterPlacement?: 'center' | 'spread' | 'badge';
  typography?: PosterTypographyStyle;
  backgroundImageUrl?: string;
  aspectMode?: 'banner' | 'cartel';
  pngDataUrl?: string;
  source?: 'gemini';
}
