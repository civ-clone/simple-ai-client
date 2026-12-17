"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ferry = void 0;
// Generic: a transport's turn as a ferry (civ-clone/web-renderer#211, #374), for `Strategies/Unit/Ferry`. With
//  passengers aboard, it sails, once they're all aboard, to the coast nearest their target and unloads them there
//  (`unloadTransport` unloads). Empty, it sails alongside a port where passengers are waiting (`lib/Unit/overseas`),
//  unless another transport is on its way there already. Otherwise it does nothing here, and goes on exploring, and
//  while it's ferrying the player may build another ship to explore with (civ-clone/web-renderer#440).
const overseas_1 = require("./overseas");
const Path_1 = require("@civ-clone/core-world-path/Path");
const explorers_1 = require("../City/explorers");
const goesRound_1 = require("./goesRound");
const unloadTransport_1 = require("./unloadTransport");
const assault_1 = require("./assault");
const moveUnit_1 = require("./moveUnit");
const orders_1 = require("@civ-clone/base-strategy-ai/lib/Unit/orders");
const reachable_1 = require("@civ-clone/base-strategy-ai/lib/Unit/reachable");
// The turn a transport took its first passenger aboard, so it doesn't wait for more for ever.
const loading = new WeakMap();
// The water tile `ship`'s routes can reach (`routableTiles`) that's beside `landmass`, nearest `target`, if any: beside a tile its passengers can
//  step on to, with no other player's city or units on it (civ-clone/web-renderer#374), when `free` says so. That's
//  `unloadTransport`'s own `freeLanding`, so the player's own city counts, and the ship doesn't make for a coast where
//  its cargo won't be unloaded (civ-clone/web-renderer#1620).
const landingFor = (dependencies, ship, landmass, target, free = true, cargo = []) => {
    var _a;
    const reachable = (0, goesRound_1.routableTiles)(ship, dependencies.ruleRegistry), 
    // With cargo, a square one of them could step on to from the water (`landsOn`), so that it's unloaded there.
    isFree = (tile, from) => !free ||
        (cargo.length > 0
            ? cargo.some((unit) => (0, unloadTransport_1.landsOn)(dependencies, unit, tile, from))
            : (0, unloadTransport_1.freeLanding)(dependencies, ship.player(), tile));
    return ((_a = [...(reachable !== null && reachable !== void 0 ? reachable : [])]
        .filter((tile) => tile.isWater() &&
        tile
            .getNeighbours()
            .some((neighbour) => landmass.has(neighbour) && isFree(neighbour, tile)) &&
        // Not water the rules keep the ship out of (`CanEnter`, civ-clone/web-renderer#1897).
        (0, reachable_1.mayEnter)(ship, tile, dependencies.ruleRegistry))
        .sort((a, b) => a.distanceFrom(target) - b.distanceFrom(target) ||
        a.distanceFrom(ship.tile()) - b.distanceFrom(ship.tile()))[0]) !== null && _a !== void 0 ? _a : null);
};
// The turn each ship last waited for its passengers to have their moves back (`ferryTurn`).
const held = new WeakMap();
// The water beside `target` that `ship` can reach from which one of `cargo` would attack it, or take it if it's an empty
//  city (`lib/Unit/assault`), nearest the ship, if any. The original sends its troop ships to the enemy city itself, and
//  wakes everyone aboard beside it (OpenCiv2 `ai_orders_ship_goal_war`, `ai_orders_transport_unload`).
const assaultBerth = (dependencies, ship, target, cargo) => {
    var _a;
    // The cargo first: nearly always the answer is no, and what the ship can reach is a search of the whole sea.
    const berths = target
        .getNeighbours()
        .filter((tile) => tile.isWater() &&
        cargo.some((unit) => (0, assault_1.wouldAssault)(dependencies, unit, target, tile)));
    if (berths.length === 0) {
        return null;
    }
    const reachable = (0, goesRound_1.routableTiles)(ship, dependencies.ruleRegistry);
    return ((_a = berths
        .filter((tile) => {
        var _a;
        return (tile === ship.tile() || ((_a = reachable === null || reachable === void 0 ? void 0 : reachable.has(tile)) !== null && _a !== void 0 ? _a : false)) &&
            (0, reachable_1.mayEnter)(ship, tile, dependencies.ruleRegistry);
    })
        .sort((a, b) => a.distanceFrom(ship.tile()) - b.distanceFrom(ship.tile()))[0]) !== null && _a !== void 0 ? _a : null);
};
const oneStep = (to) => {
    const path = new Path_1.default();
    path.push(to);
    return path;
};
// Sets `ship` off towards `to`, then lets the move executor take it. Returns whether it has a way there.
const sailTo = async (dependencies, player, memory, knowledge, ship, to) => {
    var _a;
    if (ship.tile() === to) {
        (0, orders_1.noOrders)(dependencies, ship);
        return true;
    }
    if (((_a = memory.unitPathData.get(ship)) === null || _a === void 0 ? void 0 : _a.end()) !== to) {
        // One step, as from a port city to the sea beside it, which the path finder finds no way for (it starts on land).
        const path = ship.tile().getNeighbours().includes(to)
            ? oneStep(to)
            : Path_1.default.for(ship, ship.tile(), to, dependencies.pathFinderRegistry);
        if (!path) {
            return false;
        }
        memory.unitPathData.set(ship, path);
    }
    // No further than `to`: wandering on with moves to spare took it away again, back into port, where no one can board
    //  it (civ-clone/web-renderer#374).
    await (0, moveUnit_1.default)(dependencies, player, memory, knowledge, ship, {
        stopAtPathEnd: true,
        wander: false,
    });
    // Arrived, or held up on the way: it waits for next turn rather than be asked again.
    if (ship.active()) {
        (0, orders_1.noOrders)(dependencies, ship);
    }
    return true;
};
// The port beside `ship` that has passengers still waiting in it, if any.
const portBeside = (dependencies, memory, ship) => {
    var _a;
    return (_a = ship
        .tile()
        .getNeighbours()
        .map((tile) => dependencies.cityRegistry.getByTile(tile))
        .find((city) => city !== null && (0, overseas_1.waitingAt)(memory, city).length > 0)) !== null && _a !== void 0 ? _a : null;
};
// Whether a transport with `cargo` aboard sets sail: it's full; or no one else is waiting or on their way to the port
//  it's beside; or it has waited long enough. A lone founder waits a little longer for an escort. Invaders wait for
//  each other.
const readyToSail = (dependencies, memory, ship, cargo) => {
    var _a;
    const turn = dependencies.turn.value(), since = (_a = loading.get(ship)) !== null && _a !== void 0 ? _a : turn, waited = turn - since, port = portBeside(dependencies, memory, ship), { passengers } = (0, overseas_1.overseasStateFor)(memory), stillComing = port !== null &&
        [...passengers.entries()].some(([unit, passenger]) => passenger.port === port && !cargo.includes(unit) && !unit.destroyed());
    // Invaders sail together: once all of them going for their target are aboard, or they've waited long enough.
    const invading = cargo
        .map((unit) => passengers.get(unit))
        .find((passenger) => (passenger === null || passenger === void 0 ? void 0 : passenger.role) === 'invader');
    if (invading) {
        return ((0, overseas_1.invadersFor)(memory, invading.target).every(([unit]) => unit.tile().isWater()) || (0, overseas_1.musterWaited)(dependencies, memory, invading.target) >= overseas_1.MUSTER_WAIT);
    }
    if (!ship.hasCapacity() || waited >= overseas_1.ESCORT_WAIT) {
        return true;
    }
    if (cargo.every(overseas_1.isFounder)) {
        return false;
    }
    return !stillComing;
};
const ferryTurn = async (dependencies, player, memory, knowledge, ship) => {
    var _a;
    // Not `Unit & Ferry`: a type with members of its own isn't assignable to `Unit` (civ-clone/web-renderer#21).
    const cargo = ship.cargo(), { passengers, heading } = (0, overseas_1.overseasStateFor)(memory), turn = dependencies.turn.value();
    if (cargo.length > 0) {
        heading.delete(ship);
        if (!loading.has(ship)) {
            loading.set(ship, turn);
        }
        const targets = cargo
            .map((unit) => { var _a; return (_a = passengers.get(unit)) === null || _a === void 0 ? void 0 : _a.target; })
            .filter((tile) => tile !== undefined);
        // Cargo with no plan (aboard before this, or since a load): `unloadTransport` puts it ashore anywhere new.
        if (targets.length === 0) {
            return false;
        }
        if (!readyToSail(dependencies, memory, ship, cargo)) {
            (0, orders_1.noOrders)(dependencies, ship);
            return true;
        }
        const [target] = targets.sort((a, b) => a.distanceFrom(ship.tile()) - b.distanceFrom(ship.tile())), landmass = (0, explorers_1.continentOf)(turn, target), bound = cargo.filter((unit) => { var _a; return ((_a = passengers.get(unit)) === null || _a === void 0 ? void 0 : _a.target) === target; }), landing = (_a = assaultBerth(dependencies, ship, target, bound)) !== null && _a !== void 0 ? _a : landingFor(dependencies, ship, landmass, target, true, bound);
        // Nowhere to land them, and those who might attack `target` from the ship can't be asked until they have their moves
        //  back: they've just boarded, gone back to sleep (`unloadTransport`) or attacked. The ship waits for next turn rather
        //  than have them give up their plans for good, but never two turns running: one that's awake and asked before its
        //  ship has no moves left whenever the ship is asked.
        if (!landing &&
            held.get(ship) !== turn - 1 &&
            bound.some((unit) => (0, assault_1.isHeld)(dependencies, unit, target) &&
                (unit.moves().value() === 0 || (0, assault_1.hasAssaulted)(dependencies, unit)))) {
            held.set(ship, turn);
            (0, orders_1.noOrders)(dependencies, ship);
            return true;
        }
        // Nowhere to land them, or already there and not unloaded (`unloadTransport` comes first): not to wait there for
        //  ever.
        if (!landing || landing === ship.tile()) {
            // Nowhere to land those bound for `target`: they give up their plans, and the island they set out from, so that
            //  they can go ashore where they can, home included, rather than ride aboard for ever. Passengers bound elsewhere
            //  keep theirs, for the ship's next landing.
            bound.forEach((unit) => {
                (0, overseas_1.dropPassenger)(memory, unit);
                (0, overseas_1.overseasStateFor)(memory).origins.delete(unit);
            });
            return false;
        }
        return sailTo(dependencies, player, memory, knowledge, ship, landing);
    }
    loading.delete(ship);
    // Empty: alongside the nearest port with passengers waiting in it that no other transport is sailing for.
    const taken = new Set([...heading.entries()]
        .filter(([other]) => other !== ship &&
        !other.destroyed() &&
        other.hasCapacity())
        .map(([, port]) => port)), ports = [
        ...new Set([...passengers.values()]
            .filter((passenger) => passenger.since !== null)
            .map((passenger) => passenger.port)),
    ]
        .filter((port) => !taken.has(port))
        .sort((a, b) => a.tile().distanceFrom(ship.tile()) -
        b.tile().distanceFrom(ship.tile()));
    for (const port of ports) {
        const berth = landingFor(dependencies, ship, new Set([port.tile()]), port.tile(), false);
        if (berth &&
            (await sailTo(dependencies, player, memory, knowledge, ship, berth))) {
            heading.set(ship, port);
            return true;
        }
    }
    heading.delete(ship);
    return false;
};
const ferry = async (dependencies, player, memory, knowledge, ship) => {
    const ferried = await ferryTurn(dependencies, player, memory, knowledge, ship);
    if (ferried) {
        (0, overseas_1.overseasStateFor)(memory).ferried.set(ship, dependencies.turn.value());
    }
    return ferried;
};
exports.ferry = ferry;
exports.default = exports.ferry;
//# sourceMappingURL=ferry.js.map