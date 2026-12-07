"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = void 0;
const captured_1 = require("./Rules/City/captured");
const settles_here_1 = require("./Rules/Player/settles-here");
const destroyed_1 = require("./Rules/City/destroyed");
const defeated_1 = require("./Rules/Unit/defeated");
const knows_city_1 = require("./Rules/Player/knows-city");
const core_game_1 = require("@civ-clone/core-game");
const governmentAvailable_1 = require("./lib/Events/governmentAvailable");
const register = (game) => {
    game.rules.register(...(0, captured_1.default)(game.units, game.clients), ...(0, settles_here_1.default)(game.difficulty, game.clients, game.playerResearch, game.rules, game.cities, game.terrainFeatures), ...(0, defeated_1.default)(game.units, game.clients), ...(0, destroyed_1.default)(game.units, game.clients), ...(0, knows_city_1.default)(game.turn, game.difficulty, game.clients));
    // Not a rule: the offer of a revolution is an engine event.
    (0, governmentAvailable_1.default)(game.engine, game.clients);
};
exports.register = register;
// The plugin loader imports each package for this side effect. Until it passes
// a `Game` of its own, dropping it would produce a game with silently absent
// rules — no error, just wrong behaviour.
(0, exports.register)(core_game_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map