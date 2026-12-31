"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canFerryFromLandmassOf = exports.planEscort = exports.isFerrying = exports.canBerthAt = exports.planInvasion = exports.invasionTargets = exports.planGarrison = exports.candidatesFor = exports.citiesShortOfDefenders = exports.originOf = exports.isPassenger = exports.isFounder = exports.waitingAt = exports.reachesOverseas = exports.RELUCTANT_CITIES = exports.shareOfTile = exports.settlesOverseas = exports.SEAFARING_CITIES = exports.SCARCE_SITES = exports.mustered = exports.musterWaited = exports.invadersFor = exports.travel = exports.dropPassenger = exports.planPassenger = exports.canFerryFrom = exports.MUSTER_WAIT = exports.MUSTER = exports.INVADERS = exports.ESCORT_WAIT = exports.overseasStateFor = void 0;
// Generic: taking land units to another landmass by sea (civ-clone/web-renderer#211, #374). A land unit with nothing
//  left to do on its own landmass and a target on another one is a passenger: it walks to the player's port nearest
//  that target and waits there, embarking when a transport comes alongside. A transport (`Strategies/Unit/Ferry`)
//  sails to the passengers' port, takes them aboard, carries them to the target's coast and unloads them, after which
//  they carry on with their usual work there. v474.05 does much the same with a stack drawn to a port and a ship
//  picking a destination for its cargo (OpenCivOne `AIEngine.cs` `F0_25fb_0c9d`, L944-1253).
//
// Nothing here is saved: the cargo is the engine's own (`TransportManifest`), and each passenger's target is worked out
//  again from the survey's board. A game loaded mid-voyage carries on, unloading on the first other landmass reached.
const FoundsCities_1 = require("@civ-clone/base-unit-trait-founds-cities/FoundsCities");
const traits_1 = require("@civ-clone/core-unit/traits");
const Actions_1 = require("@civ-clone/library-unit/Actions");
const Types_1 = require("@civ-clone/library-unit/Types");
const carriesUnits_1 = require("./carriesUnits");
const defence_1 = require("../City/defence");
const rivals_1 = require("../Player/rivals");
const AttackConfidence_1 = require("@civ-clone/base-leader-personality/Rules/Player/AttackConfidence");
const strength_1 = require("@civ-clone/core-power/lib/strength");
const combine_1 = require("@civ-clone/base-leader-personality/lib/combine");
const OverseasReach_1 = require("@civ-clone/base-leader-personality/Rules/Player/OverseasReach");
const OverseasRoom_1 = require("@civ-clone/base-leader-personality/Rules/Player/OverseasRoom");
const OverseasSettlers_1 = require("@civ-clone/base-leader-personality/Rules/Player/OverseasSettlers");
const Path_1 = require("@civ-clone/core-world-path/Path");
const explored_1 = require("../Player/explored");
const explorers_1 = require("../City/explorers");
const knownCities_1 = require("../Player/knownCities");
const liveCities_1 = require("../City/liveCities");
const envoys_1 = require("./envoys");
const orders_1 = require("@civ-clone/base-strategy-ai/lib/Unit/orders");
const reachable_1 = require("@civ-clone/base-strategy-ai/lib/Unit/reachable");
const states = new WeakMap();
// The units that have boarded a ship to go overseas, wherever they are since.
const sailed = new WeakSet();
const overseasStateFor = (memory) => {
    if (!states.has(memory)) {
        states.set(memory, {
            passengers: new Map(),
            origins: new Map(),
            ferried: new Map(),
            heading: new Map(),
        });
    }
    return states.get(memory);
};
exports.overseasStateFor = overseasStateFor;
// How long a lone founder waits in port for an escort before sailing without one.
exports.ESCORT_WAIT = 3;
// How many invaders go for the same enemy city, where other roles go one to a target.
exports.INVADERS = 8;
// How much stronger in attack invaders gathered for a city must be than its owner's defence on its landmass before they
//  board, as their leader sees it (`AttackConfidence`), and the most turns they wait to be (Dom, on
//  civ-clone/web-renderer#374: landing one unit at a time lost most of them).
exports.MUSTER = 2;
exports.MUSTER_WAIT = 15;
const landmassOf = (dependencies, tile) => (0, explorers_1.continentOf)(dependencies.turn.value(), tile);
// Whether `unit` can be carried by sea at all: a land unit, not one aboard already (a land unit at sea).
const canTravel = (unit) => (0, traits_1.isA)(unit, Types_1.Land) && !unit.destroyed() && unit.tile().isLand();
// The player's coastal cities on `landmass`, nearest `target` first.
const portsOn = (dependencies, player, landmass, target) => dependencies.cityRegistry
    .getByPlayer(player)
    .filter((city) => landmass.has(city.tile()) && city.tile().isCoast())
    .sort((a, b) => a.tile().distanceFrom(target) - b.tile().distanceFrom(target));
// Whether `player` has a transport, or `port` could build one: without either, a passenger would wait for ever.
const canFerryFrom = (dependencies, player, port) => dependencies.unitRegistry
    .getByPlayer(player)
    .some((unit) => (0, carriesUnits_1.isFerry)(unit, dependencies.ruleRegistry)) ||
    dependencies.cityBuildRegistry
        .getByCity(port)
        .available()
        .some((buildItem) => (0, carriesUnits_1.isFerryType)(buildItem.item(), dependencies.ruleRegistry));
exports.canFerryFrom = canFerryFrom;
// The nearest of `candidates` on another landmass than `unit`'s, and the port it would sail from, if the player can
//  ferry it. Targets other passengers are already going for are left to them: one each, or `INVADERS` invaders.
const destination = (dependencies, player, memory, unit, role, candidates, isWorthIt) => {
    const home = landmassOf(dependencies, unit.tile()), going = new Map(), share = role === 'invader' ? exports.INVADERS : 1;
    (0, exports.overseasStateFor)(memory).passengers.forEach((passenger, other) => {
        var _a;
        if (other !== unit && !other.destroyed()) {
            going.set(passenger.target, ((_a = going.get(passenger.target)) !== null && _a !== void 0 ? _a : 0) + 1);
        }
    });
    for (const target of [...candidates]
        .filter((tile) => { var _a; return !home.has(tile) && ((_a = going.get(tile)) !== null && _a !== void 0 ? _a : 0) < share; })
        .sort((a, b) => a.distanceFrom(unit.tile()) - b.distanceFrom(unit.tile()))) {
        const [port] = portsOn(dependencies, player, home, target);
        if (port && (0, exports.canFerryFrom)(dependencies, player, port) && isWorthIt(target)) {
            return { target, port };
        }
    }
    return null;
};
// `unit`'s overseas plan as a `role`, kept while its target is still worth going for, or made afresh from `candidates`.
//  A judgement of a candidate that takes some working out goes in `isWorthIt`, asked only about one that `unit` is
//  already going for or could be ferried to.
const planPassenger = (dependencies, player, memory, unit, role, candidates, isWorthIt = () => true) => {
    if (!canTravel(unit)) {
        return null;
    }
    const { passengers } = (0, exports.overseasStateFor)(memory), known = passengers.get(unit);
    if (known &&
        known.role === role &&
        candidates.includes(known.target) &&
        isWorthIt(known.target)) {
        return known;
    }
    // An escort goes with its founder, so it's kept only while that founder is still going (`planEscort` makes one).
    if (role === 'escort') {
        passengers.delete(unit);
        return null;
    }
    const found = destination(dependencies, player, memory, unit, role, candidates, isWorthIt);
    if (!found) {
        passengers.delete(unit);
        return null;
    }
    const passenger = { ...found, role, since: null };
    passengers.set(unit, passenger);
    return passenger;
};
exports.planPassenger = planPassenger;
const dropPassenger = (memory, unit) => {
    (0, exports.overseasStateFor)(memory).passengers.delete(unit);
};
exports.dropPassenger = dropPassenger;
// A transport of the player's beside `tile`, at sea, with room for `unit`.
const transportBeside = (dependencies, player, unit, tile) => {
    var _a;
    return (_a = tile
        .getNeighbours()
        .find((neighbour) => neighbour.isWater() &&
        dependencies.unitRegistry
            .getByTile(neighbour)
            .some((other) => other.player() === player &&
            other instanceof Types_1.NavalTransport &&
            other.hasCapacity() &&
            other.canStow(unit)))) !== null && _a !== void 0 ? _a : null;
};
// A passenger's turn: walk to its port, board a transport that's alongside, or wait in port for one. Returns whether
//  it did any of those (and so its turn is taken care of).
const travel = (dependencies, player, memory, unit, passenger) => {
    var _a;
    const tile = unit.tile(), portTile = passenger.port.tile();
    if (passenger.port.player() !== player || passenger.port.destroyed()) {
        (0, exports.dropPassenger)(memory, unit);
        return false;
    }
    if (tile !== portTile) {
        if (((_a = memory.unitPathData.get(unit)) === null || _a === void 0 ? void 0 : _a.end()) !== portTile) {
            const path = Path_1.default.for(unit, tile, portTile, dependencies.pathFinderRegistry);
            if (!path) {
                (0, exports.dropPassenger)(memory, unit);
                return false;
            }
            memory.unitPathData.set(unit, path);
        }
        // `moveUnit` takes it along the path.
        return false;
    }
    if (passenger.since === null) {
        passenger.since = dependencies.turn.value();
    }
    const alongside = transportBeside(dependencies, player, unit, tile), embark = alongside &&
        unit
            .actions(alongside)
            .find((action) => action instanceof Actions_1.Embark);
    if (embark &&
        (passenger.role !== 'invader' ||
            (0, exports.mustered)(dependencies, player, memory, passenger))) {
        (0, exports.overseasStateFor)(memory).origins.set(unit, landmassOf(dependencies, tile));
        sailed.add(unit);
        // The `instanceof` narrows it to a type that isn't assignable to `Action` (civ-clone/web-renderer#21).
        unit.action(embark);
        return true;
    }
    (0, orders_1.noOrders)(dependencies, unit);
    return true;
};
exports.travel = travel;
// The invaders going for `target`, that have reached their port or set sail.
const invadersFor = (memory, target) => [...(0, exports.overseasStateFor)(memory).passengers.entries()].filter(([unit, passenger]) => passenger.role === 'invader' &&
    passenger.target === target &&
    passenger.since !== null &&
    !unit.destroyed());
exports.invadersFor = invadersFor;
// How long the first of the invaders going for `target` has waited.
const musterWaited = (dependencies, memory, target) => Math.max(0, ...(0, exports.invadersFor)(memory, target).map(([, passenger]) => dependencies.turn.value() - passenger.since));
exports.musterWaited = musterWaited;
// Whether the invaders going for `passenger`'s target are strong enough to take it (`MUSTER`), or have waited long
//  enough (`MUSTER_WAIT`).
const mustered = (dependencies, player, memory, passenger) => {
    const city = dependencies.cityRegistry.getByTile(passenger.target);
    if (city === null ||
        (0, exports.musterWaited)(dependencies, memory, passenger.target) >= exports.MUSTER_WAIT) {
        return true;
    }
    const landmass = landmassOf(dependencies, passenger.target), { attack } = (0, strength_1.militaryStrength)((0, exports.invadersFor)(memory, passenger.target).map(([unit]) => unit), dependencies.ruleRegistry), { defence } = (0, strength_1.militaryStrength)(dependencies.unitRegistry
        .getByPlayer(city.player())
        .filter((unit) => landmass.has(unit.tile())), dependencies.ruleRegistry);
    return (attack *
        (0, combine_1.product)(dependencies.ruleRegistry, AttackConfidence_1.default, player, city.player()) >=
        exports.MUSTER * defence);
};
exports.mustered = mustered;
// A number from 0 to 99 for `unit`, the same every turn, to pick a share of a player's units by.
const shareOf = (unit) => [...unit.id()].reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) % 100, 7);
// How few sites for cities a landmass has left, by the survey's board, for it to count as filling up.
exports.SCARCE_SITES = 6;
// How many cities a player has before its leader's liking for the sea sends founders away from room at home
//  (`OverseasRoom`, civ-clone/web-renderer#2361).
exports.SEAFARING_CITIES = 3;
// Whether `landmass` is the player's homeland, which a seafarer leaves with room to spare: most of its cities are on it.
//  Only ever one landmass is, or founders would be sent back and forth.
const isHomeland = (dependencies, player, landmass) => {
    const cities = dependencies.cityRegistry.getByPlayer(player), here = cities.filter((city) => landmass.has(city.tile())).length;
    return here * 2 > cities.length;
};
// Whether `unit`'s landmass is filling up, with fewer than `SCARCE_SITES` sites left (Dom, on
//  civ-clone/web-renderer#374). Counting a landmass shared with another player too sent Expansionists away from room
//  they had at home, and they founded fewer cities.
//  Not before the player has explored it: until then it knows of few sites however many there are
//  (civ-clone/web-renderer#2361).
//  A leader with `OverseasRoom` counts its homeland as filling up that many sites sooner, explored or not.
const homeIsFillingUp = (dependencies, player, memory, unit) => {
    const home = landmassOf(dependencies, unit.tile()), sites = memory.targets.goodSitesForCities.filter((tile) => home.has(tile)).length, room = (0, combine_1.sum)(dependencies.ruleRegistry, OverseasRoom_1.default, player);
    // A seafarer leaves its homeland with room to spare, so what it has yet to explore there doesn't matter to it. No other
    //  landmass counts: a colony on a small island always has few sites left, and founders put ashore there would be sent
    //  straight back. Nor does one that has sailed already leave early again, or it would come and go for as long as it
    //  found its site taken. So away from its homeland, and with its cities evenly split between two, a seafarer waits
    //  longer than others would: until there's nothing left to do where it is.
    if (room > 0 &&
        dependencies.cityRegistry.getByPlayer(player).length >= exports.SEAFARING_CITIES) {
        return (!sailed.has(unit) &&
            isHomeland(dependencies, player, home) &&
            sites < exports.SCARCE_SITES + room);
    }
    return (sites < exports.SCARCE_SITES &&
        (0, explored_1.explored)(dependencies, player, memory, home, (0, explored_1.claimed)(memory)));
};
// Whether `unit`, a founder, is one of the share its leader sends overseas before its landmass is full, once it's
//  filling up (`OverseasSettlers`, civ-clone/web-renderer#374). Sent while there was still plenty of room
//  at home, Expansionists founded fewer cities in all.
const settlesOverseas = (dependencies, player, memory, unit) => (0, exports.isFounder)(unit) &&
    shareOf(unit) <
        100 * (0, combine_1.sum)(dependencies.ruleRegistry, OverseasSettlers_1.default, player) &&
    homeIsFillingUp(dependencies, player, memory, unit);
exports.settlesOverseas = settlesOverseas;
// A number from 0 to 99 for the tile at `x`, `y`, to pick a share of a player's cities by: well mixed, so that cities near
//  each other, or founded one after another, don't all fall on the same side. Nothing but the map decides it, so the
//  same game always picks the same cities.
const shareOfTile = (x, y) => {
    let hash = Math.imul(x + 1, 0x9e3779b1) ^ Math.imul(y + 1, 0x85ebca6b);
    hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
    hash = Math.imul(hash ^ (hash >>> 12), 0x297a2d39);
    return ((hash ^ (hash >>> 15)) >>> 0) % 100;
};
exports.shareOfTile = shareOfTile;
// How many cities a player has before its leader's reluctance to cross the sea counts: a player on an island too small
//  for more would otherwise never leave it (civ-clone/web-renderer#632).
exports.RELUCTANT_CITIES = 3;
// Whether founders from `city` cross the sea for a site when there are none left at home: for a leader who stays ashore,
//  those of only a share of its cities (`OverseasReach`, civ-clone/web-renderer#2361). It goes by the city, so that one
//  whose founders wouldn't go doesn't build them for it. A founder with no city always goes.
const reachesOverseas = (dependencies, player, city) => city === null ||
    dependencies.cityRegistry.getByPlayer(player).length < exports.RELUCTANT_CITIES ||
    (0, exports.shareOfTile)(city.tile().x(), city.tile().y()) <
        100 * (0, combine_1.product)(dependencies.ruleRegistry, OverseasReach_1.default, player);
exports.reachesOverseas = reachesOverseas;
// The passengers waiting in `port`.
const waitingAt = (memory, port) => [...(0, exports.overseasStateFor)(memory).passengers.entries()].filter(([unit, passenger]) => passenger.port === port &&
    passenger.since !== null &&
    !unit.destroyed() &&
    unit.tile() === port.tile());
exports.waitingAt = waitingAt;
// Whether `unit` is a founder (it `FoundsCities`), as opposed to a unit that explores or escorts.
const isFounder = (unit) => unit.hasTrait(FoundsCities_1.default);
exports.isFounder = isFounder;
const isPassenger = (memory, unit) => (0, exports.overseasStateFor)(memory).passengers.has(unit);
exports.isPassenger = isPassenger;
const originOf = (memory, unit) => { var _a; return (_a = (0, exports.overseasStateFor)(memory).origins.get(unit)) !== null && _a !== void 0 ? _a : null; };
exports.originOf = originOf;
// The player's cities that are short of the defenders they keep, wherever they are, or of those `isCandidate` picks.
const citiesShortOfDefenders = (dependencies, knowledge, player, isCandidate = () => true) => dependencies.cityRegistry
    .getByPlayer(player)
    .filter((city) => isCandidate(city.tile()) &&
    (0, defence_1.isShortOfDefenders)(dependencies, knowledge, city))
    .map((city) => city.tile());
exports.citiesShortOfDefenders = citiesShortOfDefenders;
// The candidates `unit`'s role chooses from: land to explore, sites for cities, cities short of defenders, or, for an
//  escort, the targets of the founders it could go with.
const candidatesFor = (dependencies, knowledge, player, memory, unit, role) => role === 'explorer'
    ? memory.targets.landTilesToExplore
    : role === 'founder'
        ? memory.targets.goodSitesForCities
        : role === 'garrison'
            ? (0, exports.citiesShortOfDefenders)(dependencies, knowledge, player)
            : role === 'invader'
                ? (0, exports.invasionTargets)(dependencies, player, unit)
                : role === 'trader'
                    ? (0, envoys_1.tradeTargets)(dependencies, player, unit)
                    : [...(0, exports.overseasStateFor)(memory).passengers.entries()]
                        .filter(([other, passenger]) => other !== unit && passenger.role === 'founder')
                        .map(([, passenger]) => passenger.target);
exports.candidatesFor = candidatesFor;
// A defender with nothing to do on its own landmass goes to a city of the player's on another one that's short of
//  defenders, one at a time for each city (civ-clone/web-renderer#441): a new city overseas is founded with a single
//  escort, and its garrison grows only if it can build one.
const planGarrison = (dependencies, knowledge, player, memory, unit) => {
    var _a;
    if (!canTravel(unit) || !(0, defence_1.isDefender)(unit)) {
        return null;
    }
    // Only a city on another landmass can be a new target, so the rest aren't looked at, but for the one it's going to.
    const home = landmassOf(dependencies, unit.tile()), going = (_a = (0, exports.overseasStateFor)(memory).passengers.get(unit)) === null || _a === void 0 ? void 0 : _a.target;
    return (0, exports.planPassenger)(dependencies, player, memory, unit, 'garrison', (0, exports.citiesShortOfDefenders)(dependencies, knowledge, player, (tile) => tile === going || !home.has(tile)));
};
exports.planGarrison = planGarrison;
// An attacker: a land unit with more attack than defence, not a worker.
const isInvader = (unit) => (0, traits_1.isA)(unit, Types_1.Land) &&
    !(0, exports.isFounder)(unit) &&
    unit.attack().value() > unit.defence().value();
// The cities of `player`'s rival, one enemy at a time (`rivalOf`), on another landmass than `unit`'s. The cities are those
//  `knownEnemyCities` gives, in its order.
const rivalCitiesOverseas = (dependencies, player, unit) => {
    // Only the rival's cities can be targets, so with no rival there's nothing to weigh.
    const rival = (0, rivals_1.rivalOf)(dependencies, player);
    if (rival === null || !(0, rivals_1.isEnemy)(dependencies, player, rival)) {
        return [];
    }
    const home = landmassOf(dependencies, unit.tile());
    // Standing cities only: the registry keeps destroyed ones (civ-clone/web-renderer#1163).
    return (0, liveCities_1.liveCities)(dependencies).filter((city) => city.player() === rival &&
        (0, knownCities_1.knowsCity)(dependencies, player, city) &&
        !home.has(city.tile()));
};
// Judges whether a rival's city is on a landmass where the rival is weaker than `player`, its units there against all of
//  `player`'s, as its leader sees it (`AttackConfidence`): an Aggressive leader takes on a stronger enemy than a Friendly
//  one (civ-clone/web-renderer#374). Each unit's attack and defence is asked of the rules (civ-clone/web-renderer#1088),
//  so `player`'s are counted only until they're enough, and each landmass is judged once: `continentOf` gives each one
//  set a turn.
const weaklyHeld = (dependencies, player) => {
    const judged = new Map(), isWeak = (rival, landmass) => {
        const defence = (0, rivals_1.powerOf)(dependencies, dependencies.unitRegistry
            .getByPlayer(rival)
            .filter((other) => landmass.has(other.tile())));
        return (0, rivals_1.hasPowerOver)(dependencies, player, rival, defence);
    };
    return (city) => {
        const landmass = landmassOf(dependencies, city.tile());
        if (!judged.has(landmass)) {
            judged.set(landmass, isWeak(city.player(), landmass));
        }
        return judged.get(landmass);
    };
};
// The cities `unit` could be sent to invade: its player's rival's, on another landmass, where the rival is weaker.
const invasionTargets = (dependencies, player, unit) => rivalCitiesOverseas(dependencies, player, unit)
    .filter(weaklyHeld(dependencies, player))
    .map((city) => city.tile());
exports.invasionTargets = invasionTargets;
// An attacker with no enemy city it can reach, and nothing to explore, goes for one overseas (civ-clone/web-renderer#374),
//  up to `INVADERS` to a city, so that a ferry sails with a load. The two sides' power is weighed only for a city it
//  could be ferried to: weighing it for every attacker was a large part of a long game's turns
//  (civ-clone/web-renderer#2493).
const planInvasion = (dependencies, player, memory, unit) => {
    if (!isInvader(unit)) {
        return null;
    }
    const cities = new Map(rivalCitiesOverseas(dependencies, player, unit).map((city) => [city.tile(), city])), isWeaklyHeld = weaklyHeld(dependencies, player);
    return (0, exports.planPassenger)(dependencies, player, memory, unit, 'invader', [...cities.keys()], (target) => isWeaklyHeld(cities.get(target)));
};
exports.planInvasion = planInvasion;
// Whether `ship` could sail alongside `port`: a water tile beside it is one it can reach.
const canBerthAt = (ship, port) => {
    const reachable = (0, reachable_1.default)(ship);
    return port
        .tile()
        .getNeighbours()
        .some((tile) => tile.isWater() && (reachable === null || reachable.has(tile)));
};
exports.canBerthAt = canBerthAt;
// Whether `unit`, a ship, is busy ferrying: it has passengers aboard, or took or sailed for some in the last turn.
const isFerrying = (dependencies, memory, unit) => {
    var _a;
    return (unit instanceof Types_1.NavalTransport &&
        unit.hasCargo()) ||
        ((_a = (0, exports.overseasStateFor)(memory).ferried.get(unit)) !== null && _a !== void 0 ? _a : -Infinity) >=
            dependencies.turn.value() - 1;
};
exports.isFerrying = isFerrying;
// An escort for a founder waiting in a port on `unit`'s landmass that has none yet: `unit` goes with it, to the same
//  target from the same port. Settlers go overseas with an escort (Dom, on #374).
const planEscort = (dependencies, memory, unit) => {
    if (!canTravel(unit) || (0, exports.isFounder)(unit) || unit.defence().value() <= 0) {
        return null;
    }
    const home = landmassOf(dependencies, unit.tile()), { passengers } = (0, exports.overseasStateFor)(memory), escorted = new Set([...passengers.values()]
        .filter((passenger) => passenger.role === 'escort')
        .map((passenger) => passenger.target)), founder = [...passengers.values()].find((passenger) => passenger.role === 'founder' &&
        home.has(passenger.port.tile()) &&
        !escorted.has(passenger.target));
    if (!founder) {
        return null;
    }
    const escort = {
        target: founder.target,
        role: 'escort',
        port: founder.port,
        since: null,
    };
    passengers.set(unit, escort);
    return escort;
};
exports.planEscort = planEscort;
// Whether the player could ferry a unit from `tile`'s landmass: it has a coastal city there it can sail from.
const canFerryFromLandmassOf = (dependencies, player, tile) => {
    const home = landmassOf(dependencies, tile);
    return dependencies.cityRegistry
        .getByPlayer(player)
        .some((city) => home.has(city.tile()) &&
        city.tile().isCoast() &&
        (0, exports.canFerryFrom)(dependencies, player, city));
};
exports.canFerryFromLandmassOf = canFerryFromLandmassOf;
//# sourceMappingURL=overseas.js.map