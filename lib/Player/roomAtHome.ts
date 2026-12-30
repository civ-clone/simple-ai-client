import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import { continentOf } from '../City/explorers';

/**
 * Whether `player` knows of a site for another city on a landmass it already has one on. Only the sites on the survey's
 *  board count, so not one its Settlers are already heading for.
 */
export const roomAtHome = (
  dependencies: Dependencies,
  player: Player
): boolean => {
  const sites =
    dependencies.memoryRegistry.memoryFor(player).targets.goodSitesForCities;

  if (sites.length === 0) {
    return false;
  }

  const turn = dependencies.turn.value(),
    landmasses = new Set<Set<Tile>>(
      dependencies.cityRegistry
        .getByPlayer(player)
        .map((city: City): Set<Tile> => continentOf(turn, city.tile()))
    );

  return sites.some((site: Tile): boolean =>
    [...landmasses].some((landmass: Set<Tile>): boolean => landmass.has(site))
  );
};

export default roomAtHome;
