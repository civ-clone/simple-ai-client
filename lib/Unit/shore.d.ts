import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
export declare const shoreFor: (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit,
  tile: Tile,
  lands?: (land: Tile) => boolean
) => Tile[];
export default shoreFor;
