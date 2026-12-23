import type { LanguageCode } from './settingsConfig';

export interface UiCopy {
  subtitle: string;
  continueGame: string;
  newGame: string;
  campaign: string;
  multiplayer: string;
  equipment: string;
  profile: string;
  settings: string;
  resume: string;
  restartCheckpoint: string;
  restartMission: string;
  exitToMenu: string;
  missionComplete: string;
  gameOver: string;
  nextMission: string;
  deploy: string;
  landscapeNoticeTitle: string;
  landscapeNoticeBody: string;
  enterFullscreen: string;
  objectives: string;
  loadingMap: string;
  connectionOnline: string;
}

const EN: UiCopy = {
  subtitle: 'Promzona Quarantine Sector · Alternate History Tactical FPS',
  continueGame: 'Continue Operation',
  newGame: 'New Campaign',
  campaign: 'Campaign Missions',
  multiplayer: 'Multiplayer Skirmish',
  equipment: 'Equipment Loadout',
  profile: 'Operator Profile',
  settings: 'Settings',
  resume: 'Resume Game',
  restartCheckpoint: 'Load Last Checkpoint',
  restartMission: 'Restart Mission',
  exitToMenu: 'Return to Main Menu',
  missionComplete: 'Mission Accomplished',
  gameOver: 'Operator Incapacitated',
  nextMission: 'Proceed to Next Mission',
  deploy: 'Deploy to Sector',
  landscapeNoticeTitle: 'Landscape Orientation Recommended',
  landscapeNoticeBody: 'RUBEZH is designed for widescreen tactical combat. Rotate your device or tap below to enter landscape fullscreen.',
  enterFullscreen: 'Enter Landscape Fullscreen',
  objectives: 'Objectives',
  loadingMap: 'Deploying to Promzona Sector...',
  connectionOnline: 'Relay Node Ready · Local Tactical Build',
};

const RU: UiCopy = {
  subtitle: 'Карантинный сектор Промзона · Тактический шутер',
  continueGame: 'Продолжить операцию',
  newGame: 'Новая кампания',
  campaign: 'Миссии кампании',
  multiplayer: 'Сетевая игра',
  equipment: 'Снаряжение',
  profile: 'Профиль бойца',
  settings: 'Настройки',
  resume: 'Продолжить',
  restartCheckpoint: 'Загрузить чекпоинт',
  restartMission: 'Перезапустить миссию',
  exitToMenu: 'В главное меню',
  missionComplete: 'Миссия выполнена',
  gameOver: 'Боец выведен из строя',
  nextMission: 'Следующая миссия',
  deploy: 'Начать операцию',
  landscapeNoticeTitle: 'Рекомендуется альбомный режим',
  landscapeNoticeBody: 'RUBEZH создан для широкого экрана. Поверните устройство или нажмите кнопку ниже для полноэкранного режима.',
  enterFullscreen: 'Полноэкранный режим',
  objectives: 'Задачи',
  loadingMap: 'Развертывание в секторе Промзона...',
  connectionOnline: 'Узел связи готов · Локальная сборка',
};

export function getUiCopy(lang: LanguageCode): UiCopy {
  return lang === 'ru' ? RU : EN;
}
