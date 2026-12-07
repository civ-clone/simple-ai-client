"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettlesHere = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
// Whether a computer player's Settlers found a city on the square they stand on, though it isn't a site they would
//  set out for (`Knowledge#shouldBuildCity`): a rule set says when (`Strategies/Unit/SettleHere`). Any match that says so is
//  enough; with no rule, they found cities only on the sites they look for.
class SettlesHere extends Rule_1.default {
}
exports.SettlesHere = SettlesHere;
exports.default = SettlesHere;
//# sourceMappingURL=SettlesHere.js.map