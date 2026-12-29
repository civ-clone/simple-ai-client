// Generic: whether an attacker may go out to fight (civ-clone/web-renderer#2361). A leader weary of war has only so many
//  out at once (`WarStrain`): its cities divided by the strain, so none while it has too few. With no such rule, or a leader who feels
//  none, there's no limit. A unit out already is one of them, and carries on.
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { Land } from '@civ-clone/library-unit/Types';
import Unit from '@civ-clone/core-unit/Unit';
import WarStrain from '@civ-clone/base-leader-personality/Rules/Player/WarStrain';
import { isA } from '@civ-clone/core-unit/traits';
import { sum } from '@civ-clone/base-leader-personality/lib/combine';

const inOwnCity = (dependencies: Dependencies, unit: Unit): boolean =>
  dependencies.cityRegistry.getByTile(unit.tile())?.player() === unit.player();

export const takesTheField = (
  dependencies: Dependencies,
  unit: Unit
): boolean => {
  const player = unit.player(),
    strain = sum(dependencies.ruleRegistry, WarStrain, player);

  if (strain <= 0 || !isA(unit, Land) || !inOwnCity(dependencies, unit)) {
    return true;
  }

  const most = Math.floor(
    dependencies.cityRegistry.getByPlayer(player).length / strain + 1e-9
  );

  return (
    dependencies.unitRegistry
      .getByPlayer(player)
      .filter(
        (other: Unit): boolean =>
          isA(other, Land) &&
          !inOwnCity(dependencies, other) &&
          other.attack().value() > other.defence().value()
      ).length < most
  );
};

export default takesTheField;
