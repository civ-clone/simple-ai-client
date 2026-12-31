import { ConquestPolicy } from '@civ-clone/base-strategy-victory/lib/Conquest/ConquestPolicy';
import { VictoryGoal } from '@civ-clone/base-strategy-victory/lib/goal';
import { ProductionPolicy } from './buildItemInCity';
export declare const CONQUEST_FROM = 0.5;
export declare const CONQUEST_AT = 0.75;
export declare const CONQUEST_WEIGHT = 2;
export declare const WALLS_DISTANCE = 8;
export declare const MUSTER_ATTACKERS = 3;
export declare const MUSTER_ADVANTAGE = 2;
export declare const MUSTER_WAIT = 10;
export declare const MARCH_TURNS = 10;
export declare const conquestProductionPolicy: ProductionPolicy;
export declare const civ1ConquestPolicy: ConquestPolicy;
export default civ1ConquestPolicy;
/**
 * `conquest`, weighing nothing while `space` weighs something where the rule set's own computer players race for space
 * (`rulesPlaySpaceRace`, Civilization II's): those build and research for their ships whatever war they're winning, each
 * city's part weighed against its other builds alone. For the strategies that do, not for the campaign itself, which
 * goes on beside them.
 */
export declare const givingWayToSpace: (
  conquest: VictoryGoal,
  space: VictoryGoal
) => VictoryGoal;
