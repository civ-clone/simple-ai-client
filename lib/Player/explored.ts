// Generic: whether a player has explored a landmass, and where its units are going, which the survey's board leaves out.
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { overseasStateFor } from '../Unit/overseas';

// Where the player's units are going: each one's target and the end of its path, and each passenger's target. The
//  survey leaves these off its board while they're claimed, so a site its Settlers are walking to, or the last land
//  its explorer is heading for, would otherwise look gone.
export const claimed = (memory: Memory): Tile[] => [
  ...memory.unitTargetData.values(),
  ...[...memory.unitPathData.values()]
    .map((path): Tile | undefined => path.end())
    .filter((tile): tile is Tile => tile !== undefined),
  ...[...overseasStateFor(memory).passengers.entries()]
    .filter(([unit]: [Unit, unknown]): boolean => !unit.destroyed())
    .map(([, passenger]): Tile => passenger.target),
];

// Whether `tile`, a land tile the player knows, has a neighbour it doesn't: land still to explore.
const unexplored = (
  dependencies: Dependencies,
  player: Player,
  tile: Tile
): boolean => {
  const playerWorld = dependencies.playerWorldRegistry.getByPlayer(player);

  return tile
    .getNeighbours()
    .some((neighbour: Tile): boolean => !playerWorld.includes(neighbour));
};

// Whether the player has explored `landmass`: it knows every tile of it, or there's no land tile left to explore on it,
//  on the survey's board or claimed by one of its units. The survey counts a coastal tile beside unseen sea as land to
//  explore, so a small island the player has seen all of would never be explored by that alone.
export const explored = (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  landmass: Set<Tile>,
  heading: Tile[]
): boolean => {
  const playerWorld = dependencies.playerWorldRegistry.getByPlayer(player);

  if (
    [...landmass].every((tile: Tile): boolean => playerWorld.includes(tile))
  ) {
    return true;
  }

  return (
    !memory.targets.landTilesToExplore.some((tile: Tile): boolean =>
      landmass.has(tile)
    ) &&
    !heading.some(
      (tile: Tile): boolean =>
        landmass.has(tile) && unexplored(dependencies, player, tile)
    )
  );
};

export default explored;
