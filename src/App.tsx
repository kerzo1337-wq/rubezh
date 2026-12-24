import {
  Building2,
  Play,
  Settings,
  Shield,
  SlidersHorizontal,
  Target,
  Wrench,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Hud } from './components/Hud';
import { SettingsModal } from './components/SettingsModal';
import { ShelterModal, type ModalTab } from './components/ShelterModal';
import { TouchControls } from './components/TouchControls';
import {
  DEFAULT_HUD_LAYOUT,
  WEAPON_CONFIGS,
  loadHudLayout,
  loadPlayerSave,
  loadSettings,
  persistHudLayout,
  persistPlayerSave,
  persistSettings,
} from './game/data';
import { ShelterEngine } from './game/engine';
import type {
  GameSettings,
  HudButtonId,
  HudLayout,
  HudSnapshot,
  LocationId,
  PlayerSave,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  phase: 'menu',
  location: 'shelter',
  locationKind: 'defense',
  locationName: 'Шелтер',
  objectiveLabel: 'Волна 1',
  hp: 100,
  maxHp: 100,
  barricadeHp: 240,
  barricadeMaxHp: 240,
  weaponId: 'ak74m',
  weaponName: WEAPON_CONFIGS.ak74m.name,
  hasOptic: false,
  ammo: 30,
  magSize: 30,
  reserve: 210,
  reloading: false,
  reloadProgress: 0,
  grenades: 2,
  medkits: 1,
  ads: false,
  scopeZoom: 1,
  sprinting: false,
  spreadPx: 10,
  wave: 1,
  enemiesRemaining: 0,
  vipRemaining: 0,
  allyCount: 0,
  kills: 0,
  headshots: 0,
  scrap: 140,
  sessionScrap: 0,
  raidGoalCurrent: 0,
  raidGoalTarget: 0,
  combo: 0,
  comboTimer: 0,
  hitmarkerAt: 0,
  hitmarkerHead: false,
  hitmarkerKill: false,
  damageFlashAt: 0,
  bannerText: null,
  bannerAt: 0,
  fps: 60,
  detectedHz: 60,
  pointerLocked: false,
  windX: 0,
  targetDist: 0,
  stealthLevel: 0,
  stealthState: 'hidden',
  holdingBreath: false,
  breathPct: 1,
  killCamActive: false,
  radarDots: [],
  floatingDamages: [],
  enemyBars: [],
  killFeed: [],
};

export function App(): React.ReactElement {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ShelterEngine | null>(null);

  const [save, setSave] = useState<PlayerSave>(() => loadPlayerSave());
  const [settings, setSettings] = useState<GameSettings>(() => {
    const s = loadSettings();
    const isCoarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse && !localStorage.getItem('shelter_settings_v1')) s.touchEnabled = true;
    return s;
  });
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [modalTab, setModalTab] = useState<ModalTab | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hudLayout, setHudLayout] = useState<HudLayout>(() => loadHudLayout());
  const [editingHud, setEditingHud] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const handleHudLayoutChange = (next: HudLayout) => {
    setHudLayout(next);
    persistHudLayout(next);
  };

  const handleGlobalHudScale = (scale: number) => {
    const next: HudLayout = { ...hudLayout };
    (['fire', 'ads', 'reload', 'grenade', 'jump', 'crouch'] as HudButtonId[]).forEach((id) => {
      next[id] = { ...next[id], scale };
    });
    handleHudLayoutChange(next);
  };

  const resetHudLayout = () => {
    handleHudLayoutChange({
      fire: { ...DEFAULT_HUD_LAYOUT.fire },
      ads: { ...DEFAULT_HUD_LAYOUT.ads },
      reload: { ...DEFAULT_HUD_LAYOUT.reload },
      grenade: { ...DEFAULT_HUD_LAYOUT.grenade },
      jump: { ...DEFAULT_HUD_LAYOUT.jump },
      crouch: { ...DEFAULT_HUD_LAYOUT.crouch },
    });
  };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const eng = new ShelterEngine(el, settings, save, {
      onHudUpdate: (snap) => setHud(snap),
      onSaveChange: (next) => {
        setSave(next);
        persistPlayerSave(next);
      },
      onPointerLockChange: () => {},
      onContextLost: () => setContextLost(true),
    });
    engineRef.current = eng;
    return () => {
      eng.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSettings = (patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      persistSettings(next);
      engineRef.current?.applySettings(next);
      return next;
    });
  };

  const handleSaveUpdate = (next: PlayerSave) => {
    setSave(next);
    persistPlayerSave(next);
    engineRef.current?.applySave(next);
  };

  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const enterFullscreen = () => {
    try {
      const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
        else if (el.webkitRequestFullscreen) void el.webkitRequestFullscreen();
      }
    } catch {
      // ignore if browser/iframe blocks fullscreen
    }
  };

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => {});
      } else {
        enterFullscreen();
      }
    } catch {
      // ignore
    }
  };

  const handleLaunchLocation = (loc: LocationId) => {
    enterFullscreen();
    setModalTab(null);
    engineRef.current?.startLocation(loc);
  };

  const openModal = (tab: ModalTab) => {
    if (hud.phase === 'playing') engineRef.current?.setPaused(true);
    setModalTab(tab);
  };

  const nextSniperNum = Math.min(30, save.sniperStage + 1);
  const nextAssaultNum = Math.min(6, save.assaultStage + 1);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#101611] text-[#eef2e6]">
      {/* Live 3D WebGL viewport */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Redesigned main menu over live sunlit forest shelter */}
      {hud.phase === 'menu' && !modalTab && !settingsOpen && !editingHud && (
        <div
          className="fixed inset-0 z-20 flex flex-col justify-between p-5 safe-pad sm:p-8"
          style={{
            background:
              'linear-gradient(90deg, rgba(10,14,11,0.88) 0%, rgba(10,14,11,0.52) 44%, rgba(10,14,11,0.08) 100%)',
          }}
        >
          {/* Minimal top bar */}
          <div className="flex items-start justify-between gap-2">
            <div className="font-mono-num text-xs font-bold tracking-wider text-amber-300 drop-shadow">
              ЛОМ {save.scrap} · ВОЛНА {save.wave} · РЕКОРД {save.bestWave}
            </div>
            <div className="flex items-center gap-2">
              {settings.showFps && (
                <span className="font-mono-num bg-[#101712]/65 px-1.5 py-1 text-[10px] font-semibold text-emerald-300/85">
                  {hud.fps} FPS
                </span>
              )}
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex items-center gap-1.5 border border-[#4a5746]/80 bg-[#101712]/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#eef2e6] hover:border-amber-400 hover:text-amber-300"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Настройки</span>
              </button>
            </div>
          </div>

          {/* Left-aligned clean hero block & 3 game mode entries */}
          <div className="max-w-md">
            <h1 className="font-display text-6xl font-bold leading-none tracking-[0.06em] text-white drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)] sm:text-7xl">
              ШЕЛТЕР
            </h1>
            <p className="mt-2 max-w-xs text-sm text-[#d2dbcc]">
              Держи оборону в лесу, охоться на корпорацию «Вектор» и штурмуй здания с напарниками.
            </p>

            {/* Primary game modes */}
            <div className="mt-5 flex flex-col gap-2.5 sm:max-w-[300px]">
              <button
                type="button"
                onClick={() => handleLaunchLocation('shelter')}
                className="flex items-center justify-between bg-amber-500 px-5 py-3 text-left text-black transition hover:bg-amber-400"
              >
                <span className="flex items-center gap-2.5 font-display text-xl font-bold tracking-wider">
                  <Play className="h-5 w-5 fill-current" />
                  <span>ОБОРОНА</span>
                </span>
                <span className="font-mono-num text-xs font-extrabold uppercase">Волна {save.wave}</span>
              </button>

              <button
                type="button"
                onClick={() => openModal('sniper')}
                className="flex items-center justify-between border border-rose-500/70 bg-[#1d1314]/92 px-5 py-2.5 text-left text-white transition hover:border-rose-400 hover:bg-[#271819]"
              >
                <span className="flex items-center gap-2.5 font-display text-lg font-bold tracking-wider">
                  <Target className="h-4 w-4 text-rose-400" />
                  <span>СНАЙПЕР</span>
                </span>
                <span className="font-mono-num text-[11px] font-bold text-rose-300">
                  {save.sniperStage >= 30 ? '30/30 ПРОЙДЕНО' : `${nextSniperNum}/30`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openModal('assault')}
                className="flex items-center justify-between border border-sky-500/60 bg-[#121920]/92 px-5 py-2.5 text-left text-white transition hover:border-sky-400 hover:bg-[#17212b]"
              >
                <span className="flex items-center gap-2.5 font-display text-lg font-bold tracking-wider">
                  <Building2 className="h-4 w-4 text-sky-400" />
                  <span>ШТУРМ</span>
                </span>
                <span className="font-mono-num text-[11px] font-bold text-sky-300">
                  {save.assaultStage >= 6 ? '6/6 ПРОЙДЕНО' : `ГЛАВА ${nextAssaultNum}/6`}
                </span>
              </button>
            </div>

            {/* Quiet base management row */}
            <div className="mt-3 flex gap-2 sm:max-w-[300px]">
              <button
                type="button"
                onClick={() => openModal('workbench')}
                className="flex flex-1 items-center justify-center gap-1.5 border border-[#4a5746]/80 bg-[#141c15]/88 py-2 text-xs font-bold uppercase tracking-wider text-[#e2eadc] hover:border-amber-400 hover:text-white"
              >
                <Wrench className="h-3.5 w-3.5 text-amber-400" />
                <span>Верстак</span>
              </button>
              <button
                type="button"
                onClick={() => openModal('shelter')}
                className="flex flex-1 items-center justify-center gap-1.5 border border-[#4a5746]/80 bg-[#141c15]/88 py-2 text-xs font-bold uppercase tracking-wider text-[#e2eadc] hover:border-amber-400 hover:text-white"
              >
                <Shield className="h-3.5 w-3.5 text-emerald-400" />
                <span>Убежище</span>
              </button>
            </div>
          </div>

          {/* Bottom strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#cfd8c9]">
            <span className="hidden bg-[#101712]/78 px-2.5 py-1 sm:inline">
              WASD, Мышь, ПКМ прицел, Shift дыхание, R перезарядка, G граната, Q аптечка, Z зум оптики
            </span>
          </div>
        </div>
      )}

      {/* Active HUD */}
      {hud.phase === 'playing' && (
        <>
          <Hud
            hud={hud}
            save={save}
            crosshair={settings.crosshair}
            showFps={settings.showFps}
            isTouch={settings.touchEnabled}
            onPause={() => engineRef.current?.setPaused(true)}
            onOpenWorkbench={() => openModal('workbench')}
            onSelectWeapon={(id) => engineRef.current?.switchWeapon(id)}
            onThrowGrenade={() => engineRef.current?.triggerGrenade()}
            onUseMedkit={() => engineRef.current?.triggerMedkit()}
            onToggleZoom={() => engineRef.current?.toggleScopeZoom()}
            onSkipKillCam={() => engineRef.current?.skipKillCam()}
          />
          {settings.touchEnabled && !editingHud && !hud.killCamActive && (
            <TouchControls
              hud={hud}
              save={save}
              layout={hudLayout}
              floatingJoystick={settings.floatingJoystick}
              onMove={(x, y) => engineRef.current?.setMoveInput(x, y)}
              onLookDelta={(dx, dy) => engineRef.current?.addLookDelta(dx, dy)}
              onFire={(d) => engineRef.current?.setFireInput(d)}
              onToggleAds={() => engineRef.current?.toggleAds()}
              onJump={() => engineRef.current?.triggerJump()}
              onCrouch={() => engineRef.current?.triggerSlideOrCrouch()}
              onReload={() => engineRef.current?.triggerReload()}
              onGrenade={() => engineRef.current?.triggerGrenade()}
              onMedkit={() => engineRef.current?.triggerMedkit()}
              onToggleZoom={() => engineRef.current?.toggleScopeZoom()}
              onBreath={(on) => engineRef.current?.setHoldBreath(on)}
              onSelectWeapon={(id) => engineRef.current?.switchWeapon(id)}
            />
          )}
        </>
      )}

      {/* Pause modal */}
      {hud.phase === 'paused' && !modalTab && !settingsOpen && !editingHud && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-xs border border-[#4a5746] bg-[#141a15] p-5 text-center">
            <h2 className="font-display text-3xl tracking-wider text-amber-400">ПАУЗА</h2>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.setPaused(false)}
                className="w-full bg-amber-500 py-2.5 text-sm font-bold uppercase text-black hover:bg-amber-400"
              >
                Продолжить
              </button>
              <button
                type="button"
                onClick={() => setModalTab('workbench')}
                className="w-full border border-[#4f5f4b] bg-[#1c251d] py-2.5 text-xs font-bold uppercase text-white hover:border-amber-400"
              >
                Верстак и убежище
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex w-full items-center justify-center gap-1.5 border border-[#4f5f4b] bg-[#1c251d] py-2 text-xs font-bold uppercase text-amber-300 hover:border-amber-400"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Настройки и прицел</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingHud(true)}
                className="flex w-full items-center justify-center gap-1.5 border border-[#4f5f4b] bg-[#1c251d] py-2 text-xs font-bold uppercase text-[#dce5d7] hover:border-amber-400"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Раскладка HUD</span>
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToMenu()}
                className="w-full border border-[#3c4839] py-2 text-xs font-semibold uppercase text-[#9aa694] hover:text-white"
              >
                В меню
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wave Clear / Mission Win / Game Over */}
      {(hud.phase === 'wave_clear' || hud.phase === 'raid_win' || hud.phase === 'gameover') && !modalTab && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/76 p-4">
          <div className="w-full max-w-sm border border-[#4f5f4b] bg-[#141a15] p-6 text-center">
            <h2
              className={`font-display text-4xl tracking-wider ${
                hud.phase === 'gameover' ? 'text-red-400' : 'text-amber-400'
              }`}
            >
              {hud.phase === 'wave_clear'
                ? `ВОЛНА ${hud.wave} ОТБИТА`
                : hud.phase === 'raid_win'
                ? hud.locationKind === 'sniper'
                  ? 'КОНТРАКТ ЗАКРЫТ'
                  : hud.locationKind === 'assault'
                  ? 'ЗДАНИЕ ЗАЧИЩЕНО'
                  : 'РЕЙД ВЫПОЛНЕН'
                : hud.locationKind === 'defense'
                ? 'РУБЕЖ ПАЛ'
                : 'ОПЕРАЦИЯ СОРВАНА'}
            </h2>
            <div className="font-mono-num mt-4 grid grid-cols-3 gap-2 border-y border-[#333d31] py-3 text-xs">
              <div>
                <div className="text-[#8e9b88]">УБИТО</div>
                <div className="text-lg font-bold text-white">{hud.kills}</div>
              </div>
              <div>
                <div className="text-[#8e9b88]">В ГОЛОВУ</div>
                <div className="text-lg font-bold text-amber-300">{hud.headshots}</div>
              </div>
              <div>
                <div className="text-[#8e9b88]">ЛОМ</div>
                <div className="text-lg font-bold text-emerald-400">+{hud.sessionScrap}</div>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              {hud.phase === 'wave_clear' && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.nextDefenseWave()}
                  className="w-full bg-amber-500 py-2.5 text-sm font-bold uppercase text-black hover:bg-amber-400"
                >
                  Волна {save.wave}
                </button>
              )}
              {hud.phase === 'raid_win' && hud.locationKind === 'sniper' && (
                <button
                  type="button"
                  onClick={() => setModalTab('sniper')}
                  className="w-full bg-rose-600 py-2.5 text-sm font-bold uppercase text-white hover:bg-rose-500"
                >
                  Следующий контракт
                </button>
              )}
              {hud.phase === 'raid_win' && hud.locationKind === 'assault' && (
                <button
                  type="button"
                  onClick={() => setModalTab('assault')}
                  className="w-full bg-sky-500 py-2.5 text-sm font-bold uppercase text-black hover:bg-sky-400"
                >
                  Следующая глава
                </button>
              )}
              {hud.phase === 'gameover' && (
                <button
                  type="button"
                  onClick={() => handleLaunchLocation(hud.location)}
                  className="w-full bg-amber-500 py-2.5 text-sm font-bold uppercase text-black hover:bg-amber-400"
                >
                  Повторить
                </button>
              )}
              <button
                type="button"
                onClick={() => setModalTab(hud.phase === 'wave_clear' ? 'shelter' : 'workbench')}
                className="w-full border border-emerald-500/60 bg-[#1a241c] py-2.5 text-xs font-bold uppercase text-emerald-300 hover:bg-[#223025]"
              >
                Улучшить оружие и убежище
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToMenu()}
                className="w-full border border-[#3a4538] py-2 text-xs font-semibold uppercase text-[#9aa694] hover:text-white"
              >
                В меню
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workbench / Shelter / Sniper / Assault modal */}
      {modalTab && (
        <ShelterModal
          save={save}
          initialTab={modalTab}
          onClose={() => {
            setModalTab(null);
            if (hud.phase === 'paused') engineRef.current?.setPaused(false);
          }}
          onUpdateSave={handleSaveUpdate}
          onLaunchLocation={handleLaunchLocation}
        />
      )}

      {/* Settings & Crosshair Customizer modal */}
      {settingsOpen && (
        <SettingsModal
          settings={settings}
          isFullscreen={isFullscreen}
          onUpdate={updateSettings}
          onToggleFullscreen={toggleFullscreen}
          onOpenHudEditor={() => setEditingHud(true)}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Interactive HUD button layout editor */}
      {editingHud && (
        <div className="fixed inset-0 z-40 bg-black/45">
          <div className="fixed left-1/2 top-4 z-50 flex w-[92vw] max-w-lg -translate-x-1/2 flex-wrap items-center justify-between gap-2.5 border border-amber-400/80 bg-[#111712]/95 px-4 py-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Перетяни кнопки под себя
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#dce5d7]">
              <span>Размер</span>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={hudLayout.fire.scale}
                onChange={(e) => handleGlobalHudScale(Number(e.target.value))}
                className="w-24 accent-amber-400"
              />
              <span className="font-mono-num w-9 text-right">{Math.round(hudLayout.fire.scale * 100)}%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={resetHudLayout}
                className="border border-[#4f5f4b] bg-[#1a241c] px-2.5 py-1 text-[11px] font-bold uppercase text-[#dce5d7] hover:border-amber-400"
              >
                Сброс
              </button>
              <button
                type="button"
                onClick={() => setEditingHud(false)}
                className="bg-amber-500 px-3 py-1 text-[11px] font-bold uppercase text-black hover:bg-amber-400"
              >
                Готово
              </button>
            </div>
          </div>

          <TouchControls
            hud={hud}
            save={save}
            layout={hudLayout}
            floatingJoystick={settings.floatingJoystick}
            editing
            onLayoutChange={handleHudLayoutChange}
            onMove={() => {}}
            onLookDelta={() => {}}
            onFire={() => {}}
            onToggleAds={() => {}}
            onJump={() => {}}
            onCrouch={() => {}}
            onReload={() => {}}
            onGrenade={() => {}}
            onSelectWeapon={() => {}}
          />
        </div>
      )}

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6 text-center">
          <div className="border border-red-500 bg-[#1a1212] p-5">
            <p className="text-sm text-red-300">Контекст графики WebGL потерян.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-3 bg-amber-500 px-4 py-2 text-xs font-bold uppercase text-black"
            >
              Перезагрузить
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
