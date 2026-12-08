"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.UNSEEN_CITIES_KNOWN_AFTER = void 0;
const ClientRegistry_1 = require("@civ-clone/core-client/ClientRegistry");
const GameDifficultyRegistry_1 = require("@civ-clone/core-difficulty/GameDifficultyRegistry");
const Turn_1 = require("@civ-clone/core-turn-based-game/Turn");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const RuleIds_1 = require("../../RuleIds");
const KnowsCity_1 = require("./KnowsCity");
const isHuman_1 = require("@civ-clone/civ1-difficulty/isHuman");
const level_1 = require("@civ-clone/civ1-difficulty/level");
// When the turns played times the level passes this, the computer players know where a person's cities are.
exports.UNSEEN_CITIES_KNOWN_AFTER = 200;
// Civ1: a computer player counts a person's city it has never seen among its targets once the turns played times the
//  level (0, Chieftain, to 4, Emperor) is over 200: from turn 202 on Warlord, 102 on Prince, 68 on King and 52 on
//  Emperor, and never on Chieftain (civd `UNITAI.C`, the cities added with `add_target`; civ-clone/web-renderer#174).
//  Civ1 counts its turns from 0 (`turn_tick`), so its count is one less than the game's turn.
const getRules = (turn = Turn_1.instance, gameDifficultyRegistry = GameDifficultyRegistry_1.instance, clientRegistry = ClientRegistry_1.instance) => [
    new KnowsCity_1.default('simple-ai-client:player/knows-city/person', new Criterion_1.default(() => (turn.value() - 1) * (0, level_1.levelOf)(gameDifficultyRegistry) >
        exports.UNSEEN_CITIES_KNOWN_AFTER), new Criterion_1.default((player, city) => (0, isHuman_1.default)(city.player(), clientRegistry)), new Effect_1.default(() => true)),
    // Civ1: the computer players know where each other's cities are from the first turn, on every level: the same
    //  line counts any city that isn't the person's among a computer player's targets, seen or not (civd `UNITAI.C`,
    //  `civnow != townbuf[i].owner`; civ-clone/web-renderer#1687). Not for a person's own units, which are moved by
    //  these strategies when automated.
    new KnowsCity_1.default(RuleIds_1.KNOWS_COMPUTER_PLAYERS_CITIES_RULE, new Criterion_1.default((player) => !(0, isHuman_1.default)(player, clientRegistry)), new Criterion_1.default((player, city) => !(0, isHuman_1.default)(city.player(), clientRegistry)), new Effect_1.default(() => true)),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=knows-city.js.map