"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.holdsAttackersBack = exports.mayExplore = exports.takesTheField = void 0;
const Types_1 = require("@civ-clone/library-unit/Types");
const WarStrain_1 = require("@civ-clone/base-leader-personality/Rules/Player/WarStrain");
const traits_1 = require("@civ-clone/core-unit/traits");
const overseas_1 = require("./overseas");
const reachable_1 = require("@civ-clone/base-strategy-ai/lib/Unit/reachable");
const combine_1 = require("@civ-clone/base-leader-personality/lib/combine");
const inOwnCity = (dependencies, unit) => { var _a; return ((_a = dependencies.cityRegistry.getByTile(unit.tile())) === null || _a === void 0 ? void 0 : _a.player()) === unit.player(); };
// A land unit that attacks better than it defends.
const isAttacker = (unit) => (0, traits_1.isA)(unit, Types_1.Land) && unit.attack().value() > unit.defence().value();
// Whether `unit` could walk back to one of its player's cities.
const hasWayBack = (dependencies, unit) => {
    const reachable = (0, reachable_1.default)(unit, dependencies.turn.value());
    return (reachable === null ||
        dependencies.cityRegistry
            .getByPlayer(unit.player())
            .some((city) => reachable.has(city.tile())));
};
// How many attackers `player` may have out at once.
const mostOut = (dependencies, player) => {
    const strain = (0, combine_1.sum)(dependencies.ruleRegistry, WarStrain_1.default, player);
    return strain <= 0
        ? Infinity
        : Math.floor(dependencies.cityRegistry.getByPlayer(player).length / strain + 1e-9);
};
const takesTheField = (dependencies, unit) => {
    const player = unit.player(), most = mostOut(dependencies, player);
    if (most === Infinity || !(0, traits_1.isA)(unit, Types_1.Land)) {
        return true;
    }
    const { passengers } = (0, overseas_1.overseasStateFor)(dependencies.memoryRegistry.memoryFor(player)), 
    // In the registry's order, so that with more out than there may be, the same ones carry on each time they ask. Not
    //  those dug in away from the player's cities: they aren't going anywhere.
    out = dependencies.unitRegistry
        .getByPlayer(player)
        .filter((other) => (passengers.has(other) ||
        (!inOwnCity(dependencies, other) &&
            (other === unit || other.busy() === null))) &&
        isAttacker(other)), place = out.indexOf(unit);
    return ((place === -1 ? out.length : place) < most ||
        (!inOwnCity(dependencies, unit) && !hasWayBack(dependencies, unit)));
};
exports.takesTheField = takesTheField;
// Whether a unit may go exploring: any but an attacker there are enough out of already.
const mayExplore = (dependencies, unit) => (0, exports.takesTheField)(dependencies, unit) || !isAttacker(unit);
exports.mayExplore = mayExplore;
// Whether `player`'s leader is weary enough of war to keep some of its attackers at home.
const holdsAttackersBack = (dependencies, player) => {
    const most = mostOut(dependencies, player);
    return (most !== Infinity &&
        dependencies.unitRegistry.getByPlayer(player).filter(isAttacker).length >
            most);
};
exports.holdsAttackersBack = holdsAttackersBack;
exports.default = exports.takesTheField;
//# sourceMappingURL=takesTheField.js.map