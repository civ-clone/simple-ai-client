import Tile, { INeighbouringTiles } from '@civ-clone/core-world/Tile';
export declare const neighbourOf: (
  tile: Tile,
  direction: INeighbouringTiles
) => Tile | null;
export default neighbourOf;
