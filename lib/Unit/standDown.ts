// Generic: what a unit with nothing to do does, in place of walking back and forth for ever (civ-clone/web-renderer#230).
//  In order:
//  0. a unit that could defend goes with a founder waiting in a port for an escort overseas;
//  1. a unit that could defend a city goes to the nearest of the player's cities it can reach that still wants a unit
//     in it, to defend it or for martial law to use, counting the units already on their way there, or failing that
//     to one overseas that's short of defenders (civ-clone/web-renderer#441);
//  2. failing that, it's disbanded, if the ruleset's policy finds it costs more than it's worth;
//  3. otherwise it waits in the player's city it's in, ready for a mission when one comes up;
//  4. or heads for the nearest of the player's cities it can reach, a ship for the sea beside one and then into it;
//  5. or, with none it can reach, stays where it is, fortified if it can be.
import { isA } from '@civ-clone/core-unit/traits';
import {
  defendersIn,
  defendersKept,
  isDefender,
  isShortOfDefenders,
} from '../City/defence';
import { martialLawUnitsIn, martialLawUnitsWanted } from '../City/defence';
import { ActionLookup } from '@civ-clone/base-strategy-ai/lib/actionLookup';
import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import { Land } from '@civ-clone/library-unit/Types';
import { SetHomeCity } from '@civ-clone/library-unit/Actions';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Path from '@civ-clone/core-world-path/Path';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import moveUnit from './moveUnit';
import { Passenger, planEscort, planGarrison, travel } from './overseas';
import { noOrders } from '@civ-clone/base-strategy-ai/lib/Unit/orders';
import { routableTiles } from './goesRound';
import reachableTiles, {
  mayEnter,
} from '@civ-clone/base-strategy-ai/lib/Unit/reachable';
import takeUpStation from './homeCity';

// The ruleset's part: when a unit is worth keeping. `Civ1/standDown` has Civ1's.
export interface StandDownPolicy {
  // Whether `unit`, with nothing to do and no city wanting it, should be disbanded rather than kept.
  disband(dependencies: Dependencies, unit: Unit): boolean;
}

// How many of the cities nearest a unit it looks for a path to, nearest first, before giving up on the rest.
export const CITIES_TRIED = 3;

// How many more units `city` wants for martial law to use. Below 0 when it's using more than it wants.
const martialLawUnitsShort = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City
): number => {
  const yields = city.yields();

  return (
    martialLawUnitsWanted(dependencies, knowledge, city, yields) -
    martialLawUnitsIn(city, yields).length
  );
};

// How many more units `city` wants in it: defenders it keeps, or units for martial law to use, whichever it's shorter of.
export const unitsWanted = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City
): number =>
  Math.max(
    0,
    defendersKept(dependencies, knowledge, city) -
      defendersIn(dependencies, city).length,
    martialLawUnitsShort(dependencies, knowledge, city)
  );

// Whether `unitsWanted` is more than `than`, which is 0 or more. A city's yields are asked for only if they could settle it: working them out
//  for every city, for every unit with nothing to do, was a large part of a big player's turn
//  (civ-clone/web-renderer#2493).
export const wantsMoreUnitsThan = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City,
  than: number
): boolean =>
  isShortOfDefenders(dependencies, knowledge, city, than) ||
  // Martial law never wants more than its limit.
  (knowledge.martialLaw.limit(dependencies, city) > than &&
    martialLawUnitsShort(dependencies, knowledge, city) > than);

// How many of the player's units that could defend a city are on their way to `tile`: a ship going into port, say,
//  doesn't make up for a defender the city is short of.
const defendersHeadingFor = (memory: Memory, tile: Tile): number =>
  [...memory.unitPathData.entries()].filter(
    ([unit, path]: [Unit, Path]): boolean =>
      path.end() === tile && isDefender(unit)
  ).length;

// The player's cities other than the one the unit is in, that it could reach, nearest first.
export const citiesInReach = (
  dependencies: Dependencies,
  player: Player,
  unit: Unit,
  // Given, the unit's landmass or sea is shared with the turn's other units (`reachableTiles`).
  turn?: number
): City[] => {
  const reachable = reachableTiles(unit, turn),
    inReach = (city: City): boolean =>
      reachable === null ||
      (isA(unit, Land)
        ? reachable.has(city.tile())
        : city
            .tile()
            .getNeighbours()
            .some((tile: Tile): boolean => reachable.has(tile)));

  return dependencies.cityRegistry
    .getByPlayer(player)
    .filter(
      (city: City): boolean => city.tile() !== unit.tile() && inReach(city)
    )
    .sort(
      (a: City, b: City): number =>
        a.tile().distanceFrom(unit.tile()) - b.tile().distanceFrom(unit.tile())
    );
};

// A path for `unit` into `city`: straight there by land, or for a ship to the sea beside it and then in.
const pathInto = (
  dependencies: Dependencies,
  unit: Unit,
  city: City
): Path | null => {
  if (isA(unit, Land)) {
    return (
      Path.for(
        unit,
        unit.tile(),
        city.tile(),
        dependencies.pathFinderRegistry
      ) ?? null
    );
  }

  const reachable = routableTiles(unit, dependencies.ruleRegistry),
    [beside] = city
      .tile()
      .getNeighbours()
      .filter(
        (tile: Tile): boolean =>
          tile.isWater() &&
          (reachable === null || reachable.has(tile)) &&
          // Not water the rules keep the ship out of (`CanEnter`, civ-clone/web-renderer#1897).
          mayEnter(unit, tile, dependencies.ruleRegistry)
      )
      .sort(
        (a: Tile, b: Tile): number =>
          a.distanceFrom(unit.tile()) - b.distanceFrom(unit.tile())
      );

  if (!beside) {
    return null;
  }

  if (beside === unit.tile()) {
    const path = new Path();

    path.push(city.tile());

    return path;
  }

  const path = Path.for(
    unit,
    unit.tile(),
    beside,
    dependencies.pathFinderRegistry
  );

  if (!path) {
    return null;
  }

  path.push(city.tile());

  return path;
};

// The first of `cities` that `wanted` accepts and the unit has a path into, with the path.
export const firstPath = (
  dependencies: Dependencies,
  unit: Unit,
  cities: City[],
  wanted: (city: City) => boolean
): Path | null => {
  let tried = 0;

  for (const city of cities) {
    if (tried >= CITIES_TRIED) {
      break;
    }

    if (!wanted(city)) {
      continue;
    }

    tried++;

    const path = pathInto(dependencies, unit, city);

    if (path) {
      return path;
    }
  }

  return null;
};

// Along `path`, and no further, rather than take a step towards anything it passes: arrived with moves to spare, the
//  unit does `arrived`.
export const goAlong = async (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  unit: Unit,
  path: Path,
  arrived: () => void
): Promise<void> => {
  memory.unitPathData.set(unit, path);

  await moveUnit(dependencies, player, memory, knowledge, unit, {
    stopAtPathEnd: true,
    wander: false,
  });

  if (unit.active() && unit.moves().value() >= 0.1) {
    arrived();
  }
};

const stay = (
  dependencies: Dependencies,
  unit: Unit,
  { fortify }: ActionLookup
): void => {
  if (fortify) {
    unit.action(fortify);

    return;
  }

  noOrders(dependencies, unit);
};

export const standDown = async (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  policy: StandDownPolicy,
  unit: Unit,
  actions: ActionLookup
): Promise<void> => {
  // Arrived with moves to spare, it waits there for `Garrison` or this to decide next turn.
  const go = (path: Path): Promise<void> =>
    goAlong(dependencies, player, memory, knowledge, unit, path, () =>
      noOrders(dependencies, unit)
    );

  // Worked out only if there's a city to look for.
  let cities: City[] | undefined;

  const reachableCities = (): City[] =>
    (cities ??= citiesInReach(dependencies, player, unit));

  // A founder waiting in a port for an escort overseas takes this one along (`lib/Unit/overseas`).
  const escort = planEscort(dependencies, memory, unit);

  // Its plan as a passenger, if it has one: going with a founder, or to a city overseas that's short of defenders.
  const voyage = async (passenger: Passenger): Promise<void> => {
    if (!travel(dependencies, player, memory, unit, passenger)) {
      await moveUnit(dependencies, player, memory, knowledge, unit);
    }
  };

  if (escort) {
    await voyage(escort);

    return;
  }

  if (isDefender(unit) && isA(unit, Land)) {
    const path = firstPath(
      dependencies,
      unit,
      reachableCities(),
      (city: City): boolean =>
        wantsMoreUnitsThan(
          dependencies,
          knowledge,
          city,
          defendersHeadingFor(memory, city.tile())
        )
    );

    if (path) {
      await go(path);

      return;
    }

    const garrison = planGarrison(
      dependencies,
      knowledge,
      player,
      memory,
      unit
    );

    if (garrison) {
      await voyage(garrison);

      return;
    }
  }

  // In one of the player's cities, it would wait there: it becomes that city's, if the city can support it, before its
  //  upkeep is weighed, so that a unit its old home can't afford isn't disbanded when the city it's in can.
  const city = dependencies.cityRegistry.getByTile(unit.tile()),
    inOwnCity = city?.player() === player;

  if (city && inOwnCity) {
    takeUpStation(
      dependencies,
      knowledge,
      unit,
      city,
      actions.setHomeCity as SetHomeCity | undefined
    );
  }

  if (actions.disband && policy.disband(dependencies, unit)) {
    unit.action(actions.disband);

    return;
  }

  // Not fortified: the city has the defenders it keeps, so this one waits, ready for a mission when one comes up. A
  //  fortified unit stays until `releaseDefenders` lets it go.
  if (inOwnCity) {
    noOrders(dependencies, unit);

    return;
  }

  const path = firstPath(dependencies, unit, reachableCities(), () => true);

  if (path) {
    await go(path);

    return;
  }

  stay(dependencies, unit, actions);
};

export default standDown;
