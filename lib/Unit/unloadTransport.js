"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unloadTransport = exports.landingsAfterUnload = exports.landingsFor = exports.landsOn = exports.freeLanding = void 0;
// Generic: a transport at the coast unloads its cargo where it's meant to go ashore, then waits.
//  - Passengers with an overseas plan (`lib/Unit/overseas`) go ashore only beside their target's landmass.
//  - Other cargo goes ashore anywhere but the landmass it set out from, or, where that isn't known (cargo from before
//    a load), anywhere it hasn't just come from (civ-clone/web-renderer#211).
//  - Only the cargo meant to go ashore here gives up its plan, and it lands only on the squares meant for it
//    (`landingsAfterUnload`, which `TravelOverseas` asks). The rest wakes with the unload but stays aboard
//    (civ-clone/web-renderer#1620).
//  - Cargo that would attack the shore or take an empty city from the ship (`lib/Unit/assault`) is woken for it too, and
//    the ship stays for the turn. It keeps its plan (civ-clone/web-renderer#2109).
const overseas_1 = require("./overseas");
const Types_1 = require("@civ-clone/library-unit/Types");
const Actions_1 = require("@civ-clone/library-unit/Actions");
const CanEnter_1 = require("@civ-clone/core-unit/Rules/CanEnter");
const goesRound_1 = require("./goesRound");
const assault_1 = require("./assault");
const shore_1 = require("./shore");
const orders_1 = require("@civ-clone/base-strategy-ai/lib/Unit/orders");
// Whether `player`'s units could land on `tile`: no other player's units or city there, though the player's own city
//  is a landing like any other square. Civ1 refuses a land unit on a ship any step onto another player's units, and an
//  empty rival city is taken rather than landed in (civ-clone/web-renderer#1606). A coast held all along is no landing,
//  so the ship sails on rather than unloading its cargo there turn after turn. `ferry`'s landings ask the same.
const freeLanding = (dependencies, player, tile) => {
    const city = dependencies.cityRegistry.getByTile(tile);
    return ((city === null || city.player() === player) &&
        dependencies.unitRegistry
            .getByTile(tile)
            .every((other) => other.player() === player));
};
exports.freeLanding = freeLanding;
// Whether `unit`, aboard a transport on `from`, could step ashore on `land`: a free landing (`freeLanding`) the rules
//  let it enter from there (`CanEnter`), and its routes don't go round (`goesRound`), as they do a treaty partner's
//  borders. `ferry` aims only for water beside such a square, so a ship doesn't wait for
//  ever beside a shore its cargo can't step on to (civ-clone/web-renderer#1620).
const landsOn = (dependencies, unit, land, from) => land.isLand() &&
    (0, exports.freeLanding)(dependencies, unit.player(), land) &&
    (0, CanEnter_1.canEnter)(unit, land, from, dependencies.ruleRegistry) &&
    !(0, goesRound_1.goesRound)(unit, land, from, dependencies.ruleRegistry);
exports.landsOn = landsOn;
// The squares beside `tile` where `unit`, aboard a transport there, should go ashore: none where it shouldn't.
const landingsFor = (dependencies, memory, unit, tile) => (0, shore_1.shoreFor)(dependencies, memory, unit, tile, (land) => (0, exports.landsOn)(dependencies, unit, land, tile));
exports.landingsFor = landingsFor;
// The squares each unit unloaded this turn is to go ashore on, none for one that stays aboard, and whether it was woken to
//  attack from the ship.
const ashore = new WeakMap();
// Where `unit`, unloaded this turn, is to go ashore: none if it's to stay aboard, and `null` if it wasn't unloaded
//  here this turn.
const landingsAfterUnload = (dependencies, unit) => {
    const unloadedAt = ashore.get(unit);
    return (unloadedAt === null || unloadedAt === void 0 ? void 0 : unloadedAt.turn) === dependencies.turn.value()
        ? unloadedAt.landings
        : null;
};
exports.landingsAfterUnload = landingsAfterUnload;
// The turn each transport last unloaded.
const unloaded = new WeakMap();
// Returns whether it unloaded, in which case the transport waits so the unloaded units can be moved first. Once a turn:
//  in port, its cargo stays aboard as it takes up its own orders, and unloading again woke the units it had just
//  unloaded, which fortified again, for as long as the turn's action limit allowed (civ-clone/web-renderer#377). Asked
//  again with cargo still aboard, it stays where it is for the turn: sailing on would carry off the units that have just
//  fortified in port.
const unloadTransport = (dependencies, memory, unit, tile, unload) => {
    const turn = dependencies.turn.value();
    if (!(unit instanceof Types_1.NavalTransport && unload && tile.isCoast())) {
        return false;
    }
    const cargo = unit.cargo();
    if (unloaded.get(unit) === turn) {
        // Cargo meant to stay aboard (`landingsAfterUnload`) doesn't keep the ship: it sails on with it. One woken to attack
        //  does, so that it can carry on from here next turn.
        if (cargo.every((passenger) => {
            var _a, _b;
            return ((_a = (0, exports.landingsAfterUnload)(dependencies, passenger)) === null || _a === void 0 ? void 0 : _a.length) === 0 &&
                !((_b = ashore.get(passenger)) === null || _b === void 0 ? void 0 : _b.assaults);
        })) {
            return false;
        }
        (0, orders_1.noOrders)(dependencies, unit);
        return true;
    }
    const assaulting = new Set(cargo.filter((passenger) => (0, assault_1.assaultFor)(dependencies, memory, passenger) !== null)), landings = new Map(cargo.map((passenger) => [
        passenger,
        (0, exports.landingsFor)(dependencies, memory, passenger, tile),
    ]));
    if (assaulting.size === 0 &&
        ![...landings.values()].some((tiles) => tiles.length > 0)) {
        // Cargo still awake from its last attack may have made this turn's before its ship was asked: the ship stays for it.
        if (cargo.some((passenger) => (0, assault_1.hasAssaulted)(dependencies, passenger))) {
            (0, orders_1.noOrders)(dependencies, unit);
            return true;
        }
        return false;
    }
    unit.action(unload);
    unloaded.set(unit, turn);
    // `Unload` wakes all the cargo. Those going ashore here are passengers no longer, and carry on with their own work
    //  from here. The rest keep their plans and stay aboard for the ship's next landing.
    landings.forEach((tiles, passenger) => {
        const assaults = assaulting.has(passenger);
        ashore.set(passenger, { turn, landings: tiles, assaults });
        // Awake for its attack, with its plan kept until it's ashore.
        if (assaults) {
            return;
        }
        // The island it set out from is kept until it's ashore (`TravelOverseas`): one that can't step off this turn isn't
        //  to land back there the next.
        if (tiles.length > 0) {
            (0, overseas_1.dropPassenger)(memory, passenger);
            return;
        }
        // Back to sleep aboard, as it boarded: awake, it would take its own turn, in port walking off the ship, which
        //  would then sail without it.
        const sleep = passenger
            .actions(passenger.tile())
            .find((action) => action instanceof Actions_1.Sleep);
        if (sleep) {
            passenger.action(sleep);
        }
    });
    unit.setWaiting();
    // skip out to allow the unloaded units to be moved.
    return true;
};
exports.unloadTransport = unloadTransport;
exports.default = exports.unloadTransport;
//# sourceMappingURL=unloadTransport.js.map