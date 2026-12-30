"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mayExplore = exports.takesTheField = void 0;
const Types_1 = require("@civ-clone/library-unit/Types");
const WarStrain_1 = require("@civ-clone/base-leader-personality/Rules/Player/WarStrain");
const traits_1 = require("@civ-clone/core-unit/traits");
const overseas_1 = require("./overseas");
const combine_1 = require("@civ-clone/base-leader-personality/lib/combine");
const inOwnCity = (dependencies, unit) => { var _a; return ((_a = dependencies.cityRegistry.getByTile(unit.tile())) === null || _a === void 0 ? void 0 : _a.player()) === unit.player(); };
// A land unit that attacks better than it defends.
const isAttacker = (unit) => (0, traits_1.isA)(unit, Types_1.Land) && unit.attack().value() > unit.defence().value();
const takesTheField = (dependencies, unit) => {
    const player = unit.player(), strain = (0, combine_1.sum)(dependencies.ruleRegistry, WarStrain_1.default, player);
    if (strain <= 0 || !(0, traits_1.isA)(unit, Types_1.Land)) {
        return true;
    }
    const most = Math.floor(dependencies.cityRegistry.getByPlayer(player).length / strain + 1e-9), { passengers } = (0, overseas_1.overseasStateFor)(dependencies.memoryRegistry.memoryFor(player)), 
    // In the registry's order, so that with more out than there may be, the same ones carry on each time they ask.
    out = dependencies.unitRegistry
        .getByPlayer(player)
        .filter((other) => {
        var _a;
        return isAttacker(other) &&
            (!inOwnCity(dependencies, other) ||
                ((_a = passengers.get(other)) === null || _a === void 0 ? void 0 : _a.role) === 'invader');
    }), place = out.indexOf(unit);
    return (place === -1 ? out.length : place) < most;
};
exports.takesTheField = takesTheField;
// Whether a unit may go exploring: any but an attacker there are enough out of already.
const mayExplore = (dependencies, unit) => !isAttacker(unit) || (0, exports.takesTheField)(dependencies, unit);
exports.mayExplore = mayExplore;
exports.default = exports.takesTheField;
//# sourceMappingURL=takesTheField.js.map