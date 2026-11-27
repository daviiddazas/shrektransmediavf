import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Mic,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GENERATED_TEXTURES } from '../three/proceduralTextures';
import { AudioSettings, BookWorld2D, CharacterId } from '../types/story';
import { findNearestWorld2D } from '../utils/storyLogic';

interface Book2DWorldGameProps {
  bookTitle: string;
  bookSubtitle: string;
  tagline: string;
  worlds: BookWorld2D[];
  audioSettings: AudioSettings;
  onEnterWorld3D: () => void;
  onSpeakWorldCharacter: (characterId: CharacterId, speakerName: string, text: string) => void;
  onOpenVoiceDesign: () => void;
  onToggleVoiceEnabled: () => void;
}

export const Book2DWorldGame: React.FC<Book2DWorldGameProps> = ({
  bookTitle,
  bookSubtitle,
  tagline,
  worlds,
  audioSettings,
  onEnterWorld3D,
  onSpeakWorldCharacter,
  onOpenVoiceDesign,
  onToggleVoiceEnabled,
}) => {
  const [playerPos, setPlayerPos] = useState<{ x: number; y: number }>({ x: 16, y: 50 });
  const [facing, setFacing] = useState<'left' | 'right'>('right');
  const [isWalking, setIsWalking] = useState(false);
  const [walkPhase, setWalkPhase] = useState(0);
  const [visitedWorlds, setVisitedWorlds] = useState<number[]>([]);
  const [activeWorld, setActiveWorld] = useState<BookWorld2D | null>(null);
  const [dismissedWorldId, setDismissedWorldId] = useState<number | null>(null);
  const [cardImgError, setCardImgError] = useState<Record<number, boolean>>({});

  const playerPosRef = useRef(playerPos);
  playerPosRef.current = playerPos;
  const walkTargetRef = useRef<{ x: number; y: number; openWorldId?: number } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const dismissedRef = useRef<number | null>(null);
  dismissedRef.current = dismissedWorldId;
  const activeWorldRef = useRef<BookWorld2D | null>(null);
  activeWorldRef.current = activeWorld;
  const worldsRef = useRef(worlds);
  worldsRef.current = worlds;
  const mapStageRef = useRef<HTMLDivElement | null>(null);

  const openWorldFicha = useCallback((world: BookWorld2D) => {
    setActiveWorld(world);
    setVisitedWorlds((prev) => (prev.includes(world.id) ? prev : [...prev, world.id]));
  }, []);

  // Keyboard movement (WASD + Arrow Keys)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(
          e.code,
        )
      ) {
        e.preventDefault();
        keysRef.current.add(e.code);
        walkTargetRef.current = null;
      }
      if (e.key === 'Escape' && activeWorldRef.current) {
        setDismissedWorldId(activeWorldRef.current.id);
        setActiveWorld(null);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    const handleBlur = () => {
      keysRef.current.clear();
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // 2D Game Loop inside the open book
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      let vx = 0;
      let vy = 0;
      const keys = keysRef.current;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) vx -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) vx += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) vy -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) vy += 1;

      const speed = 34; // % of book width/height per second
      let moved = false;
      let nextPos = playerPosRef.current;

      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        const nx = (vx / len) * speed * dt;
        const ny = (vy / len) * speed * dt;
        if (vx < -0.05) setFacing('left');
        if (vx > 0.05) setFacing('right');
        nextPos = {
          x: Math.min(92, Math.max(8, nextPos.x + nx)),
          y: Math.min(86, Math.max(16, nextPos.y + ny)),
        };
        moved = true;
      } else if (walkTargetRef.current) {
        const target = walkTargetRef.current;
        const dx = target.x - nextPos.x;
        const dy = target.y - nextPos.y;
        const dist = Math.hypot(dx, dy);
        if (dx < -0.4) setFacing('left');
        if (dx > 0.4) setFacing('right');

        if (dist <= 1.6) {
          nextPos = { x: target.x, y: target.y };
          const arriveWorldId = target.openWorldId;
          walkTargetRef.current = null;
          setIsWalking(false);
          if (arriveWorldId !== undefined && dismissedRef.current !== arriveWorldId) {
            const w = worldsRef.current.find((item) => item.id === arriveWorldId);
            if (w) {
              openWorldFicha(w);
            }
          }
        } else {
          const step = Math.min(dist, speed * dt);
          nextPos = {
            x: Math.min(92, Math.max(8, nextPos.x + (dx / dist) * step)),
            y: Math.min(86, Math.max(16, nextPos.y + (dy / dist) * step)),
          };
          moved = true;
        }
      }

      if (moved) {
        playerPosRef.current = nextPos;
        setPlayerPos(nextPos);
        setIsWalking(true);
        setWalkPhase((p) => (p + dt * 13) % (Math.PI * 2));

        // Proximity detection to the 4 Worlds
        const near = findNearestWorld2D(nextPos, worldsRef.current, 10.2);
        if (near) {
          if (dismissedRef.current !== near.id && activeWorldRef.current?.id !== near.id) {
            openWorldFicha(near);
          }
        } else {
          if (dismissedRef.current !== null) {
            setDismissedWorldId(null);
          }
        }
      } else {
        setIsWalking(false);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [openWorldFicha]);

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input, textarea')) return;
    const rect = mapStageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const xPct = Math.min(92, Math.max(8, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.min(86, Math.max(16, ((e.clientY - rect.top) / rect.height) * 100));
    walkTargetRef.current = { x: xPct, y: yPct };
  };

  const handleWalkToWorld = (world: BookWorld2D) => {
    setDismissedWorldId(null);
    walkTargetRef.current = { x: world.position.x, y: world.position.y, openWorldId: world.id };
  };

  const nudge2D = (dx: number, dy: number) => {
    const nextX = Math.min(92, Math.max(8, playerPosRef.current.x + dx * 6));
    const nextY = Math.min(86, Math.max(16, playerPosRef.current.y + dy * 6));
    if (dx < 0) setFacing('left');
    if (dx > 0) setFacing('right');
    walkTargetRef.current = { x: nextX, y: nextY };
  };

  const legOffset = isWalking ? Math.sin(walkPhase) * 5 : 0;
  const bodyBob = isWalking ? Math.abs(Math.cos(walkPhase)) * 3 : 0;

  return (
    <div
      data-testid="book-2d-world"
      className="fixed inset-0 z-30 flex flex-col items-center justify-between p-2 sm:p-4 overflow-hidden select-none"
      style={{
        background: 'radial-gradient(circle at 50% 35%, #3d2817 0%, #21140b 65%, #110a05 100%)',
      }}
    >
      {/* Top Book Header & Quick Actions */}
      <header className="w-full max-w-6xl flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="parchment-panel rounded-xl px-3 sm:px-3.5 py-2 flex items-center gap-2.5 sm:gap-3 max-w-full min-w-0">
          <BookOpen className="w-5 h-5 text-[#2e5d3a] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h1 className="font-display text-xs sm:text-sm md:text-base font-bold text-[#2b1c0e] dark:text-amber-100 truncate">
              {bookTitle}: {bookSubtitle}
            </h1>
            <p className="font-story italic text-[11px] sm:text-xs text-[#6f4f28] dark:text-amber-200/80 truncate">
              “{tagline}”
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleVoiceEnabled}
            className="parchment-panel inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#2d1d0e] dark:text-amber-100 cursor-pointer"
          >
            {audioSettings.voiceEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#2e5d3a]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {audioSettings.voiceEnabled ? 'Voz activa' : 'Voz silenciada'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenVoiceDesign}
            className="parchment-panel inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#2d1d0e] dark:text-amber-100 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5 text-[#2e5d3a]" aria-hidden="true" />
            <span className="hidden sm:inline">Diseño de Voz</span>
          </button>
        </div>
      </header>

      {/* CENTRAL INTERACTIVE TWO-PAGE OPEN BOOK SPREAD */}
      <div className="animate-book-spread relative flex-1 w-full max-w-6xl my-2 min-h-0 flex items-center justify-center">
        {/* Leather outer book cover frame */}
        <div
          ref={mapStageRef}
          onClick={handleStageClick}
          data-testid="open-book-spread"
          className="relative w-full h-full max-h-[680px] rounded-2xl p-2 sm:p-3.5 shadow-[0_32px_80px_rgba(0,0,0,0.82)] border-4 border-[#6c4724] bg-gradient-to-b from-[#3b2513] via-[#2b1a0d] to-[#1f1208] cursor-crosshair overflow-hidden"
        >
          {/* Two Visible Parchment Pages */}
          <div className="relative w-full h-full rounded-xl overflow-hidden grid grid-cols-2 border-2 border-[#b59052] shadow-inner">
            {/* LEFT PAGE */}
            <div
              className="relative h-full border-r border-[#8d6833]/55"
              style={{
                backgroundImage: `linear-gradient(90deg, rgba(247,237,213,0.92) 0%, rgba(242,229,198,0.88) 88%, rgba(168,128,74,0.34) 100%), url(${GENERATED_TEXTURES.parchmentTile})`,
                backgroundSize: 'cover',
              }}
            >
              {/* Ornate medieval inner border */}
              <div className="pointer-events-none absolute inset-2.5 sm:inset-4 rounded-lg border border-[#8e6732]/45" />
              <div className="pointer-events-none absolute top-3.5 left-5 text-[10px] sm:text-xs font-display font-bold tracking-widest text-[#6b4922]/85">
                PÁGINA I · EL PANTANO Y EL BOSQUE
              </div>
              <div className="pointer-events-none absolute bottom-3 left-5 text-[10px] font-display text-[#7b592e]/80">
                1
              </div>
            </div>

            {/* RIGHT PAGE */}
            <div
              className="relative h-full border-l border-[#8d6833]/55"
              style={{
                backgroundImage: `linear-gradient(270deg, rgba(247,237,213,0.92) 0%, rgba(242,229,198,0.88) 88%, rgba(168,128,74,0.34) 100%), url(${GENERATED_TEXTURES.parchmentTile})`,
                backgroundSize: 'cover',
              }}
            >
              <div className="pointer-events-none absolute inset-2.5 sm:inset-4 rounded-lg border border-[#8e6732]/45" />
              <div className="pointer-events-none absolute top-3.5 right-5 text-[10px] sm:text-xs font-display font-bold tracking-widest text-[#6b4922]/85">
                PÁGINA II · MUY MUY LEJANO
              </div>
              <div className="pointer-events-none absolute bottom-3 right-5 text-[10px] font-display text-[#7b592e]/80">
                2
              </div>
            </div>

            {/* Center Book Spine Shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 bg-gradient-to-r from-black/15 via-black/30 to-black/15 z-10"
            />

            {/* Illustrated 2D Fantasy Map Path & Biomes SVG */}
            <svg
              viewBox="0 0 1000 600"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full z-10"
              aria-hidden="true"
            >
              {/* Swamp biome left top (Mundo 1) */}
              <ellipse cx="220" cy="188" rx="152" ry="98" fill="rgba(78, 130, 58, 0.24)" />
              <ellipse cx="205" cy="215" rx="90" ry="26" fill="rgba(64, 128, 114, 0.22)" />
              <path d="M 105 165 Q 112 135 118 165 M 118 168 Q 126 140 132 168" stroke="rgba(62, 102, 42, 0.55)" strokeWidth="3" fill="none" />

              {/* Enchanted forest biome left bottom (Mundo 2) */}
              <ellipse cx="300" cy="428" rx="156" ry="98" fill="rgba(50, 118, 72, 0.22)" />
              <polygon points="165,435 182,388 199,435" fill="rgba(46, 98, 56, 0.35)" />
              <polygon points="405,442 422,395 439,442" fill="rgba(46, 98, 56, 0.35)" />

              {/* Kingdom of Stereotypes glow right top (Mundo 3 - Portal 3D) */}
              <ellipse cx="710" cy="188" rx="164" ry="108" fill="rgba(214, 160, 52, 0.28)" />
              <ellipse cx="710" cy="188" rx="115" ry="76" fill="none" stroke="rgba(201, 146, 44, 0.45)" strokeWidth="2.5" strokeDasharray="8 6" />

              {/* Final plaza right bottom (Mundo 4) */}
              <ellipse cx="760" cy="432" rx="150" ry="96" fill="rgba(75, 138, 126, 0.22)" />

              {/* Winding river separating left and right pages slightly */}
              <path
                d="M 520 15 Q 485 180 515 315 T 490 585"
                fill="none"
                stroke="rgba(74, 146, 158, 0.36)"
                strokeWidth="22"
                strokeLinecap="round"
              />

              {/* Cobblestone trail uniting Worlds 1 -> 2 -> 3 -> 4 */}
              <path
                d="M 220 186 Q 230 330 300 426 Q 480 390 710 186 Q 785 290 760 432"
                fill="none"
                stroke="rgba(124, 94, 52, 0.55)"
                strokeWidth="18"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 220 186 Q 230 330 300 426 Q 480 390 710 186 Q 785 290 760 432"
                fill="none"
                stroke="rgba(244, 224, 178, 0.85)"
                strokeWidth="7"
                strokeDasharray="12 12"
                strokeLinecap="round"
              />
            </svg>

            {/* FOUR EXPLORABLE WORLDS (1..4) */}
            {worlds.map((world) => {
              const isVisited = visitedWorlds.includes(world.id);
              const isActive = activeWorld?.id === world.id;
              const isPortal = world.isPortalTo3D;

              return (
                <button
                  key={world.id}
                  type="button"
                  data-testid={`book-world-${world.number}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleWalkToWorld(world);
                  }}
                  style={{
                    left: `${world.position.x}%`,
                    top: `${world.position.y}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 group flex flex-col items-center cursor-pointer transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-amber-500`}
                >
                  <div
                    className={`relative w-14 h-14 sm:w-20 sm:h-20 rounded-2xl border-2 shadow-lg flex items-center justify-center transition-all ${
                      isPortal
                        ? 'bg-gradient-to-br from-[#1f5c43] via-[#2b7a58] to-[#b58222] border-[#ffe394] ring-4 ring-amber-300/45'
                        : isActive
                          ? 'bg-[#b77c1f] border-[#ffe394] text-white'
                          : isVisited
                            ? 'bg-[#2e5d3a] border-[#96cf8e] text-white'
                            : 'bg-[#f8ecd0] border-[#8b622e] text-[#2b1c0e]'
                    }`}
                  >
                    {/* Number badge 1-4 */}
                    <span
                      className={`absolute -top-2.5 -left-2.5 w-7 h-7 rounded-full flex items-center justify-center font-display text-xs sm:text-sm font-bold border-2 shadow ${
                        isPortal
                          ? 'bg-amber-400 text-[#261607] border-white'
                          : 'bg-[#2b1c0e] text-[#f9e1a3] border-[#d6ab4d]'
                      }`}
                    >
                      {world.number}
                    </span>

                    {world.number === 1 && (
                      <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-11 sm:h-11" aria-hidden="true">
                        <ellipse cx="24" cy="36" rx="16" ry="5" fill="#4f8f5c" />
                        <path d="M12 34 Q14 14 24 14 Q34 14 36 34 Z" fill={isVisited || isActive ? '#e9d3a3' : '#6d4c2b'} />
                        <path d="M20 34 L20 24 Q24 21 28 24 L28 34 Z" fill="#2c1d10" />
                        <circle cx="34" cy="14" r="3" fill="#f5c65b" />
                      </svg>
                    )}
                    {world.number === 2 && (
                      <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-11 sm:h-11" aria-hidden="true">
                        <polygon points="18,35 24,13 30,35" fill={isVisited || isActive ? '#b9eb9c' : '#2e5d3a'} />
                        <polygon points="10,36 15,21 20,36" fill={isVisited || isActive ? '#9cd97d' : '#3d7448'} />
                        <polygon points="28,36 33,21 38,36" fill={isVisited || isActive ? '#9cd97d' : '#3d7448'} />
                        <circle cx="24" cy="10" r="2.5" fill="#f7cf63" />
                      </svg>
                    )}
                    {world.number === 3 && (
                      <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-12 sm:h-12" aria-hidden="true">
                        <rect x="11" y="20" width="6" height="18" fill="#efe2c2" />
                        <rect x="31" y="20" width="6" height="18" fill="#efe2c2" />
                        <rect x="17" y="24" width="14" height="14" fill="#d9c394" />
                        <polygon points="10,20 14,11 18,20" fill="#d8a22f" />
                        <polygon points="30,20 34,11 38,20" fill="#d8a22f" />
                        <polygon points="20,24 24,12 28,24" fill="#f2c44d" />
                        <path d="M21 38 L21 30 Q24 27 27 30 L27 38 Z" fill="#234d39" />
                      </svg>
                    )}
                    {world.number === 4 && (
                      <svg viewBox="0 0 48 48" className="w-9 h-9 sm:w-11 sm:h-11" aria-hidden="true">
                        <path d="M12 30 L10 17 L18 23 L24 13 L30 23 L38 17 L36 30 Z" fill={isVisited || isActive ? '#ffe28a' : '#b77c1f'} stroke="#6a4613" strokeWidth="1.5" />
                        <rect x="12" y="32" width="24" height="4" rx="2" fill={isVisited || isActive ? '#fff2c2' : '#7b5520'} />
                      </svg>
                    )}
                  </div>

                  <span
                    className={`mt-1.5 px-2.5 py-0.5 rounded-md text-[10px] sm:text-[11px] font-display font-bold border shadow-sm max-w-[180px] sm:max-w-[250px] text-center leading-tight ${
                      isPortal
                        ? 'bg-[#1b4735] text-[#ffe9a8] border-[#f4c75c]'
                        : 'bg-[#fff7e2]/95 text-[#2b1c0e] border-[#8e6732]/60'
                    }`}
                  >
                    {world.title.replace(/^MUNDO \d+:\s*/i, `${world.number}. `)}
                  </span>
                </button>
              );
            })}

            {/* PLAYABLE 2D ANIMATED SHREK SPRITE */}
            <div
              data-testid="shrek-2d-player"
              aria-label="Shrek explorador en el mapa 2D"
              style={{
                left: `${playerPos.x}%`,
                top: `${playerPos.y}%`,
                transform: `translate(-50%, -65%)`,
              }}
              className="pointer-events-none absolute z-30 transition-[left,top] duration-75"
            >
              <div
                style={{
                  transform: `scaleX(${facing === 'left' ? -1 : 1}) translateY(${-bodyBob}px)`,
                }}
                className="relative flex flex-col items-center"
              >
                {/* Ground shadow */}
                <div className="absolute -bottom-1 w-10 h-3 rounded-full bg-black/35" />

                {/* Animated 2D Shrek Character SVG */}
                <svg width="54" height="66" viewBox="0 0 64 78" className="drop-shadow-md">
                  {/* Legs */}
                  <rect
                    x={21}
                    y={52 + legOffset * 0.45}
                    width="8"
                    height="18"
                    rx="3"
                    fill="#5c4734"
                  />
                  <rect
                    x={35}
                    y={52 - legOffset * 0.45}
                    width="8"
                    height="18"
                    rx="3"
                    fill="#5c4734"
                  />
                  <ellipse cx="25" cy={71 + legOffset * 0.45} rx="6" ry="3.5" fill="#2b1a10" />
                  <ellipse cx="39" cy={71 - legOffset * 0.45} rx="6" ry="3.5" fill="#2b1a10" />

                  {/* Tunic & leather vest */}
                  <ellipse cx="32" cy="44" rx="16" ry="15" fill="#e6dcc2" stroke="#4b3120" strokeWidth="2" />
                  <path d="M 20 35 Q 32 42 44 35 L 42 54 L 22 54 Z" fill="#4b3120" />
                  <rect x="17" y="48" width="30" height="5" rx="2" fill="#2b1a10" />
                  <rect x="29" y="47" width="6" height="7" rx="1" fill="#d4a438" />

                  {/* Arms */}
                  <path
                    d={`M 16 36 L ${10 - legOffset * 0.5} 48`}
                    stroke="#e6dcc2"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <circle cx={10 - legOffset * 0.5} cy="49" r="4" fill="#6fa63b" />
                  <path
                    d={`M 48 36 L ${54 + legOffset * 0.5} 48`}
                    stroke="#e6dcc2"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <circle cx={54 + legOffset * 0.5} cy="49" r="4" fill="#6fa63b" />

                  {/* Trumpet Ogre Ears */}
                  <path d="M 18 18 L 9 11 L 13 21 Z" fill="#6fa63b" stroke="#3c5e1f" strokeWidth="1.5" />
                  <path d="M 46 18 L 55 11 L 51 21 Z" fill="#6fa63b" stroke="#3c5e1f" strokeWidth="1.5" />

                  {/* Head */}
                  <circle cx="32" cy="21" r="14" fill="#6fa63b" stroke="#3c5e1f" strokeWidth="1.5" />
                  <circle cx="27" cy="19" r="2.6" fill="#fff" />
                  <circle cx="37" cy="19" r="2.6" fill="#fff" />
                  <circle cx="27.6" cy="19" r="1.4" fill="#2b1a10" />
                  <circle cx="37.6" cy="19" r="1.4" fill="#2b1a10" />
                  <ellipse cx="32" cy="23" rx="3.4" ry="2.2" fill="#5b8e2e" />
                  <path d="M 27 27 Q 32 31 37 27" fill="none" stroke="#2b1a10" strokeWidth="2" strokeLinecap="round" />
                </svg>

                <span className="mt-0.5 px-1.5 py-0.2 rounded bg-[#213e28]/90 text-[#f9e7b2] text-[10px] font-bold tracking-wide shadow">
                  Shrek
                </span>
              </div>
            </div>

            {/* WORLD POPUP INFO FICHA (Non-interruptive floating card inside the open spread) */}
            {activeWorld && (
              <div
                data-testid="world-2d-card"
                onClick={(e) => e.stopPropagation()}
                className={`animate-world-card absolute z-40 bottom-2 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 ${
                  activeWorld.pageSide === 'left' ? 'sm:right-3' : 'sm:left-3'
                } sm:top-3 sm:bottom-auto w-[94%] sm:w-[385px] md:w-[415px] max-h-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl p-3 sm:p-3.5 shadow-2xl border-2 ${
                  activeWorld.isPortalTo3D
                    ? 'bg-gradient-to-b from-[#173c2c] to-[#0f261c] text-[#fdf4db] border-[#f2c659]'
                    : 'parchment-panel text-[#2b1c0e] dark:text-amber-50 border-[#9a7239]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${
                        activeWorld.isPortalTo3D
                          ? 'bg-amber-400 text-[#221506]'
                          : 'bg-[#2e5d3a] text-white'
                      }`}
                    >
                      MUNDO {activeWorld.number} DE 4
                    </span>
                    <h2
                      className={`font-display text-sm sm:text-base font-bold mt-1 leading-tight ${
                        activeWorld.isPortalTo3D ? 'text-[#ffe396]' : ''
                      }`}
                    >
                      {activeWorld.title}
                    </h2>
                    <p
                      className={`text-[11px] font-medium ${
                        activeWorld.isPortalTo3D
                          ? 'text-emerald-200'
                          : 'text-[#735127] dark:text-amber-200/80'
                      }`}
                    >
                      {activeWorld.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Cerrar ficha del mundo"
                    onClick={() => {
                      if (walkTargetRef.current?.openWorldId === activeWorld.id) {
                        walkTargetRef.current = null;
                      }
                      setDismissedWorldId(activeWorld.id);
                      setActiveWorld(null);
                    }}
                    className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Representative Image */}
                <div className="mt-2 relative w-full h-28 sm:h-32 rounded-xl overflow-hidden border border-black/20 bg-[#20160d]">
                  {!cardImgError[activeWorld.id] && activeWorld.imageUrl ? (
                    <img
                      src={activeWorld.imageUrl}
                      alt={activeWorld.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setCardImgError((prev) => ({ ...prev, [activeWorld.id]: true }))
                      }
                      className="w-full h-full object-contain bg-[#20160d]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-3 text-center bg-gradient-to-br from-[#23472e] to-[#4c3318] text-amber-100 text-xs font-display">
                      {activeWorld.title}
                    </div>
                  )}
                </div>

                {/* Short description + Educational info */}
                <p
                  className={`mt-2 text-xs font-story leading-snug ${
                    activeWorld.isPortalTo3D ? 'text-amber-50' : ''
                  }`}
                >
                  {activeWorld.shortDescription}
                </p>

                <div
                  className={`mt-2 p-2.5 rounded-xl text-[11px] leading-snug border ${
                    activeWorld.isPortalTo3D
                      ? 'bg-black/30 border-amber-300/40 text-amber-100'
                      : 'bg-black/5 dark:bg-white/5 border-[#8c6838]/25'
                  }`}
                >
                  <p className="font-medium">{activeWorld.educationalInfo}</p>
                  {activeWorld.highlights.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5 list-disc list-inside opacity-90">
                      {activeWorld.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSpeakWorldCharacter(
                        activeWorld.characterId,
                        activeWorld.characterId.toUpperCase(),
                        activeWorld.characterDialogue,
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      activeWorld.isPortalTo3D
                        ? 'bg-white/15 hover:bg-white/25 text-amber-100'
                        : 'bg-black/10 dark:bg-white/10 hover:bg-black/15'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Escuchar personaje</span>
                  </button>

                  {activeWorld.isPortalTo3D ? (
                    <button
                      type="button"
                      data-testid="btn-enter-3d"
                      onClick={onEnterWorld3D}
                      className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-display text-xs font-bold tracking-wide text-[#241404] bg-gradient-to-b from-[#ffe28a] to-[#d99d26] hover:from-[#ffeba8] hover:to-[#e5aa32] border border-[#fff5cf] shadow-xl cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>ENTRAR AL MUNDO 3D</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (walkTargetRef.current?.openWorldId === activeWorld.id) {
                          walkTargetRef.current = null;
                        }
                        setDismissedWorldId(activeWorld.id);
                        setActiveWorld(null);
                      }}
                      className="ml-auto px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] cursor-pointer"
                    >
                      Seguir caminando
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Controls Bar: Optional Visual/Touch D-Pad + World Quick Step + Instructions */}
      <footer className="w-full max-w-6xl flex flex-wrap items-center justify-between gap-2 z-20">
        <div className="parchment-panel rounded-xl px-3 py-1.5 flex items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Caminar hacia la izquierda"
              onClick={() => nudge2D(-1, 0)}
              className="p-1.5 rounded bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Caminar hacia arriba"
              onClick={() => nudge2D(0, -1)}
              className="p-1.5 rounded bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Caminar hacia abajo"
              onClick={() => nudge2D(0, 1)}
              className="p-1.5 rounded bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Caminar hacia la derecha"
              onClick={() => nudge2D(1, 0)}
              className="p-1.5 rounded bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <span className="text-[11px] font-medium text-[#5c3e1c] dark:text-amber-200/85 hidden sm:inline">
            Usa WASD, flechas o haz clic en el mapa para caminar con Shrek hacia los 4 mundos
          </span>
        </div>

        <div className="parchment-panel rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
          {worlds.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => handleWalkToWorld(w)}
              className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                w.isPortalTo3D
                  ? 'bg-[#2e5d3a] text-[#ffe596] border border-[#e3b84b]'
                  : visitedWorlds.includes(w.id)
                    ? 'bg-[#b77c1f] text-white'
                    : 'bg-black/5 dark:bg-white/10 hover:bg-black/10'
              }`}
            >
              Mundo {w.number}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
};
