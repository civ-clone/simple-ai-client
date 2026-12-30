// Generic: whether a unit may go out to fight (civ-clone/web-renderer#2361). A leader weary of war has only so many
//  attackers out at once (`WarStrain`): its cities divided by the strain, so none while it has too few. An attacker is
//  out once it has left the player's cities, whatever for, and from when it's bound overseas, so that a load of them
//  can't gather in port. The rest neither fight nor explore (`mayExplore`): they stay in the player's cities, or go back
//  to them. One with no way back, landed overseas or cut off by a rival, is never held up: it would wait there for good.
//  Nor is one held back from going to defend: with a founder, or to a city short of defenders (`standDown`). With no
//  such rule, or a leader who feels none, there's no limit.
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { Land } from '@civ-clone/library-unit/Types';
import Path from '@civ-clone/core-world-path/Path';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import WarStrain from '@civ-clone/base-leader-personality/Rules/Player/WarStrain';
import { CITIES_TRIED, citiesInReach } from './standDown';
import { isA } from '@civ-clone/core-unit/traits';
import { overseasStateFor } from './overseas';
import { sum } from '@civ-clone/base-leader-personality/lib/combine';

const inOwnCity = (dependencies: Dependencies, unit: Unit): boolean =>
  dependencies.cityRegistry.getByTile(unit.tile())?.player() === unit.player();

// A land unit that attacks better than it defends.
const isAttacker = (unit: Unit): boolean =>
  isA(unit, Land) && unit.attack().value() > unit.defence().value();

// The tiles found this turn to have a way back to one of a player's cities, and those found to have none, for each kind of
//  unit: one search answers for every unit shut in by the same rivals.
let waysBack: {
  turn: number;
  byPlayer: WeakMap<Player, Map<unknown, Map<Tile, boolean>>>;
} | null = null;

const waysBackFor = (turn: number, unit: Unit): Map<Tile, boolean> => {
  if (waysBack === null || waysBack.turn !== turn) {
    waysBack = { turn, byPlayer: new WeakMap() };
  }

  const { byPlayer } = waysBack,
    byType =
      byPlayer.get(unit.player()) ?? new Map<unknown, Map<Tile, boolean>>(),
    tiles = byType.get(unit.constructor) ?? new Map<Tile, boolean>();

  byPlayer.set(unit.player(), byType);
  byType.set(unit.constructor, tiles);

  return tiles;
};

// Whether `unit` has a path to one of the cities `standDown` would try. By land alone isn't enough, with a rival's city or
//  units in the way.
const hasWayBack = (dependencies: Dependencies, unit: Unit): boolean => {
  const turn = dependencies.turn.value(),
    tiles = waysBackFor(turn, unit),
    known = tiles.get(unit.tile());

  if (known !== undefined) {
    return known;
  }

  let shutIn: ReadonlySet<Tile> | null = null;

  for (const city of citiesInReach(
    dependencies,
    unit.player(),
    unit,
    turn
  ).slice(0, CITIES_TRIED)) {
    // The search before this one went everywhere the unit can go, and never came to this city.
    if (
      shutIn?.size &&
      ![city.tile(), ...city.tile().getNeighbours()].some((tile) =>
        shutIn!.has(tile)
      )
    ) {
      continue;
    }

    const { path, explored } = Path.search(
      unit,
      unit.tile(),
      city.tile(),
      dependencies.pathFinderRegistry
    );

    if (path) {
      // Not for the tiles on the way: `standDown` tries the cities nearest each unit, which there may be others.
      tiles.set(unit.tile(), true);

      return true;
    }

    shutIn = explored;
  }

  // Only its own tile if a city further off than those tried is within the tiles it can go to.
  [
    unit.tile(),
    ...(shutIn !== null &&
    !dependencies.cityRegistry
      .getByPlayer(unit.player())
      .some((city) =>
        [city.tile(), ...city.tile().getNeighbours()].some((tile) =>
          shutIn!.has(tile)
        )
      )
      ? shutIn
      : []),
  ].forEach((tile) => tiles.set(tile, false));

  return false;
};

// How many attackers `player` may have out at once.
const mostOut = (dependencies: Dependencies, player: Player): number => {
  const strain = sum(dependencies.ruleRegistry, WarStrain, player);

  return strain <= 0
    ? Infinity
    : Math.floor(
        dependencies.cityRegistry.getByPlayer(player).length / strain + 1e-9
      );
};

// Whether `unit` is among the first `most` attackers out, or would be if it left now. In the registry's order, so that
//  with more out than there may be, the same ones carry on each time they ask. Those dug in away from the player's
//  cities don't count: they aren't going anywhere.
const hasPlace = (
  dependencies: Dependencies,
  unit: Unit,
  most: number
): boolean => {
  const player = unit.player(),
    { passengers } = overseasStateFor(
      dependencies.memoryRegistry.memoryFor(player)
    );

  let places = most;

  if (places <= 0) {
    return false;
  }

  for (const other of dependencies.unitRegistry.getByPlayer(player)) {
    if (
      !(
        passengers.has(other) ||
        (!inOwnCity(dependencies, other) &&
          (other === unit || other.busy() === null))
      ) ||
      !isAttacker(other)
    ) {
      continue;
    }

    if (other === unit) {
      return true;
    }

    if (--places <= 0) {
      return false;
    }
  }

  return true;
};

export const takesTheField = (
  dependencies: Dependencies,
  unit: Unit
): boolean => {
  const most = mostOut(dependencies, unit.player());

  return (
    most === Infinity ||
    !isA(unit, Land) ||
    hasPlace(dependencies, unit, most) ||
    (!inOwnCity(dependencies, unit) && !hasWayBack(dependencies, unit))
  );
};

// Whether a unit may go exploring: any but an attacker there are enough out of already.
export const mayExplore = (dependencies: Dependencies, unit: Unit): boolean =>
  mostOut(dependencies, unit.player()) === Infinity ||
  !isAttacker(unit) ||
  takesTheField(dependencies, unit);

// The fewest attackers a leader may have out for it to invade overseas: one or two gathered in port are hardly ever
//  strong enough for a city (`MUSTER`), and would only keep the rest at home while they waited.
export const INVADERS_OUT = 3;

// Whether `player`'s leader invades overseas at all. One already in port when its leader stops is called back
//  (`TravelOverseas`).
export const invades = (dependencies: Dependencies, player: Player): boolean =>
  mostOut(dependencies, player) >= INVADERS_OUT;

// Whether a unit may set off to invade overseas.
export const mayInvade = (dependencies: Dependencies, unit: Unit): boolean =>
  invades(dependencies, unit.player()) && takesTheField(dependencies, unit);

// Whether `player`'s leader is too weary of war to have `perCity` attackers out for each of its cities. By the leader
//  alone, not how many attackers it has now, so that the answer doesn't come and go with each one built or lost.
export const holdsBack = (
  dependencies: Dependencies,
  player: Player,
  perCity: number
): boolean => sum(dependencies.ruleRegistry, WarStrain, player) * perCity > 1;

export default takesTheField;
