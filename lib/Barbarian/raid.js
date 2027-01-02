"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sail = exports.raid = exports.leader = exports.bestStep = exports.nearestCity = exports.leaves = exports.isLeader = exports.leaderGivesUp = exports.LEADER_GIVES_UP_FROM = exports.LEADER_GIVES_UP_EVERY = exports.LEADER_FOLLOWS = exports.LANDING_DISTANCE = exports.TOO_FAR = exports.STRANDED_EVERY = exports.MAP_ROWS = exports.POLAR_ROWS = void 0;
// Civ1: how a barbarian unit moves (v474.05 `AIEngine.cs` `F0_25fb_362d_MoveBarbarianUnit`), for `BarbarianClient`'s
//  `Raid` strategy (civ-clone/web-renderer#169). What differs between rule sets is asked of the rule set, by mechanism:
//  which unit leads a group (base-barbarians' `LeadsGroup` rules) and where a barbarian leaves the map (`LeavesMap`),
//  each with v474.05's answer when the rule set registers none; a city's worth to a raider is base-barbarians'
//  `cityGold`, the same in Civilization II.
const Actions_1 = require("@civ-clone/library-unit/Actions");
const Attacker_1 = require("@civ-clone/base-strategy-ai/Rules/Attacker");
const Units_1 = require("@civ-clone/library-unit/Units");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const Irrigation_1 = require("@civ-clone/base-tile-improvement-irrigation/Irrigation");
const Mine_1 = require("@civ-clone/base-tile-improvement-mine/Mine");
const Path_1 = require("@civ-clone/core-world-path/Path");
const cityGold_1 = require("@civ-clone/base-barbarians/lib/cityGold");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const leadsGroup_1 = require("@civ-clone/base-barbarians/lib/leadsGroup");
const leavesMap_1 = require("@civ-clone/base-barbarians/lib/leavesMap");
const liveCities_1 = require("../City/liveCities");
const polar_1 = require("@civ-clone/base-barbarians/lib/polar");
const orders_1 = require("@civ-clone/base-strategy-ai/lib/Unit/orders");
// Unless the rule set says otherwise (`LeavesMap`), a barbarian within this many of v474.05's 50 rows of either edge
//  leaves the map.
exports.POLAR_ROWS = 2;
exports.MAP_ROWS = 50;
// Every fourth turn, staggered by unit, a raider too far from any city, or on the wrong continent, gives up.
exports.STRANDED_EVERY = 4;
exports.TOO_FAR = 8;
// How near a city a ship must be to land its raiders.
exports.LANDING_DISTANCE = 8;
// How near a friendly unit the leader walks to.
exports.LEADER_FOLLOWS = 4;
// A leader with nobody to follow gives up once he is `(turn % LEADER_GIVES_UP_EVERY) + LEADER_GIVES_UP_FROM` or more
//  from the nearest city (v474.05 `AIEngine.cs`, civ-clone/web-renderer#171): further from cities, the sooner.
exports.LEADER_GIVES_UP_EVERY = 8;
exports.LEADER_GIVES_UP_FROM = 4;
const leaderGivesUp = (turn, fromCity) => fromCity === null ||
    (turn % exports.LEADER_GIVES_UP_EVERY) + exports.LEADER_GIVES_UP_FROM <= fromCity;
exports.leaderGivesUp = leaderGivesUp;
const STEP_LIMIT = 50;
// Whether `unit` leads its group: as the rule set says (`LeadsGroup`), or, where it says nothing, v474.05's leader, the
//  group's Diplomat.
const isLeader = (dependencies, unit) => (0, leadsGroup_1.default)(dependencies.ruleRegistry, unit, (unit) => unit instanceof Units_1.Diplomat);
exports.isLeader = isLeader;
// Whether a barbarian on `tile` leaves the map: as the rule set says (`LeavesMap`), or, where it says nothing, within
//  `POLAR_ROWS` of v474.05's 50 of either edge.
const leaves = (dependencies, tile) => (0, leavesMap_1.default)(dependencies.ruleRegistry, tile, (tile) => (0, polar_1.nearPole)(tile, exports.POLAR_ROWS, exports.MAP_ROWS));
exports.leaves = leaves;
// How far `to` is from `from` on one axis, the short way round a wrapping world: negative for west or north. On an
//  axis that doesn't wrap (`axisWraps` is `false`) there's only the direct way.
const wrappedDelta = (from, to, size, axisWraps = true) => {
    if (!axisWraps) {
        return to - from;
    }
    const delta = (((to - from) % size) + size) % size;
    return delta > size / 2 ? delta - size : delta;
};
// Whether `world` wraps on an axis. A world from a copy of core-world that predates edges can't say, and wraps both
//  ways.
const wraps = (world, axis) => {
    // Named here, not read off `World`, so that this compiles against a core-world from before edges too.
    const wrapsOnAxis = world[axis];
    return typeof wrapsOnAxis !== 'function' || wrapsOnAxis.call(world);
};
// The way from `from` to `to` along the grid's two square axes, as signs: on the square grid storage x and y the short
//  way round, as v474.05 scores a step; on a staggered isometric grid its logical axes, whose king's moves are the
//  eight neighbours (civ-clone/web-renderer#980). `null` on a grid with no square axes, the hexagonal one.
const heading = (from, to) => {
    const world = from.map(), topology = world.topology();
    if (topology.id() === 'square') {
        return [
            Math.sign(wrappedDelta(from.x(), to.x(), world.width(), wraps(world, 'wrapsX'))),
            Math.sign(wrappedDelta(from.y(), to.y(), world.height(), wraps(world, 'wrapsY'))),
        ];
    }
    const delta = topology.logicalDelta(from.x(), from.y(), to.x(), to.y());
    return delta === null ? null : delta.map(Math.sign);
};
// How far `to` is from `target` in moves, on the unit's grid.
const stepsTo = (to, target) => to.map().topology().steps(to.x(), to.y(), target.x(), target.y());
const landMassOf = (tile) => {
    var _a;
    return (_a = tile
        .map()
        .landMasses()
        .find((landMass) => landMass.hasTile(tile))) !== null && _a !== void 0 ? _a : null;
};
const nearestCity = (tile, cities) => cities.reduce((nearest, city) => nearest === null ||
    tile.distanceFrom(city.tile()) < tile.distanceFrom(nearest.tile())
    ? city
    : nearest, null);
exports.nearestCity = nearestCity;
// Takes `action` and says whether it did anything, as `moveUnit`'s `takeAction` does, so a step that changes nothing
//  isn't taken again for ever.
const takeAction = (unit, action) => {
    const tile = unit.tile(), moves = unit.moves().value();
    unit.action(action);
    return (!unit.active() || unit.tile() !== tile || unit.moves().value() !== moves);
};
const standDown = (dependencies, unit) => {
    if (unit.active() && !unit.destroyed() && unit.moves().value() > 0) {
        (0, orders_1.noOrders)(dependencies, unit);
    }
};
// The plain step onto a square: not an `Embark` or `Disembark`, which extend `Move` and would put a raider back on its
//  ship.
const plainMove = (actions) => actions.find((action) => action.constructor === Actions_1.Move);
const ownCityAt = (dependencies, player, tile) => {
    const city = dependencies.cityRegistry.getByTile(tile);
    return city !== null && city.player() === player ? city : null;
};
/**
 * The best step from where `unit` stands, scored as v474.05 does (`AIEngine.cs` L2412-2440): 0–5 at random, +6 onto
 * irrigation or a mine, +4 onto any square but the unit's own city, +99 to attack a unit that isn't a Diplomat, +2 for
 * each axis on which the step agrees with the way to `target` (straight on scores +4, a diagonal +2). An enemy city
 * next door is always entered, defended or not. `null` when no neighbour can be stepped onto or attacked. On a grid
 * without square axes (hexagonal), a step that brings it a move nearer `target` scores +4 and one no further +2.
 */
const bestStep = (dependencies, player, unit, target) => {
    const from = unit.tile(), towards = target ? heading(from, target) : null, stepsFrom = target !== null && towards === null ? stepsTo(from, target) : null;
    let best = null;
    for (const to of from.getNeighbours()) {
        const actions = unit.actions(to), enemy = dependencies.unitRegistry
            .getByTile(to)
            .find((other) => other.player() !== player), city = dependencies.cityRegistry.getByTile(to), capture = actions.find((action) => action instanceof Actions_1.CaptureCity || action instanceof Actions_1.SneakCaptureCity), attack = actions.find((action) => action instanceof Actions_1.Attack || action instanceof Actions_1.SneakAttack), fight = capture !== null && capture !== void 0 ? capture : attack, action = fight !== null && fight !== void 0 ? fight : (enemy ? null : plainMove(actions));
        if (!action) {
            continue;
        }
        if (fight && city !== null && city.player() !== player) {
            return { action, score: Infinity, to };
        }
        let score = Math.floor(dependencies.randomNumberGenerator() * 6);
        if (dependencies.tileImprovementRegistry
            .getByTile(to)
            .some((improvement) => improvement instanceof Irrigation_1.default || improvement instanceof Mine_1.default)) {
            score += 6;
        }
        if (ownCityAt(dependencies, player, to) === null) {
            score += 4;
        }
        if (attack && enemy && !(enemy instanceof Units_1.Diplomat)) {
            score += 99;
        }
        if (towards !== null) {
            const direction = heading(from, to);
            [0, 1].forEach((axis) => {
                if (direction[axis] === towards[axis]) {
                    score += 2;
                }
            });
        }
        if (stepsFrom !== null) {
            const stepsAfter = stepsTo(to, target);
            score += stepsAfter < stepsFrom ? 4 : stepsAfter === stepsFrom ? 2 : 0;
        }
        if (best === null || score > best.score) {
            best = { action, score, to };
        }
    }
    return best;
};
exports.bestStep = bestStep;
// Steps `unit` towards `target` (or wherever scores best) until its moves are spent, it reaches `stopAt`, or it enters
//  a city of its own (a capture), then stands it down. Returns whether it stopped for one of the last two.
const march = (dependencies, player, unit, target, stopAt = null) => {
    let stopped = false;
    for (let steps = 0; unit.active() &&
        !unit.destroyed() &&
        unit.moves().value() > 0 &&
        steps < STEP_LIMIT; steps++) {
        const step = (0, exports.bestStep)(dependencies, player, unit, target);
        if (step === null || !takeAction(unit, step.action)) {
            break;
        }
        if (unit.destroyed() ||
            unit.tile() === stopAt ||
            ownCityAt(dependencies, player, unit.tile()) !== null) {
            stopped = true;
            break;
        }
    }
    if (!stopped) {
        standDown(dependencies, unit);
    }
    return stopped;
};
// Whether `city`'s owner is worth raiding: not the barbarians themselves, and not a civilization with fewer than 2
//  cities and under 100 gold (`AIEngine.cs` L2343-2347).
const worthRaiding = (dependencies, city) => {
    const owner = city.player();
    if ((0, isBarbarian_1.default)(owner)) {
        return false;
    }
    return (dependencies.cityRegistry.getByPlayer(owner).length >= 2 ||
        dependencies.playerTreasuryRegistry
            .getByPlayerAndType(owner, Gold_1.default)
            .value() >= 100);
};
// In one of its own cities, a raider holds it when it is alone there or a defender (`AIEngine.cs` L2280): fortified
//  if it can be, standing down otherwise. Returns whether it stayed.
const holdCity = (dependencies, player, unit) => {
    const tile = unit.tile();
    if (ownCityAt(dependencies, player, tile) === null ||
        (dependencies.unitRegistry
            .getByTile(tile)
            .filter((other) => other !== unit).length > 0 &&
            (0, Attacker_1.isAttackerBy)(dependencies.ruleRegistry, unit.constructor, unit.attack().value(), unit.defence().value()))) {
        return false;
    }
    const fortify = unit
        .actions()
        .find((action) => action instanceof Actions_1.Fortify);
    if (fortify) {
        unit.action(fortify);
    }
    standDown(dependencies, unit);
    return true;
};
/**
 * The leader (the group's Diplomat): he stays with a stack, and otherwise walks to a friendly unit within 4 squares,
 * stopping when he reaches it. With nobody to walk to he waits, until he is far enough from any city to give up
 * (civ-clone/web-renderer#171). He never enters a city.
 */
const leader = (dependencies, player, unit) => {
    const here = dependencies.unitRegistry
        .getByTile(unit.tile())
        .filter((other) => other !== unit &&
        other.player() === player &&
        !(0, exports.isLeader)(dependencies, other));
    if (here.length > 0) {
        standDown(dependencies, unit);
        return;
    }
    const friend = dependencies.unitRegistry
        .getByPlayer(player)
        .filter((other) => other !== unit &&
        !(0, exports.isLeader)(dependencies, other) &&
        other.tile().isLand() &&
        unit.tile().distanceFrom(other.tile()) < exports.LEADER_FOLLOWS)
        .sort((a, b) => unit.tile().distanceFrom(a.tile()) - unit.tile().distanceFrom(b.tile()))[0];
    if (!friend) {
        const city = (0, exports.nearestCity)(unit.tile(), (0, liveCities_1.liveCities)(dependencies));
        // Stranded: disbanded, so no ransom is paid for him.
        if ((0, exports.leaderGivesUp)(dependencies.turn.value(), city === null ? null : unit.tile().distanceFrom(city.tile()))) {
            unit.destroy();
            return;
        }
        standDown(dependencies, unit);
        return;
    }
    march(dependencies, player, unit, friend.tile(), friend.tile());
    standDown(dependencies, unit);
};
exports.leader = leader;
/**
 * A raider's turn: off the map near the poles; every fourth turn, gone if stranded; in a city of its own, held when
 * alone or a defender; otherwise marching on the nearest city of a civilization worth raiding on its continent,
 * attacking what it meets, and holding a city it takes.
 */
const raid = (dependencies, player, unit) => {
    const tile = unit.tile();
    if ((0, exports.leaves)(dependencies, tile)) {
        unit.destroy();
        return;
    }
    if ((0, exports.isLeader)(dependencies, unit)) {
        (0, exports.leader)(dependencies, player, unit);
        return;
    }
    const cities = (0, liveCities_1.liveCities)(dependencies), nearest = (0, exports.nearestCity)(tile, cities), stagger = dependencies.unitRegistry.entries().indexOf(unit);
    if (nearest !== null &&
        (stagger + dependencies.turn.value()) % exports.STRANDED_EVERY === 0 &&
        (landMassOf(tile) !== landMassOf(nearest.tile()) ||
            tile.distanceFrom(nearest.tile()) > exports.TOO_FAR)) {
        unit.destroy();
        return;
    }
    if (holdCity(dependencies, player, unit)) {
        return;
    }
    const target = nearest !== null &&
        landMassOf(tile) === landMassOf(nearest.tile()) &&
        worthRaiding(dependencies, nearest)
        ? nearest.tile()
        : null;
    if (march(dependencies, player, unit, target) && !unit.destroyed()) {
        // It took a city: hold it.
        if (!holdCity(dependencies, player, unit)) {
            standDown(dependencies, unit);
        }
    }
};
exports.raid = raid;
// Lands `ship`'s cargo on an empty square beside it, on the continent of the nearest city if that city is within
//  reach: each unit is woken (it was stowed asleep) and disembarks, which ends its moves for the turn. Returns whether
//  it landed anyone.
const tryLanding = (dependencies, player, ship) => {
    const tile = ship.tile(), cargo = ship.cargo(), nearest = (0, exports.nearestCity)(tile, (0, liveCities_1.liveCities)(dependencies));
    if (cargo.length === 0 ||
        nearest === null ||
        tile.distanceFrom(nearest.tile()) > exports.LANDING_DISTANCE) {
        return false;
    }
    const landMass = landMassOf(nearest.tile()), landing = tile
        .getNeighbours()
        .find((neighbour) => neighbour.isLand() &&
        !(0, exports.leaves)(dependencies, neighbour) &&
        dependencies.cityRegistry.getByTile(neighbour) === null &&
        dependencies.unitRegistry.getByTile(neighbour).length === 0 &&
        landMassOf(neighbour) === landMass);
    if (!landing) {
        return false;
    }
    const landed = cargo.filter((unit) => {
        // Woken first. Civ1's `Disembark` wakes a stowed unit itself (civ-clone/civ1-unit#76), but a rule set whose
        //  doesn't would leave it busy, and a busy unit is never active again (civ-clone/web-renderer#1611).
        unit.activate();
        const disembark = unit
            .actions(landing)
            .find((action) => action instanceof Actions_1.Disembark);
        if (!disembark) {
            return false;
        }
        unit.action(disembark);
        return unit.tile() === landing;
    });
    if (landed.length === 0) {
        return false;
    }
    dependencies.engine.emit('barbarians:landed', player, nearest, landing);
    return true;
};
// The water squares beside `city`, nearest to `from` first, that `ship` can sail to from `from` (its own square left
//  out: being there already is no way forward), each with its path.
const approaches = (dependencies, ship, from, city) => city
    .tile()
    .getNeighbours()
    .filter((neighbour) => neighbour.isWater() && neighbour !== from)
    .sort((a, b) => from.distanceFrom(a) - from.distanceFrom(b))
    .map((end) => {
    var _a;
    return (_a = Path_1.default.for(ship, from, end, dependencies.pathFinderRegistry)) !== null && _a !== void 0 ? _a : null;
})
    .filter((path) => path !== null);
/**
 * A raiding ship's turn: off the map near the poles; gone once empty; lands its raiders beside it when a city is
 * within 8 (`tryLanding`), before and after sailing; otherwise sails for the city with the best gold for the distance
 * that it can reach a sea square beside, or is gone when there is no city to sail for. With cities, but none it can
 * reach a sea square beside, it waits where it is (civ-clone/web-renderer#979).
 */
const sail = (dependencies, player, ship) => {
    var _a;
    const tile = ship.tile(), 
    // A transport is a `Unit` at runtime; its type's keys differ, which is all the cast papers over.
    asUnit = ship;
    if ((0, exports.leaves)(dependencies, tile)) {
        ship.destroy();
        return;
    }
    if (ship.cargo().length === 0) {
        ship.destroy();
        return;
    }
    if (tryLanding(dependencies, player, ship)) {
        standDown(dependencies, asUnit);
        return;
    }
    const gold = (city) => (0, cityGold_1.default)(city, {
        cities: dependencies.cityRegistry,
        cityGrowth: dependencies.cityGrowthRegistry,
        playerTreasuries: dependencies.playerTreasuryRegistry,
    }), targets = (0, liveCities_1.liveCities)(dependencies)
        .filter((city) => !(0, isBarbarian_1.default)(city.player()))
        .map((city) => [
        city,
        Math.floor((gold(city) + 50) / (tile.distanceFrom(city.tile()) + 1)),
    ])
        .filter(([, score]) => score > 0)
        .sort(([, a], [, b]) => b - a);
    if (targets.length === 0) {
        ship.destroy();
        return;
    }
    let path = null;
    for (const [city] of targets) {
        path = (_a = approaches(dependencies, asUnit, tile, city)[0]) !== null && _a !== void 0 ? _a : null;
        if (path !== null) {
            break;
        }
    }
    // Nowhere it can reach from this sea: it waits, as it did when this threw on the missing path (#979).
    if (path === null) {
        standDown(dependencies, asUnit);
        return;
    }
    for (let steps = 0; asUnit.active() &&
        asUnit.moves().value() > 0 &&
        path.length > 0 &&
        steps < STEP_LIMIT; steps++) {
        const next = path.shift();
        if (!next.isNeighbourOf(asUnit.tile())) {
            break;
        }
        const move = plainMove(asUnit.actions(next));
        if (!move || !takeAction(asUnit, move)) {
            break;
        }
    }
    // Arrived with moves to spare: land now rather than next turn.
    if (asUnit.active() && asUnit.moves().value() > 0) {
        tryLanding(dependencies, player, ship);
    }
    standDown(dependencies, asUnit);
};
exports.sail = sail;
//# sourceMappingURL=raid.js.map