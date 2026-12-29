"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.settlerWork = exports.isBoxedIn = exports.BOXED_IN_AFTER = exports.AVOID_TURNS = exports.STUCK_TURNS = void 0;
// Generic: a worker founds a city, irrigates, mines or builds a road where it stands, or else claims the nearest good
//  city site it can reach and sets off along a path to it. Either way the move executor runs next.
const citySites_1 = require("../citySites");
const Path_1 = require("@civ-clone/core-world-path/Path");
const CitySite_1 = require("@civ-clone/base-strategy-ai/Rules/CitySite");
const movesBetween_1 = require("../movesBetween");
const reachable_1 = require("@civ-clone/base-strategy-ai/lib/Unit/reachable");
// The site the worker should still be heading for, if any. A site is given up when the worker has reached it, when
//  it's no longer a good place for a city (say another city was founded nearby), or when the worker has lost its path
//  and no new one can be found. Giving it up frees it for the survey to offer again.
const siteToKeep = (dependencies, player, memory, knowledge, unit, tile, target) => {
    var _a;
    if (!target) {
        return undefined;
    }
    if (target !== tile &&
        knowledge.shouldBuildCity(dependencies, player, target)) {
        if (memory.unitPathData.has(unit)) {
            return target;
        }
        const path = Path_1.default.for(unit, tile, target, dependencies.pathFinderRegistry);
        if (path) {
            memory.unitPathData.set(unit, path);
            return target;
        }
    }
    memory.siteJourneys.delete(unit);
    memory.unitTargetData.delete(unit);
    if (((_a = memory.unitPathData.get(unit)) === null || _a === void 0 ? void 0 : _a.end()) === target) {
        memory.unitPathData.delete(unit);
    }
    return undefined;
};
const byDistance = (memory, tile) => memory.targets.goodSitesForCities.sort((a, b) => a.distanceFrom(tile) - b.distanceFrom(tile));
// The first of `candidates`, sites on the board, that the worker can reach:
//  claimed as its target, with the path to it, and taken off the board. Whether there was one.
const claimSite = (dependencies, memory, unit, tile, candidates) => {
    const sites = memory.targets.goodSitesForCities;
    // Only worked out if there's a site to check.
    let reachable;
    for (const site of candidates) {
        // Nor a site the rules keep the worker off (`CanEnter`), where no route leads (civ-clone/web-renderer#1897).
        if (site === tile || !(0, reachable_1.mayEnter)(unit, site, dependencies.ruleRegistry)) {
            continue;
        }
        if (reachable === undefined) {
            reachable = (0, reachable_1.default)(unit);
        }
        // On another continent: a search would cover the whole of this one and find nothing. Once ships have shown the
        //  players other continents, most of the board can be sites like that, and searching for each of them, for each
        //  worker with no site, every turn, was most of the game's time.
        if (reachable !== null && !reachable.has(site)) {
            continue;
        }
        const path = Path_1.default.for(unit, tile, site, dependencies.pathFinderRegistry);
        if (path) {
            sites.splice(sites.indexOf(site), 1);
            memory.unitTargetData.set(unit, site);
            memory.unitPathData.set(unit, path);
            return true;
        }
    }
    return false;
};
// How many turns a worker heads for a site without coming nearer before it gives it up, and how many more before it may
//  choose it again.
exports.STUCK_TURNS = 5;
exports.AVOID_TURNS = 20;
// How many sites a worker gives up near one place before it does other work for `AVOID_TURNS`, and again after each it
//  gives up there from then on.
exports.BOXED_IN_AFTER = 3;
// Whether `unit` hasn't lately given `site` up. A game loaded starts counting afresh, as it does choosing the sites.
const mayChoose = (dependencies, memory, unit, site) => { var _a, _b; return ((_b = (_a = memory.sitesGivenUp.get(unit)) === null || _a === void 0 ? void 0 : _a.get(site)) !== null && _b !== void 0 ? _b : 0) <= dependencies.turn.value(); };
// Whether `unit` has gone `STUCK_TURNS` without coming nearer `target`: another player's units can keep it off a tile on
//  its way for good, and it would walk to and fro in front of them.
const isStuck = (dependencies, memory, unit, tile, target) => {
    var _a, _b;
    const turn = dependencies.turn.value(), left = (_b = (_a = memory.unitPathData.get(unit)) === null || _a === void 0 ? void 0 : _a.length) !== null && _b !== void 0 ? _b : (0, movesBetween_1.default)(tile, target), journey = memory.siteJourneys.get(unit);
    // A longer way than any yet, as round what has come in between, is begun afresh; one gone to and fro on isn't.
    if (!journey ||
        journey.target !== target ||
        left < journey.left ||
        left > journey.longest) {
        memory.siteJourneys.set(unit, {
            target,
            left,
            longest: (journey === null || journey === void 0 ? void 0 : journey.target) === target ? Math.max(journey.longest, left) : left,
            since: turn,
        });
        return false;
    }
    return turn - journey.since >= exports.STUCK_TURNS;
};
// How far round itself a worker looks for a better site than the nearest: the tiles a city there would work.
const LOOKS_ROUND = 2;
// Whether `unit` has given up so many sites from where it is that it does other work for now: it's the unit that's shut
//  in, and any other site would go the same way.
const isBoxedIn = (dependencies, memory, unit) => { var _a, _b; return ((_b = (_a = memory.boxedIn.get(unit)) === null || _a === void 0 ? void 0 : _a.until) !== null && _b !== void 0 ? _b : 0) > dependencies.turn.value(); };
exports.isBoxedIn = isBoxedIn;
// Has `unit` give `target` up for `AVOID_TURNS`, back on the board for another worker.
const giveUp = (dependencies, memory, unit, tile, target) => {
    var _a;
    const turn = dependencies.turn.value(), sites = memory.targets.goodSitesForCities, boxed = memory.boxedIn.get(unit), near = boxed !== undefined && (0, movesBetween_1.default)(boxed.tile, tile) <= LOOKS_ROUND, times = near ? boxed.times + 1 : 1, avoided = (_a = memory.sitesGivenUp.get(unit)) !== null && _a !== void 0 ? _a : new Map();
    memory.boxedIn.set(unit, {
        tile: near ? boxed.tile : tile,
        times,
        until: times >= exports.BOXED_IN_AFTER ? turn + exports.AVOID_TURNS : 0,
    });
    avoided.set(target, turn + exports.AVOID_TURNS);
    memory.sitesGivenUp.set(unit, avoided);
    memory.siteJourneys.delete(unit);
    memory.unitTargetData.delete(unit);
    memory.unitPathData.delete(unit);
    if (!sites.includes(target)) {
        sites.push(target);
    }
};
// Where the rule set judges city sites (`CitySite`, Civ2's), a worker goes to one before it works the land: it founds a
//  city where it stands unless there's a better site close by, and otherwise heads for a site, the best of those close
//  by or else the nearest. A crowded site is only for a worker that can reach no other. Whether it had one to found or
//  head for. Never with no such rule (Civ1).
const settleFirst = (dependencies, player, memory, unit, tile, heading, { foundCity }) => {
    var _a, _b, _c;
    if (!(0, CitySite_1.judgesCitySites)(dependencies.ruleRegistry)) {
        return false;
    }
    const here = foundCity ? (0, citySites_1.siteAt)(dependencies, player, tile) : null, settle = () => {
        unit.action(foundCity);
        return true;
    };
    let target = heading;
    if (target && isStuck(dependencies, memory, unit, tile, target)) {
        giveUp(dependencies, memory, unit, tile, target);
        target = undefined;
    }
    if ((0, exports.isBoxedIn)(dependencies, memory, unit)) {
        return here !== null && settle();
    }
    // On its way to a site, it still founds one on a tile that's as good.
    if (target && here === null) {
        return true;
    }
    const sites = byDistance(memory, tile)
        .filter((site) => mayChoose(dependencies, memory, unit, site))
        .map((site) => (0, citySites_1.siteAt)(dependencies, player, site))
        .filter((site) => site !== null && site.tile !== tile), roomy = sites.filter(({ crowded }) => !crowded), close = roomy
        .filter((site) => (0, movesBetween_1.default)(tile, site.tile) <= LOOKS_ROUND)
        .sort((a, b) => b.worth - a.worth), claim = (sites) => claimSite(dependencies, memory, unit, tile, sites.map((site) => site.tile));
    if (here !== null && !here.crowded) {
        const better = close.filter(({ worth }) => worth > here.worth);
        // Its own target may be the better one, which is off the board.
        if (target &&
            (0, movesBetween_1.default)(tile, target) <= LOOKS_ROUND &&
            ((_b = (_a = (0, citySites_1.siteAt)(dependencies, player, target)) === null || _a === void 0 ? void 0 : _a.worth) !== null && _b !== void 0 ? _b : 0) > here.worth) {
            return true;
        }
        return claim(better) || settle();
    }
    if (target) {
        // On a crowded site: it goes on to its own, unless that's crowded too.
        return ((_c = (0, citySites_1.siteAt)(dependencies, player, target)) === null || _c === void 0 ? void 0 : _c.crowded) === false || settle();
    }
    return (claim([...close, ...roomy.filter((site) => !close.includes(site))]) ||
        (here === null ? claim(sites) : settle()));
};
const settlerWork = (dependencies, player, memory, knowledge, unit, tile, target, actions) => {
    const { buildIrrigation, buildMine, buildRoad, foundCity } = actions, site = siteToKeep(dependencies, player, memory, knowledge, unit, tile, target);
    if (settleFirst(dependencies, player, memory, unit, tile, site, actions)) {
        return;
    }
    if (foundCity && knowledge.shouldBuildCity(dependencies, player, tile)) {
        unit.action(foundCity);
    }
    else if (buildIrrigation &&
        knowledge.shouldIrrigate(dependencies, player, tile)) {
        unit.action(buildIrrigation);
    }
    else if (buildMine && knowledge.shouldMine(dependencies, player, tile)) {
        unit.action(buildMine);
    }
    else if (buildRoad && knowledge.shouldRoad(dependencies, player, tile)) {
        unit.action(buildRoad);
    }
    else if (!site &&
        memory.targets.goodSitesForCities.length &&
        !(0, exports.isBoxedIn)(dependencies, memory, unit)) {
        claimSite(dependencies, memory, unit, tile, 
        // Only ever given up where the rule set judges the sites.
        byDistance(memory, tile).filter((site) => mayChoose(dependencies, memory, unit, site)));
    }
};
exports.settlerWork = settlerWork;
exports.default = exports.settlerWork;
//# sourceMappingURL=settlerWork.js.map