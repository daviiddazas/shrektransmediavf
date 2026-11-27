import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { audioService, SpeechStatus } from './audio/audioService';
import { soundEngine } from './audio/soundEngine';
import { Book2DWorldGame } from './components/Book2DWorldGame';
import { StationModal } from './components/StationModal';
import { StoryBookIntro } from './components/StoryBookIntro';
import { StoryHud } from './components/StoryHud';
import { VoiceDesignPanel } from './components/VoiceDesignPanel';
import { WorldCanvas, WorldCanvasHandle } from './components/WorldCanvas';
import { DEFAULT_STORY_CONFIG } from './data/defaultStoryData';
import { CHARACTER_VOICE_IDS } from './data/voiceProfiles';
import {
  ActiveDialogue,
  AppPhase,
  AudioSettings,
  CharacterId,
  DialogueTurn,
  StoryConfig,
  StoryStation,
  ThemeAtmosphere,
  TransmediaPosterArtifact,
  TransmediaRadioArtifact,
} from './types/story';
import {
  NARRATION_TIMING,
  STORAGE_KEY,
  STUDENT_REFLECTION_STORAGE_KEY,
  getStationsToPrefetch,
  validateStoryConfigJson,
} from './utils/storyLogic';

function loadInitialConfig(): StoryConfig {
  if (typeof window === 'undefined') return DEFAULT_STORY_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORY_CONFIG;
    const res = validateStoryConfigJson(raw);
    return res.ok && res.config ? res.config : DEFAULT_STORY_CONFIG;
  } catch {
    return DEFAULT_STORY_CONFIG;
  }
}

function loadInitialReflection(): { text: string; savedAt: number | null } {
  if (typeof window === 'undefined') return { text: '', savedAt: null };
  try {
    const raw = window.localStorage.getItem(STUDENT_REFLECTION_STORAGE_KEY);
    if (!raw) return { text: '', savedAt: null };
    const parsed = JSON.parse(raw) as { text?: string; savedAt?: number };
    return {
      text: typeof parsed.text === 'string' ? parsed.text : '',
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : null,
    };
  } catch {
    return { text: '', savedAt: null };
  }
}

function getStationDialogueTurns(station: StoryStation): DialogueTurn[] {
  if (Array.isArray(station.dialogueTurns)) {
    return station.dialogueTurns;
  }
  return [
    {
      characterId: station.intervention.characterId,
      characterName: station.intervention.characterName,
      dialogue: station.intervention.dialogue,
      actingInstruction: station.intervention.actingInstruction ?? '',
      portraitUrl: station.intervention.portraitUrl,
      customAudioUrl: station.intervention.customAudioUrl,
    },
  ];
}

export default function App() {
  const [config, setConfig] = useState<StoryConfig>(loadInitialConfig);
  const [phase, setPhase] = useState<AppPhase>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '3d') return 'world3d';
      if (params.get('autostart') === '1') return 'map2d';
    }
    return 'title';
  });
  const [atmosphere, setAtmosphere] = useState<ThemeAtmosphere>('claro');
  const [lowPerformance, setLowPerformance] = useState(false);
  const [visitedIds, setVisitedIds] = useState<number[]>([1]);
  const [currentStation, setCurrentStation] = useState<StoryStation | null>(
    () => loadInitialConfig().stations[0] ?? null,
  );
  const [modalStation, setModalStation] = useState<StoryStation | null>(null);
  const [voiceStudioOpen, setVoiceStudioOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>('idle');

  // Dynamic AI dialogue + Transmedia + Final Reflection state
  const [dynamicLoading, setDynamicLoading] = useState(false);
  const [dynamicError, setDynamicError] = useState<string | null>(null);
  const [stationInteractionCounts, setStationInteractionCounts] = useState<Record<number, number>>({});
  const [radioArtifact, setRadioArtifact] = useState<TransmediaRadioArtifact | null>(null);
  const [posterArtifact, setPosterArtifact] = useState<TransmediaPosterArtifact | null>(null);
  const [studentReflection, setStudentReflection] = useState<string>(
    () => loadInitialReflection().text,
  );
  const [reflectionSavedAt, setReflectionSavedAt] = useState<number | null>(
    () => loadInitialReflection().savedAt,
  );

  const [activeDialogue, setActiveDialogue] = useState<ActiveDialogue | null>(() => {
    const initial = loadInitialConfig();
    const st1 = initial.stations[0];
    return {
      speakerId: 'narrador',
      voiceId: initial.characterVoices.narrador.voiceId ?? 'VOICE_NARRATOR',
      speakerName: initial.characterVoices.narrador.displayName,
      text: st1?.narratorIntro ?? initial.openingNarration,
      actingInstruction: initial.characterVoices.narrador.defaultActingInstruction,
      isNarrator: true,
      stationId: st1?.id,
    };
  });

  const worldRef = useRef<WorldCanvasHandle | null>(null);
  const interventionTimerRef = useRef<number | null>(null);
  const conversationEndTimerRef = useRef<number | null>(null);
  const portalTimerRef = useRef<number | null>(null);
  const storySequenceRef = useRef(0);

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  useEffect(() => {
    if (atmosphere === 'oscuro') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [atmosphere]);

  useEffect(() => {
    soundEngine.updateSettings(config.audioSettings);
    audioService.updateConfig(config.characterVoices, config.audioSettings);
    if (config.audioSettings.voiceEnabled && config.audioSettings.autoNarrate) {
      audioService.prefetch('narrador', config.openingNarration);
      const st1 = config.stations[0];
      if (st1) {
        audioService.prefetch('narrador', st1.narratorIntro);
        audioService.prefetch(st1.intervention.characterId, st1.intervention.dialogue);
      }
    }
  }, [config.audioSettings, config.characterVoices, config.openingNarration, config.stations]);

  useEffect(() => {
    return audioService.subscribe(setSpeechStatus);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, []);

  const clearPendingTimers = useCallback(() => {
    if (interventionTimerRef.current !== null) {
      clearTimeout(interventionTimerRef.current);
      interventionTimerRef.current = null;
    }
    if (conversationEndTimerRef.current !== null) {
      clearTimeout(conversationEndTimerRef.current);
      conversationEndTimerRef.current = null;
    }
    if (portalTimerRef.current !== null) {
      clearTimeout(portalTimerRef.current);
      portalTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPendingTimers();
      audioService.stop();
      soundEngine.dispose();
    };
  }, [clearPendingTimers]);

  const prefetchStationBundle = useCallback(
    (stationId: number) => {
      const upcoming = getStationsToPrefetch(config.stations, stationId);
      for (const st of upcoming) {
        audioService.prefetch('narrador', st.narratorIntro);
        audioService.prefetch(st.intervention.characterId, st.intervention.dialogue);
      }
    },
    [config.stations],
  );

  const runStationDialogueTurns = useCallback(
    (
      station: StoryStation,
      seqToken: number,
      onConversationComplete?: () => void,
    ) => {
      if (seqToken !== storySequenceRef.current) return;
      const turns = getStationDialogueTurns(station);

      if (turns.length === 0) {
        worldRef.current?.hideCompanion();
        onConversationComplete?.();
        return;
      }

      const companionFallback =
        turns.find((t) => t.characterId !== 'shrek' && t.characterId !== 'narrador')
          ?.characterId ?? null;

      let activeCompanionShown: CharacterId | null = null;
      const shouldSpeakAuto =
        config.audioSettings.autoNarrate && config.audioSettings.voiceEnabled;

      const finishConversation = () => {
        if (seqToken !== storySequenceRef.current) return;
        clearPendingTimers();
        worldRef.current?.hideCompanion();
        onConversationComplete?.();
      };

      const runTurnAt = (idx: number) => {
        if (seqToken !== storySequenceRef.current) return;
        if (idx >= turns.length) {
          finishConversation();
          return;
        }

        const turn = turns[idx];
        const voiceProfile = config.characterVoices[turn.characterId];
        const voiceId = voiceProfile?.voiceId ?? CHARACTER_VOICE_IDS[turn.characterId];

        if (turn.characterId !== 'narrador' && turn.characterId !== 'shrek') {
          activeCompanionShown = turn.characterId;
          worldRef.current?.showCompanion(turn.characterId, 35);
        } else if (turn.characterId === 'shrek') {
          if (!activeCompanionShown && companionFallback) {
            activeCompanionShown = companionFallback;
            worldRef.current?.showCompanion(companionFallback, 35);
          } else if (!activeCompanionShown) {
            worldRef.current?.showCompanion('shrek', 35);
          }
        }

        setActiveDialogue({
          speakerId: turn.characterId,
          voiceId,
          speakerName: turn.characterName || voiceProfile?.displayName || turn.characterId,
          text: turn.dialogue,
          actingInstruction:
            turn.actingInstruction ?? voiceProfile?.defaultActingInstruction,
          portraitUrl: turn.portraitUrl ?? station.intervention.portraitUrl,
          customAudioUrl: turn.customAudioUrl,
          isNarrator: turn.characterId === 'narrador',
          stationId: station.id,
        });

        let turnAdvanced = false;
        const advanceTurn = () => {
          if (turnAdvanced || seqToken !== storySequenceRef.current) return;
          turnAdvanced = true;
          if (conversationEndTimerRef.current !== null) {
            clearTimeout(conversationEndTimerRef.current);
            conversationEndTimerRef.current = null;
          }
          const delayMs =
            idx + 1 >= turns.length
              ? NARRATION_TIMING.pauseAfterCompanionMs
              : NARRATION_TIMING.pauseBetweenTurnsMs;
          conversationEndTimerRef.current = window.setTimeout(() => {
            runTurnAt(idx + 1);
          }, delayMs);
        };

        if (shouldSpeakAuto) {
          conversationEndTimerRef.current = window.setTimeout(
            advanceTurn,
            NARRATION_TIMING.startWatchdogMs,
          );
          audioService.speak({
            text: turn.dialogue,
            characterId: turn.characterId,
            voiceId,
            actingInstruction:
              turn.actingInstruction ?? voiceProfile?.defaultActingInstruction,
            customAudioUrl: turn.customAudioUrl,
            onStart: () => {
              if (turnAdvanced || seqToken !== storySequenceRef.current) return;
              if (conversationEndTimerRef.current !== null) {
                clearTimeout(conversationEndTimerRef.current);
              }
              conversationEndTimerRef.current = window.setTimeout(
                advanceTurn,
                NARRATION_TIMING.maxClipDurationMs,
              );
            },
            onEnd: advanceTurn,
          });
        } else {
          conversationEndTimerRef.current = window.setTimeout(
            advanceTurn,
            NARRATION_TIMING.silentCompanionHoldMs,
          );
        }
      };

      runTurnAt(0);
    },
    [
      clearPendingTimers,
      config.audioSettings.autoNarrate,
      config.audioSettings.voiceEnabled,
      config.characterVoices,
    ],
  );

  // PHASE 1: Open animated 2-page interactive book -> enter map2d
  const handleOpenStory = useCallback(() => {
    if (phase !== 'title') return;
    soundEngine.unlockAudio();
    soundEngine.playBookOpenMagic();
    soundEngine.playPageTurn();
    setPhase('opening');

    const seqToken = ++storySequenceRef.current;
    clearPendingTimers();

    const shouldSpeakAuto =
      config.audioSettings.autoNarrate && config.audioSettings.voiceEnabled;
    if (shouldSpeakAuto) {
      const narratorProfile = config.characterVoices.narrador;
      audioService.speak({
        text: config.openingNarration,
        characterId: 'narrador',
        voiceId: narratorProfile.voiceId,
        actingInstruction: narratorProfile.defaultActingInstruction,
      });
    }

    window.setTimeout(() => {
      soundEngine.playPageTurn();
    }, 450);

    window.setTimeout(() => {
      if (seqToken !== storySequenceRef.current) return;
      setPhase('map2d');
    }, 1150);
  }, [
    phase,
    config.openingNarration,
    config.characterVoices.narrador,
    config.audioSettings.autoNarrate,
    config.audioSettings.voiceEnabled,
    clearPendingTimers,
  ]);

  // PHASE 3: Portal transition from Mundo 3 (2D Book) -> Experiencia 3D (5 Stations)
  const handleEnterWorld3D = useCallback(() => {
    soundEngine.unlockAudio();
    soundEngine.playBookOpenMagic();
    soundEngine.playStationDiscover();
    audioService.stop();
    const seqToken = ++storySequenceRef.current;
    clearPendingTimers();
    setModalStation(null);
    setPhase('portal3d');

    const firstStation = config.stations[0] ?? null;
    if (firstStation) {
      setCurrentStation(firstStation);
      setVisitedIds((prev) =>
        prev.includes(firstStation.id) ? prev : [...prev, firstStation.id],
      );
      prefetchStationBundle(firstStation.id);
    }

    portalTimerRef.current = window.setTimeout(() => {
      if (seqToken !== storySequenceRef.current) return;
      setPhase('world3d');
      worldRef.current?.triggerCelebration();
      if (firstStation) {
        soundEngine.setRealm(firstStation.realmId);
        const narratorProfile = config.characterVoices.narrador;
        setActiveDialogue({
          speakerId: 'narrador',
          voiceId: narratorProfile.voiceId ?? 'VOICE_NARRATOR',
          speakerName: narratorProfile.displayName,
          text: firstStation.narratorIntro,
          actingInstruction:
            firstStation.narratorActingInstruction ?? narratorProfile.defaultActingInstruction,
          isNarrator: true,
          stationId: firstStation.id,
        });
        runStationDialogueTurns(firstStation, seqToken, () => {
          setModalStation(firstStation);
        });
      }
    }, 1100);
  }, [
    clearPendingTimers,
    config.characterVoices.narrador,
    config.stations,
    prefetchStationBundle,
    runStationDialogueTurns,
  ]);

  const handleReturnToBookMap = useCallback(() => {
    storySequenceRef.current += 1;
    clearPendingTimers();
    audioService.stop();
    worldRef.current?.hideCompanion();
    setModalStation(null);
    setPhase('map2d');
  }, [clearPendingTimers]);

  const handleSpeakWorldCharacter = useCallback(
    (characterId: CharacterId, _speakerName: string, text: string) => {
      soundEngine.unlockAudio();
      const profile = config.characterVoices[characterId];
      audioService.speak({
        text,
        characterId,
        voiceId: profile?.voiceId ?? CHARACTER_VOICE_IDS[characterId],
        actingInstruction: profile?.defaultActingInstruction,
      });
    },
    [config.characterVoices],
  );

  const handleStartWalk = useCallback(
    (targetStationId: number | null) => {
      storySequenceRef.current += 1;
      clearPendingTimers();
      audioService.stop();
      worldRef.current?.hideCompanion();
      setModalStation(null);
      setActiveDialogue((prev) => (prev ? null : prev));
      if (targetStationId !== null) {
        prefetchStationBundle(targetStationId);
      }
    },
    [clearPendingTimers, prefetchStationBundle],
  );

  const handleArriveStation = useCallback(
    (station: StoryStation) => {
      const seqToken = ++storySequenceRef.current;
      clearPendingTimers();
      audioService.stop();

      setCurrentStation(station);
      setModalStation(null);
      setVisitedIds((prev) =>
        prev.includes(station.id) ? prev : [...prev, station.id],
      );
      soundEngine.setRealm(station.realmId);
      soundEngine.playStationDiscover();
      worldRef.current?.triggerCelebration();
      worldRef.current?.hideCompanion();

      prefetchStationBundle(station.id);

      const narratorProfile = config.characterVoices.narrador;
      const narratorActing =
        station.narratorActingInstruction ?? narratorProfile.defaultActingInstruction;

      setActiveDialogue({
        speakerId: 'narrador',
        voiceId: narratorProfile.voiceId ?? 'VOICE_NARRATOR',
        speakerName: narratorProfile.displayName,
        text: station.narratorIntro,
        actingInstruction: narratorActing,
        isNarrator: true,
        stationId: station.id,
      });

      let intervened = false;
      const runIntervention = () => {
        if (intervened || seqToken !== storySequenceRef.current) return;
        intervened = true;
        clearPendingTimers();
        runStationDialogueTurns(station, seqToken, () => {
          setModalStation(station);
        });
      };

      const scheduleIntervention = () => {
        if (intervened || seqToken !== storySequenceRef.current) return;
        clearPendingTimers();
        interventionTimerRef.current = window.setTimeout(
          runIntervention,
          NARRATION_TIMING.pauseAfterNarratorMs,
        );
      };

      const shouldSpeakAuto =
        config.audioSettings.autoNarrate && config.audioSettings.voiceEnabled;
      if (shouldSpeakAuto) {
        interventionTimerRef.current = window.setTimeout(
          runIntervention,
          NARRATION_TIMING.startWatchdogMs,
        );
        audioService.speak({
          text: station.narratorIntro,
          characterId: 'narrador',
          voiceId: narratorProfile.voiceId,
          actingInstruction: narratorActing,
          onStart: () => {
            if (intervened || seqToken !== storySequenceRef.current) return;
            if (interventionTimerRef.current !== null) {
              clearTimeout(interventionTimerRef.current);
            }
            interventionTimerRef.current = window.setTimeout(
              runIntervention,
              NARRATION_TIMING.maxClipDurationMs,
            );
          },
          onEnd: scheduleIntervention,
        });
      } else {
        interventionTimerRef.current = window.setTimeout(
          runIntervention,
          NARRATION_TIMING.silentNarratorHoldMs,
        );
      }
    },
    [
      config.characterVoices.narrador,
      config.audioSettings.autoNarrate,
      config.audioSettings.voiceEnabled,
      clearPendingTimers,
      prefetchStationBundle,
      runStationDialogueTurns,
    ],
  );

  const openStationModal = useCallback((station: StoryStation) => {
    setModalStation(station);
  }, []);

  const closeStationModal = useCallback(() => {
    setModalStation(null);
  }, []);

  const handleSelectStation = useCallback(
    (stationId: number) => {
      soundEngine.unlockAudio();
      const target = config.stations.find((s) => s.id === stationId);
      if (!target) return;

      if (currentStation?.id === stationId) {
        openStationModal(target);
        return;
      }
      worldRef.current?.walkToStation(stationId);
    },
    [config.stations, currentStation?.id, openStationModal],
  );

  const handleUpdateAudio = useCallback((patch: Partial<AudioSettings>) => {
    soundEngine.unlockAudio();
    setConfig((prev) => {
      const next: StoryConfig = {
        ...prev,
        audioSettings: { ...prev.audioSettings, ...patch },
      };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleSaveVoiceConfig = useCallback((next: StoryConfig) => {
    setConfig(next);
    setCurrentStation((prev) =>
      prev ? next.stations.find((s) => s.id === prev.id) ?? next.stations[0] : next.stations[0],
    );
    setModalStation((prev) =>
      prev ? next.stations.find((s) => s.id === prev.id) ?? null : null,
    );
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      try {
        const trimmedVoices = { ...next.characterVoices };
        for (const k of Object.keys(trimmedVoices) as Array<keyof typeof trimmedVoices>) {
          trimmedVoices[k] = { ...trimmedVoices[k], generatedAudioDataUrl: '' };
        }
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ ...next, characterVoices: trimmedVoices }),
        );
      } catch {
        // Ignore storage quota errors
      }
    }
  }, []);

  const handleSaveStudentReflection = useCallback(() => {
    const now = Date.now();
    setReflectionSavedAt(now);
    try {
      window.localStorage.setItem(
        STUDENT_REFLECTION_STORAGE_KEY,
        JSON.stringify({ text: studentReflection, savedAt: now }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [studentReflection]);

  const handleSpeakCharacterDirect = useCallback(
    (
      characterId: CharacterId,
      speakerName: string,
      dialogue: string,
      actingInstruction?: string,
    ) => {
      soundEngine.unlockAudio();
      const profile = config.characterVoices[characterId];
      const voiceId = profile?.voiceId ?? CHARACTER_VOICE_IDS[characterId];
      setActiveDialogue({
        speakerId: characterId,
        voiceId,
        speakerName: speakerName || profile?.displayName || characterId,
        text: dialogue,
        actingInstruction: actingInstruction ?? profile?.defaultActingInstruction,
        isNarrator: characterId === 'narrador',
        stationId: currentStation?.id,
      });
      if (characterId !== 'narrador') {
        worldRef.current?.showCompanion(characterId, 20);
      }
      audioService.speak({
        text: dialogue,
        characterId,
        voiceId,
        actingInstruction: actingInstruction ?? profile?.defaultActingInstruction,
      });
    },
    [config.characterVoices, currentStation?.id],
  );

  const handleGenerateDynamicDialogue = useCallback(
    async (targetStation?: StoryStation | null, explicitCharId?: CharacterId) => {
      const station = targetStation ?? currentStation ?? config.stations[0];
      if (!station) return;
      soundEngine.unlockAudio();
      setDynamicLoading(true);
      setDynamicError(null);

      const candidateChar: CharacterId =
        explicitCharId ??
        (activeDialogue && activeDialogue.speakerId !== 'narrador'
          ? activeDialogue.speakerId
          : station.intervention.characterId);
      const profile = config.characterVoices[candidateChar];
      const nextCount = (stationInteractionCounts[station.id] ?? 0) + 1;

      setStationInteractionCounts((prev) => ({ ...prev, [station.id]: nextCount }));

      try {
        const res = await fetch('/api/dialogue/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            characterId: candidateChar,
            speakerDisplayName: profile?.displayName ?? candidateChar,
            stationTitle: station.modalTitle,
            stationKind: station.stationKind,
            stationContext: station.modalSummary,
            stereotypeFocus: 'belleza, raza y clase social',
            interactionCount: nextCount,
          }),
        });
        const data = (await res.json()) as {
          characterId?: CharacterId;
          speakerName?: string;
          dialogue?: string;
          actingInstruction?: string;
          error?: string;
        };
        if (!res.ok || !data.dialogue) {
          throw new Error(data.error || 'No se pudo generar una nueva frase con Gemini.');
        }

        const spokenChar = data.characterId ?? candidateChar;
        const spokenProfile = config.characterVoices[spokenChar];
        const voiceId = spokenProfile?.voiceId ?? CHARACTER_VOICE_IDS[spokenChar];

        setActiveDialogue({
          speakerId: spokenChar,
          voiceId,
          speakerName: data.speakerName ?? spokenProfile?.displayName ?? spokenChar,
          text: data.dialogue,
          actingInstruction:
            data.actingInstruction ?? spokenProfile?.defaultActingInstruction,
          portraitUrl: station.intervention.portraitUrl,
          isNarrator: spokenChar === 'narrador',
          stationId: station.id,
        });

        if (spokenChar !== 'narrador') {
          worldRef.current?.showCompanion(spokenChar, 22);
        }

        audioService.speak({
          text: data.dialogue,
          characterId: spokenChar,
          voiceId,
          actingInstruction:
            data.actingInstruction ?? spokenProfile?.defaultActingInstruction,
        });
      } catch (err) {
        setDynamicError(
          err instanceof Error
            ? err.message
            : 'No se pudo generar la intervención dinámica.',
        );
      } finally {
        setDynamicLoading(false);
      }
    },
    [
      activeDialogue,
      config.characterVoices,
      config.stations,
      currentStation,
      stationInteractionCounts,
    ],
  );

  const handlePauseOrResumeVoice = useCallback(() => {
    soundEngine.unlockAudio();
    if (speechStatus === 'speaking') {
      audioService.pause();
    } else if (speechStatus === 'paused') {
      audioService.resume();
    } else if (activeDialogue) {
      audioService.speak({
        text: activeDialogue.text,
        characterId: activeDialogue.speakerId,
        voiceId: activeDialogue.voiceId,
        actingInstruction: activeDialogue.actingInstruction,
        customAudioUrl: activeDialogue.customAudioUrl,
      });
    }
  }, [speechStatus, activeDialogue]);

  const handleRepeatVoice = useCallback(() => {
    soundEngine.unlockAudio();
    const seqToken = ++storySequenceRef.current;
    clearPendingTimers();

    if (activeDialogue) {
      if (!activeDialogue.isNarrator) {
        worldRef.current?.showCompanion(activeDialogue.speakerId, 30);
        const finishRepeat = () => {
          if (seqToken !== storySequenceRef.current) return;
          worldRef.current?.hideCompanion();
        };
        conversationEndTimerRef.current = window.setTimeout(
          finishRepeat,
          NARRATION_TIMING.startWatchdogMs,
        );
        audioService.speak({
          text: activeDialogue.text,
          characterId: activeDialogue.speakerId,
          voiceId: activeDialogue.voiceId,
          actingInstruction: activeDialogue.actingInstruction,
          customAudioUrl: activeDialogue.customAudioUrl,
          onStart: () => {
            if (seqToken !== storySequenceRef.current) return;
            if (conversationEndTimerRef.current !== null) {
              clearTimeout(conversationEndTimerRef.current);
            }
            conversationEndTimerRef.current = window.setTimeout(
              finishRepeat,
              NARRATION_TIMING.maxClipDurationMs,
            );
          },
          onEnd: () => {
            if (seqToken !== storySequenceRef.current) return;
            if (conversationEndTimerRef.current !== null) {
              clearTimeout(conversationEndTimerRef.current);
            }
            conversationEndTimerRef.current = window.setTimeout(
              finishRepeat,
              NARRATION_TIMING.pauseAfterCompanionMs,
            );
          },
        });
      } else {
        audioService.speak({
          text: activeDialogue.text,
          characterId: activeDialogue.speakerId,
          voiceId: activeDialogue.voiceId,
          actingInstruction: activeDialogue.actingInstruction,
          customAudioUrl: activeDialogue.customAudioUrl,
        });
      }
    } else {
      audioService.repeatLast();
    }
  }, [activeDialogue, clearPendingTimers]);

  const handleDismissDialogue = useCallback(() => {
    storySequenceRef.current += 1;
    clearPendingTimers();
    audioService.stop();
    worldRef.current?.hideCompanion();
    setActiveDialogue(null);
  }, [clearPendingTimers]);

  const isIn3DStage = phase === 'world3d' || phase === 'portal3d';

  return (
    <main className="relative flex flex-col sm:flex-row w-screen h-screen overflow-hidden select-none">
      {/* Adaptive 3D Game Stage — resizes fluidly when a station window opens beside it */}
      <div className="relative flex-1 min-w-0 min-h-0 h-full overflow-hidden">
        <WorldCanvas
          ref={worldRef}
          stations={config.stations}
          visitedIds={visitedIds}
          activeStationId={currentStation?.id ?? null}
          speakingCharacterId={
            voiceStudioOpen || !isIn3DStage
              ? null
              : activeDialogue?.speakerId ?? null
          }
          speakingLabel={activeDialogue?.speakerName ?? ''}
          atmosphere={atmosphere}
          lowPerformance={lowPerformance}
          isModalOpen={voiceStudioOpen || phase !== 'world3d'}
          onArriveStation={handleArriveStation}
          onSelectStationLabel={handleSelectStation}
          onStartWalk={handleStartWalk}
        />

        {/* Interactive 3D HUD Layer */}
        {phase === 'world3d' && (
          <StoryHud
            stations={config.stations}
            visitedIds={visitedIds}
            currentStation={currentStation}
            activeDialogue={voiceStudioOpen ? null : activeDialogue}
            activeVoiceProfile={
              activeDialogue
                ? config.characterVoices[activeDialogue.speakerId]
                : undefined
            }
            speechStatus={speechStatus}
            atmosphere={atmosphere}
            audioSettings={config.audioSettings}
            lowPerformance={lowPerformance}
            isFullscreen={isFullscreen}
            hasDockedPanel={Boolean(modalStation)}
            generatingDynamicDialogue={dynamicLoading}
            onWalkToStation={handleSelectStation}
            onOpenCurrentStation={() => {
              if (currentStation) openStationModal(currentStation);
            }}
            onOverviewCamera={() => worldRef.current?.resetOverviewCamera()}
            onReturnToBookMap={handleReturnToBookMap}
            onToggleAtmosphere={() =>
              setAtmosphere((prev) => (prev === 'claro' ? 'oscuro' : 'claro'))
            }
            onToggleLowPerf={() => setLowPerformance((v) => !v)}
            onToggleFullscreen={toggleFullscreen}
            onOpenVoiceDesign={() => {
              audioService.stop();
              setVoiceStudioOpen(true);
            }}
            onUpdateAudio={handleUpdateAudio}
            onPauseOrResumeVoice={handlePauseOrResumeVoice}
            onRepeatVoice={handleRepeatVoice}
            onGenerateDynamicDialogue={() => handleGenerateDynamicDialogue()}
            onDismissDialogue={handleDismissDialogue}
            onNudgeMove={(dx, dz) => worldRef.current?.nudgeMove(dx, dz)}
          />
        )}

        {/* Dynamic Gemini API error toast (visible only on genuine API errors) */}
        {dynamicError && phase === 'world3d' && (
          <div
            role="alert"
            className="absolute top-20 left-1/2 -translate-x-1/2 z-40 parchment-panel rounded-xl px-4 py-2.5 flex items-center gap-3 border-2 border-rose-500/60 shadow-xl max-w-md"
          >
            <span className="text-xs font-medium text-rose-900 dark:text-rose-200">
              {dynamicError}
            </span>
            <button
              type="button"
              onClick={() => setDynamicError(null)}
              aria-label="Cerrar aviso"
              className="p-1 rounded hover:bg-black/10 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Dynamic Non-Interruptive Parchment Station Panel (5 Stations in World 3D) */}
      {phase === 'world3d' && (
        <StationModal
          station={modalStation}
          studentReflection={studentReflection}
          onChangeStudentReflection={setStudentReflection}
          onSaveStudentReflection={handleSaveStudentReflection}
          reflectionSavedAt={reflectionSavedAt}
          radioArtifact={radioArtifact}
          posterArtifact={posterArtifact}
          onUpdateRadioArtifact={setRadioArtifact}
          onUpdatePosterArtifact={setPosterArtifact}
          onSpeakCharacter={handleSpeakCharacterDirect}
          onGenerateDynamicDialogue={(st, cid) => handleGenerateDynamicDialogue(st, cid)}
          dynamicLoading={dynamicLoading}
          onClose={closeStationModal}
        />
      )}

      {/* Phase 2: Playable 2D Video Game Inside Open Two-Page Book (4 Worlds) */}
      {phase === 'map2d' && (
        <Book2DWorldGame
          bookTitle={config.bookTitle}
          bookSubtitle={config.bookSubtitle}
          tagline={config.coverTagline}
          worlds={config.bookWorlds}
          audioSettings={config.audioSettings}
          onEnterWorld3D={handleEnterWorld3D}
          onSpeakWorldCharacter={handleSpeakWorldCharacter}
          onOpenVoiceDesign={() => {
            audioService.stop();
            setVoiceStudioOpen(true);
          }}
          onToggleVoiceEnabled={() =>
            handleUpdateAudio({ voiceEnabled: !config.audioSettings.voiceEnabled })
          }
        />
      )}

      {/* Phase 3 Portal Transition Overlay */}
      {phase === 'portal3d' && (
        <div
          data-testid="portal-3d-transition"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center select-none"
          style={{
            background:
              'radial-gradient(circle at center, rgba(35,108,74,0.95) 0%, rgba(16,42,30,0.98) 55%, rgba(8,14,10,1) 100%)',
          }}
        >
          <div className="relative w-44 h-44 flex items-center justify-center">
            <div className="animate-portal-spin absolute inset-0 rounded-full border-4 border-dashed border-[#ffe08a]" />
            <div className="w-28 h-28 rounded-full bg-gradient-to-br from-emerald-400/40 to-amber-300/35 border-2 border-[#fff0bd] flex items-center justify-center shadow-[0_0_50px_rgba(246,204,92,0.7)]">
              <Sparkles className="w-12 h-12 text-[#fff2c2]" aria-hidden="true" />
            </div>
          </div>
          <h2 className="mt-6 font-display text-2xl sm:text-3xl font-bold tracking-wider text-[#ffe8a3]">
            ENTRA AL REINO DE LOS ESTEREOTIPOS
          </h2>
          <p className="mt-2 font-story italic text-sm sm:text-base text-emerald-100 max-w-md">
            Cruzando el portal mágico hacia el mundo inmersivo 3D...
          </p>
        </div>
      )}

      {/* Voice Design Studio (Gemini API Archetypes + Scene Script Acting) */}
      <VoiceDesignPanel
        open={voiceStudioOpen}
        config={config}
        onSaveConfig={handleSaveVoiceConfig}
        onClose={() => {
          audioService.stop();
          setVoiceStudioOpen(false);
        }}
      />

      {/* Phase 1: Closed Medieval Storybook Cover & Opening Page-Turn Transition */}
      <StoryBookIntro
        title={config.bookTitle}
        subtitle={config.bookSubtitle}
        tagline={config.coverTagline}
        phase={phase}
        onOpenStory={handleOpenStory}
      />
    </main>
  );
}
