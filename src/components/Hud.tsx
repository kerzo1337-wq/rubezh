import { Pause, Shield, Wrench } from 'lucide-react';
import React from 'react';
import { WEAPON_CONFIGS, WEAPON_ORDER } from '../game/data';
import type { CrosshairSettings, HudSnapshot, PlayerSave, WeaponId } from '../game/types';
import { CrosshairGlyph } from './SettingsModal';

interface HudProps {
  hud: HudSnapshot;
  save: PlayerSave;
  crosshair: CrosshairSettings;
  showFps: boolean;
  isTouch: boolean;
  onPause: () => void;
  onOpenWorkbench: () => void;
  onSelectWeapon: (id: WeaponId) => void;
  onThrowGrenade: () => void;
  onUseMedkit: () => void;
  onToggleZoom: () => void;
  onSkipKillCam?: () => void;
}

export const Hud: React.FC<HudProps> = ({
  hud,
  save,
  crosshair,
  showFps,
  isTouch,
  onPause,
  onOpenWorkbench,
  onSelectWeapon,
  onThrowGrenade,
  onUseMedkit,
  onToggleZoom,
  onSkipKillCam,
}) => {
  const now = performance.now();
  const hitAge = now - hud.hitmarkerAt;
  const showHit = hitAge < 170;
  const dmgFlashAge = now - hud.damageFlashAt;
  const showDmgFlash = dmgFlashAge < 300;
  const bannerAge = now - hud.bannerAt;
  const showBanner = Boolean(hud.bannerText && bannerAge < 2200);
  const lowHp = hud.hp <= 30;
  const barPct = hud.barricadeMaxHp > 0 ? Math.max(0, Math.min(100, (hud.barricadeHp / hud.barricadeMaxHp) * 100)) : 0;
  const isScoped = hud.ads && hud.weaponId === 'svd' && !hud.killCamActive;
  const extraGap = Math.max(0, Math.min(16, (hud.spreadPx - 10) * 0.65));

  if (hud.killCamActive) {
    return (
      <div
        className="fixed inset-0 z-30 flex flex-col justify-between select-none"
        onClick={onSkipKillCam}
      >
        <div className="h-[11vh] w-full bg-black" />
        <div className="flex h-[11vh] w-full items-center justify-center bg-black px-4">
          <span className="font-mono-num text-[11px] uppercase tracking-widest text-white/60">
            {isTouch ? 'Нажми на экран, чтобы пропустить' : 'Клик или Пробел, чтобы пропустить'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none safe-pad">
      {/* Full-screen SVD-M Optical Scope Overlay */}
      {isScoped && (
        <div
          className="fixed inset-0 z-10"
          style={{
            background:
              'radial-gradient(circle at center, transparent 0%, transparent 33vmin, rgba(0,0,0,0.92) 34vmin, rgba(0,0,0,0.98) 100%)',
          }}
        >
          {/* Scope rim */}
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#2a3028]/90"
            style={{ width: '67vmin', height: '67vmin', boxShadow: 'inset 0 0 28px rgba(0,0,0,0.75)' }}
          />
          {/* Crisp SVG mil-dot PSO-1 reticle */}
          <svg
            viewBox="0 0 400 400"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ width: '66vmin', height: '66vmin' }}
          >
            {/* Horizontal hairline */}
            <line x1="20" y1="200" x2="184" y2="200" stroke="#0c0e0c" strokeWidth="1.4" />
            <line x1="216" y1="200" x2="380" y2="200" stroke="#0c0e0c" strokeWidth="1.4" />
            {/* Thin inner horizontal bridge */}
            <line x1="184" y1="200" x2="195" y2="200" stroke="#0c0e0c" strokeWidth="0.9" />
            <line x1="205" y1="200" x2="216" y2="200" stroke="#0c0e0c" strokeWidth="0.9" />
            {/* Vertical hairline */}
            <line x1="200" y1="20" x2="200" y2="184" stroke="#0c0e0c" strokeWidth="1.2" />
            <line x1="200" y1="216" x2="200" y2="380" stroke="#0c0e0c" strokeWidth="1.4" />
            {/* Stadia / mil-dot ticks */}
            {[110, 140, 170, 230, 260, 290].map((x) => (
              <line key={`hx-${x}`} x1={x} y1="195" x2={x} y2="205" stroke="#0c0e0c" strokeWidth="1.1" />
            ))}
            {[225, 245, 265, 285, 305].map((y) => (
              <line key={`vy-${y}`} x1="195" y1={y} x2="205" y2={y} stroke="#0c0e0c" strokeWidth="1.1" />
            ))}
            {/* Classic red illuminated center chevron + dot */}
            <polyline points="194,207 200,200 206,207" fill="none" stroke="#ef4444" strokeWidth="1.8" />
            <circle cx="200" cy="200" r="2" fill="#f87171" />
          </svg>
          {/* Ballistics telemetry inside scope */}
          <div className="font-mono-num fixed left-1/2 top-[calc(50%-39vmin)] flex -translate-x-1/2 items-center gap-3 bg-black/65 px-3 py-1 text-[11px] font-bold">
            <span className="text-sky-300">{hud.targetDist} м</span>
            <span className="h-3 w-px bg-white/25" />
            <span className="text-amber-300">
              {hud.windX >= 0 ? '→' : '←'} {Math.abs(hud.windX).toFixed(1)} м/с
            </span>
            <span className="h-3 w-px bg-white/25" />
            <span
              className={
                hud.stealthState === 'alert'
                  ? 'text-red-400'
                  : hud.stealthState === 'suspicious'
                  ? 'text-amber-300'
                  : 'text-emerald-400'
              }
            >
              {hud.stealthState === 'alert' ? 'ТРЕВОГА' : hud.stealthState === 'suspicious' ? 'ПОДОЗРЕНИЕ' : 'СКРЫТНО'}
            </span>
          </div>

          {/* Zoom readout + Hold breath bar */}
          <div className="fixed left-1/2 top-[calc(50%+35.5vmin)] flex -translate-x-1/2 flex-col items-center gap-1">
            <div className="font-mono-num text-xs font-bold tracking-widest text-amber-300">
              ПСО-1 · {hud.scopeZoom}× {isTouch ? '' : '(Z / колесо · Shift дыхание)'}
            </div>
            <div className="h-1.5 w-32 overflow-hidden bg-black/70 ring-1 ring-white/20">
              <div
                className={`h-full transition-all ${hud.holdingBreath ? 'bg-sky-400' : 'bg-emerald-400'}`}
                style={{ width: `${Math.round(hud.breathPct * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Damage & low-HP vignette */}
      {(showDmgFlash || lowHp) && (
        <div
          className="fixed inset-0 z-10"
          style={{
            boxShadow: showDmgFlash
              ? 'inset 0 0 110px 28px rgba(220,38,38,0.58)'
              : 'inset 0 0 80px 14px rgba(185,28,28,0.34)',
          }}
        />
      )}

      {/* Enemy HP bars & VIP distance markers */}
      {hud.enemyBars.map((b) => (
        <div
          key={b.id}
          className="fixed z-20 -translate-x-1/2 -translate-y-full"
          style={{ left: `${b.x}%`, top: `${b.y}%` }}
        >
          {b.isVip && (
            <div className="mb-0.5 flex items-center justify-center gap-1 whitespace-nowrap bg-rose-600/90 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-white">
              <span>ЦЕЛЬ</span>
              {typeof b.dist === 'number' && <span>{b.dist}м</span>}
            </div>
          )}
          <div className="mx-auto h-1.5 w-11 overflow-hidden border border-black/75 bg-black/65">
            <div
              className={`h-full ${
                b.isVip
                  ? 'bg-rose-500'
                  : b.kind === 'corp_heavy'
                  ? 'bg-amber-400'
                  : b.kind === 'corp_guard'
                  ? 'bg-sky-400'
                  : b.kind === 'brute'
                  ? 'bg-amber-400'
                  : b.kind === 'spitter'
                  ? 'bg-lime-400'
                  : b.kind === 'bomber'
                  ? 'bg-orange-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${Math.round(b.pct * 100)}%` }}
            />
          </div>
        </div>
      ))}

      {/* Floating damage numbers */}
      {hud.floatingDamages.map((f) => (
        <div
          key={f.id}
          className={`fixed z-20 -translate-x-1/2 font-mono-num text-sm font-extrabold drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)] ${
            f.isCrit ? 'scale-110 text-amber-300' : f.isKill ? 'text-red-400' : 'text-white'
          }`}
          style={{ left: `${f.x}%`, top: `${f.y}%`, opacity: Math.min(1, f.life * 2) }}
        >
          {f.text}
        </div>
      ))}

      {/* Top row: Radar | Objective | Scrap + buttons */}
      <div className="relative z-20 flex items-start justify-between p-3">
        {/* Left: Compact tactical radar */}
        <div className="flex flex-col gap-2">
          <div className="relative h-20 w-20 overflow-hidden rounded-full border border-[#6e8068]/80 bg-[#0f1510]/85 sm:h-24 sm:w-24">
            <div className="absolute inset-0 rounded-full border border-[#4a5746]/40" style={{ margin: '24%' }} />
            <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#4a5746]/40" />
            <div className="absolute top-1/2 left-0 right-0 h-px bg-[#4a5746]/40" />
            <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-emerald-400" />
            {hud.radarDots.map((d, i) => {
              const rx = Math.max(-0.92, Math.min(0.92, d.x));
              const rz = Math.max(-0.92, Math.min(0.92, d.z));
              return (
                <div
                  key={i}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                    d.isAlly
                      ? 'h-2 w-2 rounded-full bg-sky-400 ring-1 ring-white/80'
                      : d.isVip
                      ? 'h-2.5 w-2.5 rotate-45 bg-rose-500 ring-1 ring-amber-200'
                      : d.isBarrel
                      ? 'h-2 w-2 rotate-45 bg-orange-400'
                      : d.kind === 'corp_heavy' || d.kind === 'brute'
                      ? 'h-2.5 w-2.5 rounded-full bg-amber-400'
                      : d.kind === 'spitter'
                      ? 'h-2 w-2 rounded-full bg-lime-400'
                      : d.kind === 'bomber'
                      ? 'h-2.5 w-2.5 rounded-full bg-orange-500 ring-1 ring-red-300'
                      : 'h-1.5 w-1.5 rounded-full bg-red-500'
                  }`}
                  style={{ left: `${50 + rx * 46}%`, top: `${50 + rz * 46}%` }}
                />
              );
            })}
          </div>
          {showFps && (
            <div className="font-mono-num w-fit bg-[#0f1510]/65 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300/90">
              {hud.fps} FPS
            </div>
          )}
        </div>

        {/* Center: Objective & Barricade HP */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-3 border border-[#4a5746]/80 bg-[#0f1510]/88 px-3 py-1">
            {hud.locationKind === 'defense' ? (
              <>
                <span className="font-display text-sm tracking-wider text-amber-400">ВОЛНА {hud.wave}</span>
                <span className="h-3 w-px bg-[#3b4738]" />
                <span className="font-mono-num text-xs text-white">ОСТАЛОСЬ: {hud.enemiesRemaining}</span>
              </>
            ) : hud.locationKind === 'sniper' ? (
              <>
                <span className="font-display text-sm tracking-wider text-rose-400">КОНТРАКТ</span>
                <span className="h-3 w-px bg-[#3b4738]" />
                <span className="font-mono-num text-xs text-white">
                  ЦЕЛЬ: {hud.raidGoalCurrent}/{hud.raidGoalTarget}
                </span>
              </>
            ) : hud.locationKind === 'assault' ? (
              <>
                <span className="font-display text-sm tracking-wider text-sky-400">ШТУРМ</span>
                <span className="h-3 w-px bg-[#3b4738]" />
                <span className="font-mono-num text-xs text-white">
                  ЗАЧИСТКА: {hud.raidGoalCurrent}/{hud.raidGoalTarget}
                </span>
              </>
            ) : (
              <>
                <span className="font-display text-sm tracking-wider text-amber-400">РЕЙД</span>
                <span className="h-3 w-px bg-[#3b4738]" />
                <span className="font-mono-num text-xs text-white">
                  ЦЕЛЬ: {hud.raidGoalCurrent}/{hud.raidGoalTarget}
                </span>
              </>
            )}
          </div>

          {hud.locationKind === 'defense' && (
            <div className="w-44 border border-[#4a5746]/80 bg-[#0f1510]/88 p-1 sm:w-52">
              <div className="mb-0.5 flex items-center justify-between text-[10px] font-bold uppercase text-[#cfd9c7]">
                <span className="flex items-center gap-1">
                  <Shield className="h-3 w-3 text-emerald-400" /> Баррикада
                </span>
                <span className="font-mono-num">
                  {hud.barricadeHp}/{hud.barricadeMaxHp}
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#242d22]">
                <div
                  className={`h-full transition-all ${barPct > 45 ? 'bg-emerald-400' : barPct > 20 ? 'bg-amber-400' : 'bg-red-500'}`}
                  style={{ width: `${barPct}%` }}
                />
              </div>
            </div>
          )}

          {hud.combo >= 2 && (
            <div className="font-display text-sm tracking-wider text-amber-300 drop-shadow">
              СЕРИЯ ×{hud.combo}
            </div>
          )}
        </div>

        {/* Right: Scrap + quick buttons + Kill feed */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <div className="font-mono-num border border-amber-500/50 bg-[#0f1510]/88 px-2.5 py-1 text-xs font-bold text-amber-300">
              ЛОМ: {hud.scrap}
            </div>
            <button
              type="button"
              onClick={onOpenWorkbench}
              className="flex h-7 w-7 items-center justify-center border border-[#4a5746] bg-[#141c15]/90 text-amber-300 hover:border-amber-400"
              title="Верстак и убежище"
            >
              <Wrench className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onPause}
              className="flex h-7 w-7 items-center justify-center border border-[#4a5746] bg-[#141c15]/90 text-white hover:border-amber-400"
              title="Пауза"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="hidden flex-col items-end gap-0.5 sm:flex">
            {hud.killFeed.map((k) => (
              <div
                key={k.id}
                className={`bg-[#0f1510]/75 px-2 py-0.5 text-[10px] font-semibold ${
                  k.isHead ? 'text-amber-300' : 'text-[#dce5d7]'
                }`}
              >
                {k.isHead ? '◎ ' : ''}
                {k.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Wave / Raid Center Banner */}
      {showBanner && (
        <div className="fixed left-1/2 top-24 z-20 -translate-x-1/2 bg-[#0f1510]/85 px-6 py-2 text-center">
          <div className="font-display text-2xl tracking-widest text-amber-400 sm:text-3xl">
            {hud.bannerText}
          </div>
        </div>
      )}

      {/* Exact pixel-centered Crosshair / Collimator Reticle / Hitmarker */}
      <div className="fixed left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2">
        {!hud.ads && <CrosshairGlyph cfg={crosshair} extraGap={extraGap} />}

        {/* Crisp Collimator ADS reticle for non-sniper weapons */}
        {hud.ads && !isScoped && (
          <svg width="64" height="64" viewBox="-32 -32 64 64" className="overflow-visible">
            {hud.hasOptic ? (
              <>
                <circle cx="0" cy="0" r="16" fill="none" stroke="rgba(248,113,113,0.45)" strokeWidth="1.2" />
                <line x1="-22" y1="0" x2="-12" y2="0" stroke="rgba(255,255,255,0.65)" strokeWidth="1.2" />
                <line x1="12" y1="0" x2="22" y2="0" stroke="rgba(255,255,255,0.65)" strokeWidth="1.2" />
                <line x1="0" y1="12" x2="0" y2="22" stroke="rgba(255,255,255,0.65)" strokeWidth="1.2" />
                <circle cx="0" cy="0" r="2.4" fill="#ef4444" />
                <circle cx="0" cy="0" r="1.0" fill="#fee2e2" />
              </>
            ) : (
              <>
                <line x1="-10" y1="0" x2="-4" y2="0" stroke="rgba(255,255,255,0.85)" strokeWidth="1.4" />
                <line x1="4" y1="0" x2="10" y2="0" stroke="rgba(255,255,255,0.85)" strokeWidth="1.4" />
                <line x1="0" y1="4" x2="0" y2="10" stroke="rgba(255,255,255,0.85)" strokeWidth="1.4" />
                <circle cx="0" cy="0" r="1.8" fill="#fbbf24" />
              </>
            )}
          </svg>
        )}

        {/* Crisp X hitmarker centered exactly on crosshair */}
        {showHit && (
          <svg
            width="44"
            height="44"
            viewBox="-22 -22 44 44"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible"
          >
            {(() => {
              const col = hud.hitmarkerKill ? '#ef4444' : hud.hitmarkerHead ? '#fbbf24' : '#ffffff';
              return (
                <g stroke={col} strokeWidth={hud.hitmarkerHead || hud.hitmarkerKill ? '2.4' : '1.9'} strokeLinecap="round">
                  <line x1="-11" y1="-11" x2="-4" y2="-4" />
                  <line x1="11" y1="-11" x2="4" y2="-4" />
                  <line x1="-11" y1="11" x2="-4" y2="4" />
                  <line x1="11" y1="11" x2="4" y2="4" />
                </g>
              );
            })()}
          </svg>
        )}
      </div>

      {/* Bottom bar (desktop layout) */}
      {!isTouch && (
        <div className="fixed bottom-3 left-3 right-3 z-20 flex items-end justify-between">
          {/* Player HP */}
          <div className="w-44 border border-[#4a5746]/80 bg-[#0f1510]/88 p-2">
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] font-bold uppercase text-[#aab7a3]">Здоровье</span>
              <span className={`font-mono-num text-xl font-bold ${lowHp ? 'text-red-400' : 'text-white'}`}>
                {hud.hp}
              </span>
            </div>
            <div className="mt-1 h-2 w-full bg-[#242d22]">
              <div
                className={`h-full transition-all ${lowHp ? 'bg-red-500' : 'bg-emerald-400'}`}
                style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
              />
            </div>
          </div>

          {/* Weapon selector + items */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            {WEAPON_ORDER.map((id, i) => {
              const unlocked = save.weapons[id].unlocked || (id === 'svd' && hud.locationKind === 'sniper');
              const active = hud.weaponId === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectWeapon(id)}
                  className={`border px-2.5 py-1.5 text-left transition disabled:opacity-30 ${
                    active
                      ? 'border-amber-400 bg-[#232d23] text-white'
                      : 'border-[#3a4538] bg-[#0f1510]/82 text-[#9aa694] hover:text-white'
                  }`}
                >
                  <span className="font-mono-num mr-1 text-[10px] text-amber-400">{i + 1}</span>
                  <span className="font-display text-xs tracking-wide">{WEAPON_CONFIGS[id].name}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onUseMedkit}
              disabled={hud.medkits <= 0 || hud.hp >= hud.maxHp}
              className="border border-emerald-500/60 bg-[#0f1b13]/90 px-2.5 py-1.5 text-xs font-bold text-emerald-300 disabled:opacity-35"
            >
              Q · АПТ {hud.medkits}
            </button>
            <button
              type="button"
              onClick={onThrowGrenade}
              disabled={hud.grenades <= 0}
              className="border border-orange-500/60 bg-[#1a150f]/90 px-2.5 py-1.5 text-xs font-bold text-orange-300 disabled:opacity-35"
            >
              G · ГР {hud.grenades}
            </button>
            {hud.weaponId === 'svd' && (
              <button
                type="button"
                onClick={onToggleZoom}
                className="border border-sky-500/60 bg-[#0f161f]/90 px-2.5 py-1.5 font-mono-num text-xs font-bold text-sky-300"
              >
                Z · {hud.scopeZoom}×
              </button>
            )}
          </div>

          {/* Ammo counter */}
          <div className="w-44 border border-[#4a5746]/80 bg-[#0f1510]/88 p-2 text-right">
            <div className="font-display text-xs tracking-wider text-amber-400">{hud.weaponName}</div>
            <div className="font-mono-num flex items-baseline justify-end gap-1.5">
              <span className="text-2xl font-bold text-white">{hud.ammo}</span>
              <span className="text-sm text-[#98a691]">/ {hud.reserve}</span>
            </div>
            {hud.reloading && (
              <div className="mt-1 h-1 w-full bg-[#242d22]">
                <div className="h-full bg-amber-400" style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compact HP & Ammo strip when touch controls are active */}
      {isTouch && (
        <div className="fixed bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 border border-[#4a5746]/80 bg-[#0f1510]/88 px-3 py-1">
          <span className={`font-mono-num text-sm font-bold ${lowHp ? 'text-red-400' : 'text-emerald-400'}`}>
            ♥ {hud.hp}
          </span>
          <span className="h-3 w-px bg-[#3b4738]" />
          <span className="font-mono-num text-sm font-bold text-white">
            {hud.ammo}/{hud.reserve}
          </span>
        </div>
      )}

      {!isTouch && !hud.pointerLocked && hud.phase === 'playing' && (
        <div className="fixed left-1/2 top-1/2 z-30 mt-10 -translate-x-1/2 bg-[#0f1510]/90 px-4 py-1.5 text-xs font-semibold text-amber-300">
          Кликни по экрану, чтобы захватить прицел
        </div>
      )}
    </div>
  );
};
