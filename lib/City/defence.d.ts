import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge, {
  MartialLawPolicy,
} from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Unit from '@civ-clone/core-unit/Unit';
import Yield from '@civ-clone/core-yield/Yield';
export type { MartialLawPolicy } from '@civ-clone/base-strategy-ai/lib/Knowledge';
export interface MartialLawPolicyWithPerUnit extends MartialLawPolicy {
  perUnit?(dependencies: Dependencies, city: City): number;
}
export declare const martialLawUnitsWanted: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City,
  yields?: Yield[]
) => number;
export declare const defendersWanted: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City
) => number;
export declare const defendersKept: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City
) => number;
export declare const martialLawUnitsIn: (
  city: City,
  yields?: Yield[]
) => Unit[];
export declare const isShortOfDefenders: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City,
  than?: number
) => boolean;
export declare const wantsDefender: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City
) => boolean;
export declare const wantsMartialLawUnit: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City,
  yields?: Yield[]
) => boolean;
export declare const wantsUnit: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City
) => boolean;
export declare const keepsOrder: (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City,
  unit: Unit
) => boolean;
export declare const isDefender: (unit: Unit) => boolean;
export declare const isDefenderType: (
  dependencies: Dependencies,
  UnitType: object
) => boolean;
export declare const defendersIn: (
  dependencies: Dependencies,
  city: City
) => Unit[];
