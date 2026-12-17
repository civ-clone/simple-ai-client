import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
export declare const goesRound: (
  unit: Unit,
  to: Tile,
  from: Tile,
  ruleRegistry?: RuleRegistry
) => boolean;
export declare const routableTiles: (
  unit: Unit,
  ruleRegistry?: RuleRegistry
) => Set<Tile> | null;
export default goesRound;
