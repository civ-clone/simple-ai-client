// Generic: a ship's way along the coast (civ-clone/web-renderer#632). A ruleset can keep a ship near the coast (Civ1's
//  Trireme, by `Knowledge#canReturnAfter`) where the path finder sends it straight across open sea: the move executor
//  refused the first step, dropped the path, and the ship never left, so an island's only ship neither explored nor
//  ferried anyone. Every step of this way ends on a water tile beside land, except a last one into a city it can enter.
import Path from '@civ-clone/core-world-path/Path';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';

const isCoastalWater = (tile: Tile): boolean =>
  tile.isWater() && tile.isCoast();

export interface CoastalPathOptions {
  // Whether the player knows a tile: the way only crosses water it knows, as a player would plan it.
  known?: (tile: Tile) => boolean;
  // Whether the ship can end its way on `to`, a land tile: a city of its player's, say. Otherwise it ends beside it.
  canEnter?: (tile: Tile) => boolean;
  // How many tiles to search at most.
  limit?: number;
}

// The shortest way from `unit`'s tile to `to` over coastal water. When `to` is land, the way ends on it if the ship
//  `canEnter` it, and beside it if not; when it's out at sea, beside it; and with no way there, at the coastal water
//  nearest it, so that a ship sent to explore open sea goes as far as it can and sees more on the way. `null` when
//  the ship is as near as it can get.
export const coastalPath = (
  unit: Unit,
  to: Tile,
  {
    known = (): boolean => true,
    canEnter = (): boolean => false,
    limit = 2000,
  }: CoastalPathOptions = {}
): Path | null => {
  const start = unit.tile(),
    reached = (tile: Tile): boolean =>
      tile === to || (!isCoastalWater(to) && tile.isNeighbourOf(to)),
    parents = new Map<Tile, Tile | null>([[start, null]]),
    queue: Tile[] = [start],
    pathTo = (end: Tile): Path => {
      const steps: Tile[] = [],
        path = new Path();

      for (let step = end; step !== start; step = parents.get(step)!) {
        steps.unshift(step);
      }

      // Into the city it's going for, from the water beside it.
      if (end !== to && to.isLand() && end.isNeighbourOf(to) && canEnter(to)) {
        steps.push(to);
      }

      steps.forEach((step: Tile): void => {
        path.push(step);
      });

      return path;
    };

  // Already beside a city it's going for: the one step in.
  if (to.isLand() && start.isNeighbourOf(to) && canEnter(to)) {
    return pathTo(start);
  }

  let nearest = start;

  for (let i = 0; i < queue.length && i < limit; i++) {
    const tile = queue[i];

    if (tile !== start && reached(tile)) {
      return pathTo(tile);
    }

    if (tile.distanceFrom(to) < nearest.distanceFrom(to)) {
      nearest = tile;
    }

    tile.getNeighbours().forEach((neighbour: Tile): void => {
      if (
        !parents.has(neighbour) &&
        isCoastalWater(neighbour) &&
        known(neighbour)
      ) {
        parents.set(neighbour, tile);
        queue.push(neighbour);
      }
    });
  }

  return nearest === start ? null : pathTo(nearest);
};

// The shortest way from `unit`'s tile over coastal water it may cross (`known`) to a tile `isTarget` picks, or `null` if
//  it reaches none: for a ship that stays near the coast, sent to explore. The nearest water to explore is mostly out at
//  sea, or by a coast across it, where such a ship can't go. It used to go as near that as it could and stay there for
//  the rest of the game, with coast of its own left to explore (civ-clone/web-renderer#2361).
export const coastalPathToAny = (
  unit: Unit,
  isTarget: (tile: Tile) => boolean,
  { known = (): boolean => true, limit = 2000 }: CoastalPathOptions = {}
): Path | null => {
  const start = unit.tile(),
    parents = new Map<Tile, Tile | null>([[start, null]]),
    queue: Tile[] = [start];

  for (let i = 0; i < queue.length && i < limit; i++) {
    const tile = queue[i];

    if (tile !== start && isTarget(tile)) {
      const steps: Tile[] = [],
        path = new Path();

      for (let step = tile; step !== start; step = parents.get(step)!) {
        steps.unshift(step);
      }

      steps.forEach((step: Tile): void => {
        path.push(step);
      });

      return path;
    }

    tile.getNeighbours().forEach((neighbour: Tile): void => {
      if (
        !parents.has(neighbour) &&
        isCoastalWater(neighbour) &&
        known(neighbour)
      ) {
        parents.set(neighbour, tile);
        queue.push(neighbour);
      }
    });
  }

  return null;
};

export default coastalPath;
