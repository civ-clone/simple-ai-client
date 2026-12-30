"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scoreUnitMove = exports.takesPartnersCity = exports.takesAlliedRepair = exports.offersAlliedRepair = exports.ALLIED_REPAIR_SCORE = void 0;
// Generic: how good a move to `tile` looks for `unit`, for the move executor's greedy step. Below 0 rules it out. The
//  exploring terms are `base-strategy-explore`'s, added in the order they always were around the others.
const carriesUnits_1 = require("./carriesUnits");
const overseas_1 = require("./overseas");
const Types_1 = require("@civ-clone/library-unit/Types");
const scoreExploration_1 = require("@civ-clone/base-strategy-explore/lib/Unit/scoreExploration");
const treaties_1 = require("../Player/treaties");
const goesRound_1 = require("./goesRound");
const actionLookup_1 = require("@civ-clone/base-strategy-ai/lib/actionLookup");
const strength_1 = require("@civ-clone/core-unit/strength");
const AttackConfidence_1 = require("@civ-clone/base-leader-personality/Rules/Player/AttackConfidence");
const combine_1 = require("@civ-clone/base-leader-personality/lib/combine");
const attackOdds_1 = require("./attackOdds");
const takesTheField_1 = require("./takesTheField");
const sabotage_1 = require("./sabotage");
// What a step onto an ally's city is worth to a damaged unit: it's repaired there a little and its turn ends
//  (civ2-unit's `AlliedRepair`), better than a step worth nothing, worse than any job, battle or exploring.
exports.ALLIED_REPAIR_SCORE = 8;
// Whether `lookup` (the actions on a tile) has the ruleset's repair in an ally's city (civ2-unit's `AlliedRepair`, offered
//  to the land units it covers), so that the repair is what a step there does. Other units keep their own actions there:
//  a Caravan's trade route or help with a Wonder, a Diplomat's embassy.
const offersAlliedRepair = (lookup) => lookup.alliedRepair !== undefined;
exports.offersAlliedRepair = offersAlliedRepair;
// Whether `unit` takes the repair on offer (`offersAlliedRepair`): only when it's damaged.
const takesAlliedRepair = (unit) => unit.damage() > 0;
exports.takesAlliedRepair = takesAlliedRepair;
// Whether a capture on `tile` would take a city of a player `player` has a treaty with.
const takesPartnersCity = (dependencies, player, tile) => {
    const city = dependencies.cityRegistry.getByTile(tile);
    return (city !== null &&
        city.player() !== player &&
        (0, treaties_1.hasTreaty)(dependencies, player, city.player()));
};
exports.takesPartnersCity = takesPartnersCity;
const scoreUnitMove = (dependencies, player, memory, knowledge, unit, tile) => {
    var _a, _b;
    const actions = unit.actions(tile), lookup = (0, actionLookup_1.default)(actions), { attack, buildIrrigation, buildMine, buildRoad, captureCity, disembark, embark, foundCity, } = lookup, sneakAttack = lookup.sneakAttack, sneakMove = lookup.sneakMove, abortMove = lookup.abortMove, overruled = lookup.overruled;
    // A computer player keeps its treaties (`breaksTreaty`), and doesn't walk onto a treaty partner's land
    //  (civ-clone/web-renderer#287) or try what a Senate would overrule.
    if (sneakAttack || sneakMove || abortMove || overruled) {
        return -10;
    }
    // Nor a plain step its routes would go round (`goesRound`): onto a tile it may walk onto, that a rule has it keep off,
    //  such as a city state's land, where soldiers cost it that city state's good will. A battle, a repair in an ally's
    //  city or a Caravan's business there isn't one.
    if ((lookup.move || disembark) &&
        (0, goesRound_1.default)(unit, tile, unit.tile(), dependencies.ruleRegistry)) {
        return -10;
    }
    // Nor does it take a treaty partner's city: Civ1 lets a unit aboard a ship take one with no treaty broken (civ1-unit's
    //  `capture-city`, civ-clone/web-renderer#1619), so the capture isn't a sneak one there.
    if (captureCity && (0, exports.takesPartnersCity)(dependencies, player, tile)) {
        return -10;
    }
    // An ally's city can't be entered (Civ2): where the step would be the repair, it's worth taking only to a damaged unit
    //  (`takesAlliedRepair`).
    if ((0, exports.offersAlliedRepair)(lookup) &&
        (0, treaties_1.alliedCityAt)(dependencies, player, tile) !== null) {
        return (0, exports.takesAlliedRepair)(unit) ? exports.ALLIED_REPAIR_SCORE : -10;
    }
    // A Spy steps onto another player's lone unit only to sabotage one worth it (`actionToTake`).
    if (lookup.sabotageUnit !== undefined &&
        !(0, sabotage_1.default)(dependencies, player, unit, tile)) {
        return -10;
    }
    const context = (0, scoreExploration_1.moveContext)(dependencies, player, memory, knowledge, unit, tile, actions, lookup), gate = (0, scoreExploration_1.moveGate)(context);
    if (gate !== null) {
        return gate;
    }
    // What the step would find: nothing to an attacker its leader wants back home (`mayExplore`).
    const hut = (0, scoreExploration_1.goodyHutTerm)(context), discoveries = (0, scoreExploration_1.discoverableTilesTerm)(context), explores = (hut <= 0 && discoveries <= 0) || (0, takesTheField_1.mayExplore)(dependencies, unit);
    let score = 0;
    score += explores ? hut : 0;
    if ((foundCity && knowledge.shouldBuildCity(dependencies, player, tile)) ||
        (buildMine && knowledge.shouldMine(dependencies, player, tile)) ||
        (buildIrrigation && knowledge.shouldIrrigate(dependencies, player, tile)) ||
        (buildRoad && knowledge.shouldRoad(dependencies, player, tile))) {
        score += 24;
    }
    const tileUnits = dependencies.unitRegistry.getByTile(tile), 
    // The strengths a battle here would be fought at (terrain, City Walls, fortified), against the unit that would
    //  defend: the strongest against this attacker.
    [attackStrength, defenceStrength] = attack
        ? tileUnits
            .map((tileUnit) => {
            const [attackYield, defenceYield] = (0, strength_1.default)(unit, tileUnit, dependencies.ruleRegistry);
            return [attackYield.value(), defenceYield.value()];
        })
            .sort(([, a], [, b]) => b - a)[0]
        : [0, 0], ourUnitsOnTile = tileUnits.some((unit) => unit.player() === player);
    // A transport for passengers: by its cargo where the ruleset's transports carry other things (`ferriesByCargo`).
    const ferry = ((0, carriesUnits_1.ferriesByCargo)(dependencies.ruleRegistry)
        ? (0, carriesUnits_1.ferries)(unit, dependencies.ruleRegistry)
        : unit instanceof Types_1.NavalTransport)
        ? unit
        : null;
    if (ferry && ferry.hasCapacity() && tileUnits.length && ourUnitsOnTile) {
        score += 10;
    }
    if (ferry && ferry.hasCargo() && tile.isCoast() && tile.isWater()) {
        score += 16;
    }
    // Only a passenger boards: a land unit with work at home, next to a ship exploring the coast, used to climb aboard
    //  and be carried off, or sink with it (civ-clone/web-renderer#211). Passengers board in `TravelOverseas`, so a
    //  move onto a ship scores nothing here.
    if (embark && !(0, overseas_1.isPassenger)(memory, unit)) {
        return -10;
    }
    if (disembark) {
        score += 16;
    }
    if (captureCity) {
        score += 100;
    }
    // Battles fought in rounds, with hit points and firepower (a `CombatResolver` is registered): the odds decide. A unit
    //  attacks only at the odds it wants (`oddsWanted`), and the better they are the more the attack is worth. Otherwise
    //  (a single roll, as in Civ1) the strengths are compared.
    if (attack && (0, attackOdds_1.fightsInRounds)(dependencies.ruleRegistry)) {
        const odds = (0, attackOdds_1.oddsWorthTaking)(dependencies, player, unit, tile);
        if (odds === null) {
            return -10;
        }
        score += 24 + 40 * odds;
    }
    else if (attack) {
        // Its strength as its leader sees it against whoever holds the tile (`AttackConfidence`,
        //  civ-clone/web-renderer#2361): a bold leader's unit takes on a defender a cautious one's leaves alone.
        const defender = (_b = (_a = tileUnits[0]) === null || _a === void 0 ? void 0 : _a.player()) !== null && _b !== void 0 ? _b : null, confidentStrength = attackStrength *
            (defender === null
                ? 1
                : (0, combine_1.product)(dependencies.ruleRegistry, AttackConfidence_1.default, player, defender));
        if (confidentStrength > defenceStrength) {
            score += 24 * (confidentStrength - defenceStrength);
        }
        if (confidentStrength >= defenceStrength) {
            score += 16;
        }
        // add some jeopardy
        if (confidentStrength >= defenceStrength * (2 / 3)) {
            score += 8;
        }
    }
    score += explores ? discoveries : 0;
    score += (0, scoreExploration_1.headingForTargetTerm)(context);
    return (0, scoreExploration_1.revisitTerm)(context, score);
};
exports.scoreUnitMove = scoreUnitMove;
exports.default = exports.scoreUnitMove;
//# sourceMappingURL=scoreUnitMove.js.map