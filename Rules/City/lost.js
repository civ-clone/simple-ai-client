"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const ClientRegistry_1 = require("@civ-clone/core-client/ClientRegistry");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Lost_1 = require("@civ-clone/core-city/Rules/Lost");
const SimpleAIClient_1 = require("../../SimpleAIClient");
// The AI that lost a city is told, once, whether it was taken or destroyed, and by whom (civ-clone/web-renderer#627): a
//  size 1 city razed in its capture is the old owner's loss, to avenge, and never a city to liberate, nor the
//  capturer's loss.
const getRules = (clientRegistry = ClientRegistry_1.instance) => [
    new Lost_1.default('simple-ai-client:city/lost/tell-the-client', new Criterion_1.default((city, player) => clientRegistry.getByPlayer(player) instanceof SimpleAIClient_1.default), new Effect_1.default((city, player, by, cause, destroyed) => clientRegistry.getByPlayer(player).cityLost(city, by, destroyed))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=lost.js.map