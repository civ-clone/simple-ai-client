// Generic: whether a unit may go out to fight (civ-clone/web-renderer#2361). A leader weary of war has only so many
//  attackers out at once (`WarStrain`): its cities divided by the strain, so none while it has too few. An attacker is
//  out once it has left the player's cities, whatever for, and from when it's bound overseas, so that a load of them
//  can't gather in port. The rest neither fight nor explore (`mayExplore`): they stay in the player's cities, or go back
//  to them. One with no way back, such as one landed overseas, is never held up: it would wait there for good. With no
//  such rule, or a leader who feels none, there's no limit.
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { Land } from '@civ-clone/library-unit/Types';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import WarStrain from '@civ-clone/base-leader-personality/Rules/Player/WarStrain';
import { isA } from '@civ-clone/core-unit/traits';
import { overseasStateFor } from './overseas';
import reachableTiles from '@civ-clone/base-strategy-ai/lib/Unit/reachable';
import { sum } from '@civ-clone/base-leader-personality/lib/combine';

const inOwnCity = (dependencies: Dependencies, unit: Unit): boolean =>
  dependencies.cityRegistry.getByTile(unit.tile())?.player() === unit.player();

// A land unit that attacks better than it defends.
const isAttacker = (unit: Unit): boolean =>
  isA(unit, Land) && unit.attack().value() > unit.defence().value();

// Whether `unit` could walk back to one of its player's cities.
const hasWayBack = (dependencies: Dependencies, unit: Unit): boolean => {
  const reachable = reachableTiles(unit, dependencies.turn.value());

  return (
    reachable === null ||
    dependencies.cityRegistry
      .getByPlayer(unit.player())
      .some((city) => reachable.has(city.tile()))
  );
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

export const takesTheField = (
  dependencies: Dependencies,
  unit: Unit
): boolean => {
  const player = unit.player(),
    most = mostOut(dependencies, player);

  if (most === Infinity || !isA(unit, Land)) {
    return true;
  }

  const { passengers } = overseasStateFor(
      dependencies.memoryRegistry.memoryFor(player)
    ),
    // In the registry's order, so that with more out than there may be, the same ones carry on each time they ask. Not
    //  those dug in away from the player's cities: they aren't going anywhere.
    out = dependencies.unitRegistry
      .getByPlayer(player)
      .filter(
        (other: Unit): boolean =>
          (passengers.has(other) ||
            (!inOwnCity(dependencies, other) &&
              (other === unit || other.busy() === null))) &&
          isAttacker(other)
      ),
    place = out.indexOf(unit);

  return (
    (place === -1 ? out.length : place) < most ||
    (!inOwnCity(dependencies, unit) && !hasWayBack(dependencies, unit))
  );
};

// Whether a unit may go exploring: any but an attacker there are enough out of already.
export const mayExplore = (dependencies: Dependencies, unit: Unit): boolean =>
  takesTheField(dependencies, unit) || !isAttacker(unit);

// Whether `player`'s leader is weary enough of war to keep some of its attackers at home.
export const holdsAttackersBack = (
  dependencies: Dependencies,
  player: Player
): boolean => {
  const most = mostOut(dependencies, player);

  return (
    most !== Infinity &&
    dependencies.unitRegistry.getByPlayer(player).filter(isAttacker).length >
      most
  );
};

export default takesTheField;
