// Generic: attacking the shore from a ship, or taking an empty city from one, without landing first
//  (civ-clone/web-renderer#2109). Whether a unit may is the ruleset's to say, by the actions it offers at sea: in Civ2
//  only Marines attack from a ship, in Civ1 nothing does, and in both any land unit takes an empty city, Settlers included.
//  Land units only: an aircraft aboard a Carrier flies from it as it would from anywhere, with no shore it's meant for.
import { Attack, CaptureCity } from '@civ-clone/library-unit/Actions';
import Action from '@civ-clone/core-unit/Action';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { Land } from '@civ-clone/library-unit/Types';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { isA } from '@civ-clone/core-unit/traits';
import { actionToTake } from './moveUnit';
import { shoreFor } from './shore';
import { fightsInRounds, oddsWorthTaking } from './attackOdds';

// The turn each unit last attacked from a ship. `Unload` gives everyone aboard their moves back, so without this a unit
//  could attack again each time its ship unloads the others.
const assaulted = new WeakMap<Unit, number>();

// Whether `unit` has attacked from its ship this turn.
export const hasAssaulted = (dependencies: Dependencies, unit: Unit): boolean =>
  assaulted.get(unit) === dependencies.turn.value();

// Whether another player holds `to`, with a unit or a city: only then is there anything to ask a unit's actions about.
export const isHeld = (
  dependencies: Dependencies,
  unit: Unit,
  to: Tile
): boolean => {
  const city = dependencies.cityRegistry.getByTile(to);

  return (
    (city !== null && city.player() !== unit.player()) ||
    dependencies.unitRegistry
      .getByTile(to)
      .some((other: Unit): boolean => other.player() !== unit.player())
  );
};

// What taking `to` from `from` is worth to `unit`, and the action that does it: an empty city before any battle, and
//  otherwise the better odds. `null` where it's offered neither, or the battle isn't worth it, and for a battle settled by
//  a single roll, which has no odds to go by: no such ruleset has a unit that attacks from a ship.
const assaultOn = (
  dependencies: Dependencies,
  unit: Unit,
  to: Tile,
  from: Tile
): [Action, number] | null => {
  if (!isHeld(dependencies, unit, to)) {
    return null;
  }

  const action = actionToTake(
    dependencies,
    unit.player(),
    unit.actions(to, from)
  );

  if (action === null) {
    return null;
  }

  if (action.constructor === CaptureCity) {
    return [action, 1];
  }

  if (
    action.constructor !== Attack ||
    !fightsInRounds(dependencies.ruleRegistry)
  ) {
    return null;
  }

  const odds = oddsWorthTaking(dependencies, unit.player(), unit, to);

  return odds === null ? null : [action, odds];
};

// Whether `unit`, aboard a ship on `from`, would attack `to` or take it, with its attack for the turn still to make.
export const wouldAssault = (
  dependencies: Dependencies,
  unit: Unit,
  to: Tile,
  from: Tile
): boolean =>
  isA(unit, Land) &&
  !hasAssaulted(dependencies, unit) &&
  assaultOn(dependencies, unit, to, from) !== null;

// The best attack or capture open to `unit` from the ship it's aboard, on the shore it's meant for (`shoreFor`): once a
//  turn.
export const assaultFor = (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit
): Action | null => {
  // In port it's on land, whatever it's aboard.
  if (
    !isA(unit, Land) ||
    !unit.tile().isWater() ||
    hasAssaulted(dependencies, unit)
  ) {
    return null;
  }

  const [best] = shoreFor(dependencies, memory, unit, unit.tile())
    .map((tile: Tile) => assaultOn(dependencies, unit, tile, unit.tile()))
    .filter((found): found is [Action, number] => found !== null)
    .sort(([, a], [, b]): number => b - a);

  return best?.[0] ?? null;
};

// Makes `action` (`assaultFor`), and notes that `unit` has had its attack for the turn.
export const assault = (
  dependencies: Dependencies,
  unit: Unit,
  action: Action
): void => {
  assaulted.set(unit, dependencies.turn.value());

  unit.action(action);
};

export default assaultFor;
