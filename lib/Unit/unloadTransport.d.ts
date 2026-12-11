import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import { Unload } from '@civ-clone/library-unit/Actions';
import Unit from '@civ-clone/core-unit/Unit';
export declare const freeLanding: (
  dependencies: Dependencies,
  player: Player,
  tile: Tile
) => boolean;
export declare const landsOn: (
  dependencies: Dependencies,
  unit: Unit,
  land: Tile,
  from: Tile
) => boolean;
export declare const landingsFor: (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit,
  tile: Tile
) => Tile[];
export declare const landingsAfterUnload: (
  dependencies: Dependencies,
  unit: Unit
) => Tile[] | null;
export declare const unloadTransport: (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit,
  tile: Tile,
  unload: Unload | undefined
) => boolean;
export default unloadTransport;
