"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAttacker = void 0;
const Types_1 = require("@civ-clone/library-unit/Types");
const traits_1 = require("@civ-clone/core-unit/traits");
const Attacker_1 = require("@civ-clone/base-strategy-ai/Rules/Attacker");
// Generic: whether a land unit is one to attack with: what the rule set says of its type (`Attacker`), or with no such rule,
//  whether it attacks better than it defends.
const isAttacker = (unit, ruleRegistry) => (0, traits_1.isA)(unit, Types_1.Land) &&
    (0, Attacker_1.isAttackerBy)(ruleRegistry, unit.constructor, unit.attack().value(), unit.defence().value());
exports.isAttacker = isAttacker;
exports.default = exports.isAttacker;
//# sourceMappingURL=isAttacker.js.map