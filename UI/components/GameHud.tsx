import React from 'react';
import { EQUIPMENT_DEFINITIONS, getEquipmentDefinition, type EquipmentId } from '../../EQUIPMENT/equipmentRegistry';
import type { GameplaySnapshot } from '../../CORE/GAMEPLAY/gameState';
import type { MissionRuntimeSnapshot } from '../../CORE/CAMPAIGN/missionManager';
import type { HudCombatFeedback } from '../../CORE/WORLD/promzonaGameWorld';
import type { LanguageCode } from '../../CORE/CONFIG/settingsConfig';
import { IconCheck, IconEquipmentItem, IconHandInteract, IconPause } from '../icons/GameIcons';

interface GameHudProps {
  snapshot: GameplaySnapshot;
  mission: MissionRuntimeSnapshot | null;
  feedback: HudCombatFeedback;
  hudVisibility: 'full' | 'minimal';
  subtitles: boolean;
  language: LanguageCode;
  isTouchDevice: boolean;
  onSelectEquipment: (id: EquipmentId) => void;
  onInteract: () => void;
  onPause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  snapshot,
  mission,
  feedback,
  hudVisibility,
  subtitles,
  language,
  isTouchDevice,
  onSelectEquipment,
  onInteract,
  onPause,
}) => {
  const now = performance.now();
  const hitActive = now - feedback.hitmarkerAt < 170;
  const damageFlashActive = now - feedback.damageFlashAt < 320;
  const eqDef = getEquipmentDefinition(snapshot.equipment.equippedId);
  const mag = snapshot.equipment.ammoInMag[eqDef.id] ?? 0;
  const reserve = snapshot.equipment.reserveAmmo[eqDef.id] ?? 0;
  const hp = Math.round(snapshot.player.health);
  const hpPct = Math.max(0, Math.min(100, (snapshot.player.health / snapshot.player.maxHealth) * 100));
  const isRu = language === 'ru';
  const lowAmmo = eqDef.canFire && !snapshot.equipment.reloading && mag <= Math.max(3, Math.floor((eqDef.magCapacity || 12) * 0.25));

  const activeObjectives = mission?.objectives.filter((o) => !o.completed) ?? [];
  const visibleObjectives = hudVisibility === 'minimal' ? activeObjectives.slice(0, 1) : activeObjectives.slice(0, 2);

  const showStealthArc = feedback.maxAwareness > 0.08 || feedback.isSpotted;
  const arcColor = feedback.isSpotted
    ? '#ef4444'
    : feedback.maxAwareness > 0.52
      ? '#f59e0b'
      : '#d4b47c';
  const arcAngleDeg = (feedback.detectionAngleRad * 180) / Math.PI;
  const stealthLabel =
    feedback.stealthConcealment === 'hidden'
      ? isRu
        ? 'СКРЫТ'
        : 'HIDDEN'
      : feedback.stealthConcealment === 'low'
        ? isRu
          ? 'ТИХО'
          : 'LOW'
        : isRu
          ? 'ВИДЕН'
          : 'OPEN';
  const stealthDotClass =
    feedback.isSpotted
      ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]'
      : feedback.stealthConcealment === 'hidden'
        ? 'bg-emerald-400'
        : feedback.stealthConcealment === 'low'
          ? 'bg-amber-300'
          : 'bg-neutral-300/80';

  const boss = feedback.activeBoss && feedback.activeBoss.alerted ? feedback.activeBoss : null;
  const bossPct = boss ? Math.max(0, Math.min(100, (boss.health / Math.max(1, boss.maxHealth)) * 100)) : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 safe-area-pad flex flex-col justify-between">
      {/* Subtle red screen edge damage vignette */}
      {damageFlashActive && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 84px rgba(196, 44, 34, 0.58)',
          }}
        />
      )}

      {/* TOP ROW: minimal single-line objective + contextual boss bar + pause icon */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: unobtrusive objective kicker with readable contrast on bright sky */}
        <div className="max-w-[250px] sm:max-w-[320px] rounded bg-black/38 px-2 py-1 border-l-2 border-[#d8b16a]/85 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
          <div className="flex items-center gap-2 text-[10px] font-mono-tech uppercase tracking-[0.15em] text-[#f0c775]">
            {mission ? (
              <span className="tabular-nums text-white font-semibold">
                {mission.primaryCompleted}/{mission.primaryTotal}
              </span>
            ) : null}
            <span className="truncate opacity-90">
              {hudVisibility === 'full' ? (mission?.sectorTag ?? snapshot.movement.zoneName) : snapshot.movement.zoneName}
            </span>
          </div>
          {visibleObjectives.length > 0 ? (
            <div className="mt-0.5 space-y-0.5">
              {visibleObjectives.map((obj) => (
                <div
                  key={obj.id}
                  className="flex items-center gap-1.5 text-[11px] sm:text-xs leading-tight text-white"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#f0c775] shrink-0" />
                  <span className={`truncate ${obj.optional ? 'text-neutral-200' : 'font-medium'}`}>{obj.title}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-emerald-300 font-medium">
              <IconCheck className="w-3.5 h-3.5" />
              <span>{isRu ? 'Сектор зачищен' : 'Sector Clear'}</span>
            </div>
          )}
        </div>

        {/* Top-Center: Contextual Boss Health Bar */}
        {boss && (
          <div className="hidden sm:flex flex-col items-center w-[260px] md:w-[320px] pt-0.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
            <div className="w-full flex items-baseline justify-between text-[10px] font-mono-tech uppercase tracking-[0.14em]">
              <span className="text-[#f0c67a] font-semibold truncate">{isRu ? boss.titleRu : boss.title}</span>
              <span className="text-neutral-200 tabular-nums ml-2">{Math.ceil(boss.health)}</span>
            </div>
            <div className="mt-1 w-full h-1.5 bg-black/60 rounded-sm overflow-hidden border border-[#d8b16a]/35">
              <div
                className="h-full bg-gradient-to-r from-[#b8372c] to-[#e06a45] transition-all duration-150"
                style={{ width: `${bossPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Top-Right: compact pause button (44x44 touch target) */}
        <button
          type="button"
          onClick={onPause}
          aria-label="Pause"
          className="pointer-events-auto w-11 h-11 rounded-md bg-black/35 hover:bg-black/55 border border-white/12 text-white/90 flex items-center justify-center transition-colors"
        >
          <IconPause className="w-4 h-4" />
        </button>
      </div>

      {/* Mobile landscape narrow boss bar below top row */}
      {boss && (
        <div className="sm:hidden fixed top-11 left-1/2 -translate-x-1/2 w-[210px] pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
          <div className="flex items-baseline justify-between text-[9px] font-mono-tech uppercase tracking-[0.12em]">
            <span className="text-[#f0c67a] font-semibold truncate">{isRu ? boss.titleRu : boss.title}</span>
            <span className="text-neutral-200 tabular-nums ml-1">{Math.ceil(boss.health)}</span>
          </div>
          <div className="mt-0.5 w-full h-1 bg-black/60 rounded-sm overflow-hidden border border-[#d8b16a]/35">
            <div
              className="h-full bg-gradient-to-r from-[#b8372c] to-[#e06a45]"
              style={{ width: `${bossPct}%` }}
            />
          </div>
        </div>
      )}

      {/* CENTER: minimal crosshair + hitmarker + directional stealth arc + toast + interact prompt */}
      <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
        {/* Stealth directional awareness arc */}
        {showStealthArc && (
          <div
            className="absolute w-24 h-24 flex items-start justify-center"
            style={{ transform: `rotate(${arcAngleDeg}deg)` }}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
              <path
                d="M 28 12 A 42 42 0 0 1 72 12"
                fill="none"
                stroke={arcColor}
                strokeWidth={feedback.isSpotted ? 3.5 : 2.5}
                strokeLinecap="round"
                opacity={Math.min(0.95, 0.28 + feedback.maxAwareness * 0.72)}
              />
            </svg>
          </div>
        )}

        {/* Tiny crisp dot-less tactical cross reticle (+) */}
        <div
          className={`relative flex items-center justify-center transition-transform duration-100 ${
            snapshot.equipment.aiming ? 'scale-75 opacity-75' : 'scale-100 opacity-90'
          }`}
        >
          <span className="absolute -top-[7px] w-[1.5px] h-[4.5px] bg-white shadow-[0_0_2px_rgba(0,0,0,0.95)]" />
          <span className="absolute -bottom-[7px] w-[1.5px] h-[4.5px] bg-white shadow-[0_0_2px_rgba(0,0,0,0.95)]" />
          <span className="absolute -left-[7px] h-[1.5px] w-[4.5px] bg-white shadow-[0_0_2px_rgba(0,0,0,0.95)]" />
          <span className="absolute -right-[7px] h-[1.5px] w-[4.5px] bg-white shadow-[0_0_2px_rgba(0,0,0,0.95)]" />

          {/* Crisp Hitmarker */}
          {hitActive && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className={`w-3.5 h-3.5 rotate-45 border-[1.5px] ${
                  feedback.headshotHit ? 'border-[#ef5244]' : 'border-[#f4d48c]'
                }`}
              />
            </div>
          )}
        </div>

        {/* Auto-fading Scanner / Status Toast */}
        {subtitles && (feedback.scannerReadout || feedback.toastMessage) && (
          <div className="absolute top-[18%] px-2.5 py-0.5 rounded bg-black/62 border border-[#d8b16a]/30 text-[10px] sm:text-[11px] font-mono-tech text-[#f0d8a8] tracking-wide">
            {feedback.scannerReadout ?? feedback.toastMessage}
          </div>
        )}

        {/* Contextual Interact Prompt */}
        {snapshot.interaction.activePrompt && (
          <button
            type="button"
            onClick={onInteract}
            className="pointer-events-auto absolute bottom-[21%] flex items-center gap-2 rounded-md border border-[#d8b16a]/55 bg-black/72 px-3 py-1.5 text-[11px] text-white shadow-lg"
          >
            <IconHandInteract className="w-3.5 h-3.5 text-[#d8b16a]" />
            <span className="font-medium leading-none">{snapshot.interaction.activePrompt.title}</span>
            <span className="font-mono-tech text-[10px] text-[#e8ca94]">
              {isTouchDevice ? snapshot.interaction.activePrompt.prompt : `[E] ${snapshot.interaction.activePrompt.prompt}`}
            </span>
          </button>
        )}
      </div>

      {/* BOTTOM ROW: Borderless HP + Stealth (left) | Slim 6-Slot Equipment Bar (center) | Crisp Ammo + Mode (right) */}
      <div className="flex items-end justify-between gap-2 pb-0.5">
        {/* Bottom-Left: HP + Stealth Concealment */}
        <div className="pl-1 min-w-[106px] sm:min-w-[132px] drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
          <div className="flex items-center gap-1.5 text-[10px] font-mono-tech tracking-wider text-neutral-200/90 mb-0.5">
            <span className={`w-1.5 h-1.5 rounded-full ${stealthDotClass}`} />
            <span className={feedback.isSpotted ? 'text-red-400 font-semibold' : 'opacity-85'}>
              {feedback.isSpotted ? (isRu ? 'ОБНАРУЖЕН' : 'SPOTTED') : stealthLabel}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span
              className={`font-mono-tech text-lg sm:text-xl leading-none font-bold tabular-nums ${
                hp <= 30 ? 'text-red-400' : 'text-white'
              }`}
            >
              {hp}
            </span>
            <div className="flex-1 max-w-[78px] h-1 bg-white/15 rounded-sm overflow-hidden mb-0.5">
              <div
                className={`h-full transition-all duration-150 ${hp <= 30 ? 'bg-red-500' : 'bg-[#76c292]'}`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Bottom-Center: Ultra-Slim Equipment Strip */}
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-md bg-black/38 border border-white/10 px-1 py-0.5">
          {EQUIPMENT_DEFINITIONS.map((eq, idx) => {
            const active = snapshot.equipment.equippedId === eq.id;
            return (
              <button
                key={eq.id}
                type="button"
                onClick={() => onSelectEquipment(eq.id)}
                title={eq.shortLabel}
                className={`relative flex items-center justify-center w-8 h-7 sm:w-9 sm:h-7 rounded transition-colors ${
                  active
                    ? 'bg-[#c89b52]/30 text-[#f5dda8] ring-1 ring-[#c89b52]/75'
                    : 'text-white/55 hover:text-white/90 hover:bg-white/5'
                }`}
              >
                <span className="hidden sm:block absolute top-[1px] left-[2px] text-[7px] font-mono-tech leading-none opacity-65">
                  {idx + 1}
                </span>
                <IconEquipmentItem id={eq.id} className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            );
          })}
        </div>

        {/* Bottom-Right: Crisp Ammo Counter + Fire Mode */}
        <div className="pr-1 min-w-[106px] sm:min-w-[132px] text-right drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
          <div className="flex items-center justify-end gap-1.5 text-[10px] font-mono-tech uppercase tracking-wider text-neutral-300/85 mb-0.5">
            <span>{eqDef.shortLabel}</span>
            {eqDef.canFire && (
              <span className="px-1 py-[1px] rounded bg-white/10 text-[9px] text-[#e8ca94]">
                {feedback.fireMode === 'auto' ? (isRu ? 'АВТ' : 'AUTO') : isRu ? 'ОДИН' : 'SEMI'}
              </span>
            )}
          </div>
          <div className="font-mono-tech leading-none tabular-nums">
            {eqDef.canFire ? (
              snapshot.equipment.reloading ? (
                <span className="text-sm sm:text-base font-semibold text-[#e8ca94] tracking-wider">
                  {isRu ? 'ПЕРЕЗАР.' : 'RELOAD'}
                </span>
              ) : (
                <>
                  <span className={`text-lg sm:text-xl font-bold ${lowAmmo ? 'text-amber-400' : 'text-white'}`}>
                    {mag}
                  </span>
                  <span className="text-xs text-neutral-300/80 ml-1">/ {reserve}</span>
                </>
              )
            ) : eqDef.id === 'eq_medkit' ? (
              <span className="text-lg sm:text-xl font-bold text-emerald-300">×{snapshot.equipment.medkitCharges}</span>
            ) : (
              <span className="text-xs font-semibold text-neutral-300 tracking-wider">
                {isRu ? 'ГОТОВ' : 'READY'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
