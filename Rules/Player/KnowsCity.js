"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KnowsCity = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
// Whether a computer player knows of a city it has never seen: a rule set says when (`lib/Player/knownCities`). Any
//  match that says so is enough; with no rule, it knows only what it has seen.
class KnowsCity extends Rule_1.default {
}
exports.KnowsCity = KnowsCity;
exports.default = KnowsCity;
//# sourceMappingURL=KnowsCity.js.map