"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defendersIn = exports.isDefenderType = exports.isDefender = exports.keepsOrder = exports.wantsUnit = exports.wantsMartialLawUnit = exports.wantsDefender = exports.isShortOfDefenders = exports.martialLawUnitsIn = exports.defendersKept = exports.defendersWanted = exports.martialLawUnitsWanted = void 0;
// Generic: how many defenders a city wants. Production builds up to `defendersWanted`, and units stay and fortify, or come
//  in, up to `defendersKept`, which is never fewer: when the units kept fewer than the city built, cities built a
//  defender, it walked off, and they built another.
const traits_1 = require("@civ-clone/core-unit/traits");
const HomeGuard_1 = require("@civ-clone/base-leader-personality/Rules/Player/HomeGuard");
const Fortifies_1 = require("@civ-clone/base-unit-trait-fortifies/Fortifies");
const Yields_1 = require("@civ-clone/library-city/Yields");
const Cost_1 = require("@civ-clone/core-city/Rules/Cost");
const Yields_2 = require("@civ-clone/core-unit/Yields");
const combine_1 = require("@civ-clone/base-leader-personality/lib/combine");
const Yield_1 = require("@civ-clone/core-yield/Yield");
const unitType_1 = require("../Unit/unitType");
// More unhappy citizens than any city has, for `calmedWithoutMartialLaw`.
const CROWD = 100;
// The unhappiness in `yields` before anything calms it (`positive`), and how much of it anything but martial law calms
//  (`other`): Temples and the like (`CityImprovementContent`), and Wonders, which give a plain negative `Unhappiness`.
const unhappiness = (yields) => yields
    .filter((cityYield) => cityYield instanceof Yields_1.Unhappiness)
    .reduce((totals, cityYield) => {
    const value = cityYield.value();
    if (value > 0) {
        totals.positive += value;
    }
    else if (!(cityYield instanceof Yields_1.MartialLaw)) {
        totals.other -= value;
    }
    return totals;
}, { positive: 0, other: 0 });
// How many unhappy citizens `city`'s improvements, Wonders and anything else but martial law can make content, by the
//  ruleset's own `Cost` rules, run as `City#yields` runs them but over nothing but a crowd of unhappy citizens. They
//  only say what they can do when they have someone to calm: in a city where something applied before them has
//  calmed everyone, they say nothing. (Civ1's martial law now comes after the improvements, but Shakespeare's Theatre
//  still comes after it.)
const calmedWithoutMartialLaw = (dependencies, city) => {
    const yields = [new Yields_1.Unhappiness(CROWD)];
    dependencies.ruleRegistry.get(Cost_1.default).forEach((rule) => {
        if (!rule.validate(city, yields)) {
            return;
        }
        const costs = rule.process(city, yields);
        if (costs) {
            yields.push(...(costs instanceof Yield_1.default ? [costs] : costs));
        }
    });
    return unhappiness(yields).other;
};
// How many units in `city` martial law would use: one for each citizen unhappy before anything calms them, less those
//  its improvements, Wonders and the rest can calm, up to the policy's limit. Those counts are the ruleset's rules' own,
//  so they're the same whether or not the city has made Entertainers yet, and whatever order the rules apply in. A
//  citizen a unit keeps content leaves its tile worked, where an Entertainer gives it up. A caller that has `city`'s
//  yields already passes them in, as working them out isn't cheap (civ-clone/web-renderer#315).
const martialLawUnitsWanted = (dependencies, knowledge, city, yields) => {
    var _a, _b, _c;
    const limit = knowledge.martialLaw.limit(dependencies, city);
    if (limit <= 0) {
        return 0;
    }
    const citizens = Math.max(0, unhappiness(yields !== null && yields !== void 0 ? yields : city.yields()).positive -
        calmedWithoutMartialLaw(dependencies, city)), perUnit = (_c = (_b = (_a = knowledge.martialLaw).perUnit) === null || _b === void 0 ? void 0 : _b.call(_a, dependencies, city)) !== null && _c !== void 0 ? _c : 1;
    // A unit that keeps more than one citizen content (Civ2's Communism) is wanted for each such share, part shares
    //  included.
    return Math.min(limit, perUnit === 1 ? citizens : Math.ceil(citizens / perUnit));
};
exports.martialLawUnitsWanted = martialLawUnitsWanted;
// `defenders`, as the leader of `city`'s player would have it (`HomeGuard`, civ-clone/web-renderer#2361): a part of one
//  rounded back towards `defenders`, and never none where one is wanted. Rounded up, half as many again was two for every
//  city that wants one, and a leader who guarded its cities spent its first turns on that instead of growing.
const asGuarded = (dependencies, city, defenders) => {
    if (defenders <= 0) {
        return defenders;
    }
    const guard = (0, combine_1.product)(dependencies.ruleRegistry, HomeGuard_1.default, city.player()), guarded = defenders * guard;
    return Math.max(1, guard > 1 ? Math.floor(guarded) : Math.ceil(guarded));
};
// How many defenders `city` builds or buys up to: the ruleset's judgement (`Knowledge`, civ-clone/web-renderer#423), as
//  its player's leader would have it.
const defendersWanted = (dependencies, knowledge, city) => asGuarded(dependencies, city, knowledge.defendersWanted(dependencies, city));
exports.defendersWanted = defendersWanted;
// How many defenders `city` keeps fortified, and calls idle ones in to: at least as many as it builds.
const defendersKept = (dependencies, knowledge, city) => Math.max(asGuarded(dependencies, city, knowledge.defendersKept(dependencies, city)), (0, exports.defendersWanted)(dependencies, knowledge, city));
exports.defendersKept = defendersKept;
// The units in `city` that martial law is using now, by the ruleset's own rules. A defender keeps order as well as any
//  unit, and so might a unit that couldn't defend the city at all.
const martialLawUnitsIn = (city, yields = city.yields()) => yields
    .filter((cityYield) => cityYield instanceof Yields_1.MartialLaw)
    .map((cityYield) => cityYield.unit());
exports.martialLawUnitsIn = martialLawUnitsIn;
// Whether `city` has at least `count` units that could defend it, counting no further: whether a unit could is asked of
//  the rules, and a big player's cities can hold dozens (civ-clone/web-renderer#2493).
const hasDefenders = (dependencies, city, count) => {
    let found = 0;
    return (count <= 0 ||
        dependencies.unitRegistry
            .getByTile(city.tile())
            .some((unit) => (0, exports.isDefender)(unit) && ++found >= count));
};
// Whether `city` is short of the defenders it keeps by more than `than`.
const isShortOfDefenders = (dependencies, knowledge, city, than = 0) => !hasDefenders(dependencies, city, (0, exports.defendersKept)(dependencies, knowledge, city) - than);
exports.isShortOfDefenders = isShortOfDefenders;
// Whether `city` wants another defender in it.
const wantsDefender = (dependencies, knowledge, city) => !hasDefenders(dependencies, city, (0, exports.defendersWanted)(dependencies, knowledge, city));
exports.wantsDefender = wantsDefender;
// Whether `city` wants another unit in it for martial law to use.
const wantsMartialLawUnit = (dependencies, knowledge, city, yields) => {
    // None are wanted where the government has no martial law, whatever the city's yields, which aren't cheap.
    if (knowledge.martialLaw.limit(dependencies, city) <= 0) {
        return false;
    }
    const cityYields = yields !== null && yields !== void 0 ? yields : city.yields();
    return ((0, exports.martialLawUnitsIn)(city, cityYields).length <
        (0, exports.martialLawUnitsWanted)(dependencies, knowledge, city, cityYields));
};
exports.wantsMartialLawUnit = wantsMartialLawUnit;
// Whether `city` wants another unit in it: a defender, or a unit for martial law to use.
const wantsUnit = (dependencies, knowledge, city) => (0, exports.wantsDefender)(dependencies, knowledge, city) ||
    (0, exports.wantsMartialLawUnit)(dependencies, knowledge, city);
exports.wantsUnit = wantsUnit;
// Whether `city` needs `unit` to keep order: martial law is using it, and wouldn't have the units it wants without it.
const keepsOrder = (dependencies, knowledge, city, unit) => {
    // Asked of every unit waiting in a city, so only where there's martial law to use it (civ-clone/web-renderer#315).
    if (knowledge.martialLaw.limit(dependencies, city) <= 0) {
        return false;
    }
    const yields = city.yields(), inUse = (0, exports.martialLawUnitsIn)(city, yields);
    return (inUse.includes(unit) &&
        inUse.length <= (0, exports.martialLawUnitsWanted)(dependencies, knowledge, city, yields));
};
exports.keepsOrder = keepsOrder;
// A unit that could defend a city (it `Fortifies`): not, say, Settlers or a ship.
const isDefender = (unit) => unit.hasTrait(Fortifies_1.default) && unit.defence().value() > 0;
exports.isDefender = isDefender;
// A type of unit that could defend a city, as `isDefender` judges a unit: not, say, a Diplomat.
const isDefenderType = (dependencies, UnitType) => (0, traits_1.hasTrait)(UnitType, Fortifies_1.default, dependencies.ruleRegistry) &&
    (0, unitType_1.default)(dependencies, UnitType, Yields_2.Defence) > 0;
exports.isDefenderType = isDefenderType;
// The units on the city's tile that could defend it, fortified or not.
const defendersIn = (dependencies, city) => dependencies.unitRegistry.getByTile(city.tile()).filter(exports.isDefender);
exports.defendersIn = defendersIn;
//# sourceMappingURL=defence.js.map