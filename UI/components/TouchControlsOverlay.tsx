import React, { useRef, useState } from 'react';
import type { ControlsSettings } from '../../CORE/CONFIG/settingsConfig';
import { IconCrosshair, IconHandInteract, IconReload, IconScope } from '../icons/GameIcons';

interface TouchControlsOverlayProps {
  visible: boolean;
  controls: ControlsSettings;
  isAiming: boolean;
  hasInteractTarget: boolean;
  canFireOrUse: boolean;
  onMove: (x: number, z: number) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onFireHeld: (held: boolean) => void;
  onToggleAim: () => void;
  onReload: () => void;
  onJump: () => void;
  onToggleCrouch: () => void;
  onInteract: () => void;
  onToggleFireMode?: () => void;
  onDistract?: () => void;
}

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  visible,
  controls,
  isAiming,
  hasInteractTarget,
  canFireOrUse,
  onMove,
  onLookDelta,
  onFireHeld,
  onToggleAim,
  onReload,
  onJump,
  onToggleCrouch,
  onInteract,
  onToggleFireMode,
  onDistract,
}) => {
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [crouchActive, setCrouchActive] = useState(false);

  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  if (!visible) return null;

  const isLeftHanded = controls.layoutPreset === 'left_handed';
  const isCompact = controls.layoutPreset === 'compact';
  const btnPx = Math.round(48 * controls.buttonSize);
  const firePx = Math.round(64 * controls.buttonSize);
  const maxR = isCompact ? 38 : 44;

  const handleJoyDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    joyPointerId.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
  };

  const handleJoyMove = (e: React.PointerEvent) => {
    if (joyPointerId.current !== e.pointerId) return;
    const dx = e.clientX - joyOrigin.current.x;
    const dy = e.clientY - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    setJoyKnob({ x: kx, y: ky });
    onMove(kx / maxR, -ky / maxR);
  };

  const handleJoyUp = (e: React.PointerEvent) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handleLookDown = (e: React.PointerEvent) => {
    lookPointerId.current = e.pointerId;
    lookLast.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleLookMove = (e: React.PointerEvent) => {
    if (lookPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lookLast.current.x;
    const dy = e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
    onLookDelta(dx, dy);
  };

  const handleLookUp = (e: React.PointerEvent) => {
    if (lookPointerId.current === e.pointerId) {
      lookPointerId.current = null;
    }
  };

  const joystickNode = (
    <div
      onPointerDown={handleJoyDown}
      onPointerMove={handleJoyMove}
      onPointerUp={handleJoyUp}
      onPointerCancel={handleJoyUp}
      style={{ opacity: controls.buttonOpacity }}
      className="pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 border-white/25 bg-[#0e1114]/55 flex items-center justify-center touch-none"
    >
      <div className="w-12 h-12 rounded-full border border-white/10" />
      <div
        className="absolute w-11 h-11 rounded-full bg-[#c89b52]/85 border border-white/60 shadow-lg"
        style={{
          transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
        }}
      />
    </div>
  );

  const actionClusterNode = (
    <div
      style={{ opacity: controls.buttonOpacity }}
      className="pointer-events-auto flex items-end gap-2.5 touch-none"
    >
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onToggleAim();
          }}
          style={{ width: btnPx, height: btnPx }}
          className={`rounded-full border flex items-center justify-center ${
            isAiming ? 'border-[#c89b52] bg-[#c89b52]/35 text-[#ffe1a6]' : 'border-white/25 bg-[#0e1114]/65 text-white'
          }`}
        >
          <IconScope className="w-5 h-5" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            const next = !crouchActive;
            setCrouchActive(next);
            onToggleCrouch();
          }}
          style={{ width: btnPx, height: btnPx }}
          className={`rounded-full border text-[10px] font-mono-tech font-bold ${
            crouchActive ? 'border-[#c89b52] bg-[#c89b52]/35 text-[#ffe1a6]' : 'border-white/25 bg-[#0e1114]/65 text-white'
          }`}
        >
          CRCH
        </button>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-2">
          {hasInteractTarget && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onInteract();
              }}
              style={{ width: btnPx, height: btnPx }}
              className="rounded-full border border-[#c89b52] bg-[#c89b52]/35 text-white flex items-center justify-center"
            >
              <IconHandInteract className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onReload();
            }}
            style={{ width: btnPx, height: btnPx }}
            className="rounded-full border border-white/25 bg-[#0e1114]/65 text-white flex items-center justify-center"
          >
            <IconReload className="w-5 h-5" />
          </button>
          {onDistract && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onDistract();
              }}
              style={{ width: btnPx, height: btnPx }}
              title="Distract Bolt"
              className="rounded-full border border-white/25 bg-[#0e1114]/65 text-white text-[9px] font-mono-tech font-bold"
            >
              BLT
            </button>
          )}
          {onToggleFireMode && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onToggleFireMode();
              }}
              style={{ width: btnPx, height: btnPx }}
              title="Fire Mode"
              className="rounded-full border border-white/25 bg-[#0e1114]/65 text-[#e8ca94] text-[9px] font-mono-tech font-bold"
            >
              MOD
            </button>
          )}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            style={{ width: btnPx, height: btnPx }}
            className="rounded-full border border-white/25 bg-[#0e1114]/65 text-white text-[10px] font-mono-tech font-bold"
          >
            JMP
          </button>
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            onFireHeld(true);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            onFireHeld(false);
          }}
          onPointerCancel={(e) => {
            e.stopPropagation();
            onFireHeld(false);
          }}
          style={{ width: firePx, height: firePx }}
          className={`rounded-full border-2 flex items-center justify-center shadow-xl ${
            canFireOrUse
              ? 'border-[#c89b52] bg-[#c89b52]/40 text-white active:scale-95'
              : 'border-white/25 bg-[#0e1114]/65 text-neutral-300'
          }`}
        >
          <IconCrosshair className="w-7 h-7" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-10 pointer-events-none">
      {/* Touch-look drag zone covering upper/side screen away from HUD controls */}
      <div
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
        className={`pointer-events-auto fixed top-14 bottom-24 touch-none ${
          isLeftHanded ? 'left-4 right-[44%]' : 'left-[44%] right-4'
        }`}
      />

      <div
        className={`fixed bottom-12 left-3 right-3 sm:left-5 sm:right-5 flex items-end justify-between pointer-events-none ${
          isLeftHanded ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        {joystickNode}
        {actionClusterNode}
      </div>
    </div>
  );
};
