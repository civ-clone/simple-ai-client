// Generic: the `Tile` next to another in a direction, on a world that may have edges.
import Tile, { INeighbouringTiles } from '@civ-clone/core-world/Tile';

// The `Tile` next to `tile` in `direction`, or `null` off an edge of a world that doesn't wrap there, where
//  `Tile#getNeighbour` throws. A `Tile` from a copy of core-world that predates edges has no `neighbour`, and its world
//  wraps both ways, so its `getNeighbour` always finds one.
export const neighbourOf = (
  tile: Tile,
  direction: INeighbouringTiles
): Tile | null =>
  typeof tile.neighbour === 'function'
    ? tile.neighbour(direction)
    : tile.getNeighbour(direction);

export default neighbourOf;
