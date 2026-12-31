import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
export type Role =
  | 'explorer'
  | 'founder'
  | 'escort'
  | 'garrison'
  | 'invader'
  | 'trader';
export interface Passenger {
  target: Tile;
  role: Role;
  port: City;
  since: number | null;
}
interface OverseasState {
  passengers: Map<Unit, Passenger>;
  origins: Map<Unit, Set<Tile>>;
  ferried: Map<Unit, number>;
  heading: Map<Unit, City>;
}
export declare const overseasStateFor: (memory: Memory) => OverseasState;
export declare const ESCORT_WAIT = 3;
export declare const INVADERS = 8;
export declare const MUSTER = 2;
export declare const MUSTER_WAIT = 15;
export declare const canFerryFrom: (
  dependencies: Dependencies,
  player: Player,
  port: City
) => boolean;
export declare const planPassenger: (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  unit: Unit,
  role: Role,
  candidates: Tile[],
  isWorthIt?: (target: Tile) => boolean
) => Passenger | null;
export declare const dropPassenger: (memory: Memory, unit: Unit) => void;
export declare const travel: (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  unit: Unit,
  passenger: Passenger
) => boolean;
export declare const invadersFor: (
  memory: Memory,
  target: Tile
) => [Unit, Passenger][];
export declare const musterWaited: (
  dependencies: Dependencies,
  memory: Memory,
  target: Tile
) => number;
export declare const mustered: (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  passenger: Passenger
) => boolean;
export declare const SCARCE_SITES = 6;
export declare const SEAFARING_CITIES = 3;
export declare const settlesOverseas: (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  unit: Unit
) => boolean;
export declare const shareOfTile: (x: number, y: number) => number;
export declare const RELUCTANT_CITIES = 3;
export declare const reachesOverseas: (
  dependencies: Dependencies,
  player: Player,
  city: City | null
) => boolean;
export declare const waitingAt: (
  memory: Memory,
  port: City
) => [Unit, Passenger][];
export declare const isFounder: (unit: Unit) => boolean;
export declare const isPassenger: (memory: Memory, unit: Unit) => boolean;
export declare const originOf: (memory: Memory, unit: Unit) => Set<Tile> | null;
export declare const citiesShortOfDefenders: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  player: Player,
  isCandidate?: (tile: Tile) => boolean
) => Tile[];
export declare const candidatesFor: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  player: Player,
  memory: Memory,
  unit: Unit,
  role: Role
) => Tile[];
export declare const planGarrison: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  player: Player,
  memory: Memory,
  unit: Unit
) => Passenger | null;
export declare const invasionTargets: (
  dependencies: Dependencies,
  player: Player,
  unit: Unit
) => Tile[];
export declare const planInvasion: (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  unit: Unit
) => Passenger | null;
export declare const canBerthAt: (ship: Unit, port: City) => boolean;
export declare const isFerrying: (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit
) => boolean;
export declare const planEscort: (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit
) => Passenger | null;
export declare const canFerryFromLandmassOf: (
  dependencies: Dependencies,
  player: Player,
  tile: Tile
) => boolean;
export {};
