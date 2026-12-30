// Generic: whether a unit may go out to fight (civ-clone/web-renderer#2361). A leader weary of war has only so many
//  attackers out at once (`WarStrain`): its cities divided by the strain, so none while it has too few. An attacker is
//  out once it has left the player's cities, whatever for, and from when it's bound for a city overseas, so that a load
//  of them can't gather in port. The rest neither fight nor explore (`mayExplore`): they stay in the player's cities, or
//  go back to them. With no such rule, or a leader who feels none, there's no limit.
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { Land } from '@civ-clone/library-unit/Types';
import Unit from '@civ-clone/core-unit/Unit';
import WarStrain from '@civ-clone/base-leader-personality/Rules/Player/WarStrain';
import { isA } from '@civ-clone/core-unit/traits';
import { overseasStateFor } from './overseas';
import { sum } from '@civ-clone/base-leader-personality/lib/combine';

const inOwnCity = (dependencies: Dependencies, unit: Unit): boolean =>
  dependencies.cityRegistry.getByTile(unit.tile())?.player() === unit.player();

// A land unit that attacks better than it defends.
const isAttacker = (unit: Unit): boolean =>
  isA(unit, Land) && unit.attack().value() > unit.defence().value();

export const takesTheField = (
  dependencies: Dependencies,
  unit: Unit
): boolean => {
  const player = unit.player(),
    strain = sum(dependencies.ruleRegistry, WarStrain, player);

  if (strain <= 0 || !isA(unit, Land)) {
    return true;
  }

  const most = Math.floor(
      dependencies.cityRegistry.getByPlayer(player).length / strain + 1e-9
    ),
    { passengers } = overseasStateFor(
      dependencies.memoryRegistry.memoryFor(player)
    ),
    // In the registry's order, so that with more out than there may be, the same ones carry on each time they ask.
    out = dependencies.unitRegistry
      .getByPlayer(player)
      .filter(
        (other: Unit): boolean =>
          isAttacker(other) &&
          (!inOwnCity(dependencies, other) ||
            passengers.get(other)?.role === 'invader')
      ),
    place = out.indexOf(unit);

  return (place === -1 ? out.length : place) < most;
};

// Whether a unit may go exploring: any but an attacker there are enough out of already.
export const mayExplore = (dependencies: Dependencies, unit: Unit): boolean =>
  !isAttacker(unit) || takesTheField(dependencies, unit);

export default takesTheField;
