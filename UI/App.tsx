import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PromzonaGameWorld, type HudCombatFeedback } from '../CORE/WORLD/promzonaGameWorld';
import { createInitialGameplayState, type GameplaySnapshot } from '../CORE/GAMEPLAY/gameState';
import type { MapLoadProgress } from '../CORE/MAP_LOADER/mapLoader';
import { getEquipmentDefinition, type EquipmentId } from '../EQUIPMENT/equipmentRegistry';
import {
  loadSaveData,
  persistSaveData,
  resetSaveData,
  type MissionCheckpointSave,
  type RubezhSaveData,
} from '../CORE/SAVE/saveSystem';
import { CAMPAIGN_MISSIONS, getMissionById } from '../CORE/CAMPAIGN/campaignData';
import type { MissionRuntimeSnapshot } from '../CORE/CAMPAIGN/missionManager';
import type { GameSettings } from '../CORE/CONFIG/settingsConfig';
import type { WeatherProfileId } from '../CORE/WEATHER/weatherSystem';
import { MainMenu } from './components/MainMenu';
import { SettingsModal } from './components/SettingsModal';
import {
  IntelDocumentModal,
  LandscapeAdvisoryOverlay,
  LoadingScreenOverlay,
  MissionOutcomeModal,
  PauseMenuModal,
} from './components/PauseAndOutcomeModals';
import { GameHud } from './components/GameHud';
import { TouchControlsOverlay } from './components/TouchControlsOverlay';

type AppScreenState = 'menu' | 'loading' | 'playing' | 'paused' | 'ended';

export const App: React.FC = () => {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<PromzonaGameWorld | null>(null);

  const [saveData, setSaveData] = useState<RubezhSaveData>(() => loadSaveData().data);
  const saveRef = useRef<RubezhSaveData>(saveData);

  const [screen, setScreen] = useState<AppScreenState>('menu');
  const screenRef = useRef<AppScreenState>('menu');
  const [pendingMissionId, setPendingMissionId] = useState<string>(saveData.campaign.activeMissionId);
  const [pendingWeather, setPendingWeather] = useState<WeatherProfileId>('morning_mist');
  const [activeMissionId, setActiveMissionId] = useState<string>(saveData.campaign.activeMissionId);
  const [missionSnapshot, setMissionSnapshot] = useState<MissionRuntimeSnapshot | null>(null);
  const [outcome, setOutcome] = useState<'completed' | 'failed' | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState<MapLoadProgress>({
    percent: 0,
    stage: 'Initializing Promzona sector...',
    bytesLoaded: 0,
    bytesTotal: 0,
  });
  const [mapError, setMapError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const [snapshot, setSnapshot] = useState<GameplaySnapshot>(() => createInitialGameplayState());
  const [feedback, setFeedback] = useState<HudCombatFeedback>({
    hitmarkerAt: 0,
    headshotHit: false,
    damageFlashAt: 0,
    scannerReadout: null,
    toastMessage: null,
    toastAt: 0,
    fireMode: 'auto',
    stealthVisibility: 0.7,
    stealthConcealment: 'exposed',
    maxAwareness: 0,
    isSpotted: false,
    detectionAngleRad: 0,
    activeBoss: null,
  });

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [portraitDismissed, setPortraitDismissed] = useState(false);

  const updateSave = useCallback((updater: (prev: RubezhSaveData) => RubezhSaveData) => {
    setSaveData((prev) => {
      const next = updater(prev);
      saveRef.current = next;
      persistSaveData(next);
      return next;
    });
  }, []);

  const updateScreen = useCallback((next: AppScreenState) => {
    screenRef.current = next;
    setScreen(next);
  }, []);

  // Detect touch device & portrait orientation changes
  useEffect(() => {
    const checkViewport = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      const hasTouch = coarse || navigator.maxTouchPoints > 0;
      setIsTouchDevice(hasTouch);
      setIsPortraitMobile(window.innerHeight > window.innerWidth && window.innerWidth < 760);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const requestLandscapeFullscreen = useCallback(async () => {
    try {
      const docEl = document.documentElement;
      if (!document.fullscreenElement && docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      }
      const orientation = screenRef.current && window.screen?.orientation;
      if (orientation && 'lock' in orientation && typeof orientation.lock === 'function') {
        await (orientation as ScreenOrientation & { lock: (o: string) => Promise<void> }).lock('landscape').catch(() => {});
      }
    } catch {
      // Browser/iframe restriction: user dismissed or fullscreen blocked cleanly
    } finally {
      setPortraitDismissed(true);
    }
  }, []);

  // Initialize PromzonaGameWorld once
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const initialSave = saveRef.current;
    const world = new PromzonaGameWorld(host, initialSave.settings, {
      onMapProgress: (p) => setLoadProgress(p),
      onMapError: (msg) => setMapError(msg),
      onReady: () => {
        setMapReady(true);
        setMapError(null);
      },
      onStateChange: (snap) => setSnapshot(snap),
      onMissionChange: (m) => setMissionSnapshot(m),
      onCombatFeedback: (fb) => setFeedback(fb),
      onCheckpointSave: (cp: MissionCheckpointSave) => {
        updateSave((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            objectivesCleared: prev.profile.objectivesCleared + 1,
          },
          campaign: {
            ...prev.campaign,
            activeMissionId: cp.missionId,
            checkpoint: cp,
          },
        }));
      },
      onMissionComplete: (m) => {
        setMissionSnapshot(m);
        setOutcome('completed');
        updateScreen('ended');
        if (!m.isSkirmish) {
          const idx = CAMPAIGN_MISSIONS.findIndex((cm) => cm.id === m.missionId);
          const nextMission = idx >= 0 ? CAMPAIGN_MISSIONS[idx + 1] : undefined;
          updateSave((prev) => {
            const completed = prev.campaign.completedMissions.includes(m.missionId)
              ? prev.campaign.completedMissions
              : [...prev.campaign.completedMissions, m.missionId];
            const unlocked = nextMission && !prev.campaign.unlockedMissions.includes(nextMission.id)
              ? [...prev.campaign.unlockedMissions, nextMission.id]
              : prev.campaign.unlockedMissions;
            return {
              ...prev,
              profile: {
                ...prev.profile,
                missionsCompleted: completed.length,
              },
              campaign: {
                activeMissionId: nextMission?.id ?? m.missionId,
                unlockedMissions: unlocked,
                completedMissions: completed,
                checkpoint: null,
              },
            };
          });
        }
      },
      onGameOver: (m) => {
        setMissionSnapshot(m);
        setOutcome('failed');
        updateScreen('ended');
      },
      onPauseRequested: () => {
        if (screenRef.current === 'playing') {
          world.setMode('paused');
          updateScreen('paused');
        }
      },
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });

    worldRef.current = world;
    if (initialSave.profile.characterId !== 'player_nomad_01') {
      void world.loadCharacterById(initialSave.profile.characterId);
    }

    return () => {
      world.dispose();
      worldRef.current = null;
    };
  }, [updateSave, updateScreen]);

  // Auto-clear transient scanner/toast readouts
  useEffect(() => {
    if (!feedback.scannerReadout && !feedback.toastMessage) return;
    const t = window.setTimeout(() => {
      setFeedback((f) => ({ ...f, scannerReadout: null, toastMessage: null }));
    }, 3200);
    return () => window.clearTimeout(t);
  }, [feedback.scannerReadout, feedback.toastMessage]);

  // Global Escape pause shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      if (settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (snapshot.interaction.activeLog) {
        worldRef.current?.dismissLogModal();
        return;
      }
      if (screenRef.current === 'playing') {
        worldRef.current?.setMode('paused');
        updateScreen('paused');
      } else if (screenRef.current === 'paused') {
        worldRef.current?.setMode('playing');
        updateScreen('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen, snapshot.interaction.activeLog, updateScreen]);

  const launchMission = useCallback(
    (missionId: string, opts?: { checkpoint?: MissionCheckpointSave | null; overrideWeather?: WeatherProfileId }) => {
      const world = worldRef.current;
      if (!world || !mapReady) return;
      if (isTouchDevice) {
        void requestLandscapeFullscreen();
      }
      setActiveMissionId(missionId);
      setPendingMissionId(missionId);
      setOutcome(null);
      updateScreen('loading');

      // Short briefing buffer so loading state transitions cleanly even when GLB is already cached
      window.setTimeout(() => {
        world.startMission(missionId, opts);
        updateScreen('playing');
      }, 240);
    },
    [isTouchDevice, mapReady, requestLandscapeFullscreen, updateScreen]
  );

  const handleContinueGame = useCallback(() => {
    const cp = saveData.campaign.checkpoint;
    const mId = cp?.missionId ?? saveData.campaign.activeMissionId;
    launchMission(mId, { checkpoint: cp });
  }, [launchMission, saveData.campaign.activeMissionId, saveData.campaign.checkpoint]);

  const handleNewGame = useCallback(() => {
    updateSave((prev) => ({
      ...prev,
      campaign: {
        ...prev.campaign,
        activeMissionId: 'mission_01_breach',
        checkpoint: null,
      },
    }));
    launchMission('mission_01_breach', { checkpoint: null });
  }, [launchMission, updateSave]);

  const handleUpdateSettings = useCallback(
    (next: GameSettings) => {
      worldRef.current?.applySettings(next);
      updateSave((prev) => ({ ...prev, settings: next }));
    },
    [updateSave]
  );

  const handleResetSave = useCallback(() => {
    const fresh = resetSaveData(true);
    saveRef.current = fresh;
    setSaveData(fresh);
  }, []);

  const handleExitToMenu = useCallback(() => {
    setOutcome(null);
    worldRef.current?.setMode('menu');
    updateScreen('menu');
  }, [updateScreen]);

  const activeMissionDef = getMissionById(pendingMissionId);
  const lang = saveData.settings.system.language;
  const currentIdx = CAMPAIGN_MISSIONS.findIndex((m) => m.id === activeMissionId);
  const nextMissionDef = currentIdx >= 0 ? CAMPAIGN_MISSIONS[currentIdx + 1] : undefined;
  const hasCheckpointForActive = saveData.campaign.checkpoint?.missionId === activeMissionId;
  const currentEquipDef = getEquipmentDefinition(snapshot.equipment.equippedId);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0e1114] text-[#e8eaed]">
      {/* 3D WebGL Viewport */}
      <div ref={canvasHostRef} className="w-full h-full" />

      {/* Main Menu */}
      <MainMenu
        visible={screen === 'menu'}
        saveData={saveData}
        isMapReady={mapReady}
        selectedWeather={pendingWeather}
        onSelectWeather={(w) => {
          setPendingWeather(w);
          worldRef.current?.setWeather(w, false);
        }}
        onContinueGame={handleContinueGame}
        onNewGame={handleNewGame}
        onStartMission={(id, w) => launchMission(id, { overrideWeather: w })}
        onSelectCharacter={(charId) => {
          void worldRef.current?.loadCharacterById(charId);
          updateSave((prev) => ({ ...prev, profile: { ...prev.profile, characterId: charId } }));
        }}
        onUpdateCallsign={(callsign) => {
          updateSave((prev) => ({ ...prev, profile: { ...prev.profile, callsign: callsign || 'KORSAR-1' } }));
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleLanguage={() => {
          const nextLang = lang === 'en' ? 'ru' : 'en';
          handleUpdateSettings({
            ...saveData.settings,
            system: { ...saveData.settings.system, language: nextLang },
          });
        }}
        onRequestFullscreen={() => void requestLandscapeFullscreen()}
      />

      {/* Gameplay HUD */}
      {screen === 'playing' && (
        <GameHud
          snapshot={snapshot}
          mission={missionSnapshot}
          feedback={feedback}
          hudVisibility={saveData.settings.gameplay.hudVisibility}
          subtitles={saveData.settings.gameplay.subtitles}
          language={lang}
          isTouchDevice={isTouchDevice}
          onSelectEquipment={(id: EquipmentId) => worldRef.current?.selectEquipment(id)}
          onInteract={() => worldRef.current?.triggerInteract()}
          onPause={() => {
            worldRef.current?.setMode('paused');
            updateScreen('paused');
          }}
        />
      )}

      {/* Responsive Mobile Landscape Touch Controls */}
      <TouchControlsOverlay
        visible={screen === 'playing' && isTouchDevice && !snapshot.interaction.activeLog}
        controls={saveData.settings.controls}
        isAiming={snapshot.equipment.aiming}
        hasInteractTarget={Boolean(snapshot.interaction.activePrompt)}
        canFireOrUse={currentEquipDef.canFire || currentEquipDef.id === 'eq_medkit' || currentEquipDef.id === 'eq_scanner' || currentEquipDef.id === 'eq_radio'}
        onMove={(x, z) => worldRef.current?.input.setTouchMove(x, z)}
        onLookDelta={(dx, dy) => worldRef.current?.input.addTouchLookDelta(dx, dy)}
        onFireHeld={(held) => worldRef.current?.input.setFiringHeld(held)}
        onToggleAim={() => worldRef.current?.setAiming(!snapshot.equipment.aiming)}
        onReload={() => worldRef.current?.triggerReload()}
        onJump={() => worldRef.current?.input.triggerTouchJump()}
        onToggleCrouch={() => {
          worldRef.current?.input.toggleTouchCrouch();
        }}
        onInteract={() => worldRef.current?.triggerInteract()}
        onToggleFireMode={() => worldRef.current?.toggleFireMode()}
        onDistract={() => worldRef.current?.throwDistraction()}
      />

      {/* Pause Menu */}
      <PauseMenuModal
        open={screen === 'paused'}
        language={lang}
        hasCheckpoint={hasCheckpointForActive}
        onResume={() => {
          worldRef.current?.setMode('playing');
          updateScreen('playing');
        }}
        onLoadCheckpoint={() => launchMission(activeMissionId, { checkpoint: saveData.campaign.checkpoint })}
        onRestartMission={() => launchMission(activeMissionId, { checkpoint: null })}
        onOpenSettings={() => setSettingsOpen(true)}
        onExitToMenu={handleExitToMenu}
      />

      {/* Mission Outcome Screen */}
      <MissionOutcomeModal
        outcome={screen === 'ended' ? outcome : null}
        mission={missionSnapshot}
        hasNextMission={Boolean(nextMissionDef)}
        hasCheckpoint={hasCheckpointForActive}
        language={lang}
        onNextMission={() => {
          if (nextMissionDef) launchMission(nextMissionDef.id, { checkpoint: null });
        }}
        onLoadCheckpoint={() => launchMission(activeMissionId, { checkpoint: saveData.campaign.checkpoint })}
        onRestartMission={() => launchMission(activeMissionId, { checkpoint: null })}
        onExitToMenu={handleExitToMenu}
      />

      {/* Document / Terminal Reader */}
      <IntelDocumentModal
        log={snapshot.interaction.activeLog}
        language={lang}
        onDismiss={() => worldRef.current?.dismissLogModal()}
      />

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        settings={saveData.settings}
        onUpdateSettings={handleUpdateSettings}
        onResetSaveProgress={handleResetSave}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Loading / Briefing Screen */}
      <LoadingScreenOverlay
        visible={(!mapReady && screen !== 'menu') || screen === 'loading' || Boolean(mapError)}
        percent={mapReady ? 100 : loadProgress.percent}
        stage={loadProgress.stage}
        missionTitle={lang === 'ru' ? activeMissionDef.titleRu : activeMissionDef.titleEn}
        briefing={lang === 'ru' ? activeMissionDef.briefingRu : activeMissionDef.briefingEn}
        sectorTag={activeMissionDef.sectorTag}
        language={lang}
        errorMessage={mapError}
        onRetry={() => {
          setMapError(null);
          void worldRef.current?.loadMapAsset('MAP_PROMZONA');
        }}
      />

      {/* Portrait Device Advisory */}
      <LandscapeAdvisoryOverlay
        visible={isTouchDevice && isPortraitMobile && !portraitDismissed}
        language={lang}
        onRequestFullscreen={() => void requestLandscapeFullscreen()}
        onDismiss={() => setPortraitDismissed(true)}
      />

      {/* WebGL Context Loss Recovery */}
      {contextLost && (
        <div className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-6">
          <div className="rounded-xl border border-red-500/40 bg-[#14181e] p-5 text-center space-y-2 max-w-sm">
            <div className="text-sm font-semibold text-red-200">Graphics Context Interrupted</div>
            <p className="text-xs text-neutral-300">Restoring WebGL rendering pipeline...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
