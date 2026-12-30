"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roomAtHome = exports.foundersAtHome = void 0;
const FoundsCities_1 = require("@civ-clone/base-unit-trait-founds-cities/FoundsCities");
const CitySite_1 = require("@civ-clone/base-strategy-ai/Rules/CitySite");
const explorers_1 = require("../City/explorers");
// Every landmass `player` has a city on.
const homelands = (dependencies, player) => {
    const turn = dependencies.turn.value();
    return [
        ...new Set(dependencies.cityRegistry
            .getByPlayer(player)
            .map((city) => (0, explorers_1.continentOf)(turn, city.tile()))),
    ];
};
/**
 * How many units that can found a city `player` has on a landmass it has a city on: not the ones at sea, or landed where
 *  it has none yet, who have a city of their own to go to.
 */
const foundersAtHome = (dependencies, player) => {
    const landmasses = homelands(dependencies, player);
    return dependencies.unitRegistry
        .getByPlayer(player)
        .filter((unit) => unit.hasTrait(FoundsCities_1.default) &&
        landmasses.some((landmass) => landmass.has(unit.tile()))).length;
};
exports.foundersAtHome = foundersAtHome;
/**
 * Whether `player` knows of a site for another city on a landmass it already has one on. Only the sites on the survey's
 *  board count, so not one its Settlers are already heading for. Where the rule set judges sites, nor does one it calls
 *  `crowded`, land it takes for full, where a city may still squeeze in, or one that a city founded since the survey has
 *  spoilt.
 */
const roomAtHome = (dependencies, player) => {
    const sites = dependencies.memoryRegistry.memoryFor(player).targets.goodSitesForCities;
    if (sites.length === 0) {
        return false;
    }
    const { ruleRegistry } = dependencies, landmasses = homelands(dependencies, player), judged = (0, CitySite_1.judgesCitySites)(ruleRegistry), isRoomy = (site) => { var _a; return !judged || ((_a = (0, CitySite_1.citySiteWorth)(ruleRegistry, player, site)) === null || _a === void 0 ? void 0 : _a.crowded) === false; };
    return sites.some((site) => landmasses.some((landmass) => landmass.has(site)) &&
        isRoomy(site));
};
exports.roomAtHome = roomAtHome;
exports.default = exports.roomAtHome;
//# sourceMappingURL=roomAtHome.js.map