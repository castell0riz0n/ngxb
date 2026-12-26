/** The day and the minute of the harbour. They stand still, so that the page is the same for all. */
export const TODAY = '2026-12-18';
export const NOW = 9 * 60 + 40;
/** Minutes after midnight, and the time from one high water to the next. */
export const HIGH_WATER = 12 * 60 + 20;
const TIDE = 745;
/** In metres. */
export const QUAY = 620;
const DEPTH = 8;
export const ENOUGH = 1;

export interface Ship {
  id: string;
  name: string;
  imo: string;
  flag: string;
  agent: string;
  /** Where its bow is, and how long and how deep it is, in metres. */
  at: number;
  length: number;
  draught: number;
  cargo: string;
  /** How much of its work is done, in percent. */
  done: number;
  leaves: string;
  cleared: boolean;
}

export const SHIPS: Ship[] = [
  {
    id: 'aurora',
    name: 'Aurora Bay',
    imo: '9074729',
    flag: 'Norway',
    agent: 'Ingrid Moe',
    at: 20,
    length: 182,
    draught: 10.4,
    cargo: 'Containers',
    done: 72,
    leaves: '12:40',
    cleared: false,
  },
  {
    id: 'heron',
    name: 'Blue Heron',
    imo: '9305635',
    flag: 'Portugal',
    agent: 'Tomas Reis',
    at: 236,
    length: 118,
    draught: 7.1,
    cargo: 'Timber',
    done: 100,
    leaves: '10:30',
    cleared: false,
  },
  {
    id: 'castor',
    name: 'Castor Trader',
    imo: '9411381',
    flag: 'Greece',
    agent: 'Eleni Vasil',
    at: 388,
    length: 205,
    draught: 9.2,
    cargo: 'Grain',
    done: 35,
    leaves: '19:15',
    cleared: false,
  },
];

export const KINDS = ['Containers', 'Timber', 'Grain', 'Machines', 'Cold goods'];
export const STATES = ['On board', 'Landed', 'Held', 'Released'] as const;
export type CargoState = (typeof STATES)[number];

export interface Cargo {
  number: string;
  ship: string;
  goods: string;
  kind: string;
  /** In tonnes. */
  weight: number;
  value: number;
  state: CargoState;
  /** The day by which it has to leave the quay. */
  due: string;
  receiver: string;
  /** What customs says about something that is held. */
  reason?: string;
}

const GOODS: [goods: string, kind: string, weight: number][] = [
  ['Bicycles', 'Containers', 11.4],
  ['Spruce boards', 'Timber', 48.2],
  ['Barley', 'Grain', 220],
  ['Wind turbine gears', 'Machines', 64.5],
  ['Frozen cod', 'Cold goods', 22.8],
  ['Ceramic tiles', 'Containers', 25.6],
  ['Harvester parts', 'Machines', 31.9],
  ['Oranges', 'Cold goods', 19.3],
  ['Oak logs', 'Timber', 73.7],
  ['Wheat', 'Grain', 310],
  ['Office chairs', 'Containers', 8.7],
];
const RECEIVERS = ['Marlow & Sons', 'Northgate Foods', 'Tern Logistics', 'Halden Works'];
const REASONS = ['The seal number differs.', 'A certificate is missing.', 'Picked for a check.'];

/** 64 consignments, the same ones each time. */
export const CARGO: Cargo[] = Array.from({ length: 64 }, (_, index) => {
  const [goods, kind, weight] = GOODS[(index * 7) % GOODS.length];
  const state = index % 9 === 4 ? 'Held' : STATES[[0, 1, 3, 1, 0][index % 5]];
  return {
    number: `KQ-${4100 + index * 3}`,
    ship: SHIPS[(index * 5) % 3].name,
    goods,
    kind,
    weight: Math.round(weight * (0.7 + ((index * 13) % 10) / 12) * 10) / 10,
    value: 1200 + ((index * 31973) % 86000),
    state,
    due: `2026-12-${19 + ((index * 5) % 12)}`,
    receiver: RECEIVERS[(index * 3) % 4],
    ...(state === 'Held' && { reason: REASONS[index % 3] }),
  };
});

/** How high the water stands over the lowest, in metres. */
export function tide(minutes: number): number {
  return 3 + 2.4 * Math.cos((2 * Math.PI * (minutes - HIGH_WATER)) / TIDE);
}

/** How much water is under the keel, in metres. */
export function underKeel(ship: Ship, minutes: number): number {
  return DEPTH + tide(minutes) - ship.draught;
}

export function clock(minutes: number): string {
  const two = (part: number) => String(part).padStart(2, '0');
  return `${two(Math.floor(minutes / 60) % 24)}:${two(minutes % 60)}`;
}

/** The last digit of an IMO number checks the other six. */
export function isImo(text: string): boolean {
  const sum = [...text.slice(0, 6)].reduce((all, digit, i) => all + Number(digit) * (7 - i), 0);
  return /^\d{7}$/.test(text) && sum % 10 === Number(text[6]);
}

/** A ship at a berth, for a time. */
export interface Call {
  id: string;
  ship: string;
  berth: string;
  start: Date;
  end: Date;
  /** The ids of the calls that have to end first. */
  after?: string[];
}

export const ANCHOR = 'At anchor';
export const BERTHS = ['North', 'Middle', 'South', ANCHOR];

/** December 2026, on the clock of whoever looks. */
const at = (day: number, hour: number) => new Date(2026, 11, day, hour);

export const CALLS: Call[] = [
  { id: 'aurora', ship: 'Aurora Bay', berth: 'North', start: at(18, 0), end: at(18, 13) },
  { id: 'heron', ship: 'Blue Heron', berth: 'Middle', start: at(18, 0), end: at(18, 12) },
  { id: 'castor', ship: 'Castor Trader', berth: 'South', start: at(18, 0), end: at(19, 20) },
  {
    id: 'marit',
    ship: 'Marit',
    berth: 'North',
    start: at(18, 18),
    end: at(20, 6),
    after: ['aurora'],
  },
  {
    id: 'osprey',
    ship: 'Osprey',
    berth: 'Middle',
    start: at(18, 18),
    end: at(19, 18),
    after: ['heron'],
  },
  { id: 'vesna', ship: 'Lady Vesna', berth: 'Middle', start: at(19, 12), end: at(20, 12) },
  {
    id: 'corvus',
    ship: 'Corvus',
    berth: 'South',
    start: at(20, 6),
    end: at(21, 18),
    after: ['castor'],
  },
];

/** The ids of calls that are at one berth at the same time. There is room for all at anchor. */
export function clashes(calls: readonly Call[]): Set<string> {
  const isClash = (a: Call, b: Call) =>
    a !== b && a.berth === b.berth && a.berth !== ANCHOR && a.start < b.end && b.start < a.end;
  return new Set(
    calls.filter((one) => calls.some((other) => isClash(one, other))).map(({ id }) => id),
  );
}
