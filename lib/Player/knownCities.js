"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.knowsCity = exports.knowsUnseen = void 0;
const KnowsCity_1 = require("../../Rules/Player/KnowsCity");
// Whether a rule says `player` knows of `city`, seen or not.
const knowsUnseen = (dependencies, player, city) => dependencies.ruleRegistry
    .process(KnowsCity_1.default, player, city)
    .some((known) => known);
exports.knowsUnseen = knowsUnseen;
const knowsCity = (dependencies, player, city) => dependencies.playerWorldRegistry.getByPlayer(player).includes(city.tile()) ||
    (0, exports.knowsUnseen)(dependencies, player, city);
exports.knowsCity = knowsCity;
exports.default = exports.knowsCity;
//# sourceMappingURL=knownCities.js.map