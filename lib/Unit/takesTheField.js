"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.holdsBack = exports.mayInvade = exports.invades = exports.INVADERS_OUT = exports.mayExplore = exports.takesTheField = void 0;
const Types_1 = require("@civ-clone/library-unit/Types");
const Path_1 = require("@civ-clone/core-world-path/Path");
const WarStrain_1 = require("@civ-clone/base-leader-personality/Rules/Player/WarStrain");
const standDown_1 = require("./standDown");
const traits_1 = require("@civ-clone/core-unit/traits");
const overseas_1 = require("./overseas");
const combine_1 = require("@civ-clone/base-leader-personality/lib/combine");
const inOwnCity = (dependencies, unit) => { var _a; return ((_a = dependencies.cityRegistry.getByTile(unit.tile())) === null || _a === void 0 ? void 0 : _a.player()) === unit.player(); };
// A land unit that attacks better than it defends.
const isAttacker = (unit) => (0, traits_1.isA)(unit, Types_1.Land) && unit.attack().value() > unit.defence().value();
// The tiles found this turn to have a way back to one of a player's cities, and those found to have none, for each kind of
//  unit: one search answers for every unit shut in by the same rivals.
let waysBack = null;
const waysBackFor = (turn, unit) => {
    var _a, _b;
    if (waysBack === null || waysBack.turn !== turn) {
        waysBack = { turn, byPlayer: new WeakMap() };
    }
    const { byPlayer } = waysBack, byType = (_a = byPlayer.get(unit.player())) !== null && _a !== void 0 ? _a : new Map(), tiles = (_b = byType.get(unit.constructor)) !== null && _b !== void 0 ? _b : new Map();
    byPlayer.set(unit.player(), byType);
    byType.set(unit.constructor, tiles);
    return tiles;
};
// Whether `unit` has a path to one of the cities `standDown` would try. By land alone isn't enough, with a rival's city or
//  units in the way.
const hasWayBack = (dependencies, unit) => {
    const turn = dependencies.turn.value(), tiles = waysBackFor(turn, unit), known = tiles.get(unit.tile());
    if (known !== undefined) {
        return known;
    }
    let shutIn = null;
    for (const city of (0, standDown_1.citiesInReach)(dependencies, unit.player(), unit, turn).slice(0, standDown_1.CITIES_TRIED)) {
        // The search before this one went everywhere the unit can go, and never came to this city.
        if ((shutIn === null || shutIn === void 0 ? void 0 : shutIn.size) &&
            ![city.tile(), ...city.tile().getNeighbours()].some((tile) => shutIn.has(tile))) {
            continue;
        }
        const { path, explored } = Path_1.default.search(unit, unit.tile(), city.tile(), dependencies.pathFinderRegistry);
        if (path) {
            // Not for the tiles on the way: `standDown` tries the cities nearest each unit, which there may be others.
            tiles.set(unit.tile(), true);
            return true;
        }
        shutIn = explored;
    }
    // Only its own tile if a city further off than those tried is within the tiles it can go to.
    [
        unit.tile(),
        ...(shutIn !== null &&
            !dependencies.cityRegistry
                .getByPlayer(unit.player())
                .some((city) => [city.tile(), ...city.tile().getNeighbours()].some((tile) => shutIn.has(tile)))
            ? shutIn
            : []),
    ].forEach((tile) => tiles.set(tile, false));
    return false;
};
// How many attackers `player` may have out at once.
const mostOut = (dependencies, player) => {
    const strain = (0, combine_1.sum)(dependencies.ruleRegistry, WarStrain_1.default, player);
    return strain <= 0
        ? Infinity
        : Math.floor(dependencies.cityRegistry.getByPlayer(player).length / strain + 1e-9);
};
// Whether `unit` is among the first `most` attackers out, or would be if it left now. In the registry's order, so that
//  with more out than there may be, the same ones carry on each time they ask. Those dug in away from the player's
//  cities don't count: they aren't going anywhere.
const hasPlace = (dependencies, unit, most) => {
    const player = unit.player(), { passengers } = (0, overseas_1.overseasStateFor)(dependencies.memoryRegistry.memoryFor(player));
    let places = most;
    if (places <= 0) {
        return false;
    }
    for (const other of dependencies.unitRegistry.getByPlayer(player)) {
        if (!(passengers.has(other) ||
            (!inOwnCity(dependencies, other) &&
                (other === unit || other.busy() === null))) ||
            !isAttacker(other)) {
            continue;
        }
        if (other === unit) {
            return true;
        }
        if (--places <= 0) {
            return false;
        }
    }
    return true;
};
const takesTheField = (dependencies, unit) => {
    const most = mostOut(dependencies, unit.player());
    return (most === Infinity ||
        !(0, traits_1.isA)(unit, Types_1.Land) ||
        hasPlace(dependencies, unit, most) ||
        (!inOwnCity(dependencies, unit) && !hasWayBack(dependencies, unit)));
};
exports.takesTheField = takesTheField;
// Whether a unit may go exploring: any but an attacker there are enough out of already.
const mayExplore = (dependencies, unit) => mostOut(dependencies, unit.player()) === Infinity ||
    !isAttacker(unit) ||
    (0, exports.takesTheField)(dependencies, unit);
exports.mayExplore = mayExplore;
// The fewest attackers a leader may have out for it to invade overseas: one or two gathered in port are hardly ever
//  strong enough for a city (`MUSTER`), and would only keep the rest at home while they waited.
exports.INVADERS_OUT = 3;
// Whether `player`'s leader invades overseas at all. One already in port when its leader stops is called back
//  (`TravelOverseas`).
const invades = (dependencies, player) => mostOut(dependencies, player) >= exports.INVADERS_OUT;
exports.invades = invades;
// Whether a unit may set off to invade overseas.
const mayInvade = (dependencies, unit) => (0, exports.invades)(dependencies, unit.player()) && (0, exports.takesTheField)(dependencies, unit);
exports.mayInvade = mayInvade;
// Whether `player`'s leader is too weary of war to have `perCity` attackers out for each of its cities. By the leader
//  alone, not how many attackers it has now, so that the answer doesn't come and go with each one built or lost.
const holdsBack = (dependencies, player, perCity) => (0, combine_1.sum)(dependencies.ruleRegistry, WarStrain_1.default, player) * perCity > 1;
exports.holdsBack = holdsBack;
exports.default = exports.takesTheField;
//# sourceMappingURL=takesTheField.js.map