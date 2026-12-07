"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSpacedRules = exports.getRules = exports.crowdingSiteScore = exports.CROWDING_SITE_SCORE = void 0;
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
const RuleIds_1 = require("../../RuleIds");
const SettlesHere_1 = require("./SettlesHere");
const advanceCount_1 = require("@civ-clone/core-science/advanceCount");
const civ1Distance_1 = require("@civ-clone/civ1-world/lib/civ1Distance");
const isHuman_1 = require("@civ-clone/civ1-difficulty/isHuman");
const level_1 = require("@civ-clone/civ1-difficulty/level");
// What a site up against a person's city has to score at the least, against the usual threshold. Civ1's Settlers
//  found a city on a site scoring 8 that is `15 - score` or more from the nearest city; beside a person's city
//  they're behind, on one scoring 9 that is `14 - score` or more from it (civd `UNITAI.C`).
exports.CROWDING_SITE_SCORE = 9 / 8;
/**
 * What a site `distance` from the person's city has to score, against the usual threshold: Civ1's `score >= 9` and
 *  `score >= 14 - distance`, with its 8, the least a site is settled at, standing for our threshold. So nine eighths
 *  from 5 away, a quarter more at 4, and half as much again at 2.
 */
const crowdingSiteScore = (distance) => Math.max(9, 14 - distance) / 8;
exports.crowdingSiteScore = crowdingSiteScore;
// What both rules ask first: above Chieftain, a computer player's Settlers, in a game a person plays; and whether
//  `player` is behind `city`'s, a person.
const shared = (gameDifficultyRegistry, clientRegistry, playerResearchRegistry, ruleRegistry) => {
    // A player with no research of its own to count, as the barbarians, is behind nobody.
    const advances = (player) => {
        const [research, ...others] = playerResearchRegistry.getBy('player', player);
        return research === undefined || others.length > 0
            ? null
            : (0, advanceCount_1.advanceCount)(research, ruleRegistry);
    };
    return {
        criteria: [
            new Criterion_1.default(() => (0, level_1.levelOf)(gameDifficultyRegistry) !== 0),
            new Criterion_1.default((player) => !(0, isHuman_1.default)(player, clientRegistry)),
            // And nothing more to ask in a game the computer plays alone.
            new Criterion_1.default(() => clientRegistry
                .entries()
                .some((client) => !(client instanceof AIClient_1.default))),
        ],
        crowds: (player, city) => {
            if (!(0, isHuman_1.default)(city.player(), clientRegistry)) {
                return false;
            }
            const [ours, theirs] = [advances(player), advances(city.player())];
            return ours !== null && theirs !== null && ours < theirs;
        },
    };
};
/**
 * Civ1: above Chieftain, the Settlers of a computer player that knows fewer advances than a person found a city where
 *  they stand, close up against that person's city (civd `UNITAI.C`, the Settlers' second chance to found a city:
 *  `cur_tier != 0`, the nearest city the person's, more than 1 away, `tech_count[player] < tech_count[civnow]`, and
 *  the site scoring 9 and `14 - distance`; civ-clone/web-renderer#174). Only where they stand: such a square is never
 *  one they set out for.
 *
 * As v474.05 has it: the nearest city, as Civ1 measures (`civ1Distance`), is such a person's and 2 or more away, and
 *  the closer it is the better the site has to be (`crowdingSiteScore`). Where two cities are as near, both are such
 *  a person's (v474.05 takes the first it finds). The advances are counted as the research costs count them (`advanceCount`). The computer players here
 *  don't weigh sites as Civ1's do, so its scores are read against our threshold, not taken as they are.
 */
const getRules = (gameDifficultyRegistry = GameDifficultyRegistry_1.instance, clientRegistry = ClientRegistry_1.instance, playerResearchRegistry = PlayerResearchRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, cityRegistry = CityRegistry_1.instance, terrainFeatureRegistry = TerrainFeatureRegistry_1.instance) => {
    const { criteria, crowds } = shared(gameDifficultyRegistry, clientRegistry, playerResearchRegistry, ruleRegistry);
    return [
        new SettlesHere_1.default(RuleIds_1.CROWDS_PERSON_RULE, ...criteria, new Criterion_1.default((player, tile) => (0, terrain_1.isCitySiteTerrain)(terrainFeatureRegistry, tile)), new Criterion_1.default((player, tile) => {
            let nearest = [], distance = Infinity;
            cityRegistry.entries().forEach((city) => {
                if (city.destroyed() || city.tile().map() !== tile.map()) {
                    return;
                }
                const away = (0, civ1Distance_1.civ1Distance)(tile, city.tile());
                if (away < distance) {
                    [nearest, distance] = [[city], away];
                }
                else if (away === distance) {
                    nearest.push(city);
                }
            });
            return (distance > 1 &&
                nearest.length > 0 &&
                nearest.every((city) => crowds(player, city)) &&
                // The land as the world was made, as v474.05 reads it here (`help_probe(2, x + 80, y + 50)`): what the
                //  person has built round their city makes it no better a site.
                (0, terrain_1.bareSiteScore)(tile, player, ruleRegistry) >=
                    (0, terrain_1.citySiteThreshold)(tile) * (0, exports.crowdingSiteScore)(distance));
        }), new Effect_1.default(() => true)),
    ];
};
exports.getRules = getRules;
/**
 * The same, keeping to the spacing the computer players' cities otherwise keep, less a square: no city within 3, each
 *  within 4 such a person's, and the site scoring nine eighths of the threshold. Not registered here: a rule set has
 *  it take the other's place (Civ1 Enhanced's, on to start with).
 */
const getSpacedRules = (gameDifficultyRegistry = GameDifficultyRegistry_1.instance, clientRegistry = ClientRegistry_1.instance, playerResearchRegistry = PlayerResearchRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance, cityRegistry = CityRegistry_1.instance, terrainFeatureRegistry = TerrainFeatureRegistry_1.instance) => {
    const { criteria, crowds } = shared(gameDifficultyRegistry, clientRegistry, playerResearchRegistry, ruleRegistry);
    return [
        new SettlesHere_1.default(RuleIds_1.CROWDS_PERSON_SPACED_RULE, ...criteria, new Criterion_1.default((player, tile) => (0, terrain_1.isCitySiteTerrain)(terrainFeatureRegistry, tile)), new Criterion_1.default((player, tile) => {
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
        }), 
        // The land last, the dearest to ask: only of a site that is up against a person's city.
        new Criterion_1.default((player, tile) => (0, terrain_1.bareSiteScore)(tile, player, ruleRegistry) >=
            (0, terrain_1.citySiteThreshold)(tile) * exports.CROWDING_SITE_SCORE), new Effect_1.default(() => true)),
    ];
};
exports.getSpacedRules = getSpacedRules;
exports.default = exports.getRules;
//# sourceMappingURL=settles-here.js.map