"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.idleWorker = exports.couldJoin = exports.couldFeedAnother = void 0;
// Generic: what a worker with nothing to do does (civ-clone/web-renderer#230, #243): no city site it can reach, no
//  terrain job and no step worth taking. It joins one of the player's cities, giving back the citizen it cost, where
//  the ruleset lets it: at once in the city it's standing in, or else it heads for the nearest of the player's cities
//  it can reach that it could join, and joins on arriving. Which cities it could join is for the ruleset's
//  `CanJoinCity` rules (Civ1's: a city under size 10), and which units may join for the rule that offers `JoinCity`.
//  With no city it could join, it waits in the player's city it's in, or heads for the nearest of any, keeping its
//  home: it takes a site or a terrain job on any later turn the survey offers one. It's never disbanded.
//
// It only joins a city that could feed it (civ-clone/web-renderer#1015): one that wouldn't run short of food with one
//  more citizen, working the best square it has free. A city that couldn't is no city to join: joining it starves it
//  back down, and the citizen is lost.
const standDown_1 = require("./standDown");
const actionLookup_1 = require("@civ-clone/base-strategy-ai/lib/actionLookup");
const Yields_1 = require("@civ-clone/library-city/Yields");
const PopulationSupportFood_1 = require("@civ-clone/base-city-yield-population-support-food/PopulationSupportFood");
const reduceYields_1 = require("@civ-clone/core-yield/lib/reduceYields");
const joinableCity_1 = require("@civ-clone/base-unit-action-join-city/joinableCity");
const orders_1 = require("@civ-clone/base-strategy-ai/lib/Unit/orders");
// Whether `city` would still feed itself with one more citizen: the food it has to spare, with the most food any
//  square it could put that citizen on gives, is at least what a citizen of it eats. What a citizen eats is the
//  ruleset's: the city's population support, shared among its citizens. Working this out isn't cheap
//  (civ-clone/web-renderer#315), so it's asked only of a city a worker is about to join or head for.
const couldFeedAnother = (dependencies, city) => {
    const yields = city.yields(), size = dependencies.cityGrowthRegistry.getByCity(city).size(), eats = size > 0
        ? Math.abs((0, reduceYields_1.reduceYield)(yields, PopulationSupportFood_1.default)) / size
        : 0, rules = city.tileYieldRules(), best = city
        .tiles()
        .entries()
        .filter((tile) => tile !== city.tile() &&
        !dependencies.workedTileRegistry.tileIsWorked(tile) &&
        dependencies.workedTileRegistry.tileCanBeWorkedBy(tile, city))
        .reduce((most, tile) => Math.max(most, (0, reduceYields_1.reduceYield)(city.tileYields(tile, rules), Yields_1.Food)), 0);
    return (0, reduceYields_1.reduceYield)(yields, Yields_1.Food) + best - eats >= 0;
};
exports.couldFeedAnother = couldFeedAnother;
// Whether the ruleset would let `unit` join `city`, were it standing there: the city's `CanJoinCity` rules allow it,
//  and the unit is a kind that's offered `JoinCity` there (civ-clone/web-renderer#254). Only a unit with moves left
//  is offered anything but `NoOrders`, so for one without the city's rules alone decide.
const couldJoin = (dependencies, unit, city) => (0, joinableCity_1.default)(unit, city.tile(), dependencies.cityRegistry, dependencies.ruleRegistry) === city &&
    (unit.moves().value() <= 0 ||
        (0, actionLookup_1.lookupActions)(unit.actions(city.tile(), city.tile())).joinCity !==
            undefined);
exports.couldJoin = couldJoin;
// Joins the city it's standing in if it's offered the action, or else waits with no orders.
const joinOrWait = (dependencies, unit, { joinCity }) => {
    const city = dependencies.cityRegistry.getByTile(unit.tile());
    if (joinCity && city !== null && (0, exports.couldFeedAnother)(dependencies, city)) {
        unit.action(joinCity);
        return;
    }
    (0, orders_1.noOrders)(dependencies, unit);
};
// `actions` are what the unit can do where it stands.
const idleWorker = async (dependencies, player, memory, knowledge, unit, actions) => {
    var _a;
    const tileCity = dependencies.cityRegistry.getByTile(unit.tile());
    if (actions.joinCity &&
        tileCity !== null &&
        (0, exports.couldFeedAnother)(dependencies, tileCity)) {
        unit.action(actions.joinCity);
        return;
    }
    const inOwnCity = (tileCity === null || tileCity === void 0 ? void 0 : tileCity.player()) === player, cities = (0, standDown_1.citiesInReach)(dependencies, player, unit), path = (_a = (0, standDown_1.firstPath)(dependencies, unit, cities, (city) => city !== tileCity &&
        (0, exports.couldJoin)(dependencies, unit, city) &&
        (0, exports.couldFeedAnother)(dependencies, city))) !== null && _a !== void 0 ? _a : (inOwnCity ? null : (0, standDown_1.firstPath)(dependencies, unit, cities, () => true));
    if (path) {
        await (0, standDown_1.goAlong)(dependencies, player, memory, knowledge, unit, path, () => joinOrWait(dependencies, unit, (0, actionLookup_1.lookupActions)(unit.actions())));
        return;
    }
    (0, orders_1.noOrders)(dependencies, unit);
};
exports.idleWorker = idleWorker;
exports.default = exports.idleWorker;
//# sourceMappingURL=idleWorker.js.map