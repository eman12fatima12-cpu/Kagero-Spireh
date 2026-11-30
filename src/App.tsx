import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameModal } from './components/GameModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SplashScreen } from './components/SplashScreen';
import { TitleOverlay } from './components/TitleOverlay';
import { TouchControls } from './components/TouchControls';
import { soundEngine } from './game/audio';
import { SmartDungeonEngine } from './game/dungeonEngine';
import { CameraMode, GeneratorStyle, HeroPerkId, HudSnapshot, VisualThemeId } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SmartDungeonEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [muted, setMuted] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [playerNameInput, setPlayerNameInput] = useState(() => {
    try {
      return localStorage.getItem('kagero_player_name') || 'Kagero';
    } catch {
      return 'Kagero';
    }
  });
  const [showSplash, setShowSplash] = useState(true);
  const [touchEnabled, setTouchEnabled] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(pointer: coarse)').matches ||
        window.innerWidth < 900
      : false,
  );

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new SmartDungeonEngine(el, (snap) => {
      setHud(snap);
    });
    engine.setUiBlocked(true);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setUiBlocked(showSplash);
  }, [showSplash]);

  useEffect(() => {
    if (!touchEnabled || hud?.status !== 'playing') {
      engineRef.current?.setTouchMove(0, 0);
    }
  }, [touchEnabled, hud?.status]);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleToggleTouch = () => {
    setTouchEnabled((prev) => !prev);
  };

  const handleSelectStyle = (style: GeneratorStyle) => {
    engineRef.current?.setGeneratorStyle(style);
  };

  const handleSelectLevel = (level: number) => {
    setSelectedLevel(level);
    engineRef.current?.setStartingFloor(level);
  };

  const handleChangePlayerName = (name: string) => {
    setPlayerNameInput(name);
    engineRef.current?.setPlayerName(name);
  };

  const handleSelectVisualTheme = (themeId: VisualThemeId) => {
    engineRef.current?.setVisualTheme(themeId);
  };

  const handleSelectCameraMode = (mode: CameraMode) => {
    engineRef.current?.setCameraMode(mode);
  };

  const handleSelectHeroPerk = (perk: HeroPerkId) => {
    engineRef.current?.setHeroPerk(perk);
  };

  const handleRandomizeSeed = () => {
    engineRef.current?.randomizeSeed();
  };

  const handleStart = () => {
    engineRef.current?.startNewGame(undefined, undefined, selectedLevel);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#07060f]">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />
      <OfflineIndicator />

      {showSplash && (
        <SplashScreen
          engineReady={hud !== null}
          onComplete={handleSplashComplete}
        />
      )}

      {!showSplash && hud?.status === 'title' && (
        <TitleOverlay
          style={hud.generatorStyle}
          seed={hud.seed}
          selectedLevel={selectedLevel}
          playerName={playerNameInput}
          visualTheme={hud.visualTheme}
          cameraMode={hud.cameraMode}
          heroPerk={hud.heroPerk}
          bestScore={hud.bestScore}
          onChangePlayerName={handleChangePlayerName}
          onSelectVisualTheme={handleSelectVisualTheme}
          onSelectCameraMode={handleSelectCameraMode}
          onSelectHeroPerk={handleSelectHeroPerk}
          onSelectLevel={handleSelectLevel}
          onSelectStyle={handleSelectStyle}
          onRandomizeSeed={handleRandomizeSeed}
          onStart={handleStart}
        />
      )}

      {hud && hud.status !== 'title' && (
        <GameHud
          hud={hud}
          muted={muted}
          touchEnabled={touchEnabled}
          onToggleMute={handleToggleMute}
          onToggleTouch={handleToggleTouch}
          onPause={() => engineRef.current?.togglePause()}
          onCycleCamera={() => engineRef.current?.cycleCameraMode()}
          onAdjustZoom={(delta) => engineRef.current?.adjustCameraZoom(delta)}
          onRotateOrbit={(deltaRad) => engineRef.current?.rotateOrbit(deltaRad)}
          onResetCamera={() => engineRef.current?.resetCameraView()}
          onTriggerSkill={(skill) => engineRef.current?.triggerSkillFromUi(skill)}
        />
      )}

      {hud?.status === 'playing' && touchEnabled && (
        <TouchControls
          cooldowns={hud.cooldowns}
          spirit={hud.spirit}
          nearSeal={hud.nearSeal}
          sealBroken={hud.sealBroken}
          onMove={(vx, vz) => engineRef.current?.setTouchMove(vx, vz)}
          onTriggerSkill={(skill) => engineRef.current?.triggerSkillFromUi(skill)}
        />
      )}

      {hud &&
        (hud.status === 'paused' ||
          hud.status === 'escaped' ||
          hud.status === 'victory' ||
          hud.status === 'gameover') && (
          <GameModal
            hud={hud}
            onResume={() => engineRef.current?.togglePause()}
            onRestart={() =>
              engineRef.current?.startNewGame(undefined, undefined, selectedLevel)
            }
            onTitle={() => engineRef.current?.returnToTitle()}
            onSelectVisualTheme={handleSelectVisualTheme}
            onSelectCameraMode={handleSelectCameraMode}
          />
        )}
    </div>
  );
}
