import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import FoundsCities from '@civ-clone/base-unit-trait-founds-cities/FoundsCities';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import {
  citySiteWorth,
  judgesCitySites,
} from '@civ-clone/base-strategy-ai/Rules/CitySite';
import { continentOf } from '../City/explorers';

// Every landmass `player` has a city on.
const homelands = (dependencies: Dependencies, player: Player): Set<Tile>[] => {
  const turn = dependencies.turn.value();

  return [
    ...new Set<Set<Tile>>(
      dependencies.cityRegistry
        .getByPlayer(player)
        .map((city: City): Set<Tile> => continentOf(turn, city.tile()))
    ),
  ];
};

/**
 * How many units that can found a city `player` has on a landmass it has a city on: not the ones at sea, or landed where
 *  it has none yet, who have a city of their own to go to.
 */
export const foundersAtHome = (
  dependencies: Dependencies,
  player: Player
): number => {
  const landmasses = homelands(dependencies, player);

  return dependencies.unitRegistry
    .getByPlayer(player)
    .filter(
      (unit: Unit): boolean =>
        unit.hasTrait(FoundsCities) &&
        landmasses.some((landmass: Set<Tile>): boolean =>
          landmass.has(unit.tile())
        )
    ).length;
};

/**
 * Whether `player` knows of a site for another city on a landmass it already has one on. Only the sites on the survey's
 *  board count, so not one its Settlers are already heading for. Where the rule set judges sites, nor does one it calls
 *  `crowded`, land it takes for full, where a city may still squeeze in, or one that a city founded since the survey has
 *  spoilt.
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

  const { ruleRegistry } = dependencies,
    landmasses = homelands(dependencies, player),
    judged = judgesCitySites(ruleRegistry),
    isRoomy = (site: Tile): boolean =>
      !judged || citySiteWorth(ruleRegistry, player, site)?.crowded === false;

  return sites.some(
    (site: Tile): boolean =>
      landmasses.some((landmass: Set<Tile>): boolean => landmass.has(site)) &&
      isRoomy(site)
  );
};

export default roomAtHome;
