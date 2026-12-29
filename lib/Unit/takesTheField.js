"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.takesTheField = void 0;
const Types_1 = require("@civ-clone/library-unit/Types");
const WarStrain_1 = require("@civ-clone/base-leader-personality/Rules/Player/WarStrain");
const traits_1 = require("@civ-clone/core-unit/traits");
const combine_1 = require("@civ-clone/base-leader-personality/lib/combine");
const inOwnCity = (dependencies, unit) => { var _a; return ((_a = dependencies.cityRegistry.getByTile(unit.tile())) === null || _a === void 0 ? void 0 : _a.player()) === unit.player(); };
const takesTheField = (dependencies, unit) => {
    const player = unit.player(), strain = (0, combine_1.sum)(dependencies.ruleRegistry, WarStrain_1.default, player);
    if (strain <= 0 || !(0, traits_1.isA)(unit, Types_1.Land) || !inOwnCity(dependencies, unit)) {
        return true;
    }
    const most = Math.floor(dependencies.cityRegistry.getByPlayer(player).length / strain + 1e-9);
    return (dependencies.unitRegistry
        .getByPlayer(player)
        .filter((other) => (0, traits_1.isA)(other, Types_1.Land) &&
        !inOwnCity(dependencies, other) &&
        other.attack().value() > other.defence().value()).length < most);
};
exports.takesTheField = takesTheField;
exports.default = exports.takesTheField;
//# sourceMappingURL=takesTheField.js.map