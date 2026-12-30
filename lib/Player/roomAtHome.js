"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roomAtHome = void 0;
const CitySite_1 = require("@civ-clone/base-strategy-ai/Rules/CitySite");
const explorers_1 = require("../City/explorers");
/**
 * Whether `player` knows of a site for another city on a landmass it already has one on. Only the sites on the survey's
 *  board count, so not one its Settlers are already heading for, and not one the rule set calls `crowded`: land it takes
 *  for full, where a city may still squeeze in.
 */
const roomAtHome = (dependencies, player) => {
    const sites = dependencies.memoryRegistry.memoryFor(player).targets.goodSitesForCities;
    if (sites.length === 0) {
        return false;
    }
    const turn = dependencies.turn.value(), landmasses = new Set(dependencies.cityRegistry
        .getByPlayer(player)
        .map((city) => (0, explorers_1.continentOf)(turn, city.tile())));
    return sites.some((site) => {
        var _a;
        return [...landmasses].some((landmass) => landmass.has(site)) && !((_a = (0, CitySite_1.citySiteWorth)(dependencies.ruleRegistry, player, site)) === null || _a === void 0 ? void 0 : _a.crowded);
    });
};
exports.roomAtHome = roomAtHome;
exports.default = exports.roomAtHome;
//# sourceMappingURL=roomAtHome.js.map