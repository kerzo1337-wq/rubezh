import React, { useState } from 'react';
import {
  applyPresetToGraphics,
  createDefaultSettings,
  detectRecommendedQuality,
  type ColorGradingMode,
  type FpsLimitOption,
  type GameSettings,
  type LanguageCode,
  type TouchLayoutPreset,
} from '../../CORE/CONFIG/settingsConfig';
import type { QualityPresetId } from '../../CORE/CONFIG/renderConfig';
import type { InputBindings } from '../../CORE/INPUT/inputManager';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResetSaveProgress: () => void;
  onClose: () => void;
}

type SettingsTab = 'graphics' | 'controls' | 'audio' | 'gameplay' | 'system';

const KEY_LABELS: Array<{ key: keyof InputBindings; en: string; ru: string }> = [
  { key: 'forward', en: 'Move Forward', ru: 'Вперёд' },
  { key: 'backward', en: 'Move Backward', ru: 'Назад' },
  { key: 'left', en: 'Strafe Left', ru: 'Влево' },
  { key: 'right', en: 'Strafe Right', ru: 'Вправо' },
  { key: 'sprint', en: 'Sprint', ru: 'Бег' },
  { key: 'crouch', en: 'Crouch', ru: 'Присесть' },
  { key: 'jump', en: 'Jump', ru: 'Прыжок' },
  { key: 'interact', en: 'Interact', ru: 'Действие' },
  { key: 'reloadCycle', en: 'Reload', ru: 'Перезарядка' },
  { key: 'inspect', en: 'Inspect Gear', ru: 'Осмотр' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onUpdateSettings,
  onResetSaveProgress,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('graphics');
  const [capturingKey, setCapturingKey] = useState<keyof InputBindings | null>(null);
  const [confirmResetSave, setConfirmResetSave] = useState(false);

  if (!open) return null;

  const isRu = settings.system.language === 'ru';
  const tr = (en: string, ru: string) => (isRu ? ru : en);

  const patchGraphics = (partial: Partial<GameSettings['graphics']>) => {
    onUpdateSettings({ ...settings, graphics: { ...settings.graphics, ...partial } });
  };
  const patchControls = (partial: Partial<GameSettings['controls']>) => {
    onUpdateSettings({ ...settings, controls: { ...settings.controls, ...partial } });
  };
  const patchAudio = (partial: Partial<GameSettings['audio']>) => {
    onUpdateSettings({ ...settings, audio: { ...settings.audio, ...partial } });
  };
  const patchGameplay = (partial: Partial<GameSettings['gameplay']>) => {
    onUpdateSettings({ ...settings, gameplay: { ...settings.gameplay, ...partial } });
  };
  const patchSystem = (partial: Partial<GameSettings['system']>) => {
    onUpdateSettings({ ...settings, system: { ...settings.system, ...partial } });
  };

  const handleAutoDetect = () => {
    const rec = detectRecommendedQuality();
    const gfx = applyPresetToGraphics(settings.graphics, rec.quality);
    gfx.fpsLimit = rec.fpsLimit;
    gfx.resolutionScale = rec.resolutionScale;
    onUpdateSettings({
      ...settings,
      graphics: gfx,
      system: { ...settings.system, autoDetectApplied: true },
    });
  };

  const handleRestoreDefaults = () => {
    const fresh = createDefaultSettings();
    fresh.system.language = settings.system.language;
    onUpdateSettings(fresh);
  };

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'graphics', label: tr('Graphics', 'Графика') },
    { id: 'controls', label: tr('Controls', 'Управление') },
    { id: 'audio', label: tr('Audio', 'Звук') },
    { id: 'gameplay', label: tr('Gameplay', 'Геймплей') },
    { id: 'system', label: tr('System', 'Система') },
  ];

  const fpsOptions: Array<{ value: FpsLimitOption; label: string }> = [
    { value: 30, label: '30 FPS' },
    { value: 45, label: '45 FPS' },
    { value: 60, label: '60 FPS' },
    { value: 90, label: '90 FPS' },
    { value: 120, label: '120 FPS' },
    { value: 0, label: tr('Uncapped', 'Без лимита') },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-2 sm:p-4"
      onKeyDown={(e) => {
        if (capturingKey) {
          e.preventDefault();
          e.stopPropagation();
          onUpdateSettings({
            ...settings,
            controls: {
              ...settings.controls,
              bindings: { ...settings.controls.bindings, [capturingKey]: e.code },
            },
          });
          setCapturingKey(null);
        } else if (e.code === 'Escape') {
          onClose();
        }
      }}
      tabIndex={0}
    >
      <div className="w-full max-w-4xl h-[92vh] max-h-[580px] rounded-xl border border-white/15 bg-[#111519] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-[#161b20]">
          <div>
            <div className="text-[10px] font-mono-tech uppercase tracking-[0.22em] text-[#c89b52]">
              {tr('SYSTEM CONFIGURATION', 'КОНФИГУРАЦИЯ')}
            </div>
            <h2 className="text-lg sm:text-xl font-display font-bold tracking-wider uppercase text-white">
              {tr('Game Settings', 'Настройки игры')}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="px-2.5 py-1.5 rounded border border-white/15 bg-white/5 hover:bg-white/10 text-[11px] font-mono-tech text-neutral-300"
            >
              {tr('Restore Defaults', 'Сброс настроек')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded bg-[#c89b52] text-[#0e1114] font-semibold text-xs hover:bg-[#d8ad66]"
            >
              {tr('Done', 'Готово')}
            </button>
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex gap-1 px-4 pt-2 border-b border-white/10 bg-[#13181d] overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'border-[#c89b52] text-[#e8ca94] bg-white/[0.04]'
                  : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto rubezh-scroll p-4 space-y-4">
          {tab === 'graphics' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[#171c22] border border-white/10">
                <div>
                  <div className="text-xs font-semibold text-white">{tr('Overall Quality Preset', 'Общее качество графики')}</div>
                  <div className="text-[11px] text-neutral-400">{tr('Adjusts shadows, post-processing & render scale.', 'Автоматически настраивает тени, эффекты и масштаб.')}</div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['low', 'medium', 'high', 'ultra'] as QualityPresetId[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          ...settings,
                          graphics: applyPresetToGraphics(settings.graphics, q),
                        })
                      }
                      className={`px-2.5 py-1 rounded text-[11px] font-mono-tech uppercase border ${
                        settings.graphics.overallQuality === q
                          ? 'border-[#c89b52] bg-[#c89b52]/20 text-[#f0d59f]'
                          : 'border-white/10 bg-black/25 text-neutral-400'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleAutoDetect}
                    className="px-2.5 py-1 rounded text-[11px] font-mono-tech border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                  >
                    {tr('Auto-Detect', 'Авто-подбор')}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* FPS Limit */}
                <div className="p-3 rounded-lg bg-[#161b20] border border-white/10 space-y-2">
                  <div className="text-xs font-semibold text-white">{tr('Frame Rate Limit', 'Лимит FPS')}</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {fpsOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => patchGraphics({ fpsLimit: opt.value })}
                        className={`py-1.5 rounded text-[11px] font-mono-tech border ${
                          settings.graphics.fpsLimit === opt.value
                            ? 'border-[#c89b52] bg-[#c89b52]/20 text-[#f0d59f]'
                            : 'border-white/10 bg-black/25 text-neutral-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Resolution Scale & View Distance */}
                <div className="p-3 rounded-lg bg-[#161b20] border border-white/10 space-y-2.5">
                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs text-neutral-200">
                      <span>{tr('Render Scale', 'Масштаб разрешения')}</span>
                      <span className="font-mono-tech text-[#c89b52]">{Math.round(settings.graphics.resolutionScale * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.55}
                      max={1.25}
                      step={0.05}
                      value={settings.graphics.resolutionScale}
                      onChange={(e) => patchGraphics({ resolutionScale: Number(e.target.value) })}
                      className="w-full accent-[#c89b52]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between text-xs text-neutral-200">
                      <span>{tr('View Distance', 'Дальность прорисовки')}</span>
                      <span className="font-mono-tech text-[#c89b52]">{settings.graphics.viewDistance} m</span>
                    </div>
                    <input
                      type="range"
                      min={300}
                      max={1850}
                      step={50}
                      value={settings.graphics.viewDistance}
                      onChange={(e) => patchGraphics({ viewDistance: Number(e.target.value) })}
                      className="w-full accent-[#c89b52]"
                    />
                  </label>
                </div>

                {/* Sub-quality selectors */}
                <div className="p-3 rounded-lg bg-[#161b20] border border-white/10 space-y-2">
                  {(
                    [
                      { k: 'textureQuality', en: 'Textures', ru: 'Текстуры', opts: ['low', 'medium', 'high'] },
                      { k: 'shadowQuality', en: 'Shadows', ru: 'Тени', opts: ['off', 'low', 'medium', 'high'] },
                      { k: 'lightingQuality', en: 'Lighting', ru: 'Освещение', opts: ['low', 'medium', 'high'] },
                      { k: 'effectsQuality', en: 'Effects', ru: 'Эффекты', opts: ['low', 'medium', 'high'] },
                    ] as const
                  ).map((row) => (
                    <div key={row.k} className="flex items-center justify-between gap-2">
                      <span className="text-xs text-neutral-300">{tr(row.en, row.ru)}</span>
                      <div className="flex gap-1">
                        {row.opts.map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => patchGraphics({ [row.k]: v } as Partial<GameSettings['graphics']>)}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono-tech uppercase border ${
                              settings.graphics[row.k] === v
                                ? 'border-[#c89b52] bg-[#c89b52]/20 text-[#f0d59f]'
                                : 'border-white/10 bg-black/25 text-neutral-400'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Toggles & Color Grading */}
                <div className="p-3 rounded-lg bg-[#161b20] border border-white/10 space-y-2">
                  {(
                    [
                      ['postProcessing', 'Post-Processing', 'Постобработка'],
                      ['ambientOcclusion', 'Ambient Occlusion', 'Затемнение AO'],
                      ['antiAliasing', 'Anti-Aliasing (FXAA)', 'Сглаживание'],
                      ['bloom', 'Soft Bloom', 'Мягкое свечение'],
                      ['motionEffects', 'Weapon/Camera Motion', 'Инерция и покачивание'],
                      ['atmosphericParticles', 'Atmospheric Dust', 'Частицы пыли'],
                    ] as Array<[keyof GameSettings['graphics'], string, string]>
                  ).map(([k, en, ru]) => (
                    <label key={k} className="flex items-center justify-between text-xs text-neutral-200 cursor-pointer">
                      <span>{tr(en, ru)}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(settings.graphics[k])}
                        onChange={(e) => patchGraphics({ [k]: e.target.checked })}
                        className="w-4 h-4 accent-[#c89b52]"
                      />
                    </label>
                  ))}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-neutral-300">{tr('Color Grading', 'Цветокоррекция')}</span>
                    <select
                      value={settings.graphics.colorGrading}
                      onChange={(e) => patchGraphics({ colorGrading: e.target.value as ColorGradingMode })}
                      className="bg-[#0e1114] border border-white/15 rounded px-2 py-1 text-xs text-neutral-200"
                    >
                      <option value="cold_industrial">{tr('Cold Industrial', 'Холодный пром.')}</option>
                      <option value="neutral">{tr('Neutral', 'Нейтральный')}</option>
                      <option value="warm_film">{tr('Warm Film', 'Тёплая плёнка')}</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-[#161b20] border border-white/10 space-y-3">
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-neutral-200">
                    <span>{tr('Touch Look Sensitivity', 'Чувствительность сенсора')}</span>
                    <span className="font-mono-tech text-[#c89b52]">{Math.round(settings.controls.touchSensitivity * 10000)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.0015}
                    max={0.009}
                    step={0.0005}
                    value={settings.controls.touchSensitivity}
                    onChange={(e) => patchControls({ touchSensitivity: Number(e.target.value) })}
                    className="w-full accent-[#c89b52]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-neutral-200">
                    <span>{tr('Mouse Sensitivity', 'Чувствительность мыши')}</span>
                    <span className="font-mono-tech text-[#c89b52]">{Math.round(settings.controls.mouseSensitivity * 10000)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.0008}
                    max={0.006}
                    step={0.0002}
                    value={settings.controls.mouseSensitivity}
                    onChange={(e) => patchControls({ mouseSensitivity: Number(e.target.value) })}
                    className="w-full accent-[#c89b52]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-neutral-200">
                    <span>{tr('Touch Button Scale', 'Размер кнопок')}</span>
                    <span className="font-mono-tech text-[#c89b52]">{Math.round(settings.controls.buttonSize * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.25}
                    step={0.05}
                    value={settings.controls.buttonSize}
                    onChange={(e) => patchControls({ buttonSize: Number(e.target.value) })}
                    className="w-full accent-[#c89b52]"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-neutral-200">
                    <span>{tr('Touch Button Opacity', 'Прозрачность кнопок')}</span>
                    <span className="font-mono-tech text-[#c89b52]">{Math.round(settings.controls.buttonOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={1.0}
                    step={0.05}
                    value={settings.controls.buttonOpacity}
                    onChange={(e) => patchControls({ buttonOpacity: Number(e.target.value) })}
                    className="w-full accent-[#c89b52]"
                  />
                </label>

                <div className="flex items-center justify-between text-xs text-neutral-200">
                  <span>{tr('Touch Layout Preset', 'Раскладка сенсора')}</span>
                  <select
                    value={settings.controls.layoutPreset}
                    onChange={(e) => patchControls({ layoutPreset: e.target.value as TouchLayoutPreset })}
                    className="bg-[#0e1114] border border-white/15 rounded px-2 py-1 text-xs text-neutral-200"
                  >
                    <option value="standard">{tr('Right-Handed Tactical', 'Стандарт (Правша)')}</option>
                    <option value="compact">{tr('Compact Claw', 'Компактная')}</option>
                    <option value="left_handed">{tr('Left-Handed Mirrored', 'Зеркальная (Левша)')}</option>
                  </select>
                </div>

                <label className="flex items-center justify-between text-xs text-neutral-200 cursor-pointer">
                  <span>{tr('Invert Look Y-Axis', 'Инверсия по Y')}</span>
                  <input
                    type="checkbox"
                    checked={settings.controls.invertY}
                    onChange={(e) => patchControls({ invertY: e.target.checked })}
                    className="w-4 h-4 accent-[#c89b52]"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-neutral-200 cursor-pointer">
                  <span>{tr('Joystick Auto-Sprint', 'Авто-бег на стике')}</span>
                  <input
                    type="checkbox"
                    checked={settings.controls.autoSprint}
                    onChange={(e) => patchControls({ autoSprint: e.target.checked })}
                    className="w-4 h-4 accent-[#c89b52]"
                  />
                </label>
              </div>

              <div className="p-3 rounded-lg bg-[#161b20] border border-white/10 space-y-1.5">
                <div className="text-xs font-semibold text-white mb-2">{tr('Keyboard Bindings', 'Назначение клавиш')}</div>
                {KEY_LABELS.map((row) => (
                  <div key={row.key} className="flex items-center justify-between py-1 border-b border-white/5 last:border-b-0">
                    <span className="text-xs text-neutral-300">{tr(row.en, row.ru)}</span>
                    <button
                      type="button"
                      onClick={() => setCapturingKey(row.key)}
                      className={`px-2.5 py-0.5 rounded font-mono-tech text-[11px] border ${
                        capturingKey === row.key
                          ? 'border-[#c89b52] bg-[#c89b52]/25 text-[#ffe1a6]'
                          : 'border-white/10 bg-black/30 text-neutral-200 hover:border-white/25'
                      }`}
                    >
                      {capturingKey === row.key ? tr('Press Key...', 'Нажмите...') : settings.controls.bindings[row.key]}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'audio' && (
            <div className="p-4 rounded-lg bg-[#161b20] border border-white/10 space-y-3.5 max-w-xl">
              <label className="flex items-center justify-between text-xs font-semibold text-white cursor-pointer pb-2 border-b border-white/10">
                <span>{tr('Mute All Audio', 'Отключить весь звук')}</span>
                <input
                  type="checkbox"
                  checked={settings.audio.muted}
                  onChange={(e) => patchAudio({ muted: e.target.checked })}
                  className="w-4 h-4 accent-[#c89b52]"
                />
              </label>

              {(
                [
                  ['master', 'Master Volume', 'Общая громкость'],
                  ['weapons', 'Weapon Fire & Foley', 'Оружие и затвор'],
                  ['footsteps', 'Footsteps', 'Шаги'],
                  ['effects', 'Combat & Effects', 'Эффекты боя'],
                  ['environment', 'Environment & Wind', 'Атмосфера и ветер'],
                  ['music', 'Ambient Score', 'Музыка'],
                  ['interface', 'Interface Cues', 'Интерфейс'],
                  ['voice', 'Comms & Radio', 'Радиосвязь и голос'],
                ] as Array<[keyof GameSettings['audio'], string, string]>
              ).map(([k, en, ru]) => (
                <label key={k} className="block space-y-1">
                  <div className="flex justify-between text-xs text-neutral-200">
                    <span>{tr(en, ru)}</span>
                    <span className="font-mono-tech text-[#c89b52]">{Math.round(Number(settings.audio[k] ?? 0.8) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={Number(settings.audio[k] ?? 0.8)}
                    onChange={(e) => patchAudio({ [k]: Number(e.target.value) })}
                    className="w-full accent-[#c89b52]"
                  />
                </label>
              ))}
            </div>
          )}

          {tab === 'gameplay' && (
            <div className="p-4 rounded-lg bg-[#161b20] border border-white/10 space-y-3.5 max-w-xl">
              <label className="block space-y-1">
                <div className="flex justify-between text-xs text-neutral-200">
                  <span>{tr('Camera Field of View (FOV)', 'Угол обзора (FOV)')}</span>
                  <span className="font-mono-tech text-[#c89b52]">{settings.gameplay.fov}°</span>
                </div>
                <input
                  type="range"
                  min={55}
                  max={92}
                  step={1}
                  value={settings.gameplay.fov}
                  onChange={(e) => patchGameplay({ fov: Number(e.target.value) })}
                  className="w-full accent-[#c89b52]"
                />
              </label>

              <div className="flex items-center justify-between text-xs text-neutral-200">
                <span>{tr('HUD Density', 'Режим интерфейса HUD')}</span>
                <select
                  value={settings.gameplay.hudVisibility}
                  onChange={(e) => patchGameplay({ hudVisibility: e.target.value as 'full' | 'minimal' })}
                  className="bg-[#0e1114] border border-white/15 rounded px-2.5 py-1 text-xs text-neutral-200"
                >
                  <option value="full">{tr('Full Tactical HUD', 'Полный HUD')}</option>
                  <option value="minimal">{tr('Minimal Compact HUD', 'Минимальный HUD')}</option>
                </select>
              </div>

              <label className="flex items-center justify-between text-xs text-neutral-200 cursor-pointer">
                <span>{tr('Aim Assist', 'Помощь при прицеливании')}</span>
                <input
                  type="checkbox"
                  checked={settings.gameplay.aimAssist}
                  onChange={(e) => patchGameplay({ aimAssist: e.target.checked })}
                  className="w-4 h-4 accent-[#c89b52]"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-neutral-200 cursor-pointer">
                <span>{tr('Reduced Camera Motion', 'Снизить тряску камеры')}</span>
                <input
                  type="checkbox"
                  checked={settings.gameplay.reducedMotion}
                  onChange={(e) => patchGameplay({ reducedMotion: e.target.checked })}
                  className="w-4 h-4 accent-[#c89b52]"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs text-neutral-200">
                  <span>{tr('Visual Recoil & Kick', 'Визуальная отдача')}</span>
                  <span className="font-mono-tech text-[#c89b52]">
                    {Math.round(Number(settings.gameplay.visualRecoilScale ?? 1) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.3}
                  step={0.05}
                  value={Number(settings.gameplay.visualRecoilScale ?? 1)}
                  onChange={(e) => patchGameplay({ visualRecoilScale: Number(e.target.value) })}
                  className="w-full accent-[#c89b52]"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-neutral-200 cursor-pointer">
                <span>{tr('Objective & Radio Subtitles', 'Субтитры и подсказки')}</span>
                <input
                  type="checkbox"
                  checked={settings.gameplay.subtitles}
                  onChange={(e) => patchGameplay({ subtitles: e.target.checked })}
                  className="w-4 h-4 accent-[#c89b52]"
                />
              </label>
            </div>
          )}

          {tab === 'system' && (
            <div className="p-4 rounded-lg bg-[#161b20] border border-white/10 space-y-4 max-w-xl">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">{tr('Interface Language', 'Язык интерфейса')}</div>
                  <div className="text-[11px] text-neutral-400">{tr('Applies to menus, briefings, and objectives.', 'Применяется к меню, брифингам и задачам.')}</div>
                </div>
                <div className="flex gap-1.5">
                  {(['en', 'ru'] as LanguageCode[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => patchSystem({ language: lang })}
                      className={`px-3 py-1.5 rounded text-xs font-mono-tech uppercase border ${
                        settings.system.language === lang
                          ? 'border-[#c89b52] bg-[#c89b52]/20 text-[#f0d59f]'
                          : 'border-white/10 bg-black/25 text-neutral-400'
                      }`}
                    >
                      {lang === 'en' ? 'English' : 'Русский'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <div>
                  <div className="text-xs font-semibold text-white">{tr('Hardware Auto-Calibration', 'Калибровка под устройство')}</div>
                  <div className="text-[11px] text-neutral-400">{tr('Re-detect CPU cores, screen DPI, and mobile tier.', 'Пересчитать оптимальное качество графики и FPS.')}</div>
                </div>
                <button
                  type="button"
                  onClick={handleAutoDetect}
                  className="px-3 py-1.5 rounded border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 text-xs font-semibold"
                >
                  {tr('Run Auto-Detect', 'Калибровать')}
                </button>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <div>
                  <div className="text-xs font-semibold text-white">{tr('Campaign Save Data', 'Прогресс кампании')}</div>
                  <div className="text-[11px] text-neutral-400">{tr('Clear stored mission unlocks and checkpoints.', 'Удалить сохранённые чекпоинты и прогресс миссий.')}</div>
                </div>
                {confirmResetSave ? (
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onResetSaveProgress();
                        setConfirmResetSave(false);
                      }}
                      className="px-3 py-1.5 rounded bg-red-600 text-white text-xs font-semibold"
                    >
                      {tr('Confirm Wipe', 'Подтвердить')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetSave(false)}
                      className="px-2.5 py-1.5 rounded bg-white/10 text-neutral-300 text-xs"
                    >
                      {tr('Cancel', 'Отмена')}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetSave(true)}
                    className="px-3 py-1.5 rounded border border-red-500/35 bg-red-500/15 text-red-200 text-xs font-semibold"
                  >
                    {tr('Reset Save', 'Сбросить прогресс')}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
