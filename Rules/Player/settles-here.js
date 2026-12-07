"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.CROWDING_SITE_SCORE = void 0;
const terrain_1 = require("../../lib/Civ1/terrain");
const CityRegistry_1 = require("@civ-clone/core-city/CityRegistry");
const ClientRegistry_1 = require("@civ-clone/core-client/ClientRegistry");
const GameDifficultyRegistry_1 = require("@civ-clone/core-difficulty/GameDifficultyRegistry");
const PlayerResearchRegistry_1 = require("@civ-clone/core-science/PlayerResearchRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const TerrainFeatureRegistry_1 = require("@civ-clone/core-terrain-feature/TerrainFeatureRegistry");
const AIClient_1 = require("@civ-clone/core-ai-client/AIClient");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const SettlesHere_1 = require("./SettlesHere");
const advanceCount_1 = require("@civ-clone/core-science/advanceCount");
const isHuman_1 = require("@civ-clone/civ1-difficulty/isHuman");
const level_1 = require("@civ-clone/civ1-difficulty/level");
// What a site up against a person's city has to score, against the usual threshold. Civ1's Settlers found a city on
//  a site scoring 8 that is `15 - score` or more from the nearest city; beside a person's city they're behind, on one
//  scoring 9 that is `14 - score` or more from it (civd `UNITAI.C`).
exports.CROWDING_SITE_SCORE = 9 / 8;
// Civ1: above Chieftain, the Settlers of a computer player that knows fewer advances than a person found a city where
//  they stand, close up against that person's city (civd `UNITAI.C`, the Settlers' second chance to found a city:
//  `cur_tier != 0`, the nearest city the person's, and `tech_count[player] < tech_count[civnow]`;
//  civ-clone/web-renderer#174). Only where they stand: such a square is never one they set out for.
//
// The computer players here don't weigh sites as Civ1's do, so the two differences are kept, not the numbers: the
//  site scores an eighth more than the usual threshold, and is one square nearer than a city is otherwise founded, so
//  no city is within 3 and each within 4 is such a person's. The advances are counted as the research costs count
//  them (`advanceCount`).
const getRules = (gameDifficultyRegistry = GameDifficultyRegistry_1.instance, clientRegistry = ClientRegistry_1.instance, playerResearchRegistry = PlayerResearchRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, cityRegistry = CityRegistry_1.instance, terrainFeatureRegistry = TerrainFeatureRegistry_1.instance) => {
    // A player with no research of its own to count, as the barbarians, is behind nobody.
    const advances = (player) => {
        try {
            return (0, advanceCount_1.advanceCount)(playerResearchRegistry.getByPlayer(player), ruleRegistry);
        }
        catch (error) {
            return null;
        }
    }, crowds = (player, city) => {
        if (!(0, isHuman_1.default)(city.player(), clientRegistry)) {
            return false;
        }
        const [ours, theirs] = [advances(player), advances(city.player())];
        return ours !== null && theirs !== null && ours < theirs;
    };
    return [
        new SettlesHere_1.default('simple-ai-client:player/settles-here/person-ahead', new Criterion_1.default(() => (0, level_1.levelOf)(gameDifficultyRegistry) !== 0), new Criterion_1.default((player) => !(0, isHuman_1.default)(player, clientRegistry)), 
        // And nothing more to ask in a game the computer plays alone.
        new Criterion_1.default(() => clientRegistry
            .entries()
            .some((client) => !(client instanceof AIClient_1.default))), 
        // The site first, the cheaper to ask: no city is looked up for it.
        new Criterion_1.default((player, tile) => (0, terrain_1.isCitySiteTerrain)(terrainFeatureRegistry, tile) &&
            (0, terrain_1.siteScore)(tile, player) >=
                (0, terrain_1.citySiteThreshold)(tile) * exports.CROWDING_SITE_SCORE), new Criterion_1.default((player, tile) => {
            let crowded = false;
            for (const near of (0, terrain_1.surroundingArea)(tile, terrain_1.CITY_SPACING)) {
                const city = cityRegistry.getByTile(near);
                if (city === null) {
                    continue;
                }
                // Within 3 as the squares round it are counted, diagonals too: not as the crow flies.
                if ((0, terrain_1.surroundingArea)(tile, terrain_1.CITY_SPACING - 1).includes(near) ||
                    !crowds(player, city)) {
                    return false;
                }
                crowded = true;
            }
            return crowded;
        }), new Effect_1.default(() => true)),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=settles-here.js.map