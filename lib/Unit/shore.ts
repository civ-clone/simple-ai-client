// Generic: the land beside a ship that its cargo is meant for, whoever holds it.
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { continentOf } from '../City/explorers';
import { originOf, overseasStateFor } from './overseas';

// The land beside `tile`, where `unit` is aboard a ship, that it's bound for: its target's landmass for a passenger, and
//  for other cargo any but the landmass it set out from, or, where that isn't known (cargo from before a load), any
//  beside which it hasn't just been (civ-clone/web-renderer#211). `lands` narrows it first.
export const shoreFor = (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit,
  tile: Tile,
  lands: (land: Tile) => boolean = (): boolean => true
): Tile[] => {
  const land = tile
      .getNeighbours()
      .filter(
        (neighbour: Tile): boolean => neighbour.isLand() && lands(neighbour)
      ),
    passenger = overseasStateFor(memory).passengers.get(unit),
    origin = originOf(memory, unit);

  if (passenger) {
    const destination = continentOf(
      dependencies.turn.value(),
      passenger.target
    );

    return land.filter((neighbour: Tile): boolean =>
      destination.has(neighbour)
    );
  }

  if (origin) {
    return land.filter((neighbour: Tile): boolean => !origin.has(neighbour));
  }

  return land.some((neighbour: Tile): boolean =>
    (memory.lastUnitMoves.get(unit) || []).includes(neighbour)
  )
    ? []
    : land;
};

export default shoreFor;
