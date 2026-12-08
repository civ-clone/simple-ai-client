"use strict";
// The ids of the rules this package registers that a rule set may want to name: to take one's place, or to hold.
Object.defineProperty(exports, "__esModule", { value: true });
exports.KNOWS_COMPUTER_PLAYERS_CITIES_RULE = exports.CROWDS_PERSON_SPACED_RULE = exports.CROWDS_PERSON_RULE = void 0;
/**
 * `SettlesHere`: above Chieftain, a computer player behind a person settles up against that person's city, as near as
 *  2 squares, on a site the better the nearer it is, as v474.05 has it (`Rules/Player/settles-here`).
 */
exports.CROWDS_PERSON_RULE = 'simple-ai-client:player/settles-here/person-ahead';
/**
 * `SettlesHere`: the same, no nearer than 4 squares (`Rules/Player/settles-here`'s `getSpacedRules`). For a rule set
 *  to register in the other's place.
 */
exports.CROWDS_PERSON_SPACED_RULE = 'simple-ai-client:player/settles-here/person-ahead-spaced';
/**
 * `KnowsCity`: a computer player knows where the other computer players' cities are, seen or not, as Civ1's do
 *  (`Rules/Player/knows-city`).
 */
exports.KNOWS_COMPUTER_PLAYERS_CITIES_RULE = 'simple-ai-client:player/knows-city/computer-players';
//# sourceMappingURL=RuleIds.js.map