// Generic: whether `unit`'s routes go round `to`, stepping on from `from` (core-world-path's `Impassable` rules): a tile it
//  could move onto, but that no route of its own should, such as one a treaty partner holds, where the step would break
//  the treaty. A ship isn't to make for such a tile, nor its cargo to land on one, as no computer player takes that step.
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import Impassable from '@civ-clone/core-world-path/Rules/Impassable';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { terrainFor } from '@civ-clone/base-strategy-ai/lib/Unit/reachable';

export const goesRound = (
  unit: Unit,
  to: Tile,
  from: Tile,
  ruleRegistry: RuleRegistry = ruleRegistryInstance
): boolean =>
  ruleRegistry.process(Impassable, unit, to, from).some((round) => round);

// The tiles `unit` could reach by the way its routes go (`goesRound`): as `reachableTiles`, but with nothing beyond a tile
//  they go round, such as a strait a treaty partner holds. A ship making for a tile past one finds no path to it, so
//  it would never set off. With nothing to go round, they're `reachableTiles`' own, in its order.
export const routableTiles = (
  unit: Unit,
  ruleRegistry: RuleRegistry = ruleRegistryInstance
): Set<Tile> | null => {
  const onto = terrainFor(unit);

  if (onto === null) {
    return null;
  }

  const reached = new Set<Tile>([unit.tile()]),
    queue: Tile[] = [unit.tile()];

  for (let i = 0; i < queue.length; i++) {
    queue[i].getNeighbours().forEach((tile: Tile): void => {
      if (
        !reached.has(tile) &&
        onto(tile) &&
        !goesRound(unit, tile, queue[i], ruleRegistry)
      ) {
        reached.add(tile);
        queue.push(tile);
      }
    });
  }

  return reached;
};

export default goesRound;
