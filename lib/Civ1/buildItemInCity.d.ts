import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import BuildItem from '@civ-clone/core-city-build/BuildItem';
import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Player from '@civ-clone/core-player/Player';
import { TargetBoard } from '@civ-clone/base-strategy-ai/lib/Memory';
import Unit from '@civ-clone/core-unit/Unit';
import Yield from '@civ-clone/core-yield/Yield';
import { RankedBuildItem } from '@civ-clone/core-city-build/lib/rankBuildItems';
export interface ProductionPolicy {
  attackersPerCity: number;
  explorers: number;
  explorersPerCity: number;
  maxExplorers: number;
  settlers: number;
  settlersPerCity: number;
  buildTurns: {
    improvement: number;
    unit: number;
    wonder: number;
  };
  wonderShields: number;
  needs: {
    army: number;
    attacker: number;
    explorer: number;
    fortification: number;
    reinforcement: number;
    settlers: number;
    wonder: number;
    worker: number;
    trader: number;
    agent: number;
  };
}
export declare const defaultProductionPolicy: ProductionPolicy;
export declare const isAttacker: (
  unit: Unit,
  ruleRegistry: RuleRegistry
) => boolean;
export declare const isFoundingSettlers: (
  dependencies: Dependencies,
  player: Player,
  unit: Unit
) => boolean;
export declare const foundersWanted: (
  dependencies: Dependencies,
  player: Player
) => number;
export declare const chooseUnit: (
  dependencies: Dependencies,
  city: City,
  buildItems: BuildItem[],
  YieldType: typeof Yield,
  policy?: ProductionPolicy,
  orSoonest?: boolean,
  turnsToBuild?: (buildItem: BuildItem) => number
) => typeof Unit | undefined;
export declare const leaderWeight: (
  dependencies: Dependencies,
  player: Player
) => (buildItem: BuildItem) => number;
export declare const rankScored: (
  dependencies: Dependencies,
  player: Player,
  city: City,
  buildItems: BuildItem[],
  yields?: Yield[]
) => RankedBuildItem[];
export declare const rankImprovements: (
  dependencies: Dependencies,
  player: Player,
  city: City,
  buildItems: BuildItem[],
  yields?: Yield[]
) => BuildItem[];
export declare const rankWithUnits: (
  ranked: RankedBuildItem[]
) => RankedBuildItem[];
export declare const buildItemInCity: (
  dependencies: Dependencies,
  player: Player,
  targets: TargetBoard,
  city: City,
  policy?: ProductionPolicy,
  knowledge?: Knowledge
) => void;
export default buildItemInCity;
