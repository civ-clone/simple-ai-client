import { TerrainPolicy } from '@civ-clone/base-strategy-terrain-work/lib/Unit/terrainWork';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
export interface Site {
  tile: Tile;
  worth: number;
  crowded: boolean;
}
export declare const siteAt: (
  { ruleRegistry }: Dependencies,
  player: Player,
  tile: Tile
) => Site | null;
export declare const withCitySites: (
  knowledge: Knowledge,
  crowded?: (dependencies: Dependencies, player: Player, tile: Tile) => boolean
) => Knowledge;
export declare const enoughWorkersWithout: (
  policy: TerrainPolicy
) => (dependencies: Dependencies, player: Player, tile: Tile) => boolean;
export default withCitySites;
