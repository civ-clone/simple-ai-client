"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cityGovernmentTerm = exports.playerGovernmentTerm = exports.isGovernment = exports.governmentOf = void 0;
// Generic: what the player's government does, as the rule set numbers it (base-government-terms' `GovernmentTerms`),
//  for the policies that otherwise use Civ1's numbers. Each reader answers `undefined` where the rule set gives no such
//  term (Civ1 registers none), so its caller keeps its own.
const terms_1 = require("@civ-clone/base-government-terms/lib/terms");
// The class of `player`'s government now, or `null` with none (or no record of one).
const governmentOf = (dependencies, player) => {
    // Asked of every city many times a turn, so not by way of `getByPlayer`, which throws where there's none: that costs far
    //  more than the answer, and a rule set without governments (Civ IV's) never has one.
    const [playerGovernment] = dependencies.playerGovernmentRegistry.getBy('player', player);
    return playerGovernment === undefined
        ? null
        : (0, terms_1.currentGovernment)(playerGovernment);
};
exports.governmentOf = governmentOf;
// Whether `GovernmentType` is one of `types`: never with none, as a player has under a rule set without governments.
const isGovernment = (GovernmentType, ...types) => GovernmentType !== null &&
    types.some((type) => GovernmentType === type ||
        Object.prototype.isPrototypeOf.call(type, GovernmentType));
exports.isGovernment = isGovernment;
// The term `key` of the government `player` has now, or `undefined`.
const playerGovernmentTerm = (dependencies, player, key) => {
    const GovernmentType = (0, exports.governmentOf)(dependencies, player);
    return GovernmentType === null
        ? undefined
        : (0, terms_1.governmentTerm)(dependencies.ruleRegistry, GovernmentType, key);
};
exports.playerGovernmentTerm = playerGovernmentTerm;
// The term `key` of the government `city`'s player has now, or `undefined`.
const cityGovernmentTerm = (dependencies, city, key) => (0, exports.playerGovernmentTerm)(dependencies, city.player(), key);
exports.cityGovernmentTerm = cityGovernmentTerm;
//# sourceMappingURL=terms.js.map