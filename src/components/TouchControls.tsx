import { Crosshair, RotateCw } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { WEAPON_CONFIGS, WEAPON_ORDER } from '../game/data';
import type { HudButtonId, HudLayout, HudSnapshot, PlayerSave, WeaponId } from '../game/types';

interface TouchControlsProps {
  hud: HudSnapshot;
  save: PlayerSave;
  layout: HudLayout;
  floatingJoystick: boolean;
  editing?: boolean;
  onLayoutChange?: (next: HudLayout) => void;
  onMove: (x: number, y: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onFire: (down: boolean) => void;
  onToggleAds: () => void;
  onJump: () => void;
  onCrouch: () => void;
  onReload: () => void;
  onGrenade: () => void;
  onMedkit?: () => void;
  onToggleZoom?: () => void;
  onBreath?: (on: boolean) => void;
  onSelectWeapon: (id: WeaponId) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  hud,
  save,
  layout,
  floatingJoystick,
  editing = false,
  onLayoutChange,
  onMove,
  onLookDelta,
  onFire,
  onToggleAds,
  onJump,
  onCrouch,
  onReload,
  onGrenade,
  onMedkit,
  onToggleZoom,
  onBreath,
  onSelectWeapon,
}) => {
  const moveId = useRef<number | null>(null);
  const moveOrigin = useRef({ x: 0, y: 0 });
  const lookId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });
  const fireId = useRef<number | null>(null);
  const fireLast = useRef({ x: 0, y: 0 });
  const dragRef = useRef<{
    id: HudButtonId;
    pointerId: number;
    startX: number;
    startY: number;
    origRight: number;
    origBottom: number;
  } | null>(null);
  const [draggingId, setDraggingId] = useState<HudButtonId | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false, ox: 76, oy: 0 });

  const handleMoveStart = (e: React.PointerEvent) => {
    if (editing || moveId.current !== null) return;
    moveId.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (floatingJoystick) {
      moveOrigin.current = { x: e.clientX, y: e.clientY };
      setKnob({ x: 0, y: 0, active: true, ox: e.clientX, oy: e.clientY });
    } else {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      moveOrigin.current = { x: cx, y: cy };
      setKnob({ x: 0, y: 0, active: true, ox: cx, oy: cy });
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const maxR = 44;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxR, dist);
      const ang = Math.atan2(dy, dx);
      const kx = dist > 0 ? Math.cos(ang) * clamped : 0;
      const ky = dist > 0 ? Math.sin(ang) * clamped : 0;
      setKnob((prev) => ({ ...prev, x: kx, y: ky }));
      onMove(kx / maxR, ky / maxR);
    }
  };

  const handleMove = (e: React.PointerEvent) => {
    if (editing || moveId.current !== e.pointerId) return;
    const dx = e.clientX - moveOrigin.current.x;
    const dy = e.clientY - moveOrigin.current.y;
    const maxR = 46;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const kx = dist > 0 ? Math.cos(ang) * clamped : 0;
    const ky = dist > 0 ? Math.sin(ang) * clamped : 0;
    setKnob((prev) => ({ ...prev, x: kx, y: ky }));
    onMove(kx / maxR, ky / maxR);
  };

  const handleMoveEnd = (e: React.PointerEvent) => {
    if (moveId.current !== e.pointerId) return;
    moveId.current = null;
    setKnob((prev) => ({ ...prev, x: 0, y: 0, active: false }));
    onMove(0, 0);
  };

  const handleLookStart = (e: React.PointerEvent) => {
    if (editing || lookId.current !== null) return;
    lookId.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    lookLast.current = { x: e.clientX, y: e.clientY };
  };
  const handleLookMove = (e: React.PointerEvent) => {
    if (editing || lookId.current !== e.pointerId) return;
    onLookDelta(e.clientX - lookLast.current.x, e.clientY - lookLast.current.y);
    lookLast.current = { x: e.clientX, y: e.clientY };
  };
  const handleLookEnd = (e: React.PointerEvent) => {
    if (lookId.current === e.pointerId) lookId.current = null;
  };

  const handleFireStart = (e: React.PointerEvent) => {
    if (editing) {
      startBtnDrag('fire', e);
      return;
    }
    e.stopPropagation();
    fireId.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    fireLast.current = { x: e.clientX, y: e.clientY };
    onFire(true);
  };
  const handleFireMove = (e: React.PointerEvent) => {
    if (editing) {
      moveBtnDrag(e);
      return;
    }
    if (fireId.current !== e.pointerId) return;
    onLookDelta(e.clientX - fireLast.current.x, e.clientY - fireLast.current.y);
    fireLast.current = { x: e.clientX, y: e.clientY };
  };
  const handleFireEnd = (e: React.PointerEvent) => {
    if (editing) {
      endBtnDrag(e);
      return;
    }
    if (fireId.current !== e.pointerId) return;
    fireId.current = null;
    onFire(false);
  };

  const startBtnDrag = (id: HudButtonId, e: React.PointerEvent) => {
    if (!editing || !onLayoutChange) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origRight: layout[id].right,
      origBottom: layout[id].bottom,
    };
    setDraggingId(id);
  };

  const moveBtnDrag = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId || !onLayoutChange) return;
    e.stopPropagation();
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const maxR = Math.max(40, window.innerWidth - 68);
    const maxB = Math.max(40, window.innerHeight - 68);
    const nextRight = Math.round(Math.max(4, Math.min(maxR, d.origRight - dx)));
    const nextBottom = Math.round(Math.max(4, Math.min(maxB, d.origBottom - dy)));
    onLayoutChange({
      ...layout,
      [d.id]: {
        ...layout[d.id],
        right: nextRight,
        bottom: nextBottom,
      },
    });
  };

  const endBtnDrag = (e: React.PointerEvent) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setDraggingId(null);
    }
  };

  const posStyle = (id: HudButtonId): React.CSSProperties => ({
    right: `${layout[id].right}px`,
    bottom: `${layout[id].bottom}px`,
    transform: `scale(${layout[id].scale})`,
    transformOrigin: 'bottom right',
  });

  const editRing = (id: HudButtonId) =>
    editing
      ? draggingId === id
        ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-black/40 cursor-grabbing'
        : 'outline-dashed outline-2 outline-amber-400/90 outline-offset-2 cursor-grab'
      : '';

  const dragHandlers = (id: HudButtonId) =>
    editing
      ? {
          onPointerDown: (e: React.PointerEvent) => startBtnDrag(id, e),
          onPointerMove: moveBtnDrag,
          onPointerUp: endBtnDrag,
          onPointerCancel: endBtnDrag,
        }
      : {};

  return (
    <div className="pointer-events-none fixed inset-0 z-30 select-none touch-none">
      {/* Left joystick: fixed by default, floating if toggled in Settings */}
      {!editing ? (
        floatingJoystick ? (
          <div
            className="pointer-events-auto fixed bottom-0 left-0 top-20 w-[44vw]"
            onPointerDown={handleMoveStart}
            onPointerMove={handleMove}
            onPointerUp={handleMoveEnd}
            onPointerCancel={handleMoveEnd}
          >
            <div
              className={`fixed h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                knob.active ? 'border-amber-400/70 bg-black/25' : 'bottom-12 left-8 translate-x-0 translate-y-0 border-white/30 bg-black/22'
              }`}
              style={knob.active ? { left: knob.ox, top: knob.oy } : undefined}
            >
              <div
                className="absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/80"
                style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
              />
            </div>
          </div>
        ) : (
          <div
            className="pointer-events-auto fixed bottom-12 left-8 flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/35 bg-black/25"
            onPointerDown={handleMoveStart}
            onPointerMove={handleMove}
            onPointerUp={handleMoveEnd}
            onPointerCancel={handleMoveEnd}
          >
            <div className="h-10 w-10 rounded-full border border-white/20" />
            <div
              className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full bg-amber-400/85 shadow"
              style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
            />
          </div>
        )
      ) : (
        <div className="fixed bottom-12 left-8 h-28 w-28 rounded-full border-2 border-dashed border-white/30 bg-black/20 opacity-50">
          <div className="absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400/45" />
        </div>
      )}

      {/* Right drag-aim zone */}
      {!editing && (
        <div
          className="pointer-events-auto fixed bottom-0 right-0 top-20 w-[56vw]"
          onPointerDown={handleLookStart}
          onPointerMove={handleLookMove}
          onPointerUp={handleLookEnd}
          onPointerCancel={handleLookEnd}
        />
      )}

      {/* Compact weapon switcher + quick medkit/zoom bottom-center */}
      {!editing && (
        <div className="pointer-events-auto fixed bottom-11 left-1/2 flex -translate-x-1/2 items-center gap-1">
          {WEAPON_ORDER.map((id) => {
            const unlocked = save.weapons[id].unlocked || (id === 'svd' && hud.locationKind === 'sniper');
            if (!unlocked) return null;
            const active = hud.weaponId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectWeapon(id)}
                className={`border px-2 py-1 text-[10px] font-bold uppercase ${
                  active ? 'border-amber-400 bg-amber-500/25 text-white' : 'border-white/25 bg-black/45 text-white/75'
                }`}
              >
                {WEAPON_CONFIGS[id].name}
              </button>
            );
          })}
          {onMedkit && (
            <button
              type="button"
              onClick={onMedkit}
              disabled={hud.medkits <= 0 || hud.hp >= hud.maxHp}
              className="border border-emerald-400/70 bg-black/60 px-2 py-1 text-[10px] font-bold text-emerald-300 disabled:opacity-35"
            >
              АПТ {hud.medkits}
            </button>
          )}
          {hud.weaponId === 'svd' && hud.ads && onToggleZoom && (
            <button
              type="button"
              onClick={onToggleZoom}
              className="border border-sky-400/80 bg-black/65 px-2 py-1 font-mono-num text-[10px] font-bold text-sky-300"
            >
              {hud.scopeZoom}×
            </button>
          )}
          {hud.weaponId === 'svd' && hud.ads && onBreath && (
            <button
              type="button"
              onPointerDown={() => onBreath(true)}
              onPointerUp={() => onBreath(false)}
              onPointerCancel={() => onBreath(false)}
              onPointerLeave={() => onBreath(false)}
              className={`border px-2 py-1 text-[10px] font-bold uppercase ${
                hud.holdingBreath ? 'border-sky-300 bg-sky-500/40 text-white' : 'border-white/35 bg-black/65 text-sky-200'
              }`}
            >
              ДЫХ
            </button>
          )}
        </div>
      )}

      {/* Individually positioned customizable action buttons */}
      <button
        type="button"
        style={posStyle('grenade')}
        onClick={editing ? undefined : onGrenade}
        disabled={!editing && hud.grenades <= 0}
        {...dragHandlers('grenade')}
        className={`pointer-events-auto fixed flex h-11 w-11 items-center justify-center rounded-full border border-orange-400/70 bg-black/60 text-[11px] font-bold text-orange-300 disabled:opacity-35 ${editRing('grenade')}`}
      >
        {editing ? 'ГР' : `ГР${hud.grenades}`}
      </button>

      <button
        type="button"
        style={posStyle('reload')}
        onClick={editing ? undefined : onReload}
        {...dragHandlers('reload')}
        className={`pointer-events-auto fixed flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-black/60 text-white ${editRing('reload')}`}
      >
        <RotateCw className="h-4 w-4" />
      </button>

      <button
        type="button"
        style={posStyle('ads')}
        onClick={editing ? undefined : onToggleAds}
        {...dragHandlers('ads')}
        className={`pointer-events-auto fixed flex h-11 w-11 items-center justify-center rounded-full border text-white ${
          hud.ads ? 'border-amber-400 bg-amber-500/35' : 'border-white/35 bg-black/60'
        } ${editRing('ads')}`}
      >
        <Crosshair className="h-4 w-4" />
      </button>

      <button
        type="button"
        style={posStyle('jump')}
        onClick={editing ? undefined : onJump}
        {...dragHandlers('jump')}
        className={`pointer-events-auto fixed h-9 rounded-full border border-white/30 bg-black/60 px-3 text-[10px] font-bold uppercase text-white ${editRing('jump')}`}
      >
        Прыг
      </button>

      <button
        type="button"
        style={posStyle('crouch')}
        onClick={editing ? undefined : onCrouch}
        {...dragHandlers('crouch')}
        className={`pointer-events-auto fixed h-9 rounded-full border border-white/30 bg-black/60 px-3 text-[10px] font-bold uppercase text-white ${editRing('crouch')}`}
      >
        Прис
      </button>

      {/* Drag-to-aim Fire button */}
      <button
        type="button"
        style={posStyle('fire')}
        onPointerDown={handleFireStart}
        onPointerMove={handleFireMove}
        onPointerUp={handleFireEnd}
        onPointerCancel={handleFireEnd}
        className={`pointer-events-auto fixed flex h-20 w-20 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/45 text-xs font-extrabold uppercase tracking-wider text-white ${
          editing ? '' : 'active:scale-95'
        } ${editRing('fire')}`}
      >
        ОГОНЬ
      </button>
    </div>
  );
};
