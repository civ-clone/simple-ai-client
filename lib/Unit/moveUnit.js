"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.travelToPathEnd = exports.moveUnit = exports.hasStepWorthTaking = exports.actionToTake = exports.diplomatMission = exports.wrongsPartner = exports.breaksTreaty = exports.actionsToTake = void 0;
// Generic: the move executor. Follows the unit's path while it has one, otherwise takes the best-scored neighbouring
//  step, until the unit has no moves left, negotiating with any neighbours it meets on the way.
const traits_1 = require("@civ-clone/core-unit/traits");
const Actions_1 = require("@civ-clone/library-unit/Actions");
const Airlift_1 = require("@civ-clone/base-unit-action-airlift/Airlift");
const BuildAirbase_1 = require("@civ-clone/base-unit-action-build-airbase/BuildAirbase");
const BuildFortress_1 = require("@civ-clone/base-unit-action-build-fortress/BuildFortress");
const Paradrop_1 = require("@civ-clone/base-unit-action-paradrop/Paradrop");
const SabotageUnit_1 = require("@civ-clone/base-unit-action-sabotage-unit/SabotageUnit");
const TransformTerrain_1 = require("@civ-clone/base-unit-action-transform-terrain/TransformTerrain");
const Types_1 = require("@civ-clone/library-unit/Types");
const negotiate_1 = require("../Diplomacy/negotiate");
const coastalPath_1 = require("./coastalPath");
const overseas_1 = require("./overseas");
const reachable_1 = require("@civ-clone/base-strategy-ai/lib/Unit/reachable");
const orders_1 = require("@civ-clone/base-strategy-ai/lib/Unit/orders");
const scoreUnitMove_1 = require("./scoreUnitMove");
const treaties_1 = require("../Player/treaties");
const actionLookup_1 = require("@civ-clone/base-strategy-ai/lib/actionLookup");
const neighbourOf_1 = require("../neighbourOf");
const shuffle_1 = require("../shuffle");
const sabotage_1 = require("./sabotage");
const envoys_1 = require("./envoys");
// Whether any step from where `unit` stands scores above nothing: a hut, an enemy, unknown tiles it could go on to, a
//  tile it's heading towards, and so on. Without one, the greedy step would pick among steps worth nothing at random.
// The actions on a tile the AI will take. A Diplomat walking into a city only steals, or sabotages where it can't
//  (`diplomatMission`): v474.05's computer players never incite or subvert a city (Rome on 640K a Day, p353), or
//  establish embassies, investigate cities or meet kings (civ-clone/web-renderer#58); where the rules choose its
//  mission (Civ2's `MissionChoice`), `Envoys` sends it. Nor does it call off a move onto a partner's land, or take what
//  a Senate overrules (civ-clone/web-renderer#287).
const actionsToTake = (actions) => actions.filter((action) => !(action instanceof Actions_1.EstablishEmbassy ||
    action instanceof Actions_1.InvestigateCity ||
    action instanceof Actions_1.IndustrialSabotage ||
    action instanceof Actions_1.InciteRevolt ||
    action instanceof Actions_1.MeetWithLeader ||
    action instanceof Actions_1.BribeUnit ||
    action instanceof Actions_1.AbortMove ||
    action instanceof Actions_1.Overruled ||
    // Orders the AI doesn't give yet: a paradrop or an airlift is offered beside a move, and on a square a move
    //  isn't (ZOC, say) would be the first left, and building a fortress or an airbase or transforming the terrain
    //  isn't a step.
    action instanceof Paradrop_1.default ||
    action instanceof Airlift_1.default ||
    action instanceof BuildFortress_1.default ||
    action instanceof BuildAirbase_1.default ||
    action instanceof TransformTerrain_1.default));
exports.actionsToTake = actionsToTake;
// Whether `action` would break a peace treaty. A computer player keeps its treaties: it ends one only by declaring war
//  when it meets the other player, or by quietly dropping a peace it never meant (civ-clone/web-renderer#427), so
//  nothing it does on the map breaks one. An action breaks one when it has an `enemy()`, which is what civ1-unit's
//  `moved/break-peace-treaty` rule ends the peace with: a sneak attack, capture, move or pillage, or a Diplomat's.
const breaksTreaty = (action) => typeof (action === null || action === void 0 ? void 0 : action.enemy) === 'function';
exports.breaksTreaty = breaksTreaty;
// Whether `action` breaks a treaty (`breaksTreaty`) or takes a treaty partner's city, which Civ1 lets a unit aboard a
//  ship do with no treaty broken (`scoreUnitMove`'s `takesPartnersCity`). A computer player does neither.
const wrongsPartner = (dependencies, player, action) => (0, exports.breaksTreaty)(action) ||
    (action !== undefined &&
        (0, actionLookup_1.default)([action]).captureCity !== undefined &&
        (0, scoreUnitMove_1.takesPartnersCity)(dependencies, player, action.to()));
exports.wrongsPartner = wrongsPartner;
// A computer player's Diplomat at another player's city, where the rules don't choose its mission (Civ1): it steals,
//  and where the city has been robbed, or it would find nothing, it sabotages the city instead (civd `DIPLOMAT.C`
//  `dip_menu`, civ-clone/web-renderer#972). `null` at a treaty partner's city, which it leaves alone; `undefined`
//  anywhere else, or where sabotage isn't offered.
const diplomatMission = (dependencies, player, actions) => {
    const sabotage = actions.find((action) => action.constructor === Actions_1.IndustrialSabotage);
    if (sabotage === undefined || (0, envoys_1.missionsChosen)(dependencies.ruleRegistry)) {
        return undefined;
    }
    // A treaty partner's city is left alone: sabotage there breaks no treaty here, but a computer player keeps its
    //  treaties (`breaksTreaty`), and v474.05's Diplomat steals from it only with the treaty broken first.
    if ((0, treaties_1.hasTreaty)(dependencies, player, sabotage.city().player())) {
        return null;
    }
    const steal = actions.find((action) => action.constructor === Actions_1.StealTechnology);
    return steal !== undefined &&
        (0, envoys_1.findsSomethingToSteal)(dependencies, player, steal.city())
        ? steal
        : sabotage;
};
exports.diplomatMission = diplomatMission;
// The action the AI takes on a tile, of `actions`, or none: the first it will take, unless that would break a peace
//  treaty (`breaksTreaty`).
const actionToTake = (dependencies, player, actions) => {
    const mission = (0, exports.diplomatMission)(dependencies, player, actions);
    if (mission !== undefined) {
        return mission;
    }
    const [action] = (0, exports.actionsToTake)(actions);
    if (!action || (0, exports.breaksTreaty)(action)) {
        return null;
    }
    // Nor, in Civ1, a theft that would find nothing: the Diplomat would stay where it is, with its moves, and try it
    //  again. (Civ2's Spies can steal from a city already robbed.)
    if (action.constructor === Actions_1.StealTechnology &&
        !(0, envoys_1.missionsChosen)(dependencies.ruleRegistry) &&
        !(0, envoys_1.findsSomethingToSteal)(dependencies, player, action.city())) {
        return null;
    }
    // The repair in an ally's city only for a damaged unit (`takesAlliedRepair`): a wandering unit takes steps worth
    //  nothing. Any other action there (a Caravan's, a Diplomat's) is the unit's own.
    if ((0, scoreUnitMove_1.offersAlliedRepair)((0, actionLookup_1.default)([action])) &&
        (0, treaties_1.alliedCityAt)(dependencies, player, action.to()) !== null &&
        !(0, scoreUnitMove_1.takesAlliedRepair)(action.unit())) {
        return null;
    }
    // Nor a treaty partner's city, which Civ1 lets a unit aboard a ship take with no treaty broken (`scoreUnitMove`).
    if ((0, actionLookup_1.default)([action]).captureCity !== undefined &&
        (0, scoreUnitMove_1.takesPartnersCity)(dependencies, player, action.to())) {
        return null;
    }
    // A Spy's sabotage comes before moving and attacking, so it's what a step onto another player's lone unit does:
    //  only against a unit worth the Spy's risk.
    if (action instanceof SabotageUnit_1.default &&
        !(0, sabotage_1.default)(dependencies, player, action.unit(), action.to())) {
        return null;
    }
    // The `instanceof` checks narrow it to types that aren't assignable to `Action` (civ-clone/web-renderer#21).
    return action;
};
exports.actionToTake = actionToTake;
const hasStepWorthTaking = (dependencies, player, memory, knowledge, unit) => unit
    .tile()
    .getNeighbours()
    .some((tile) => (0, scoreUnitMove_1.default)(dependencies, player, memory, knowledge, unit, tile) > 0);
exports.hasStepWorthTaking = hasStepWorthTaking;
const IDLE_CHECKS = 3;
// The most steps that cost nothing a unit takes off its path in one call, for each move it has a turn. Along a railroad
//  a step costs nothing, and a unit stepping back and forth there kept every move it had, and its player's turn never
//  ended (civ-clone/web-renderer#377). Steps that cost something end when its moves do.
const FREE_STEPS_PER_MOVE = 3;
// Takes `action` for `unit`, and returns whether it did anything: moved the unit, spent some of its moves or ended its
//  turn. A step that does none of those is chosen again each time round, until the loop check gives up
//  (civ-clone/web-renderer#446).
const takeAction = (unit, action) => {
    const tile = unit.tile(), moves = unit.moves().value();
    unit.action(action);
    return (!unit.active() || unit.tile() !== tile || unit.moves().value() !== moves);
};
const moveUnit = async (dependencies, player, memory, knowledge, unit, { stopAtPathEnd = false, stopIfBlocked = false, wander = true, onIdle, } = {}) => {
    var _a, _b;
    let loopCheck = 0, idleChecks = 0, freeSteps = 0, 
    // The places a ship has looked for a way along the coast to (`coastalPath`), once each.
    alongCoast = new Set();
    // Whoever the ruleset has a unit meet for standing where it is (`Meets`) is met before the unit does anything: a
    //  unit that ended its last turn beside them would otherwise act first (civ-clone/web-renderer#733). The players
    //  with a unit next door are still met only once it has moved.
    await (0, negotiate_1.default)(dependencies, player, unit, { addedOnly: true });
    while (unit.active() && unit.moves().value() >= 0.1) {
        if (loopCheck++ > 1e3) {
            console.log('SimpleAIClient#moveUnit: loopCheck: aborting');
            console.log(`${unit.player().civilization().name()} ${unit.constructor.name}`);
            console.log(unit.actions());
            console.log(unit.actionsForNeighbours());
            (0, orders_1.noOrders)(dependencies, unit);
            return;
        }
        const path = memory.unitPathData.get(unit);
        if (!path && stopAtPathEnd) {
            return;
        }
        if (path) {
            const target = path.shift(), 
            // Only a neighbour can be moved to. Once a step is blocked, the rest of the path is further away each time
            //  round, and asking for the actions on a distant tile runs a path search to see whether `GoTo` is on offer:
            //  40% of a late-game turn (civ-clone/web-renderer#306).
            moves = target && target.isNeighbourOf(unit.tile())
                ? unit.actions(target).filter((action) => action instanceof Actions_1.Move)
                : [], 
            // Passing through, fly over a `City` or `Carrier` rather than landing on it, which would end the turn.
            [move] = path.length > 0 && unit.moves().value() > 1
                ? [
                    ...moves.filter((action) => action.constructor === Actions_1.Move),
                    ...moves,
                ]
                : moves;
            const destination = (_a = path.end()) !== null && _a !== void 0 ? _a : target;
            if (move &&
                destination &&
                !(0, exports.wrongsPartner)(dependencies, player, move) &&
                !knowledge.canReturnAfter(dependencies, player, unit, move) &&
                (0, traits_1.isA)(unit, Types_1.Naval) &&
                !alongCoast.has(destination)) {
                // A ship the ruleset keeps near the coast takes the way along it to the same place, if there is one
                //  (civ-clone/web-renderer#632). Without one, the path goes, and a new mission (`onIdle`) can send it
                //  somewhere else: each place is tried once a turn.
                const playerWorld = dependencies.playerWorldRegistry.getByPlayer(player), known = (tile) => playerWorld.includes(tile), 
                // Whether there is still something to see from `tile`: the survey is from before the ship moved.
                showsMore = (tile) => tile
                    .getNeighbours()
                    .some((neighbour) => !known(neighbour)), exploring = !stopAtPathEnd &&
                    !stopIfBlocked &&
                    destination.isWater() &&
                    showsMore(destination) &&
                    !(0, overseas_1.isFerrying)(dependencies, memory, unit), toExplore = new Set(exploring ? [destination, ...memory.targets.seaTilesToExplore] : []), 
                // Water another player's ship holds, or the rules close to this one, would stop it on the way, or start a fight.
                isOpen = (tile) => known(tile) &&
                    dependencies.unitRegistry
                        .getByTile(tile)
                        .every((other) => other.player() === player) &&
                    (0, reachable_1.mayEnter)(unit, tile, dependencies.ruleRegistry), 
                // One exploring goes to the nearest coast it can reach with something to see, rather than as near as it can get
                //  to that one.
                coastal = (_b = (exploring
                    ? (0, coastalPath_1.coastalPathToAny)(unit, (tile) => toExplore.has(tile) && showsMore(tile), { known: isOpen })
                    : null)) !== null && _b !== void 0 ? _b : (0, coastalPath_1.default)(unit, destination, {
                    known,
                    canEnter: (tile) => { var _a; return ((_a = dependencies.cityRegistry.getByTile(tile)) === null || _a === void 0 ? void 0 : _a.player()) === player; },
                });
                alongCoast.add(destination);
                if (coastal !== null) {
                    memory.unitPathData.set(unit, coastal);
                    continue;
                }
            }
            // A step on the path that would wrong a treaty partner drops the path, and the unit's next step is scored afresh
            //  (civ-clone/web-renderer#1625).
            if ((0, exports.wrongsPartner)(dependencies, player, move) ||
                (move &&
                    !knowledge.canReturnAfter(dependencies, player, unit, move))) {
                memory.unitPathData.delete(unit);
                continue;
            }
            if (move) {
                if (!takeAction(unit, move)) {
                    memory.unitPathData.delete(unit);
                    (0, orders_1.noOrders)(dependencies, unit);
                    return;
                }
                if (path.length === 0) {
                    memory.unitPathData.delete(unit);
                }
                await (0, negotiate_1.default)(dependencies, player, unit);
                continue;
            }
            if (path.length > 0) {
                // restart the loop
                continue;
            }
            memory.unitPathData.delete(unit);
            if (stopIfBlocked) {
                return;
            }
        }
        // The step straight on from the unit's last one. Among steps that score the same, a unit carries straight on, and
        //  otherwise picks one at random: it used to drift north, the first step listed (civ-clone/web-renderer#284).
        const lastSteps = memory.lastUnitMoves.get(unit) || [], [from, to] = lastSteps.slice(-2), heading = from && to === unit.tile()
            ? from
                .getNeighbouringDirections()
                .find((direction) => (0, neighbourOf_1.default)(from, direction) === to)
            : undefined, ahead = heading ? (0, neighbourOf_1.default)(unit.tile(), heading) : null;
        // Shuffled before sorting (which is stable), so that the other steps that score the same are equally likely to be
        //  taken.
        const [target] = (0, shuffle_1.default)(unit
            .tile()
            .getNeighbours()
            .map((tile) => [
            tile,
            (0, scoreUnitMove_1.default)(dependencies, player, memory, knowledge, unit, tile),
        ])
            .filter(([, score]) => wander ? score > -1 : score > 0), () => dependencies.randomNumberGenerator())
            .sort(([tileA, a], [tileB, b]) => b - a || Number(tileB === ahead) - Number(tileA === ahead))
            .map(([tile]) => tile);
        if (!target) {
            if (onIdle && idleChecks++ < IDLE_CHECKS && onIdle()) {
                continue;
            }
            // TODO: could do something a bit more intelligent here
            (0, orders_1.noOrders)(dependencies, unit);
            return;
        }
        const action = (0, exports.actionToTake)(dependencies, player, unit.actions(target)), lastMoves = memory.lastUnitMoves.get(unit) || [], currentTarget = memory.unitTargetData.get(unit);
        if (!action) {
            // TODO: could do something a bit more intelligent here
            (0, orders_1.noOrders)(dependencies, unit);
            return;
        }
        if (currentTarget === target) {
            memory.unitTargetData.delete(unit);
        }
        lastMoves.push(target);
        memory.lastUnitMoves.set(unit, lastMoves.slice(-50));
        const movesBefore = unit.moves().value();
        if (!takeAction(unit, action)) {
            (0, orders_1.noOrders)(dependencies, unit);
            return;
        }
        if (unit.active() &&
            unit.moves().value() >= movesBefore &&
            ++freeSteps >= Math.max(1, unit.movement().value()) * FREE_STEPS_PER_MOVE) {
            (0, orders_1.noOrders)(dependencies, unit);
            return;
        }
        // Between one step and the next, as before the first: a unit with moves to spare that has come beside whoever
        //  the ruleset has it meet there talks before it steps again (civ-clone/web-renderer#733). The players with a
        //  unit next door are still met once the moves are made.
        if (!unit.destroyed()) {
            await (0, negotiate_1.default)(dependencies, player, unit, { addedOnly: true });
        }
    }
    await (0, negotiate_1.default)(dependencies, player, unit);
    // If we're here, we still have some moves left, let's clear them up.
    // TODO: This might not be necessary, just remove all checks for >= .1 moves left...
    if (unit.moves().value() > 0) {
        (0, orders_1.noOrders)(dependencies, unit);
    }
};
exports.moveUnit = moveUnit;
// Walks `unit` along its path and stops where the path ends, with any moves to spare left to the caller: how a worker
//  gets to its terrain job (`TerrainWork`).
const travelToPathEnd = (dependencies, player, memory, knowledge, unit) => (0, exports.moveUnit)(dependencies, player, memory, knowledge, unit, {
    stopAtPathEnd: true,
    wander: false,
});
exports.travelToPathEnd = travelToPathEnd;
exports.default = exports.moveUnit;
//# sourceMappingURL=moveUnit.js.map