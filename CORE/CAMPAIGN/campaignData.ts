import type { WeatherProfileId } from '../WEATHER/weatherSystem';
import type { EnemySpawnConfig } from '../AI/enemyController';

export interface MissionObjectiveDef {
  id: string;
  kind: 'interact' | 'reach_zone' | 'eliminate_all' | 'eliminate_priority';
  targetId?: string;
  zoneCenter?: [number, number, number];
  zoneRadius?: number;
  optional?: boolean;
  titleEn: string;
  titleRu: string;
  detailEn: string;
  detailRu: string;
  checkpointId?: string;
  weatherTransitionOnComplete?: WeatherProfileId;
}

export interface MissionDefinition {
  id: string;
  order: number;
  sectorTag: string;
  titleEn: string;
  titleRu: string;
  briefingEn: string;
  briefingRu: string;
  initialWeather: WeatherProfileId;
  spawnPosition: [number, number, number];
  spawnYaw: number;
  objectives: MissionObjectiveDef[];
  enemies: EnemySpawnConfig[];
}

export const CAMPAIGN_MISSIONS: MissionDefinition[] = [
  {
    id: 'mission_01_breach',
    order: 1,
    sectorTag: 'SECTOR KPP // CENTRAL PLAZA',
    titleEn: 'First Perimeter Breach',
    titleRu: 'Прорыв периметра',
    briefingEn:
      'Infiltrate the sealed Sever Quarantine Gatehouse, recover the freight manifest, clear patrol units from the Central Plaza, and secure Warehouse B-2.',
    briefingRu:
      'Проникните через КПП комплекса «Север», заберите транспортную ведомость, зачистите центральную площадь от патрулей и возьмите под контроль Склад Б-2.',
    initialWeather: 'clear_daylight',
    spawnPosition: [0.4, 0, 128.5],
    spawnYaw: 0.08,
    objectives: [
      {
        id: 'm1_manifest',
        kind: 'interact',
        targetId: 'doc_quarantine_manifest',
        titleEn: 'Recover Freight Manifest at KPP Gatehouse',
        titleRu: 'Забрать транспортную ведомость на КПП',
        detailEn: 'Locate the quarantine clipboard inside the South Gatehouse.',
        detailRu: 'Найдите планшет с ведомостью на столе у южного КПП.',
        checkpointId: 'cp_m1_gate',
      },
      {
        id: 'm1_plaza_clear',
        kind: 'eliminate_priority',
        titleEn: 'Neutralize Central Plaza Patrol',
        titleRu: 'Устранить патруль центральной площади',
        detailEn: 'Eliminate armed perimeter troopers blocking the avenue.',
        detailRu: 'Нейтрализуйте вооружённый патруль на подходе к площади.',
        checkpointId: 'cp_m1_plaza',
        weatherTransitionOnComplete: 'morning_mist',
      },
      {
        id: 'm1_depot_armory',
        kind: 'interact',
        targetId: 'pickup_trainer_carbine',
        titleEn: 'Secure Warehouse B-2 Armory Rack',
        titleRu: 'Захватить оружейную стойку Склада Б-2',
        detailEn: 'Enter Warehouse B-2 and inspect the main armory station.',
        detailRu: 'Зайдите в Склад Б-2 и осмотрите оружейную стойку.',
        checkpointId: 'cp_m1_depot',
      },
      {
        id: 'm1_opt_radio',
        kind: 'interact',
        targetId: 'pickup_radio_gate',
        optional: true,
        titleEn: 'Optional: Collect R-168 Field Radio',
        titleRu: 'Дополнительно: забрать рацию Р-168',
        detailEn: 'Pick up the encrypted gatehouse transceiver.',
        detailRu: 'Заберите шифрованную рацию со стола КПП.',
      },
    ],
    enemies: [
      {
        id: 'm1_guard_kpp_1',
        archetypeId: 'field_scout',
        position: [-9.5, 0.1, 108],
        yaw: 0.9,
        isPriorityTarget: false,
        patrolPoints: [[-9.5, 0.1, 108], [-9.5, 0.1, 98]],
      },
      {
        id: 'm1_guard_ave_1',
        archetypeId: 'patrol_rifleman',
        position: [-4.5, 0, 86],
        yaw: 0.2,
        isPriorityTarget: true,
        patrolPoints: [[-4.5, 0, 86], [8.0, 0, 74]],
      },
      {
        id: 'm1_guard_ave_2',
        archetypeId: 'field_scout',
        position: [12.5, 0, 62],
        yaw: -0.3,
        isPriorityTarget: false,
        patrolPoints: [[12.5, 0, 62], [4.0, 0, 50]],
      },
      {
        id: 'm1_guard_plaza_1',
        archetypeId: 'field_scout',
        position: [12.0, 0, 32],
        yaw: 0.4,
        isPriorityTarget: true,
        patrolPoints: [[12.0, 0, 32], [-6.0, 0, 30]],
      },
      {
        id: 'm1_guard_plaza_2',
        archetypeId: 'patrol_rifleman',
        position: [8.0, 0, 12],
        yaw: 0.1,
        isPriorityTarget: true,
      },
      {
        id: 'm1_guard_plaza_3',
        archetypeId: 'tech_sentry',
        position: [-14.0, 0, 18],
        yaw: 1.0,
        isPriorityTarget: true,
        patrolPoints: [[-14.0, 0, 18], [-12.0, 0, 4]],
      },
      // Warehouse B-2 indoor CQB room-clearing squad!
      {
        id: 'm1_depot_1',
        archetypeId: 'heavy_guard',
        position: [21.5, 0.12, -2.5],
        yaw: -0.6,
        isPriorityTarget: false,
      },
      {
        id: 'm1_depot_2',
        archetypeId: 'patrol_rifleman',
        position: [28.0, 0.12, -10.5],
        yaw: -1.4,
        isPriorityTarget: false,
        patrolPoints: [[28.0, 0.12, -10.5], [20.5, 0.12, -14.5]],
      },
      {
        id: 'm1_depot_3',
        archetypeId: 'squad_officer',
        position: [26.0, 0.12, -19.0],
        yaw: 0.2,
        isPriorityTarget: false,
      },
      {
        id: 'm1_yard_flank',
        archetypeId: 'containment_trooper',
        position: [-2.0, 0, -24],
        yaw: 0.0,
        isPriorityTarget: false,
      },
    ],
  },
  {
    id: 'mission_02_cold_bus',
    order: 2,
    sectorTag: 'WAREHOUSE B-2 // WEST TURBINE',
    titleEn: 'Cold Bus Protocol',
    titleRu: 'Протокол холодной шины',
    briefingEn:
      'Power down the sector interlocks: cycle the Depot B-2 emergency breaker, pull telemetry from the Dispatcher terminal, eliminate Heavy Enforcers, and reach the West Turbine sub-relay.',
    briefingRu:
      'Восстановите питание узла: включите аварийный рубильник Склада Б-2, снимите логи с терминала диспетчера, подавите тяжёлую охрану и выйдите к реле Турбинного зала.',
    initialWeather: 'cold_overcast',
    spawnPosition: [4.0, 0, 24.0],
    spawnYaw: 1.1,
    objectives: [
      {
        id: 'm2_breaker',
        kind: 'interact',
        targetId: 'switch_depot_breakers',
        titleEn: 'Engage Depot B-2 Emergency Breaker',
        titleRu: 'Включить аварийный рубильник Б-2',
        detailEn: 'Restore 36V auxiliary bus power inside Warehouse B-2.',
        detailRu: 'Включите резервную шину 36В внутри Склада Б-2.',
        checkpointId: 'cp_m2_breaker',
      },
      {
        id: 'm2_terminal',
        kind: 'interact',
        targetId: 'term_dispatcher_console',
        titleEn: 'Extract Sever Telemetry Log',
        titleRu: 'Снять телеметрию с терминала диспетчера',
        detailEn: 'Access the Dispatcher Console in the B-2 ceramic annex.',
        detailRu: 'Проверьте консоль диспетчера в офисном блоке Б-2.',
        checkpointId: 'cp_m2_terminal',
        weatherTransitionOnComplete: 'golden_sunset',
      },
      {
        id: 'm2_turb_clear',
        kind: 'eliminate_priority',
        titleEn: 'Eliminate West Corridor Enforcers',
        titleRu: 'Ликвидировать охрану западного коридора',
        detailEn: 'Clear hostile enforcers guarding the Turbine approach.',
        detailRu: 'Зачистите тяжёлых бойцов на подступах к Турбинному залу.',
      },
      {
        id: 'm2_turbine_relay',
        kind: 'interact',
        targetId: 'switch_turbine_relay',
        titleEn: 'Activate West Turbine Sub-Relay',
        titleRu: 'Активировать реле Турбинного зала',
        detailEn: 'Cycle the West Sector Grid Switch inside the Turbine Hall.',
        detailRu: 'Переключите сетевое реле в западном Турбинном зале.',
        checkpointId: 'cp_m2_relay',
      },
      {
        id: 'm2_opt_crate',
        kind: 'interact',
        targetId: 'crate_depot_crates',
        optional: true,
        titleEn: 'Optional: Open Sever Logistics Crate',
        titleRu: 'Дополнительно: открыть ящик снабжения',
        detailEn: 'Inspect supply crate in B-2 storage bay.',
        detailRu: 'Осмотрите логистический контейнер на складе Б-2.',
      },
    ],
    enemies: [
      // Warehouse B-2 indoor CQB defenders
      {
        id: 'm2_depot_sentry',
        archetypeId: 'tech_sentry',
        position: [19.0, 0.12, -10.5],
        yaw: -0.9,
        isPriorityTarget: false,
      },
      {
        id: 'm2_depot_rifle_1',
        archetypeId: 'patrol_rifleman',
        position: [27.5, 0.12, -5.0],
        yaw: -1.5,
        isPriorityTarget: false,
      },
      {
        id: 'm2_depot_officer',
        archetypeId: 'squad_officer',
        position: [26.0, 0.12, -18.5],
        yaw: -0.3,
        isPriorityTarget: false,
      },
      // West Corridor & Yard flankers
      {
        id: 'm2_heavy_yard',
        archetypeId: 'heavy_guard',
        position: [-26.0, 0, -4.0],
        yaw: 1.5,
        isPriorityTarget: true,
        patrolPoints: [[-26.0, 0, -4.0], [-44.0, 0, -8.0]],
      },
      {
        id: 'm2_scout_yard_1',
        archetypeId: 'field_scout',
        position: [-16.0, 0, 12.0],
        yaw: 1.2,
        isPriorityTarget: false,
        patrolPoints: [[-16.0, 0, 12.0], [-30.0, 0, 10.0]],
      },
      {
        id: 'm2_rifle_corridor',
        archetypeId: 'patrol_rifleman',
        position: [-46.0, 0, 2.5],
        yaw: 1.4,
        isPriorityTarget: true,
      },
      // Turbine Hall defenders + Boss Gromov
      {
        id: 'm2_containment_1',
        archetypeId: 'containment_trooper',
        position: [-64.0, 0, -10.0],
        yaw: 1.4,
        isPriorityTarget: true,
      },
      {
        id: 'm2_turb_inside_1',
        archetypeId: 'tech_sentry',
        position: [-73.0, 0.14, -2.5],
        yaw: 1.5,
        isPriorityTarget: true,
      },
      {
        id: 'm2_turb_inside_2',
        archetypeId: 'heavy_guard',
        position: [-75.5, 0.14, -14.0],
        yaw: 1.3,
        isPriorityTarget: true,
      },
      {
        id: 'm2_boss_gromov',
        archetypeId: 'boss_gromov_warden',
        position: [-81.0, 0.14, -7.5],
        yaw: 1.55,
        isPriorityTarget: true,
      },
    ],
  },
  {
    id: 'mission_03_dead_siding',
    order: 3,
    sectorTag: 'DEAD STATION // NORTH RAIL',
    titleEn: 'Dead Station Siding',
    titleRu: 'Мёртвая станция',
    briefingEn:
      'Infiltrate the stalled freight sidings under dusk cover, seize the Station Master timetable, dismantle the containment command squad, and signal extraction at Central Plaza.',
    briefingRu:
      'Проникните к заброшенному грузовому депо, добудьте график диспетчера станции, разгромите командный отряд и выйдите к точке эвакуации на площади.',
    initialWeather: 'cloudy_evening',
    spawnPosition: [-36, 0, -68],
    spawnYaw: -0.2,
    objectives: [
      {
        id: 'm3_timetable',
        kind: 'interact',
        targetId: 'doc_rail_dispatch',
        titleEn: 'Seize Station Master Timetable',
        titleRu: 'Захватить расписание на платформе станции',
        detailEn: 'Retrieve dispatch logs from Dead Station Platform.',
        detailRu: 'Возьмите журнал отправок на платформе мёртвой станции.',
        checkpointId: 'cp_m3_station',
        weatherTransitionOnComplete: 'cold_moonlit_night',
      },
      {
        id: 'm3_clear_squad',
        kind: 'eliminate_all',
        titleEn: 'Eliminate Containment Command Squad',
        titleRu: 'Уничтожить командный отряд сдерживания',
        detailEn: 'Neutralize all hostile forces operating around the freight tracks.',
        detailRu: 'Подавите все вражеские отряды в районе железнодорожных путей.',
        checkpointId: 'cp_m3_cleared',
      },
      {
        id: 'm3_extract',
        kind: 'reach_zone',
        zoneCenter: [4.0, 0, 24.0],
        zoneRadius: 9.0,
        titleEn: 'Reach Extraction Rendezvous (Central Plaza)',
        titleRu: 'Добраться до точки эвакуации (Площадь)',
        detailEn: 'Move south from the rail siding to the Central Plaza rally point.',
        detailRu: 'Выйдите на юг от путей к центральной площади.',
        checkpointId: 'cp_m3_extract',
      },
      {
        id: 'm3_opt_scanner',
        kind: 'interact',
        targetId: 'pickup_scanner_depot',
        optional: true,
        titleEn: 'Optional: Recover DP-7 Env Scanner',
        titleRu: 'Дополнительно: подобрать сканер ДП-7',
        detailEn: 'Collect the diagnostic dosimeter inside Warehouse B-2.',
        detailRu: 'Заберите диагностический сканер со стола в Б-2.',
      },
    ],
    enemies: [
      {
        id: 'm3_scout_1',
        archetypeId: 'field_scout',
        position: [-22, 0, -90],
        yaw: -0.5,
        isPriorityTarget: true,
        patrolPoints: [[-22, 0, -90], [-6, 0, -88]],
      },
      {
        id: 'm3_scout_2',
        archetypeId: 'field_scout',
        position: [-46, 0, -96],
        yaw: -0.8,
        isPriorityTarget: true,
        patrolPoints: [[-46, 0, -96], [-28, 0, -104]],
      },
      {
        id: 'm3_contain_1',
        archetypeId: 'containment_trooper',
        position: [12, 0, -95],
        yaw: -1.4,
        isPriorityTarget: true,
      },
      {
        id: 'm3_contain_2',
        archetypeId: 'containment_trooper',
        position: [-14, 0, -112],
        yaw: 0.4,
        isPriorityTarget: true,
      },
      {
        id: 'm3_tech_platform',
        archetypeId: 'tech_sentry',
        position: [4, 0, -84],
        yaw: 0.0,
        isPriorityTarget: true,
      },
      {
        id: 'm3_boss_orlov',
        archetypeId: 'boss_orlov_commander',
        position: [-4, 0, -104],
        yaw: 0.2,
        isPriorityTarget: true,
      },
      {
        id: 'm3_heavy_1',
        archetypeId: 'heavy_guard',
        position: [20, 0, -70],
        yaw: -0.4,
        isPriorityTarget: true,
        patrolPoints: [[20, 0, -70], [8, 0, -45]],
      },
      {
        id: 'm3_rifle_1',
        archetypeId: 'patrol_rifleman',
        position: [2, 0, -24],
        yaw: 0.0,
        isPriorityTarget: true,
      },
      {
        id: 'm3_depot_1',
        archetypeId: 'heavy_guard',
        position: [22, 0.12, -8],
        yaw: -1.2,
        isPriorityTarget: true,
      },
      {
        id: 'm3_depot_2',
        archetypeId: 'squad_officer',
        position: [27, 0.12, -16],
        yaw: -0.8,
        isPriorityTarget: true,
      },
      {
        id: 'm3_plaza_rear',
        archetypeId: 'patrol_rifleman',
        position: [-8, 0, 8],
        yaw: 0.0,
        isPriorityTarget: true,
      },
    ],
  },
];

export const SKIRMISH_MISSION: MissionDefinition = {
  id: 'skirmish_promzona',
  order: 99,
  sectorTag: 'PROMZONA // SKIRMISH ARENA',
  titleEn: 'Sector Sweep Skirmish',
  titleRu: 'Боевое столкновение: Промзона',
  briefingEn: 'Open combat deployment across the Central Plaza, Warehouse B-2, and Dead Station sidings.',
  briefingRu: 'Открытый тактический рейд по всей территории Промзоны.',
  initialWeather: 'morning_mist',
  spawnPosition: [4.0, 0, 24.0],
  spawnYaw: 0.72,
  objectives: [
    {
      id: 'sk_eliminate',
      kind: 'eliminate_all',
      titleEn: 'Neutralize All Hostile Squads in Promzona',
      titleRu: 'Ликвидировать все вражеские отряды в Промзоне',
      detailEn: 'Locate and eliminate every opposing unit across the district.',
      detailRu: 'Найдите и устраните все силы противника в секторе.',
    },
  ],
  enemies: [
    {
      id: 'sk_1',
      archetypeId: 'patrol_rifleman',
      position: [-14, 0, 18],
      yaw: 1.2,
      isPriorityTarget: true,
      patrolPoints: [[-14, 0, 18], [-28, 0, 8]],
    },
    {
      id: 'sk_2',
      archetypeId: 'heavy_guard',
      position: [24, 0.12, -8],
      yaw: -1.1,
      isPriorityTarget: true,
    },
    {
      id: 'sk_3',
      archetypeId: 'squad_officer',
      position: [-40, 0, -14],
      yaw: 1.4,
      isPriorityTarget: true,
    },
    {
      id: 'sk_4',
      archetypeId: 'field_scout',
      position: [-12, 0, -82],
      yaw: 0.1,
      isPriorityTarget: true,
    },
    {
      id: 'sk_5',
      archetypeId: 'containment_trooper',
      position: [4, 0, 68],
      yaw: 0.0,
      isPriorityTarget: true,
    },
    {
      id: 'sk_6',
      archetypeId: 'tech_sentry',
      position: [27, 0.12, -16],
      yaw: -1.4,
      isPriorityTarget: true,
    },
    {
      id: 'sk_7',
      archetypeId: 'patrol_rifleman',
      position: [20, 0.12, -3],
      yaw: -0.9,
      isPriorityTarget: true,
    },
    {
      id: 'sk_8',
      archetypeId: 'heavy_guard',
      position: [-68, 0.14, -8],
      yaw: 1.5,
      isPriorityTarget: true,
    },
    {
      id: 'sk_9',
      archetypeId: 'field_scout',
      position: [12, 0, -34],
      yaw: -0.4,
      isPriorityTarget: true,
      patrolPoints: [[12, 0, -34], [-4, 0, -40]],
    },
    {
      id: 'sk_10',
      archetypeId: 'boss_gromov_warden',
      position: [-80, 0.14, -7.5],
      yaw: 1.55,
      isPriorityTarget: true,
    },
  ],
};

export function getMissionById(id: string): MissionDefinition {
  if (id === SKIRMISH_MISSION.id) return SKIRMISH_MISSION;
  return CAMPAIGN_MISSIONS.find((m) => m.id === id) ?? CAMPAIGN_MISSIONS[0];
}
