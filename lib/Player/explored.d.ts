import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
export declare const claimed: (memory: Memory) => Tile[];
export declare const explored: (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  landmass: Set<Tile>,
  heading: Tile[]
) => boolean;
export default explored;
