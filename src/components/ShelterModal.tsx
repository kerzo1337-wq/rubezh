import { Building2, Check, Crosshair, Lock, Shield, Target, Users, Wrench, X } from 'lucide-react';
import React, { useState } from 'react';
import {
  ALLY_CLASSES,
  ASSAULT_CHAPTER_MISSIONS,
  ATTACHMENT_META,
  SHELTER_UPGRADES,
  SNIPER_ACT_TITLES,
  SNIPER_MISSIONS,
  STORY_DISPATCHES,
  WEAPON_CONFIGS,
  WEAPON_ORDER,
  ZOMBIE_RAIDS,
  computeWeaponStats,
} from '../game/data';
import type { AllyClass, AttachmentId, LocationId, PlayerSave, WeaponId } from '../game/types';

export type ModalTab = 'workbench' | 'shelter' | 'sniper' | 'assault';

interface ShelterModalProps {
  save: PlayerSave;
  initialTab?: ModalTab;
  onClose: () => void;
  onUpdateSave: (next: PlayerSave) => void;
  onLaunchLocation: (loc: LocationId) => void;
}

function upgradeStatCost(level: number): number {
  return 75 + (level - 1) * 65;
}

export const ShelterModal: React.FC<ShelterModalProps> = ({
  save,
  initialTab = 'workbench',
  onClose,
  onUpdateSave,
  onLaunchLocation,
}) => {
  const [tab, setTab] = useState<ModalTab>(initialTab);
  const [focusWeapon, setFocusWeapon] = useState<WeaponId>(save.selectedWeapon || 'ak74m');
  const [sniperAct, setSniperAct] = useState<number>(() => Math.min(5, Math.floor(save.sniperStage / 6) + 1));

  const buyOrSelectWeapon = (id: WeaponId) => {
    const ws = save.weapons[id];
    const cfg = WEAPON_CONFIGS[id];
    if (ws.unlocked) {
      setFocusWeapon(id);
      onUpdateSave({ ...save, selectedWeapon: id });
      return;
    }
    if (save.scrap < cfg.unlockCost) return;
    setFocusWeapon(id);
    onUpdateSave({
      ...save,
      scrap: save.scrap - cfg.unlockCost,
      selectedWeapon: id,
      weapons: {
        ...save.weapons,
        [id]: { ...ws, unlocked: true },
      },
    });
  };

  const upgradeWeaponStat = (id: WeaponId, field: 'dmgLevel' | 'rateLevel' | 'reloadLevel') => {
    const ws = save.weapons[id];
    if (!ws.unlocked || ws[field] >= 5) return;
    const cost = upgradeStatCost(ws[field]);
    if (save.scrap < cost) return;
    onUpdateSave({
      ...save,
      scrap: save.scrap - cost,
      weapons: {
        ...save.weapons,
        [id]: { ...ws, [field]: ws[field] + 1 },
      },
    });
  };

  const buyOrToggleAttachment = (id: WeaponId, att: AttachmentId) => {
    const ws = save.weapons[id];
    if (!ws.unlocked) return;
    const owned = ws.attachments[att];
    if (owned) {
      onUpdateSave({
        ...save,
        weapons: {
          ...save.weapons,
          [id]: {
            ...ws,
            equippedAttachments: { ...ws.equippedAttachments, [att]: !ws.equippedAttachments[att] },
          },
        },
      });
      return;
    }
    const cost = ATTACHMENT_META[att].cost;
    if (save.scrap < cost) return;
    onUpdateSave({
      ...save,
      scrap: save.scrap - cost,
      weapons: {
        ...save.weapons,
        [id]: {
          ...ws,
          attachments: { ...ws.attachments, [att]: true },
          equippedAttachments: { ...ws.equippedAttachments, [att]: true },
        },
      },
    });
  };

  const upgradeShelter = (key: 'barricade' | 'turret' | 'supply' | 'mines' | 'spotlight') => {
    const meta = SHELTER_UPGRADES[key];
    const field = `${key}Level` as 'barricadeLevel' | 'turretLevel' | 'supplyLevel' | 'minesLevel' | 'spotlightLevel';
    const cur = save.shelter[field];
    if (cur >= meta.maxLevel) return;
    const cost = meta.costs[cur];
    if (cost <= 0 || save.scrap < cost) return;
    onUpdateSave({
      ...save,
      scrap: save.scrap - cost,
      shelter: {
        ...save.shelter,
        [field]: cur + 1,
      },
    });
  };

  const buyOrSelectAlly = (id: AllyClass) => {
    const def = ALLY_CLASSES.find((a) => a.id === id);
    if (!def) return;
    const owned = save.shelter.unlockedAllies.includes(id);
    if (owned) {
      onUpdateSave({
        ...save,
        shelter: {
          ...save.shelter,
          selectedAlly: id,
        },
      });
      return;
    }
    if (save.scrap < def.cost) return;
    onUpdateSave({
      ...save,
      scrap: save.scrap - def.cost,
      shelter: {
        ...save.shelter,
        unlockedAllies: [...save.shelter.unlockedAllies, id],
        selectedAlly: id,
      },
    });
  };

  const dismissAlly = () => {
    onUpdateSave({
      ...save,
      shelter: {
        ...save.shelter,
        selectedAlly: 'none',
      },
    });
  };

  const curW = save.weapons[focusWeapon];
  const curCfg = WEAPON_CONFIGS[focusWeapon];
  const curStats = computeWeaponStats(focusWeapon, curW);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0c110d]/92 p-3 safe-pad">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden border border-[#52604d]/70 bg-[#141a15] text-[#eef2e6] shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[#3a4538] bg-[#1a221b] px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="font-display text-xl tracking-wider text-amber-400">ШЕЛТЕР</span>
            <span className="h-4 w-px bg-[#3a4538]" />
            <div className="font-mono-num text-sm font-semibold text-amber-300">
              ЛОМ: {save.scrap}
            </div>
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

        {/* Navigation tabs */}
        <div className="grid grid-cols-4 border-b border-[#3a4538] bg-[#111612]">
          {(
            [
              ['workbench', 'Верстак', Wrench],
              ['shelter', 'Убежище', Shield],
              ['sniper', 'Снайпер', Target],
              ['assault', 'Штурм', Building2],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-bold uppercase tracking-wider sm:gap-2 sm:text-xs ${
                tab === id
                  ? 'border-b-2 border-amber-400 bg-[#1b231c] text-amber-300'
                  : 'text-[#9aa694] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'workbench' && (
            <div className="grid gap-4 md:grid-cols-[240px_1fr]">
              {/* Weapon list */}
              <div className="flex flex-row gap-2 overflow-x-auto md:flex-col">
                {WEAPON_ORDER.map((id) => {
                  const cfg = WEAPON_CONFIGS[id];
                  const ws = save.weapons[id];
                  const active = focusWeapon === id;
                  const equipped = save.selectedWeapon === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => buyOrSelectWeapon(id)}
                      className={`flex min-w-[140px] flex-col items-start border p-2.5 text-left transition ${
                        active
                          ? 'border-amber-400 bg-[#222c23]'
                          : 'border-[#333d31] bg-[#182019] hover:border-[#556651]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-display text-base tracking-wide text-white">{cfg.name}</span>
                        {!ws.unlocked ? (
                          <Lock className="h-3.5 w-3.5 text-amber-400" />
                        ) : equipped ? (
                          <span className="bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            В РУКАХ
                          </span>
                        ) : null}
                      </div>
                      <span className="text-[11px] text-[#98a691]">{cfg.role}</span>
                      {!ws.unlocked && (
                        <span className="font-mono-num mt-1 text-xs font-bold text-amber-300">
                          Купить: {cfg.unlockCost} лом
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Selected weapon upgrades & 3D attachments */}
              <div className="space-y-4 border border-[#333d31] bg-[#182019] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2e382c] pb-2.5">
                  <div>
                    <h3 className="font-display text-2xl tracking-wide text-white">{curCfg.name}</h3>
                    <p className="text-xs text-[#9aa694]">{curCfg.role}</p>
                  </div>
                  <div className="font-mono-num flex gap-3 text-xs text-[#d6e0cf]">
                    <span>УРОН {curStats.damage}{curStats.pellets > 1 ? `×${curStats.pellets}` : ''}</span>
                    <span>ТЕМП {curStats.rpm}</span>
                    <span>МАГ {curStats.magSize}</span>
                  </div>
                </div>

                {!curW.unlocked ? (
                  <div className="flex items-center justify-between border border-amber-500/40 bg-amber-500/10 p-3">
                    <span className="text-sm text-amber-200">Оружие не открыто</span>
                    <button
                      type="button"
                      disabled={save.scrap < curCfg.unlockCost}
                      onClick={() => buyOrSelectWeapon(focusWeapon)}
                      className="bg-amber-500 px-4 py-1.5 text-xs font-bold uppercase text-black disabled:opacity-40"
                    >
                      Купить ({curCfg.unlockCost})
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Core stat upgrades */}
                    <div className="grid gap-2 sm:grid-cols-3">
                      {([
                        ['dmgLevel', 'Урон'],
                        ['rateLevel', 'Темп'],
                        ['reloadLevel', 'Перезарядка'],
                      ] as const).map(([field, label]) => {
                        const lv = curW[field];
                        const cost = upgradeStatCost(lv);
                        const maxed = lv >= 5;
                        return (
                          <div key={field} className="border border-[#333d31] bg-[#131914] p-2.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[#dce4d7]">{label}</span>
                              <span className="font-mono-num text-amber-300">Ур. {lv}/5</span>
                            </div>
                            <div className="mt-1.5 flex gap-1">
                              {[1, 2, 3, 4, 5].map((pip) => (
                                <div key={pip} className={`h-1.5 flex-1 ${pip <= lv ? 'bg-amber-400' : 'bg-[#2a3328]'}`} />
                              ))}
                            </div>
                            <button
                              type="button"
                              disabled={maxed || save.scrap < cost}
                              onClick={() => upgradeWeaponStat(focusWeapon, field)}
                              className="font-mono-num mt-2 w-full bg-[#263227] py-1.5 text-[11px] font-bold uppercase text-amber-300 hover:bg-[#314132] disabled:opacity-40"
                            >
                              {maxed ? 'МАКС' : `Улучшить · ${cost}`}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* 3D Visible Attachments */}
                    <div>
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#aab7a3]">
                        <Crosshair className="h-3.5 w-3.5 text-amber-400" />
                        <span>Обвесы</span>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {curCfg.allowedAttachments.map((att) => {
                          const meta = ATTACHMENT_META[att];
                          const owned = curW.attachments[att];
                          const eq = curW.equippedAttachments[att];
                          return (
                            <button
                              key={att}
                              type="button"
                              disabled={!owned && save.scrap < meta.cost}
                              onClick={() => buyOrToggleAttachment(focusWeapon, att)}
                              className={`flex items-center justify-between border p-2.5 text-left transition disabled:opacity-40 ${
                                owned && eq
                                  ? 'border-emerald-400/80 bg-emerald-500/12'
                                  : owned
                                  ? 'border-[#4b5a48] bg-[#141a15]'
                                  : 'border-[#333d31] bg-[#131914] hover:border-amber-400/60'
                              }`}
                            >
                              <div>
                                <div className="text-xs font-bold text-white">{meta.name}</div>
                                <div className="text-[11px] text-[#98a691]">{meta.effect}</div>
                              </div>
                              <div className="font-mono-num text-[11px] font-bold">
                                {owned ? (
                                  eq ? (
                                    <span className="flex items-center gap-1 text-emerald-300">
                                      <Check className="h-3.5 w-3.5" /> ВКЛ
                                    </span>
                                  ) : (
                                    <span className="text-[#9aa694]">ВЫКЛ</span>
                                  )
                                ) : (
                                  <span className="text-amber-300">{meta.cost}</span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {tab === 'shelter' && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(['barricade', 'turret', 'supply', 'mines', 'spotlight'] as const).map((key) => {
                  const meta = SHELTER_UPGRADES[key];
                  const lv = save.shelter[`${key}Level`];
                  const maxed = lv >= meta.maxLevel;
                  const cost = maxed ? 0 : meta.costs[lv];
                  const descIdx = Math.min(meta.desc.length - 1, key === 'barricade' ? Math.max(0, lv - 1) : lv);
                  return (
                    <div key={key} className="flex flex-col justify-between border border-[#364234] bg-[#182019] p-3.5">
                      <div>
                        <div className="flex items-center justify-between">
                          <h3 className="font-display text-lg tracking-wide text-white">{meta.name}</h3>
                          <span className="font-mono-num text-xs font-bold text-amber-300">
                            Ур. {lv}/{meta.maxLevel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#aab7a3]">{meta.desc[descIdx]}</p>
                        <div className="mt-2.5 flex gap-1">
                          {Array.from({ length: meta.maxLevel }).map((_, i) => (
                            <div key={i} className={`h-1.5 flex-1 ${i < lv ? 'bg-emerald-400' : 'bg-[#2a3328]'}`} />
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={maxed || save.scrap < cost}
                        onClick={() => upgradeShelter(key)}
                        className="font-mono-num mt-3.5 w-full bg-amber-500 py-2 text-xs font-bold uppercase text-black hover:bg-amber-400 disabled:bg-[#2a3328] disabled:text-[#7f8c79]"
                      >
                        {maxed ? 'МАКСИМАЛЬНЫЙ УРОВЕНЬ' : `Улучшить · ${cost} лом`}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* 3-class recruitable ally squad */}
              <div className="border-t border-[#333d31] pt-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-emerald-400" />
                    <h3 className="font-display text-lg tracking-wide text-white">Напарник для обороны (1 из 3)</h3>
                  </div>
                  {save.shelter.selectedAlly !== 'none' && (
                    <button
                      type="button"
                      onClick={dismissAlly}
                      className="border border-[#475544] bg-[#141a15] px-2.5 py-1 text-[11px] font-semibold uppercase text-[#b8c4b2] hover:border-red-400 hover:text-red-300"
                    >
                      Убрать с позиции
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {ALLY_CLASSES.map((ally) => {
                    const owned = save.shelter.unlockedAllies.includes(ally.id);
                    const active = save.shelter.selectedAlly === ally.id;
                    return (
                      <div
                        key={ally.id}
                        className={`flex flex-col justify-between border p-3.5 ${
                          active
                            ? 'border-emerald-400 bg-emerald-500/10'
                            : 'border-[#364234] bg-[#182019]'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="font-display text-base leading-tight text-white">{ally.name}</h4>
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400/90">
                                {ally.role}
                              </span>
                            </div>
                            {active && (
                              <span className="shrink-0 bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                В СТРОЮ
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-xs leading-snug text-[#aab7a3]">{ally.desc}</p>
                          <div className="font-mono-num mt-2.5 flex gap-3 text-[11px] text-[#d6e0cf]">
                            <span>УРН {ally.damage}</span>
                            <span>ДАЛ {ally.range}м</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!owned && save.scrap < ally.cost}
                          onClick={() => buyOrSelectAlly(ally.id)}
                          className={`font-mono-num mt-3.5 w-full py-2 text-xs font-bold uppercase ${
                            active
                              ? 'border border-emerald-400/70 bg-[#1a2c1e] text-emerald-300'
                              : owned
                              ? 'bg-[#2a382b] text-white hover:bg-[#364838]'
                              : 'bg-amber-500 text-black hover:bg-amber-400 disabled:bg-[#2a3328] disabled:text-[#7f8c79]'
                          }`}
                        >
                          {active ? 'На позиции' : owned ? 'Выбрать' : `Нанять · ${ally.cost} лом`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'sniper' && (
            <div className="space-y-4">
              <div className="border border-rose-500/35 bg-[#1a1213] p-3">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-rose-400">
                  <span>Сюжет: охота на корпорацию «Вектор»</span>
                  <span className="font-mono-num">Пройдено {Math.min(30, save.sniperStage)}/30</span>
                </div>
                <p className="text-xs leading-relaxed text-[#e6d7d7]">
                  {STORY_DISPATCHES[Math.min(Math.floor(save.sniperStage / 8), STORY_DISPATCHES.length - 1)]}
                </p>
              </div>

              {/* 5 Act tabs */}
              <div className="flex flex-wrap gap-1.5">
                {SNIPER_ACT_TITLES.map((title, i) => {
                  const actNum = i + 1;
                  const active = sniperAct === actNum;
                  return (
                    <button
                      key={actNum}
                      type="button"
                      onClick={() => setSniperAct(actNum)}
                      className={`border px-3 py-1.5 text-[11px] font-bold uppercase transition ${
                        active
                          ? 'border-rose-400 bg-rose-600/30 text-white'
                          : 'border-[#3a423a] bg-[#141915] text-[#9fa99c] hover:text-white'
                      }`}
                    >
                      {title}
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {SNIPER_MISSIONS.filter((loc) => loc.act === sniperAct).map((loc) => {
                  const idx = loc.sniperIndex ?? 0;
                  const done = save.completedRaids.includes(loc.id);
                  const unlocked = idx <= save.sniperStage || done;
                  const moodLabel =
                    loc.mood === 'night'
                      ? 'Ночь'
                      : loc.mood === 'dusk'
                      ? 'Закат'
                      : loc.mood === 'fog'
                      ? 'Туман'
                      : loc.mood === 'overcast'
                      ? 'Пасмурно'
                      : 'День';
                  return (
                    <div
                      key={loc.id}
                      className={`flex flex-col justify-between border p-3.5 ${
                        done
                          ? 'border-emerald-500/45 bg-[#162018]'
                          : unlocked
                          ? 'border-rose-500/45 bg-[#1c1617]'
                          : 'border-[#333a34] bg-[#141715] opacity-65'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-lg leading-tight text-white">{loc.name}</h3>
                          {done ? (
                            <span className="shrink-0 bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                              СНЯТО
                            </span>
                          ) : !unlocked ? (
                            <Lock className="h-4 w-4 shrink-0 text-[#889488]" />
                          ) : null}
                        </div>
                        <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                          {loc.subtitle}
                        </p>
                        <p className="mt-2 text-xs leading-snug text-[#c0c4bd]">{loc.briefing}</p>
                        <div className="font-mono-num mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-amber-300">
                          <span>{loc.targetDist} м</span>
                          <span>Ветер {Math.abs(loc.windX ?? 0).toFixed(1)} м/с</span>
                          <span>{moodLabel}</span>
                          <span>+{loc.rewardScrap} лом</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onLaunchLocation(loc.id)}
                        className="mt-3.5 w-full bg-rose-600 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-rose-500 disabled:bg-[#2a2f2b] disabled:text-[#7c857d]"
                      >
                        {!unlocked ? 'Выполни прошлый контракт' : done ? 'Переиграть контракт' : 'Выйти на позицию'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'assault' && (
            <div className="space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#2e3a38] pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                    Сюжетная глава штурмов (с отрядом из 2 бойцов)
                  </span>
                  <span className="font-mono-num text-xs font-bold text-sky-300">
                    {Math.min(6, save.assaultStage)}/6
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {ASSAULT_CHAPTER_MISSIONS.map((loc, idx) => {
                    const done = save.completedRaids.includes(loc.id);
                    const unlocked = idx <= save.assaultStage || done;
                    return (
                      <div
                        key={loc.id}
                        className={`flex flex-col justify-between border p-3.5 ${
                          done
                            ? 'border-emerald-500/45 bg-[#162018]'
                            : unlocked
                            ? 'border-sky-500/45 bg-[#141c22]'
                            : 'border-[#333a34] bg-[#141715] opacity-65'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-lg leading-tight text-white">{loc.name}</h3>
                            {done ? (
                              <span className="shrink-0 bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                ЗАЧИЩЕНО
                              </span>
                            ) : !unlocked ? (
                              <Lock className="h-4 w-4 shrink-0 text-[#889488]" />
                            ) : null}
                          </div>
                          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                            {loc.subtitle}
                          </p>
                          <p className="mt-2 text-xs leading-snug text-[#aab7a3]">{loc.briefing}</p>
                          <div className="font-mono-num mt-2.5 text-[11px] text-amber-300">
                            Врагов: {loc.goalKills} · Награда: +{loc.rewardScrap} лом
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onLaunchLocation(loc.id)}
                          className="mt-4 w-full bg-sky-500 py-2 text-xs font-bold uppercase tracking-wider text-black hover:bg-sky-400 disabled:bg-[#2a2f2b] disabled:text-[#7c857d]"
                        >
                          {!unlocked ? 'Пройди прошлую главу' : done ? 'Повторить штурм' : 'Начать штурм'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 border-t border-[#333d31] pt-4">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Вылазки за ломом (одиночные)
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {ZOMBIE_RAIDS.map((loc) => {
                    const done = save.completedRaids.includes(loc.id);
                    return (
                      <div key={loc.id} className="flex flex-col justify-between border border-[#3a4538] bg-[#182019] p-3.5">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-lg leading-tight text-white">{loc.name}</h3>
                            {done && (
                              <span className="shrink-0 bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                ЗАЧИЩЕНО
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                            {loc.subtitle}
                          </p>
                          <p className="mt-2 text-xs leading-snug text-[#aab7a3]">{loc.briefing}</p>
                          <div className="font-mono-num mt-2.5 text-[11px] text-amber-300">
                            Цель: {loc.goalKills} · Награда: +{loc.rewardScrap} лом
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onLaunchLocation(loc.id)}
                          className="mt-4 w-full bg-amber-500 py-2 text-xs font-bold uppercase tracking-wider text-black hover:bg-amber-400"
                        >
                          Выйти в рейд
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
