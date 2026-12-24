import { Crosshair, Maximize2, Minimize2, RotateCcw, Settings, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import React, { useState } from 'react';
import type { CrosshairSettings, CrosshairStyle, FpsTarget, GameSettings, QualityPreset } from '../game/types';
import { DEFAULT_CROSSHAIR } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  isFullscreen: boolean;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onToggleFullscreen: () => void;
  onOpenHudEditor: () => void;
  onClose: () => void;
}

const COLOR_SWATCHES = ['#fbbf24', '#ffffff', '#22c55e', '#38bdf8', '#f43f5e', '#f97316'];

const STYLE_OPTIONS: { id: CrosshairStyle; label: string }[] = [
  { id: 'cross', label: 'Крест' },
  { id: 'tshape', label: 'Т-образный' },
  { id: 'circle', label: 'Кольцо' },
  { id: 'dot', label: 'Точка' },
];

export const CrosshairGlyph: React.FC<{
  cfg: CrosshairSettings;
  extraGap?: number;
}> = ({ cfg, extraGap = 0 }) => {
  const gap = Math.max(0, cfg.gap + extraGap);
  const len = cfg.size;
  const sw = cfg.thickness;
  const outline = sw + 2;
  const ringR = Math.max(4, gap + len * 0.55);

  return (
    <svg width="96" height="96" viewBox="-48 -48 96 96" className="overflow-visible">
      {(cfg.style === 'cross' || cfg.style === 'tshape') && (
        <>
          {/* Dark halo outline for crisp contrast against sky or concrete */}
          {cfg.style === 'cross' && (
            <line x1="0" y1={-gap - len} x2="0" y2={-gap} stroke="rgba(0,0,0,0.75)" strokeWidth={outline} strokeLinecap="butt" />
          )}
          <line x1="0" y1={gap} x2="0" y2={gap + len} stroke="rgba(0,0,0,0.75)" strokeWidth={outline} strokeLinecap="butt" />
          <line x1={-gap - len} y1="0" x2={-gap} y2="0" stroke="rgba(0,0,0,0.75)" strokeWidth={outline} strokeLinecap="butt" />
          <line x1={gap} y1="0" x2={gap + len} y2="0" stroke="rgba(0,0,0,0.75)" strokeWidth={outline} strokeLinecap="butt" />

          {cfg.style === 'cross' && (
            <line x1="0" y1={-gap - len} x2="0" y2={-gap} stroke={cfg.color} strokeWidth={sw} strokeLinecap="butt" />
          )}
          <line x1="0" y1={gap} x2="0" y2={gap + len} stroke={cfg.color} strokeWidth={sw} strokeLinecap="butt" />
          <line x1={-gap - len} y1="0" x2={-gap} y2="0" stroke={cfg.color} strokeWidth={sw} strokeLinecap="butt" />
          <line x1={gap} y1="0" x2={gap + len} y2="0" stroke={cfg.color} strokeWidth={sw} strokeLinecap="butt" />
        </>
      )}

      {cfg.style === 'circle' && (
        <>
          <circle cx="0" cy="0" r={ringR} fill="none" stroke="rgba(0,0,0,0.72)" strokeWidth={outline} />
          <circle cx="0" cy="0" r={ringR} fill="none" stroke={cfg.color} strokeWidth={sw} />
        </>
      )}

      {(cfg.centerDot || cfg.style === 'dot') && (
        <>
          <circle cx="0" cy="0" r={Math.max(1.8, sw * 0.95 + 0.8)} fill="rgba(0,0,0,0.8)" />
          <circle cx="0" cy="0" r={Math.max(1.2, sw * 0.85)} fill={cfg.color} />
        </>
      )}
    </svg>
  );
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  isFullscreen,
  onUpdate,
  onToggleFullscreen,
  onOpenHudEditor,
  onClose,
}) => {
  const [tab, setTab] = useState<'game' | 'crosshair'>('game');
  const ch = settings.crosshair;

  const updateCrosshair = (patch: Partial<CrosshairSettings>) => {
    onUpdate({ crosshair: { ...ch, ...patch } });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090d0a]/92 p-3 safe-pad">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden border border-[#52604d]/80 bg-[#141a15] text-[#eef2e6] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#3a4538] bg-[#1a221b] px-4 py-3">
          <div className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-amber-400" />
            <span className="font-display text-xl tracking-wider text-white">НАСТРОЙКИ</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center border border-[#445241] bg-[#1d261e] text-[#cbd5c4] hover:border-amber-400 hover:text-white"
            aria-label="Закрыть"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-[#3a4538] bg-[#111612]">
          <button
            type="button"
            onClick={() => setTab('game')}
            className={`flex items-center justify-center gap-2 py-2.5 text-xs font-bold uppercase tracking-wider ${
              tab === 'game' ? 'border-b-2 border-amber-400 bg-[#1b231c] text-amber-300' : 'text-[#9aa694] hover:text-white'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Игра и управление</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('crosshair')}
            className={`flex items-center justify-center gap-2 py-2.5 text-xs font-bold uppercase tracking-wider ${
              tab === 'crosshair' ? 'border-b-2 border-amber-400 bg-[#1b231c] text-amber-300' : 'text-[#9aa694] hover:text-white'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>Прицел</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'game' ? (
            <div className="space-y-4">
              {/* FPS limit */}
              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#333d31] bg-[#182019] p-3">
                <div>
                  <div className="text-xs font-bold uppercase text-white">Лимит кадров</div>
                  <div className="text-[11px] text-[#9aa694]">Авто подстраивается под герцовку экрана (60/90/120).</div>
                </div>
                <div className="flex border border-[#445241] bg-[#111612] p-0.5 text-[11px] font-bold">
                  {(['auto', 60, 90, 120] as FpsTarget[]).map((f) => (
                    <button
                      key={String(f)}
                      type="button"
                      onClick={() => onUpdate({ fpsTarget: f })}
                      className={`px-2.5 py-1 ${
                        settings.fpsTarget === f ? 'bg-amber-500 text-black' : 'text-[#b6c2af] hover:text-white'
                      }`}
                    >
                      {f === 'auto' ? 'Авто' : f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Graphics quality */}
              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#333d31] bg-[#182019] p-3">
                <div>
                  <div className="text-xs font-bold uppercase text-white">Качество картинки</div>
                  <div className="text-[11px] text-[#9aa694]">Влияет на плотность пикселей и резкость граней.</div>
                </div>
                <div className="flex border border-[#445241] bg-[#111612] p-0.5 text-[11px] font-bold">
                  {(
                    [
                      ['low', 'Скорость'],
                      ['balanced', 'Баланс'],
                      ['crisp', 'Чёткость'],
                    ] as [QualityPreset, string][]
                  ).map(([q, label]) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onUpdate({ quality: q })}
                      className={`px-2.5 py-1 ${
                        settings.quality === q ? 'bg-emerald-500 text-black' : 'text-[#b6c2af] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sensitivity */}
              <div className="border border-[#333d31] bg-[#182019] p-3">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-bold uppercase text-white">Чувствительность прицела</span>
                  <span className="font-mono-num font-bold text-amber-300">{settings.sensitivity.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={2.4}
                  step={0.1}
                  value={settings.sensitivity}
                  onChange={(e) => onUpdate({ sensitivity: Number(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              {/* Toggles grid */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
                  className="flex items-center justify-between border border-[#333d31] bg-[#182019] p-3 text-left hover:border-[#52604d]"
                >
                  <span className="flex items-center gap-2 text-xs font-bold uppercase text-white">
                    {settings.soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4 text-red-400" />}
                    <span>Звук</span>
                  </span>
                  <span className={`font-mono-num text-[11px] font-bold ${settings.soundEnabled ? 'text-emerald-400' : 'text-red-400'}`}>
                    {settings.soundEnabled ? 'ВКЛ' : 'ВЫКЛ'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdate({ showFps: !settings.showFps })}
                  className="flex items-center justify-between border border-[#333d31] bg-[#182019] p-3 text-left hover:border-[#52604d]"
                >
                  <span className="text-xs font-bold uppercase text-white">Счётчик FPS</span>
                  <span className={`font-mono-num text-[11px] font-bold ${settings.showFps ? 'text-emerald-400' : 'text-[#8e9b88]'}`}>
                    {settings.showFps ? 'ВКЛ' : 'ВЫКЛ'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdate({ touchEnabled: !settings.touchEnabled })}
                  className="flex items-center justify-between border border-[#333d31] bg-[#182019] p-3 text-left hover:border-[#52604d]"
                >
                  <span className="text-xs font-bold uppercase text-white">Управление</span>
                  <span className="text-[11px] font-bold text-amber-300">
                    {settings.touchEnabled ? 'Сенсор' : 'Мышь и клава'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdate({ floatingJoystick: !settings.floatingJoystick })}
                  className="flex items-center justify-between border border-[#333d31] bg-[#182019] p-3 text-left hover:border-[#52604d]"
                >
                  <span className="text-xs font-bold uppercase text-white">Плавающий джойстик</span>
                  <span className={`font-mono-num text-[11px] font-bold ${settings.floatingJoystick ? 'text-amber-300' : 'text-[#8e9b88]'}`}>
                    {settings.floatingJoystick ? 'ВКЛ' : 'ВЫКЛ'}
                  </span>
                </button>
              </div>

              {/* Action buttons */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  className="flex items-center justify-center gap-2 border border-[#4a5746] bg-[#1c251d] py-2.5 text-xs font-bold uppercase text-white hover:border-amber-400"
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4 text-amber-400" /> : <Maximize2 className="h-4 w-4 text-amber-400" />}
                  <span>{isFullscreen ? 'Выйти из полного экрана' : 'Полный экран'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenHudEditor();
                  }}
                  className="flex items-center justify-center gap-2 border border-amber-500/60 bg-[#212018] py-2.5 text-xs font-bold uppercase text-amber-300 hover:border-amber-400"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Раскладка кнопок HUD</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Live Preview over dark/light backgrounds */}
              <div className="grid h-36 grid-cols-2 overflow-hidden border border-[#445241]">
                <div className="relative flex items-center justify-center bg-[#1e2620]">
                  <span className="absolute left-2 top-1.5 text-[10px] font-bold uppercase text-[#8f9d8c]">Тень</span>
                  <CrosshairGlyph cfg={ch} />
                </div>
                <div className="relative flex items-center justify-center bg-[#9bb5c7]">
                  <span className="absolute left-2 top-1.5 text-[10px] font-bold uppercase text-[#1f2933]">Небо</span>
                  <CrosshairGlyph cfg={ch} />
                </div>
              </div>

              {/* Style selector */}
              <div className="border border-[#333d31] bg-[#182019] p-3">
                <div className="mb-2 text-xs font-bold uppercase text-white">Форма</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateCrosshair({ style: opt.id })}
                      className={`border py-2 text-[11px] font-bold uppercase ${
                        ch.style === opt.id
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                          : 'border-[#3a4538] bg-[#111612] text-[#aebba8] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color swatches */}
              <div className="flex flex-wrap items-center justify-between gap-3 border border-[#333d31] bg-[#182019] p-3">
                <span className="text-xs font-bold uppercase text-white">Цвет</span>
                <div className="flex items-center gap-2">
                  {COLOR_SWATCHES.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateCrosshair({ color: col })}
                      className={`h-7 w-7 rounded-full border-2 transition ${
                        ch.color === col ? 'scale-110 border-white' : 'border-black/50 opacity-85 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: col }}
                      aria-label={`Цвет ${col}`}
                    />
                  ))}
                </div>
              </div>

              {/* Sliders */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="border border-[#333d31] bg-[#182019] p-3">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-bold uppercase text-white">Длина</span>
                    <span className="font-mono-num text-amber-300">{ch.size}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={18}
                    step={1}
                    value={ch.size}
                    onChange={(e) => updateCrosshair({ size: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div className="border border-[#333d31] bg-[#182019] p-3">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-bold uppercase text-white">Зазор</span>
                    <span className="font-mono-num text-amber-300">{ch.gap}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={16}
                    step={1}
                    value={ch.gap}
                    onChange={(e) => updateCrosshair({ gap: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div className="border border-[#333d31] bg-[#182019] p-3">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-bold uppercase text-white">Толщина</span>
                    <span className="font-mono-num text-amber-300">{ch.thickness}px</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={4}
                    step={0.5}
                    value={ch.thickness}
                    onChange={(e) => updateCrosshair({ thickness: Number(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>

              {/* Center dot + Reset */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => updateCrosshair({ centerDot: !ch.centerDot })}
                  className="flex items-center gap-3 border border-[#333d31] bg-[#182019] px-4 py-2.5 text-xs font-bold uppercase text-white hover:border-[#52604d]"
                >
                  <span>Точка в центре</span>
                  <span className={`font-mono-num ${ch.centerDot ? 'text-emerald-400' : 'text-[#8e9b88]'}`}>
                    {ch.centerDot ? 'ВКЛ' : 'ВЫКЛ'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ crosshair: { ...DEFAULT_CROSSHAIR } })}
                  className="flex items-center gap-1.5 border border-[#4a5746] bg-[#1a241c] px-4 py-2.5 text-xs font-bold uppercase text-[#d8e3d3] hover:border-amber-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Сбросить прицел</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
