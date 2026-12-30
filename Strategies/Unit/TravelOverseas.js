"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TravelOverseas = void 0;
// Generic: a passenger's turn (`lib/Unit/overseas`): walking to its port, boarding a transport alongside, or waiting
//  in port for one (civ-clone/web-renderer#211, #374), and any land unit's turn at sea. Handles the action only for a unit with an overseas plan that
//  still holds; otherwise the next strategies give it work.
const takesTheField_1 = require("../../lib/Unit/takesTheField");
const traits_1 = require("@civ-clone/core-unit/traits");
const overseas_1 = require("../../lib/Unit/overseas");
const AIStrategy_1 = require("@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy");
const isUnitAction_1 = require("@civ-clone/base-strategy-ai/Strategies/lib/isUnitAction");
const Actions_1 = require("@civ-clone/library-unit/Actions");
const Types_1 = require("@civ-clone/library-unit/Types");
const assault_1 = require("../../lib/Unit/assault");
const unloadTransport_1 = require("../../lib/Unit/unloadTransport");
const moveUnit_1 = require("../../lib/Unit/moveUnit");
const orders_1 = require("@civ-clone/base-strategy-ai/lib/Unit/orders");
// A land unit on a water tile: aboard a ship, or unloaded beside a coast.
const isAtSea = (unit) => (0, traits_1.isA)(unit, Types_1.Land) && unit.tile().isWater();
class TravelOverseas extends AIStrategy_1.default {
    handles(action) {
        return ((0, isUnitAction_1.default)(action) &&
            ((0, overseas_1.overseasStateFor)(this.memoryFor(action.player())).passengers.has(action.value()) ||
                isAtSea(action.value())));
    }
    async attempt(action) {
        const player = action.player(), unit = action.value(), memory = this.memoryFor(player), known = (0, overseas_1.overseasStateFor)(memory).passengers.get(unit);
        // At sea: a passenger waits for its ship to put it ashore (`unloadTransport`). Unloaded there, a unit goes ashore
        //  only on the squares meant for it, and one not meant to land there stays aboard (civ-clone/web-renderer#1620).
        //  Any other land unit goes ashore if it can, and otherwise waits: next to a coast held by an enemy, it may have
        //  nowhere to step.
        if (isAtSea(unit)) {
            // Attacking from the ship, or taking an empty city from it, comes before landing: a unit that would is woken for it
            //  (`unloadTransport`), and one that stays awake beside the shore carries on each turn
            //  (civ-clone/web-renderer#2109).
            const attack = (0, assault_1.assaultFor)(this.dependencies(), memory, unit);
            if (attack !== null) {
                (0, assault_1.assault)(this.dependencies(), unit, attack);
                if (unit.destroyed()) {
                    return true;
                }
                // In the city it took: its voyage is over.
                if (!isAtSea(unit)) {
                    (0, overseas_1.dropPassenger)(memory, unit);
                    (0, overseas_1.overseasStateFor)(memory).origins.delete(unit);
                }
                if (unit.active() && unit.moves().value() > 0) {
                    (0, orders_1.noOrders)(this.dependencies(), unit);
                }
                return true;
            }
            const landings = (0, unloadTransport_1.landingsAfterUnload)(this.dependencies(), unit), 
            // One step ashore, by `Disembark` itself: `moveUnit` here could keep picking a move that leaves its moves as
            //  they were, for ever, within the one action.
            disembark = landings === null && known
                ? undefined
                : (landings !== null && landings !== void 0 ? landings : 
                // Not unloaded here this turn, and with no plan: ashore where unloading would have put it, so not
                //  back on the island it set out from.
                (0, unloadTransport_1.landingsFor)(this.dependencies(), memory, unit, unit.tile()))
                    .flatMap((tile) => unit.actions(tile))
                    .find((action) => action instanceof Actions_1.Disembark);
            if (disembark) {
                unit.action(disembark);
                // Ashore: where it set out from and was going no longer matter.
                if (!isAtSea(unit)) {
                    (0, overseas_1.dropPassenger)(memory, unit);
                    (0, overseas_1.overseasStateFor)(memory).origins.delete(unit);
                }
            }
            if (unit.active() && unit.moves().value() > 0) {
                (0, orders_1.noOrders)(this.dependencies(), unit);
            }
            return true;
        }
        if (!known) {
            return false;
        }
        // Its leader has grown too weary of war to invade, or lost the cities it needs to: alone in port, it would keep the
        //  leader's other attackers at home (`takesTheField`). It may still go exploring, as any attacker with a place may.
        if (known.role === 'invader' && !(0, takesTheField_1.invades)(this.dependencies(), player)) {
            (0, overseas_1.dropPassenger)(memory, unit);
            return false;
        }
        const passenger = (0, overseas_1.planPassenger)(this.dependencies(), player, memory, unit, known.role, (0, overseas_1.candidatesFor)(this.dependencies(), this.knowledge(), player, memory, unit, known.role));
        if (!passenger) {
            (0, overseas_1.dropPassenger)(memory, unit);
            return false;
        }
        if ((0, overseas_1.travel)(this.dependencies(), player, memory, unit, passenger)) {
            return true;
        }
        await (0, moveUnit_1.default)(this.dependencies(), player, memory, this.knowledge(), unit);
        return true;
    }
}
exports.TravelOverseas = TravelOverseas;
exports.default = TravelOverseas;
//# sourceMappingURL=TravelOverseas.js.map