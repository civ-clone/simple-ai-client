// Generic: a passenger's turn (`lib/Unit/overseas`): walking to its port, boarding a transport alongside, or waiting
//  in port for one (civ-clone/web-renderer#211, #374), and any land unit's turn at sea. Handles the action only for a unit with an overseas plan that
//  still holds; otherwise the next strategies give it work.
import { invades } from '../../lib/Unit/takesTheField';
import { isA } from '@civ-clone/core-unit/traits';
import {
  candidatesFor,
  dropPassenger,
  overseasStateFor,
  planPassenger,
  travel,
} from '../../lib/Unit/overseas';
import AIStrategy from '@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Unit from '@civ-clone/core-unit/Unit';
import isUnitAction from '@civ-clone/base-strategy-ai/Strategies/lib/isUnitAction';
import { Disembark } from '@civ-clone/library-unit/Actions';
import { Land } from '@civ-clone/library-unit/Types';
import Tile from '@civ-clone/core-world/Tile';
import { assault, assaultFor } from '../../lib/Unit/assault';
import {
  landingsAfterUnload,
  landingsFor,
} from '../../lib/Unit/unloadTransport';
import moveUnit from '../../lib/Unit/moveUnit';
import { noOrders } from '@civ-clone/base-strategy-ai/lib/Unit/orders';

// A land unit on a water tile: aboard a ship, or unloaded beside a coast.
const isAtSea = (unit: Unit): boolean =>
  isA(unit, Land) && unit.tile().isWater();

export class TravelOverseas extends AIStrategy {
  handles(action: PlayerAction): boolean {
    return (
      isUnitAction(action) &&
      (overseasStateFor(this.memoryFor(action.player())).passengers.has(
        action.value()
      ) ||
        isAtSea(action.value()))
    );
  }

  async attempt(action: PlayerAction<Unit>): Promise<boolean> {
    const player = action.player(),
      unit = action.value(),
      memory = this.memoryFor(player),
      known = overseasStateFor(memory).passengers.get(unit);

    // At sea: a passenger waits for its ship to put it ashore (`unloadTransport`). Unloaded there, a unit goes ashore
    //  only on the squares meant for it, and one not meant to land there stays aboard (civ-clone/web-renderer#1620).
    //  Any other land unit goes ashore if it can, and otherwise waits: next to a coast held by an enemy, it may have
    //  nowhere to step.
    if (isAtSea(unit)) {
      // Attacking from the ship, or taking an empty city from it, comes before landing: a unit that would is woken for it
      //  (`unloadTransport`), and one that stays awake beside the shore carries on each turn
      //  (civ-clone/web-renderer#2109).
      const attack = assaultFor(this.dependencies(), memory, unit);

      if (attack !== null) {
        assault(this.dependencies(), unit, attack);

        if (unit.destroyed()) {
          return true;
        }

        // In the city it took: its voyage is over.
        if (!isAtSea(unit)) {
          dropPassenger(memory, unit);
          overseasStateFor(memory).origins.delete(unit);
        }

        if (unit.active() && unit.moves().value() > 0) {
          noOrders(this.dependencies(), unit);
        }

        return true;
      }

      const landings = landingsAfterUnload(this.dependencies(), unit),
        // One step ashore, by `Disembark` itself: `moveUnit` here could keep picking a move that leaves its moves as
        //  they were, for ever, within the one action.
        disembark =
          landings === null && known
            ? undefined
            : (
                landings ??
                // Not unloaded here this turn, and with no plan: ashore where unloading would have put it, so not
                //  back on the island it set out from.
                landingsFor(this.dependencies(), memory, unit, unit.tile())
              )
                .flatMap((tile: Tile) => unit.actions(tile))
                .find((action): boolean => action instanceof Disembark);

      if (disembark) {
        unit.action(disembark);

        // Ashore: where it set out from and was going no longer matter.
        if (!isAtSea(unit)) {
          dropPassenger(memory, unit);
          overseasStateFor(memory).origins.delete(unit);
        }
      }

      if (unit.active() && unit.moves().value() > 0) {
        noOrders(this.dependencies(), unit);
      }

      return true;
    }

    if (!known) {
      return false;
    }

    // Its leader has grown too weary of war to invade, or lost the cities it needs to: alone in port, it would keep the
    //  leader's other attackers at home (`takesTheField`). It may still go exploring, as any attacker with a place may.
    if (known.role === 'invader' && !invades(this.dependencies(), player)) {
      dropPassenger(memory, unit);

      return false;
    }

    const passenger = planPassenger(
      this.dependencies(),
      player,
      memory,
      unit,
      known.role,
      candidatesFor(
        this.dependencies(),
        this.knowledge(),
        player,
        memory,
        unit,
        known.role
      )
    );

    if (!passenger) {
      dropPassenger(memory, unit);

      return false;
    }

    if (travel(this.dependencies(), player, memory, unit, passenger)) {
      return true;
    }

    await moveUnit(this.dependencies(), player, memory, this.knowledge(), unit);

    return true;
  }
}

export default TravelOverseas;
