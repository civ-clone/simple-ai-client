"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assault = exports.assaultFor = exports.wouldAssault = exports.isHeld = exports.hasAssaulted = void 0;
// Generic: attacking the shore from a ship, or taking an empty city from one, without landing first
//  (civ-clone/web-renderer#2109). Whether a unit may is the ruleset's to say, by the actions it offers at sea: in Civ2
//  only Marines attack from a ship, in Civ1 nothing does, and in both any land unit takes an empty city, Settlers included.
//  Land units only: an aircraft aboard a Carrier flies from it as it would from anywhere, with no shore it's meant for.
const Actions_1 = require("@civ-clone/library-unit/Actions");
const Types_1 = require("@civ-clone/library-unit/Types");
const traits_1 = require("@civ-clone/core-unit/traits");
const moveUnit_1 = require("./moveUnit");
const shore_1 = require("./shore");
const attackOdds_1 = require("./attackOdds");
// The turn each unit last attacked from a ship. `Unload` gives everyone aboard their moves back, so without this a unit
//  could attack again each time its ship unloads the others.
const assaulted = new WeakMap();
// Whether `unit` has attacked from its ship this turn.
const hasAssaulted = (dependencies, unit) => assaulted.get(unit) === dependencies.turn.value();
exports.hasAssaulted = hasAssaulted;
// Whether another player holds `to`, with a unit or a city: only then is there anything to ask a unit's actions about.
const isHeld = (dependencies, unit, to) => {
    const city = dependencies.cityRegistry.getByTile(to);
    return ((city !== null && city.player() !== unit.player()) ||
        dependencies.unitRegistry
            .getByTile(to)
            .some((other) => other.player() !== unit.player()));
};
exports.isHeld = isHeld;
// What taking `to` from `from` is worth to `unit`, and the action that does it: an empty city before any battle, and
//  otherwise the better odds. `null` where it's offered neither, or the battle isn't worth it, and for a battle settled by
//  a single roll, which has no odds to go by: no such ruleset has a unit that attacks from a ship.
const assaultOn = (dependencies, unit, to, from) => {
    if (!(0, exports.isHeld)(dependencies, unit, to)) {
        return null;
    }
    const action = (0, moveUnit_1.actionToTake)(dependencies, unit.player(), unit.actions(to, from));
    if (action === null) {
        return null;
    }
    if (action.constructor === Actions_1.CaptureCity) {
        return [action, 1];
    }
    if (action.constructor !== Actions_1.Attack ||
        !(0, attackOdds_1.fightsInRounds)(dependencies.ruleRegistry)) {
        return null;
    }
    const odds = (0, attackOdds_1.oddsWorthTaking)(dependencies, unit.player(), unit, to);
    return odds === null ? null : [action, odds];
};
// Whether `unit`, aboard a ship on `from`, would attack `to` or take it, with its attack for the turn still to make.
const wouldAssault = (dependencies, unit, to, from) => (0, traits_1.isA)(unit, Types_1.Land) &&
    !(0, exports.hasAssaulted)(dependencies, unit) &&
    assaultOn(dependencies, unit, to, from) !== null;
exports.wouldAssault = wouldAssault;
// The best attack or capture open to `unit` from the ship it's aboard, on the shore it's meant for (`shoreFor`): once a
//  turn.
const assaultFor = (dependencies, memory, unit) => {
    var _a;
    // In port it's on land, whatever it's aboard.
    if (!(0, traits_1.isA)(unit, Types_1.Land) ||
        !unit.tile().isWater() ||
        (0, exports.hasAssaulted)(dependencies, unit)) {
        return null;
    }
    const [best] = (0, shore_1.shoreFor)(dependencies, memory, unit, unit.tile())
        .map((tile) => assaultOn(dependencies, unit, tile, unit.tile()))
        .filter((found) => found !== null)
        .sort(([, a], [, b]) => b - a);
    return (_a = best === null || best === void 0 ? void 0 : best[0]) !== null && _a !== void 0 ? _a : null;
};
exports.assaultFor = assaultFor;
// Makes `action` (`assaultFor`), and notes that `unit` has had its attack for the turn.
const assault = (dependencies, unit, action) => {
    assaulted.set(unit, dependencies.turn.value());
    unit.action(action);
};
exports.assault = assault;
exports.default = exports.assaultFor;
//# sourceMappingURL=assault.js.map