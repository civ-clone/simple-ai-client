// Generic: a worker founds a city where it stands when the rule set says to (`SettlesHere`), on a square it would never
//  set out for. Handles the action only when it founds the city; otherwise the worker's turn carries on as usual. Ahead
//  of the terrain work, which would otherwise keep a worker with no site to go to busy on such a square.
import FoundsCities from '@civ-clone/base-unit-trait-founds-cities/FoundsCities';
import AIStrategy from '@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import SettlesHere from '../../Rules/Player/SettlesHere';
import Unit from '@civ-clone/core-unit/Unit';
import unitTurnContextFor from '@civ-clone/base-strategy-ai/Strategies/lib/unitTurnContextFor';

export class SettleHere extends AIStrategy {
  // A unit that `FoundsCities`.
  handles(action: PlayerAction): boolean {
    const value = action.value();

    return value instanceof Unit && value.hasTrait(FoundsCities);
  }

  attempt(action: PlayerAction<Unit>): boolean {
    const {
      actions: { foundCity },
      tile,
    } = unitTurnContextFor(this.dependencies(), action);

    if (
      !foundCity ||
      !this.dependencies()
        .ruleRegistry.process(SettlesHere, action.player(), tile)
        .some((settles: boolean): boolean => settles)
    ) {
      return false;
    }

    action.value().action(foundCity);

    return true;
  }
}

export default SettleHere;
