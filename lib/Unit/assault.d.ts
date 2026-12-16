import Action from '@civ-clone/core-unit/Action';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
export declare const hasAssaulted: (
  dependencies: Dependencies,
  unit: Unit
) => boolean;
export declare const isHeld: (
  dependencies: Dependencies,
  unit: Unit,
  to: Tile
) => boolean;
export declare const wouldAssault: (
  dependencies: Dependencies,
  unit: Unit,
  to: Tile,
  from: Tile
) => boolean;
export declare const assaultFor: (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit
) => Action | null;
export declare const assault: (
  dependencies: Dependencies,
  unit: Unit,
  action: Action
) => void;
export default assaultFor;
