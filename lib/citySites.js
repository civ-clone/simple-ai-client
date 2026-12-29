"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enoughWorkersWithout = exports.withCitySites = exports.siteAt = void 0;
// Generic: city sites as the rule set judges them (base-strategy-ai's `CitySite` rules), for a rule set that has any.
//  With none (Civ1), every judgement is the `Knowledge`'s own, as it always was.
const terrainWork_1 = require("@civ-clone/base-strategy-terrain-work/lib/Unit/terrainWork");
const CitySite_1 = require("@civ-clone/base-strategy-ai/Rules/CitySite");
const CanFoundCity_1 = require("@civ-clone/core-city/Rules/CanFoundCity");
// What the rule set makes of `tile` as a site for `player`, or `null` where it's none: also where a `CanFoundCity`
//  rule refuses the player (another's territory, with Culture).
const siteAt = ({ ruleRegistry }, player, tile) => {
    const site = (0, CitySite_1.citySiteWorth)(ruleRegistry, player, tile);
    return site !== null &&
        ruleRegistry
            .process(CanFoundCity_1.default, tile, player)
            .every((allowed) => allowed)
        ? { tile, ...site }
        : null;
};
exports.siteAt = siteAt;
// `knowledge` with the rule set's own answer to whether a tile is a city site, where it has one. A `crowded` site
//  counts only where `crowded` says so: always, if not given.
const withCitySites = (knowledge, crowded = () => true) => ({
    ...knowledge,
    shouldBuildCity: (dependencies, player, tile) => {
        if (!(0, CitySite_1.judgesCitySites)(dependencies.ruleRegistry)) {
            return knowledge.shouldBuildCity(dependencies, player, tile);
        }
        const site = (0, exports.siteAt)(dependencies, player, tile);
        return (site !== null && (!site.crowded || crowded(dependencies, player, tile)));
    },
});
exports.withCitySites = withCitySites;
// Whether the player has the terrain workers it wants without any on `tile`: those it's short of don't leave the land for
//  a `crowded` site they happen to stand on.
const enoughWorkersWithout = (policy) => (dependencies, player, tile) => [
    ...(0, terrainWork_1.terrainJobs)(dependencies.memoryRegistry.memoryFor(player)).keys(),
].filter((worker) => worker.tile() !== tile).length >=
    policy.workersWanted(dependencies, player);
exports.enoughWorkersWithout = enoughWorkersWithout;
exports.default = exports.withCitySites;
//# sourceMappingURL=citySites.js.map