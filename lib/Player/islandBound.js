"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.looksToSea = exports.SEA_LOOKING_SITES = exports.islandBound = void 0;
const explorers_1 = require("../City/explorers");
const explored_1 = require("./explored");
const overseas_1 = require("../Unit/overseas");
const SeaAmbition_1 = require("@civ-clone/base-leader-personality/Rules/Player/SeaAmbition");
const combine_1 = require("@civ-clone/base-leader-personality/lib/combine");
// Whether `player` has cities, every one of them on a landmass it has explored with no site for a city left on it: none
//  on the survey's board, and none its units are heading for. False before it has a city or has surveyed, and false
//  again as soon as it has a city on land with room, so its usual priorities come back by themselves. Worked out afresh
//  each time: the board, its cities and what it knows all change during a turn.
const islandBound = (dependencies, knowledge, player, memory) => {
    if (memory.surveyedTurn === null) {
        return false;
    }
    const turn = dependencies.turn.value(), cities = dependencies.cityRegistry.getByPlayer(player);
    if (cities.length === 0) {
        return false;
    }
    const landmasses = [
        ...new Set(cities.map((city) => (0, explorers_1.continentOf)(turn, city.tile()))),
    ], onLandmasses = (tile) => landmasses.some((landmass) => landmass.has(tile));
    if (memory.targets.goodSitesForCities.some(onLandmasses)) {
        return false;
    }
    const heading = (0, explored_1.claimed)(memory);
    if (heading.some((tile) => onLandmasses(tile) &&
        dependencies.cityRegistry.getByTile(tile) === null &&
        knowledge.shouldBuildCity(dependencies, player, tile))) {
        return false;
    }
    return landmasses.every((landmass) => (0, explored_1.explored)(dependencies, player, memory, landmass, heading));
};
exports.islandBound = islandBound;
// How many sites `SCARCE_SITES` is multiplied by, for each whole 1 of a leader's `SeaAmbition` above 1.
exports.SEA_LOOKING_SITES = 4;
// Whether `player`'s leader, a seafarer (`SeaAmbition` above 1, civ-clone/web-renderer#2361), is already looking to
//  the sea for room: it has explored the landmasses it has cities on, and they have fewer sites left than `SCARCE_SITES`
//  × `SEA_LOOKING_SITES` for each whole 1 of its ambition above 1, so 12 at 1.5 and none at all at 1 or below. The more
//  of a seafarer, the sooner. While it is, it researches its way to a transport as a player bound to its land does.
//  Unexplored land might hold any number of sites: counting only those it had seen, a seafarer looked to the sea from
//  its first turn, and founded fewer cities at home. False before it has a city or has surveyed.
const looksToSea = (dependencies, player, memory) => {
    const ambition = (0, combine_1.product)(dependencies.ruleRegistry, SeaAmbition_1.default, player);
    if (ambition <= 1 || memory.surveyedTurn === null) {
        return false;
    }
    const turn = dependencies.turn.value(), landmasses = [
        ...new Set(dependencies.cityRegistry
            .getByPlayer(player)
            .map((city) => (0, explorers_1.continentOf)(turn, city.tile()))),
    ];
    if (landmasses.length === 0 ||
        memory.targets.goodSitesForCities.filter((tile) => landmasses.some((landmass) => landmass.has(tile))).length >=
            overseas_1.SCARCE_SITES * exports.SEA_LOOKING_SITES * (ambition - 1)) {
        return false;
    }
    const heading = (0, explored_1.claimed)(memory);
    return landmasses.every((landmass) => (0, explored_1.explored)(dependencies, player, memory, landmass, heading));
};
exports.looksToSea = looksToSea;
exports.default = exports.islandBound;
//# sourceMappingURL=islandBound.js.map