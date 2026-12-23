import React from 'react';
import type { LanguageCode } from '../../CORE/CONFIG/settingsConfig';
import { getUiCopy } from '../../CORE/CONFIG/localization';
import type { MissionRuntimeSnapshot } from '../../CORE/CAMPAIGN/missionManager';
import type { DocumentLogEntry } from '../../CORE/GAMEPLAY/gameState';
import { IconCheck, IconFullscreen, IconPlay, IconRubezhEmblem } from '../icons/GameIcons';

export const LoadingScreenOverlay: React.FC<{
  visible: boolean;
  percent: number;
  stage: string;
  missionTitle: string;
  briefing: string;
  sectorTag: string;
  language: LanguageCode;
  errorMessage: string | null;
  onRetry: () => void;
}> = ({ visible, percent, stage, missionTitle, briefing, sectorTag, language, errorMessage, onRetry }) => {
  if (!visible) return null;
  const copy = getUiCopy(language);
  const isRu = language === 'ru';

  return (
    <div className="fixed inset-0 z-50 bg-[#0c0f12] flex items-center justify-center p-4 safe-area-pad">
      <div className="w-full max-w-2xl rounded-xl border border-white/15 bg-[#12161b] p-5 sm:p-7 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5 text-[#c89b52]">
            <IconRubezhEmblem className="w-6 h-6" />
            <span className="font-mono-tech text-xs tracking-[0.2em] uppercase">{sectorTag}</span>
          </div>
          <span className="font-mono-tech text-xs text-[#e8ca94]">{Math.min(100, Math.round(percent))}%</span>
        </div>

        <div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold uppercase tracking-wider text-white">
            {missionTitle}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-neutral-300 leading-relaxed">{briefing}</p>
        </div>

        {errorMessage ? (
          <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 space-y-2">
            <div className="text-xs text-red-200">{errorMessage}</div>
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-1.5 rounded bg-[#c89b52] text-[#0e1114] text-xs font-semibold"
            >
              {isRu ? 'Повторить загрузку' : 'Retry Deployment'}
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="w-full h-2.5 rounded-full bg-black/50 overflow-hidden border border-white/10">
              <div
                className="h-full bg-[#c89b52] transition-all duration-200"
                style={{ width: `${Math.max(4, Math.min(100, percent))}%` }}
              />
            </div>
            <div className="text-[11px] font-mono-tech text-neutral-400">
              {stage || copy.loadingMap}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const PauseMenuModal: React.FC<{
  open: boolean;
  language: LanguageCode;
  hasCheckpoint: boolean;
  onResume: () => void;
  onLoadCheckpoint: () => void;
  onRestartMission: () => void;
  onOpenSettings: () => void;
  onExitToMenu: () => void;
}> = ({
  open,
  language,
  hasCheckpoint,
  onResume,
  onLoadCheckpoint,
  onRestartMission,
  onOpenSettings,
  onExitToMenu,
}) => {
  if (!open) return null;
  const copy = getUiCopy(language);
  const isRu = language === 'ru';

  return (
    <div className="fixed inset-0 z-40 bg-black/78 flex items-center justify-center p-4 safe-area-pad">
      <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#12161b] p-5 shadow-2xl space-y-2.5">
        <div className="border-b border-white/10 pb-2.5 mb-1">
          <div className="text-[10px] font-mono-tech uppercase tracking-[0.22em] text-[#c89b52]">
            {isRu ? 'ПАУЗА // RUBEZH' : 'TACTICAL PAUSE // RUBEZH'}
          </div>
          <h2 className="text-xl font-display font-bold uppercase tracking-wider text-white">
            {isRu ? 'Операция приостановлена' : 'Operation Paused'}
          </h2>
        </div>

        <button
          type="button"
          onClick={onResume}
          className="w-full py-2.5 px-4 rounded-lg bg-[#c89b52] hover:bg-[#d8ad66] text-[#0e1114] font-semibold text-sm flex items-center justify-center gap-2"
        >
          <IconPlay className="w-4 h-4" />
          <span>{copy.resume}</span>
        </button>

        {hasCheckpoint && (
          <button
            type="button"
            onClick={onLoadCheckpoint}
            className="w-full py-2 px-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-100 text-xs font-medium"
          >
            {copy.restartCheckpoint}
          </button>
        )}

        <button
          type="button"
          onClick={onRestartMission}
          className="w-full py-2 px-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-100 text-xs font-medium"
        >
          {copy.restartMission}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full py-2 px-4 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-100 text-xs font-medium"
        >
          {copy.settings}
        </button>

        <button
          type="button"
          onClick={onExitToMenu}
          className="w-full py-2 px-4 rounded-lg bg-red-950/40 hover:bg-red-900/50 border border-red-500/30 text-red-200 text-xs font-medium"
        >
          {copy.exitToMenu}
        </button>
      </div>
    </div>
  );
};

export const MissionOutcomeModal: React.FC<{
  outcome: 'completed' | 'failed' | null;
  mission: MissionRuntimeSnapshot | null;
  hasNextMission: boolean;
  hasCheckpoint: boolean;
  language: LanguageCode;
  onNextMission: () => void;
  onLoadCheckpoint: () => void;
  onRestartMission: () => void;
  onExitToMenu: () => void;
}> = ({
  outcome,
  mission,
  hasNextMission,
  hasCheckpoint,
  language,
  onNextMission,
  onLoadCheckpoint,
  onRestartMission,
  onExitToMenu,
}) => {
  if (!outcome || !mission) return null;
  const copy = getUiCopy(language);
  const isRu = language === 'ru';
  const isWin = outcome === 'completed';

  const mins = Math.floor(mission.elapsedSeconds / 60);
  const secs = String(mission.elapsedSeconds % 60).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-40 bg-black/82 flex items-center justify-center p-4 safe-area-pad">
      <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#12161b] p-5 shadow-2xl space-y-4">
        <div className="border-b border-white/10 pb-3">
          <div className={`text-[11px] font-mono-tech uppercase tracking-[0.22em] ${isWin ? 'text-emerald-400' : 'text-red-400'}`}>
            {mission.sectorTag}
          </div>
          <h2 className="text-2xl font-display font-bold uppercase tracking-wider text-white mt-0.5 flex items-center gap-2">
            {isWin && <IconCheck className="w-5 h-5 text-emerald-400" />}
            <span>{isWin ? copy.missionComplete : copy.gameOver}</span>
          </h2>
          <div className="text-xs text-neutral-400 mt-0.5">{mission.missionTitle}</div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-lg bg-[#171c22] border border-white/10">
            <div className="text-[10px] font-mono-tech text-neutral-400 uppercase">{isRu ? 'Время' : 'Time'}</div>
            <div className="text-base font-mono-tech text-white mt-0.5">{mins}:{secs}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#171c22] border border-white/10">
            <div className="text-[10px] font-mono-tech text-neutral-400 uppercase">{isRu ? 'Задачи' : 'Objectives'}</div>
            <div className="text-base font-mono-tech text-[#c89b52] mt-0.5">{mission.primaryCompleted}/{mission.primaryTotal}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#171c22] border border-white/10">
            <div className="text-[10px] font-mono-tech text-neutral-400 uppercase">{isRu ? 'Бойцы' : 'Hostiles'}</div>
            <div className="text-base font-mono-tech text-white mt-0.5">{mission.enemiesNeutralized}</div>
          </div>
        </div>

        <div className="space-y-2">
          {isWin && hasNextMission && (
            <button
              type="button"
              onClick={onNextMission}
              className="w-full py-2.5 rounded-lg bg-[#c89b52] hover:bg-[#d8ad66] text-[#0e1114] font-semibold text-sm"
            >
              {copy.nextMission}
            </button>
          )}
          {!isWin && hasCheckpoint && (
            <button
              type="button"
              onClick={onLoadCheckpoint}
              className="w-full py-2.5 rounded-lg bg-[#c89b52] hover:bg-[#d8ad66] text-[#0e1114] font-semibold text-sm"
            >
              {copy.restartCheckpoint}
            </button>
          )}
          <button
            type="button"
            onClick={onRestartMission}
            className="w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-200 text-xs font-medium"
          >
            {copy.restartMission}
          </button>
          <button
            type="button"
            onClick={onExitToMenu}
            className="w-full py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-300 text-xs font-medium"
          >
            {copy.exitToMenu}
          </button>
        </div>
      </div>
    </div>
  );
};

export const IntelDocumentModal: React.FC<{
  log: DocumentLogEntry | null;
  language: LanguageCode;
  onDismiss: () => void;
}> = ({ log, language, onDismiss }) => {
  if (!log) return null;
  const isRu = language === 'ru';
  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4 safe-area-pad">
      <div className="w-full max-w-md rounded-xl border border-[#c89b52]/40 bg-[#14181d] p-5 shadow-2xl space-y-3">
        <div className="text-[10px] font-mono-tech uppercase tracking-[0.2em] text-[#c89b52]">
          {isRu ? 'РАЗВЕДДАННЫЕ СЕКТОРА' : 'SECTOR INTEL RECORD'}
        </div>
        <h3 className="text-lg font-display font-bold uppercase text-white">{log.title}</h3>
        <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed font-mono-tech bg-black/35 p-3 rounded border border-white/10">
          {log.body}
        </p>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onDismiss}
            className="px-4 py-1.5 rounded bg-[#c89b52] text-[#0e1114] text-xs font-semibold"
          >
            {isRu ? 'Закрыть' : 'Close Log'}
          </button>
        </div>
      </div>
    </div>
  );
};

export const LandscapeAdvisoryOverlay: React.FC<{
  visible: boolean;
  language: LanguageCode;
  onRequestFullscreen: () => void;
  onDismiss: () => void;
}> = ({ visible, language, onRequestFullscreen, onDismiss }) => {
  if (!visible) return null;
  const copy = getUiCopy(language);
  const isRu = language === 'ru';

  return (
    <div className="fixed inset-0 z-[60] bg-[#0c0f12]/96 flex items-center justify-center p-6">
      <div className="max-w-sm rounded-xl border border-[#c89b52]/40 bg-[#14181e] p-5 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-xl bg-[#c89b52]/15 border border-[#c89b52]/40 flex items-center justify-center text-[#c89b52]">
          <IconFullscreen className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-lg font-display font-bold uppercase text-white">{copy.landscapeNoticeTitle}</h3>
          <p className="mt-1.5 text-xs text-neutral-300 leading-relaxed">{copy.landscapeNoticeBody}</p>
        </div>
        <div className="space-y-2">
          <button
            type="button"
            onClick={onRequestFullscreen}
            className="w-full py-2.5 rounded-lg bg-[#c89b52] text-[#0e1114] font-semibold text-xs uppercase tracking-wider"
          >
            {copy.enterFullscreen}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="w-full py-2 rounded-lg bg-white/5 text-neutral-300 text-xs"
          >
            {isRu ? 'Продолжить как есть' : 'Continue Anyway'}
          </button>
        </div>
      </div>
    </div>
  );
};
