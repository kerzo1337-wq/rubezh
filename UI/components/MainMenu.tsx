import React, { useState } from 'react';
import { CAMPAIGN_MISSIONS, SKIRMISH_MISSION } from '../../CORE/CAMPAIGN/campaignData';
import { CHARACTER_ROSTER } from '../../CHARACTERS/MULTIPLAYER/characterRegistry';
import { EQUIPMENT_DEFINITIONS } from '../../EQUIPMENT/equipmentRegistry';
import { WEATHER_PROFILES, type WeatherProfileId } from '../../CORE/WEATHER/weatherSystem';
import type { RubezhSaveData } from '../../CORE/SAVE/saveSystem';
import { getUiCopy } from '../../CORE/CONFIG/localization';
import {
  IconCampaign,
  IconCheck,
  IconEquipmentItem,
  IconFullscreen,
  IconLoadout,
  IconMultiplayer,
  IconPlay,
  IconProfile,
  IconRubezhEmblem,
  IconSettings,
  IconWeather,
} from '../icons/GameIcons';

type MenuSection = 'home' | 'campaign' | 'multiplayer' | 'equipment' | 'profile';

interface MainMenuProps {
  visible: boolean;
  saveData: RubezhSaveData;
  isMapReady: boolean;
  selectedWeather: WeatherProfileId;
  onSelectWeather: (id: WeatherProfileId) => void;
  onContinueGame: () => void;
  onNewGame: () => void;
  onStartMission: (missionId: string, weather?: WeatherProfileId) => void;
  onSelectCharacter: (characterId: string) => void;
  onUpdateCallsign: (callsign: string) => void;
  onOpenSettings: () => void;
  onToggleLanguage: () => void;
  onRequestFullscreen: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  visible,
  saveData,
  isMapReady,
  selectedWeather,
  onSelectWeather,
  onContinueGame,
  onNewGame,
  onStartMission,
  onSelectCharacter,
  onUpdateCallsign,
  onOpenSettings,
  onToggleLanguage,
  onRequestFullscreen,
}) => {
  const [section, setSection] = useState<MenuSection>('home');
  const [selectedMissionId, setSelectedMissionId] = useState<string>(saveData.campaign.activeMissionId);

  if (!visible) return null;

  const lang = saveData.settings.system.language;
  const isRu = lang === 'ru';
  const copy = getUiCopy(lang);
  const tr = (en: string, ru: string) => (isRu ? ru : en);

  const selectedMission = CAMPAIGN_MISSIONS.find((m) => m.id === selectedMissionId) ?? CAMPAIGN_MISSIONS[0];
  const hasCheckpointOrProgress =
    saveData.campaign.checkpoint !== null || saveData.campaign.completedMissions.length > 0;

  const weatherKeys = Object.keys(WEATHER_PROFILES) as WeatherProfileId[];

  return (
    <div className="fixed inset-0 z-30 safe-area-pad flex flex-col justify-between bg-gradient-to-r from-[#0b0e12]/82 via-[#0b0e12]/48 to-[#0b0e12]/12">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#c89b52]/20 border border-[#c89b52]/50 flex items-center justify-center text-[#c89b52]">
            <IconRubezhEmblem className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-display font-bold uppercase tracking-[0.14em] text-white leading-none">
              RUBEZH
            </div>
            <div className="text-[10px] sm:text-xs text-neutral-300 mt-0.5 hidden sm:block">{copy.subtitle}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#12161b]/90 text-xs font-mono-tech text-neutral-200 hover:border-[#c89b52]/50"
          >
            {lang.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={onRequestFullscreen}
            title={copy.enterFullscreen}
            className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#12161b]/90 text-xs text-neutral-200 hover:border-[#c89b52]/50 flex items-center gap-1.5"
          >
            <IconFullscreen className="w-4 h-4 text-[#c89b52]" />
            <span className="hidden md:inline">{tr('Fullscreen', 'Полный экран')}</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 py-2 sm:py-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* Left Navigation Column */}
        <nav className="md:col-span-4 lg:col-span-3 flex flex-col gap-1.5 overflow-y-auto rubezh-scroll pr-1">
          {hasCheckpointOrProgress && (
            <button
              type="button"
              disabled={!isMapReady}
              onClick={onContinueGame}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#c89b52] hover:bg-[#d8ad66] disabled:opacity-50 text-[#0e1114] font-semibold text-xs sm:text-sm flex items-center gap-2.5 shadow-lg"
            >
              <IconPlay className="w-4 h-4 shrink-0" />
              <span className="truncate">{copy.continueGame}</span>
            </button>
          )}

          <button
            type="button"
            disabled={!isMapReady}
            onClick={onNewGame}
            className={`w-full px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2.5 border ${
              !hasCheckpointOrProgress
                ? 'bg-[#c89b52] hover:bg-[#d8ad66] text-[#0e1114] border-transparent'
                : 'bg-[#12161b]/90 hover:bg-[#192028] text-white border-white/12'
            }`}
          >
            <IconPlay className="w-4 h-4 shrink-0" />
            <span className="truncate">{copy.newGame}</span>
          </button>

          {(
            [
              { id: 'campaign', label: copy.campaign, icon: <IconCampaign className="w-4 h-4 shrink-0" /> },
              { id: 'multiplayer', label: copy.multiplayer, icon: <IconMultiplayer className="w-4 h-4 shrink-0" /> },
              { id: 'equipment', label: copy.equipment, icon: <IconLoadout className="w-4 h-4 shrink-0" /> },
              { id: 'profile', label: copy.profile, icon: <IconProfile className="w-4 h-4 shrink-0" /> },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(section === item.id ? 'home' : item.id)}
              className={`w-full px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-2.5 border transition-colors ${
                section === item.id
                  ? 'border-[#c89b52] bg-[#c89b52]/18 text-[#f5dda8]'
                  : 'border-white/10 bg-[#12161b]/88 hover:bg-[#192027] text-neutral-200'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-2.5 border border-white/10 bg-[#12161b]/88 hover:bg-[#192027] text-neutral-200"
          >
            <IconSettings className="w-4 h-4 shrink-0" />
            <span className="truncate">{copy.settings}</span>
          </button>
        </nav>

        {/* Right Detail Panel */}
        <section className="md:col-span-8 lg:col-span-9 min-h-0 overflow-y-auto rubezh-scroll">
          {section === 'home' && (
            <div className="max-w-xl rounded-xl border border-white/12 bg-[#11151a]/88 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono-tech uppercase tracking-[0.2em] text-[#c89b52]">
                  {tr('SECTOR PROMZONA // ACTIVE THEATER', 'СЕКТОР ПРОМЗОНА // ОПЕРАТИВНАЯ СВОДКА')}
                </span>
                <span className="text-[10px] font-mono-tech text-neutral-400">
                  {saveData.profile.callsign}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-display font-bold uppercase text-white">
                {isRu ? selectedMission.titleRu : selectedMission.titleEn}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {isRu ? selectedMission.briefingRu : selectedMission.briefingEn}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="px-2.5 py-1 rounded bg-white/5 border border-white/10 text-[11px] font-mono-tech text-neutral-300">
                  {tr('Missions Cleared', 'Миссий пройдено')}: {saveData.campaign.completedMissions.length}/{CAMPAIGN_MISSIONS.length}
                </span>
                <span className="px-2.5 py-1 rounded bg-white/5 border border-white/10 text-[11px] font-mono-tech text-neutral-300">
                  {isMapReady ? tr('Promzona Ready', 'Промзона готова') : tr('Loading Promzona...', 'Загрузка Промзоны...')}
                </span>
              </div>
            </div>
          )}

          {section === 'campaign' && (
            <div className="rounded-xl border border-white/12 bg-[#11151a]/92 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {CAMPAIGN_MISSIONS.map((m) => {
                  const unlocked = saveData.campaign.unlockedMissions.includes(m.id);
                  const done = saveData.campaign.completedMissions.includes(m.id);
                  const active = m.id === selectedMissionId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => setSelectedMissionId(m.id)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-[#c89b52] bg-[#c89b52]/18'
                          : unlocked
                          ? 'border-white/10 bg-[#171c22] hover:border-white/25'
                          : 'border-white/5 bg-black/30 opacity-45 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono-tech text-[#c89b52]">
                        <span>0{m.order}</span>
                        {done && <IconCheck className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <div className="text-sm font-display font-bold uppercase text-white mt-0.5">
                        {isRu ? m.titleRu : m.titleEn}
                      </div>
                      <div className="text-[10px] font-mono-tech text-neutral-400 mt-0.5 flex items-center gap-1">
                        <IconWeather id={m.initialWeather} className="w-3.5 h-3.5" />
                        <span>{WEATHER_PROFILES[m.initialWeather].label}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-lg bg-[#161b20] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[10px] font-mono-tech text-[#c89b52] uppercase">{selectedMission.sectorTag}</div>
                  <div className="text-sm font-semibold text-white">
                    {isRu ? selectedMission.titleRu : selectedMission.titleEn}
                  </div>
                  <p className="text-xs text-neutral-300 max-w-xl">
                    {isRu ? selectedMission.briefingRu : selectedMission.briefingEn}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!isMapReady}
                  onClick={() => onStartMission(selectedMission.id)}
                  className="shrink-0 px-5 py-2.5 rounded-lg bg-[#c89b52] hover:bg-[#d8ad66] disabled:opacity-50 text-[#0e1114] font-semibold text-xs uppercase tracking-wider"
                >
                  {copy.deploy}
                </button>
              </div>
            </div>
          )}

          {section === 'multiplayer' && (
            <div className="rounded-xl border border-white/12 bg-[#11151a]/92 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div>
                  <h3 className="text-lg font-display font-bold uppercase text-white">
                    {isRu ? SKIRMISH_MISSION.titleRu : SKIRMISH_MISSION.titleEn}
                  </h3>
                  <div className="text-[11px] font-mono-tech text-emerald-300">{copy.connectionOnline}</div>
                </div>
                <button
                  type="button"
                  disabled={!isMapReady}
                  onClick={() => onStartMission(SKIRMISH_MISSION.id, selectedWeather)}
                  className="px-4 py-2 rounded-lg bg-[#c89b52] hover:bg-[#d8ad66] disabled:opacity-50 text-[#0e1114] font-semibold text-xs uppercase tracking-wider"
                >
                  {copy.deploy}
                </button>
              </div>

              <div>
                <div className="text-[11px] font-mono-tech uppercase text-neutral-400 mb-1.5">
                  {tr('Deployment Weather Condition', 'Погодные условия операции')}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {weatherKeys.map((wId) => {
                    const wp = WEATHER_PROFILES[wId];
                    const active = selectedWeather === wId;
                    return (
                      <button
                        key={wId}
                        type="button"
                        onClick={() => onSelectWeather(wId)}
                        className={`px-2.5 py-1.5 rounded border text-left text-[11px] flex items-center gap-1.5 ${
                          active
                            ? 'border-[#c89b52] bg-[#c89b52]/20 text-[#f5dda8]'
                            : 'border-white/10 bg-[#171c22] text-neutral-300 hover:border-white/25'
                        }`}
                      >
                        <IconWeather id={wId} className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{wp.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {section === 'equipment' && (
            <div className="rounded-xl border border-white/12 bg-[#11151a]/92 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {EQUIPMENT_DEFINITIONS.map((eq) => (
                <div key={eq.id} className="p-3 rounded-lg bg-[#161b20] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#c89b52]">
                      <IconEquipmentItem id={eq.id} className="w-5 h-5" />
                      <span className="text-sm font-display font-bold uppercase text-white">{eq.name}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-neutral-300 leading-snug">{eq.description}</p>
                  <div className="flex gap-2 pt-1 text-[10px] font-mono-tech text-neutral-400">
                    {eq.canFire && <span>DMG {eq.damage}</span>}
                    {eq.magCapacity > 0 && <span>CAP {eq.magCapacity}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === 'profile' && (
            <div className="rounded-xl border border-white/12 bg-[#11151a]/92 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono-tech uppercase text-neutral-400 block">
                    {tr('Operator Callsign', 'Позывной бойца')}
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={saveData.profile.callsign}
                    onChange={(e) => onUpdateCallsign(e.target.value.toUpperCase())}
                    className="bg-[#0e1114] border border-white/15 rounded px-2.5 py-1 text-sm font-mono-tech text-white focus:outline-none focus:border-[#c89b52]"
                  />
                </div>
                <div className="flex gap-3 text-center">
                  <div className="px-3 py-1.5 rounded bg-[#161b20] border border-white/10">
                    <div className="text-[10px] font-mono-tech text-neutral-400">{tr('Missions', 'Миссии')}</div>
                    <div className="text-sm font-mono-tech text-[#c89b52]">{saveData.profile.missionsCompleted}</div>
                  </div>
                  <div className="px-3 py-1.5 rounded bg-[#161b20] border border-white/10">
                    <div className="text-[10px] font-mono-tech text-neutral-400">{tr('Objectives', 'Задачи')}</div>
                    <div className="text-sm font-mono-tech text-white">{saveData.profile.objectivesCleared}</div>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-mono-tech uppercase text-neutral-400 mb-2">
                  {tr('Select Combat Operator', 'Выбор оперативника')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {CHARACTER_ROSTER.map((c) => {
                    const active = saveData.profile.characterId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectCharacter(c.id)}
                        className={`p-2.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-[#c89b52] bg-[#c89b52]/18'
                            : 'border-white/10 bg-[#161b20] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">{c.callsign}</span>
                          <span className="text-[9px] font-mono-tech uppercase text-[#c89b52]">{c.faction}</span>
                        </div>
                        <div className="text-[11px] text-neutral-400 truncate">{c.roleTitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Compact Footer */}
      <footer className="flex items-center justify-between text-[10px] font-mono-tech text-neutral-400 pt-1">
        <span>RUBEZH // PROMZONA</span>
        <span>{WEATHER_PROFILES[selectedWeather].label}</span>
      </footer>
    </div>
  );
};
