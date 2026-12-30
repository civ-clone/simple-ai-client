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
export declare const INVADERS_OUT = 3;
export declare const invades: (
  dependencies: Dependencies,
  player: Player
) => boolean;
export declare const mayInvade: (
  dependencies: Dependencies,
  unit: Unit
) => boolean;
export declare const holdsBack: (
  dependencies: Dependencies,
  player: Player,
  perCity: number
) => boolean;
export default takesTheField;
