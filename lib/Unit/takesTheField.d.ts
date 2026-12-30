import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
export declare const takesTheField: (
  dependencies: Dependencies,
  unit: Unit
) => boolean;
export declare const mayExplore: (
  dependencies: Dependencies,
  unit: Unit
) => boolean;
export declare const holdsAttackersBack: (
  dependencies: Dependencies,
  player: Player
) => boolean;
export default takesTheField;
