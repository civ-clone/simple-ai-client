"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.baseYieldOf = void 0;
// Generic: what a type of unit is like before anything modifies it, for judging a unit a city might build.
const Yield_1 = require("@civ-clone/core-unit/Rules/Yield");
// The value of a unit type's `YieldType` (`Attack`, `Defence`) by the ruleset's `BaseYield` rules.
const baseYieldOf = (dependencies, UnitType, YieldType) => (0, Yield_1.baseYield)(dependencies.ruleRegistry, UnitType, new YieldType()).value();
exports.baseYieldOf = baseYieldOf;
exports.default = exports.baseYieldOf;
//# sourceMappingURL=unitType.js.map