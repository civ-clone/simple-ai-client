"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.strikeWorthTaking = exports.leavesAlone = exports.oddsWorthTaking = exports.oddsWanted = exports.attackOddsAgainst = exports.attackOdds = exports.defenderFor = exports.fightsInRounds = exports.DEFEND_CITY_ODDS = exports.ATTACK_ODDS = exports.ODDS_STRENGTH_SCALE = void 0;
// Generic: the chance an attack wins, for a ruleset whose battles are fought in rounds (a `CombatResolver` rule is
//  registered, as base-combat-rounds' is in Civ2). Without one, `Attack` keeps its single roll and `scoreUnitMove`
//  keeps comparing strengths as it always has, so a game with no resolver (Civ1) never comes here.
const rounds_1 = require("@civ-clone/base-combat-rounds/lib/rounds");
const AttackConfidence_1 = require("@civ-clone/base-leader-personality/Rules/Player/AttackConfidence");
const CombatResolver_1 = require("@civ-clone/core-unit/Rules/CombatResolver");
const DefenderRank_1 = require("@civ-clone/core-unit/Rules/DefenderRank");
const OddsWanted_1 = require("@civ-clone/base-leader-personality/Rules/Player/OddsWanted");
const CombatModifiers_1 = require("@civ-clone/base-combat-rounds/lib/CombatModifiers");
const combatRoundsRules_1 = require("@civ-clone/base-combat-rounds/lib/combatRoundsRules");
const combine_1 = require("@civ-clone/base-leader-personality/lib/combine");
const strength_1 = require("@civ-clone/core-unit/strength");
// The steps a strength of 1 is rolled in. base-combat-rounds leaves the scale to the ruleset's resolver and doesn't
//  say what it is, so the odds are worked out at 8 steps to 1, Civilization II's (`unit_attack_strength`). Another
//  scale moves the odds only through ties, which go to the defender.
exports.ODDS_STRENGTH_SCALE = 8;
// The odds a unit attacks at: a little better than even, so a battle it's sent into is one it expects to win.
exports.ATTACK_ODDS = 0.6;
// The odds a unit attacks at when the enemy stands next to one of its player's cities: the alternative is the enemy
//  attacking the city, so a fair chance is worth taking.
exports.DEFEND_CITY_ODDS = 0.25;
// Whether battles are fought in rounds: a `CombatResolver` rule is registered.
const fightsInRounds = (ruleRegistry) => ruleRegistry.get(CombatResolver_1.default).length > 0;
exports.fightsInRounds = fightsInRounds;
// The unit on `tile` that would defend against `attacker`, and the strengths they'd fight at, as `Attack` chooses it:
//  the best `DefenderRank` score when there are such rules, otherwise the strongest defence. Equal scores keep the
//  square's order.
const defenderFor = (ruleRegistry, attacker, tileUnits) => {
    var _a;
    const ranked = ruleRegistry.get(DefenderRank_1.default).length > 0;
    return ((_a = tileUnits
        .map((candidate) => {
        const [attack, defence] = (0, strength_1.default)(attacker, candidate, ruleRegistry);
        if (!ranked) {
            return [[candidate, attack, defence], defence.value()];
        }
        const answer = ruleRegistry
            .process(DefenderRank_1.default, attacker, candidate, attack, defence)
            .find((score) => score !== undefined), score = answer === undefined ? defence.value() : answer;
        return [
            [candidate, attack, defence],
            Number.isNaN(score) ? -Infinity : score,
        ];
    })
        .sort(([, a], [, b]) => (a === b ? 0 : b > a ? 1 : -1))
        .map(([candidate]) => candidate)[0]) !== null && _a !== void 0 ? _a : null);
};
exports.defenderFor = defenderFor;
// The chance `attacker` beats whichever unit defends `tile`, from the terms the battle would be fought at (strengths
//  after the ruleset's `CombatModifiers`, the attack scaled by the moves it has left, and both sides' firepower) and
//  the hit points each has left. 0 with no one there to fight.
const attackOdds = (dependencies, attacker, tile) => {
    const { ruleRegistry } = dependencies, defending = (0, exports.defenderFor)(ruleRegistry, attacker, dependencies.unitRegistry.getByTile(tile));
    if (defending === null) {
        return 0;
    }
    const [defender, attack, defence] = defending, terms = (0, CombatModifiers_1.applyCombatModifiers)(ruleRegistry, attacker, defender, (0, combatRoundsRules_1.combatTerms)(attacker, defender, attack, defence, Math.min(1, attacker.moves().value()))), [attackerHitPoints] = attacker.hitPoints(), [defenderHitPoints] = defender.hitPoints();
    return (0, rounds_1.combatOdds)((0, rounds_1.rollRange)(terms.attack, exports.ODDS_STRENGTH_SCALE), (0, rounds_1.rollRange)(terms.defence, exports.ODDS_STRENGTH_SCALE), attackerHitPoints, defenderHitPoints, Math.max(0, terms.attackerFirepower), Math.max(0, terms.defenderFirepower));
};
exports.attackOdds = attackOdds;
// The odds `player` attacks `other`'s units at: `ATTACK_ODDS`, as its leader sees them (`AttackConfidence`) and by how
//  good a chance it wants (`OddsWanted`). A bold leader takes a battle a cautious one would leave
//  (civ-clone/web-renderer#2361).
const attackOddsAgainst = (dependencies, player, other) => other === null
    ? exports.ATTACK_ODDS
    : (exports.ATTACK_ODDS * (0, combine_1.product)(dependencies.ruleRegistry, OddsWanted_1.default, player)) /
        (0, combine_1.product)(dependencies.ruleRegistry, AttackConfidence_1.default, player, other);
exports.attackOddsAgainst = attackOddsAgainst;
// The odds `player` attacks `tile` at (`attackOddsAgainst` whoever holds it), or `DEFEND_CITY_ODDS` when the enemy
//  there is next to one of its cities, if those are lower. Those too are by how good a chance its leader wants
//  (`OddsWanted`): a cautious one's units stay behind the walls where a bold one's go out to meet the enemy.
const oddsWanted = (dependencies, player, tile) => {
    var _a, _b;
    const wanted = (0, exports.attackOddsAgainst)(dependencies, player, (_b = (_a = dependencies.unitRegistry.getByTile(tile)[0]) === null || _a === void 0 ? void 0 : _a.player()) !== null && _b !== void 0 ? _b : null);
    return tile
        .getNeighbours()
        .some((neighbour) => { var _a; return ((_a = dependencies.cityRegistry.getByTile(neighbour)) === null || _a === void 0 ? void 0 : _a.player()) === player; })
        ? Math.min(exports.DEFEND_CITY_ODDS *
            (0, combine_1.product)(dependencies.ruleRegistry, OddsWanted_1.default, player), wanted)
        : wanted;
};
exports.oddsWanted = oddsWanted;
// The odds of `unit`'s attack on `tile`, or `null` where they're worse than its player wants (`oddsWanted`).
const oddsWorthTaking = (dependencies, player, unit, tile) => {
    const odds = (0, exports.attackOdds)(dependencies, unit, tile);
    return odds < (0, exports.oddsWanted)(dependencies, player, tile) ? null : odds;
};
exports.oddsWorthTaking = oddsWorthTaking;
// Whether `unit` leaves the enemy on `tile` be, as its leader wants a better chance than most (`attackOddsAgainst` above
//  `ATTACK_ODDS`) and it hasn't one: sent there, it would only refuse the battle on arrival and stand beside it. Never
//  for any other leader's, or where battles are a single roll, which go for the nearest as they always have.
const leavesAlone = (dependencies, unit, tile) => {
    var _a, _b;
    return (0, exports.fightsInRounds)(dependencies.ruleRegistry) &&
        (0, exports.attackOddsAgainst)(dependencies, unit.player(), (_b = (_a = dependencies.unitRegistry.getByTile(tile)[0]) === null || _a === void 0 ? void 0 : _a.player()) !== null && _b !== void 0 ? _b : null) > exports.ATTACK_ODDS &&
        (0, exports.oddsWorthTaking)(dependencies, unit.player(), unit, tile) === null;
};
exports.leavesAlone = leavesAlone;
// Whether a planned strike by `unit`, a ship or an aircraft, on whoever holds `tile` is one its leader would take
//  (`attackOddsAgainst`). Not at the lower odds of `oddsWanted` beside one of its cities: it's sent there from afar.
const strikeWorthTaking = (dependencies, unit, tile) => {
    var _a, _b;
    return (0, exports.attackOdds)(dependencies, unit, tile) >=
        (0, exports.attackOddsAgainst)(dependencies, unit.player(), (_b = (_a = dependencies.unitRegistry.getByTile(tile)[0]) === null || _a === void 0 ? void 0 : _a.player()) !== null && _b !== void 0 ? _b : null);
};
exports.strikeWorthTaking = strikeWorthTaking;
exports.default = exports.attackOdds;
//# sourceMappingURL=attackOdds.js.map