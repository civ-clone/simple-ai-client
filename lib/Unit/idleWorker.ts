// Generic: what a worker with nothing to do does (civ-clone/web-renderer#230, #243): no city site it can reach, no
//  terrain job and no step worth taking. It joins one of the player's cities, giving back the citizen it cost, where
//  the ruleset lets it: at once in the city it's standing in, or else it heads for the nearest of the player's cities
//  it can reach that it could join, and joins on arriving. Which cities it could join is for the ruleset's
//  `CanJoinCity` rules (Civ1's: a city under size 10), and which units may join for the rule that offers `JoinCity`.
//  With no city it could join, it waits in the player's city it's in, or heads for the nearest of any, keeping its
//  home: it takes a site or a terrain job on any later turn the survey offers one. It's never disbanded.
//
// It only joins a city that could feed it (civ-clone/web-renderer#1015): one that wouldn't run short of food with one
//  more citizen, working the best square it has free. A city that couldn't is no city to join: joining it starves it
//  back down, and the citizen is lost.
import { citiesInReach, firstPath, goAlong } from './standDown';
import {
  ActionLookup,
  lookupActions,
} from '@civ-clone/base-strategy-ai/lib/actionLookup';
import City from '@civ-clone/core-city/City';
import {
  Food,
  PopulationSupportFood,
  UnitSupportFood,
} from '@civ-clone/library-city/Yields';
import Yield from '@civ-clone/core-yield/Yield';
import { getHighestValueAvailableCityTiles } from '@civ-clone/library-city/lib/assignWorkers';
import { reduceYield } from '@civ-clone/core-yield/lib/reduceYields';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import joinableCity from '@civ-clone/base-unit-action-join-city/joinableCity';
import { noOrders } from '@civ-clone/base-strategy-ai/lib/Unit/orders';

// Whether `city` would still feed itself once `unit` has joined it: the food it has to spare, with what it stops
//  paying to feed `unit` if it's the unit's home, and the food of the square the new citizen would be put on (the
//  one `assignWorkers` takes: the best the city has free, by its own weights, which isn't always the one with most
//  food), is at least what a citizen of it eats. What a citizen eats is the ruleset's: the city's population support,
//  shared among its citizens. Working this out isn't cheap (civ-clone/web-renderer#315): it's asked of the city a
//  worker is in, and of the cities it might head for.
export const couldFeedAnother = (
  dependencies: Dependencies,
  unit: Unit,
  city: City
): boolean => {
  const yields = city.yields(),
    size = dependencies.cityGrowthRegistry.getByCity(city).size(),
    eats =
      size > 0
        ? Math.abs(reduceYield(yields, PopulationSupportFood)) / size
        : 0,
    freed = yields
      .filter(
        (cityYield: Yield): boolean =>
          cityYield instanceof UnitSupportFood && cityYield.unit() === unit
      )
      .reduce(
        (total: number, cityYield: Yield): number =>
          total + Math.abs(cityYield.value()),
        0
      ),
    [tile] = getHighestValueAvailableCityTiles(
      city,
      dependencies.playerWorldRegistry,
      dependencies.workedTileRegistry
    ),
    gives =
      tile === undefined
        ? 0
        : reduceYield(city.tileYields(tile, city.tileYieldRules()), Food);

  return reduceYield(yields, Food) + freed + gives - eats >= 0;
};

// Whether the ruleset would let `unit` join `city`, were it standing there: the city's `CanJoinCity` rules allow it,
//  and the unit is a kind that's offered `JoinCity` there (civ-clone/web-renderer#254). Only a unit with moves left
//  is offered anything but `NoOrders`, so for one without the city's rules alone decide.
export const couldJoin = (
  dependencies: Dependencies,
  unit: Unit,
  city: City
): boolean =>
  joinableCity(
    unit,
    city.tile(),
    dependencies.cityRegistry,
    dependencies.ruleRegistry
  ) === city &&
  (unit.moves().value() <= 0 ||
    lookupActions(unit.actions(city.tile(), city.tile())).joinCity !==
      undefined);

// Joins the city it's standing in if it's offered the action, or else waits with no orders.
const joinOrWait = (
  dependencies: Dependencies,
  unit: Unit,
  { joinCity }: ActionLookup
): void => {
  const city = dependencies.cityRegistry.getByTile(unit.tile());

  if (joinCity && city !== null && couldFeedAnother(dependencies, unit, city)) {
    unit.action(joinCity);

    return;
  }

  noOrders(dependencies, unit);
};

// `actions` are what the unit can do where it stands.
export const idleWorker = async (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  unit: Unit,
  actions: ActionLookup
): Promise<void> => {
  const tileCity = dependencies.cityRegistry.getByTile(unit.tile());

  if (
    actions.joinCity &&
    tileCity !== null &&
    couldFeedAnother(dependencies, unit, tileCity)
  ) {
    unit.action(actions.joinCity);

    return;
  }

  const inOwnCity = tileCity?.player() === player,
    cities = citiesInReach(dependencies, player, unit),
    path =
      firstPath(
        dependencies,
        unit,
        cities,
        (city: City): boolean =>
          couldJoin(dependencies, unit, city) &&
          couldFeedAnother(dependencies, unit, city)
      ) ??
      (inOwnCity ? null : firstPath(dependencies, unit, cities, () => true));

  if (path) {
    await goAlong(dependencies, player, memory, knowledge, unit, path, () =>
      joinOrWait(dependencies, unit, lookupActions(unit.actions()))
    );

    return;
  }

  noOrders(dependencies, unit);
};

export default idleWorker;
