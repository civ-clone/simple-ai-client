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
const assignWorkers_1 = require("@civ-clone/library-city/lib/assignWorkers");
const reduceYields_1 = require("@civ-clone/core-yield/lib/reduceYields");
const joinableCity_1 = require("@civ-clone/base-unit-action-join-city/joinableCity");
const orders_1 = require("@civ-clone/base-strategy-ai/lib/Unit/orders");
// Whether `city` would still feed itself once `unit` has joined it: the food it has to spare, with what it stops
//  paying to feed `unit` if it's the unit's home, and the food of the square the new citizen would be put on (the
//  one `assignWorkers` takes: the best the city has free, by its own weights, which isn't always the one with most
//  food), is at least what a citizen of it eats. What a citizen eats is the ruleset's: the city's population support,
//  shared among its citizens. Working this out isn't cheap (civ-clone/web-renderer#315): it's asked of the city a
//  worker is in, and of the cities it might head for.
const couldFeedAnother = (dependencies, unit, city) => {
    const yields = city.yields(), size = dependencies.cityGrowthRegistry.getByCity(city).size(), eats = size > 0
        ? Math.abs((0, reduceYields_1.reduceYield)(yields, Yields_1.PopulationSupportFood)) / size
        : 0, freed = yields
        .filter((cityYield) => cityYield instanceof Yields_1.UnitSupportFood && cityYield.unit() === unit)
        .reduce((total, cityYield) => total + Math.abs(cityYield.value()), 0), [tile] = (0, assignWorkers_1.getHighestValueAvailableCityTiles)(city, dependencies.playerWorldRegistry, dependencies.workedTileRegistry), gives = tile === undefined
        ? 0
        : (0, reduceYields_1.reduceYield)(city.tileYields(tile, city.tileYieldRules()), Yields_1.Food);
    return (0, reduceYields_1.reduceYield)(yields, Yields_1.Food) + freed + gives - eats >= 0;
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
    if (joinCity && city !== null && (0, exports.couldFeedAnother)(dependencies, unit, city)) {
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
        (0, exports.couldFeedAnother)(dependencies, unit, tileCity)) {
        unit.action(actions.joinCity);
        return;
    }
    const inOwnCity = (tileCity === null || tileCity === void 0 ? void 0 : tileCity.player()) === player, cities = (0, standDown_1.citiesInReach)(dependencies, player, unit), path = (_a = (0, standDown_1.firstPath)(dependencies, unit, cities, (city) => (0, exports.couldJoin)(dependencies, unit, city) &&
        (0, exports.couldFeedAnother)(dependencies, unit, city))) !== null && _a !== void 0 ? _a : (inOwnCity ? null : (0, standDown_1.firstPath)(dependencies, unit, cities, () => true));
    if (path) {
        await (0, standDown_1.goAlong)(dependencies, player, memory, knowledge, unit, path, () => joinOrWait(dependencies, unit, (0, actionLookup_1.lookupActions)(unit.actions())));
        return;
    }
    (0, orders_1.noOrders)(dependencies, unit);
};
exports.idleWorker = idleWorker;
exports.default = exports.idleWorker;
//# sourceMappingURL=idleWorker.js.map