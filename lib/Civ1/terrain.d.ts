import { TerrainPolicy } from '@civ-clone/base-strategy-terrain-work/lib/Unit/terrainWork';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
export declare const isACityTile: (
  dependencies: Dependencies,
  player: Player,
  tile: Tile
) => boolean;
export declare const surroundingArea: (tile: Tile, radius: number) => Tile[];
export declare const citySiteThreshold: (tile: Tile) => number;
export declare const CITY_SPACING = 4;
export declare const isCitySiteTerrain: (
  terrainFeatureRegistry: Dependencies['terrainFeatureRegistry'],
  tile: Tile
) => boolean;
export declare const siteScore: (tile: Tile, player: Player) => number;
export declare const bareSiteScore: (
  tile: Tile,
  player: Player,
  ruleRegistry: Dependencies['ruleRegistry']
) => number;
export declare const shouldBuildCity: (
  dependencies: Dependencies,
  player: Player,
  tile: Tile
) => boolean;
export declare const shouldIrrigate: (
  dependencies: Dependencies,
  player: Player,
  tile: Tile
) => boolean;
export declare const shouldMine: (
  dependencies: Dependencies,
  player: Player,
  tile: Tile
) => boolean;
export declare const shouldRoad: (
  dependencies: Dependencies,
  player: Player,
  tile: Tile
) => boolean;
export declare const FOUNDERS_KEPT = 2;
export declare const civ1TerrainPolicy: TerrainPolicy;
export declare function settlingKeenness(
  dependencies: Dependencies,
  player: Player
): number;
