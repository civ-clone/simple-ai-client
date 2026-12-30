"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assignMission = exports.missions = exports.exploreSea = exports.exploreLand = exports.invadeOverseas = exports.goOverseas = exports.attackEnemyCity = exports.attackEnemyUnits = exports.liberateCity = exports.defendUndefendedCity = void 0;
// Generic: gives a unit with no target a path to the first mission it qualifies for, taking that target off the board.
const Fortifies_1 = require("@civ-clone/base-unit-trait-fortifies/Fortifies");
const traits_1 = require("@civ-clone/core-unit/traits");
const Types_1 = require("@civ-clone/library-unit/Types");
const mission_1 = require("@civ-clone/base-strategy-ai/lib/Unit/mission");
const explore_1 = require("@civ-clone/base-strategy-explore/lib/Unit/explore");
Object.defineProperty(exports, "exploreLand", { enumerable: true, get: function () { return explore_1.exploreLand; } });
Object.defineProperty(exports, "exploreSea", { enumerable: true, get: function () { return explore_1.exploreSea; } });
const overseas_1 = require("./overseas");
const attackOdds_1 = require("./attackOdds");
const marchesOn_1 = require("../Player/marchesOn");
const takesTheField_1 = require("./takesTheField");
const defendUndefendedCity = (dependencies, memory, unit) => {
    const { undefendedCities } = memory.targets;
    if (!(unit.hasTrait(Fortifies_1.default) &&
        unit.defence().value() > 0 &&
        undefendedCities.length > 0)) {
        return false;
    }
    return (0, mission_1.pursue)(dependencies, memory, unit, undefendedCities, undefendedCities.sort((0, mission_1.nearest)(unit)));
};
exports.defendUndefendedCity = defendUndefendedCity;
const liberateCity = (dependencies, memory, unit) => {
    const { citiesToLiberate } = memory.targets;
    if (!(unit.attack().value() > 0 && citiesToLiberate.length > 0)) {
        return false;
    }
    return (0, mission_1.pursue)(dependencies, memory, unit, citiesToLiberate, citiesToLiberate
        .filter((tile) => (0, traits_1.isA)(unit, Types_1.Land) && tile.isLand())
        .sort((0, mission_1.nearest)(unit)));
};
exports.liberateCity = liberateCity;
const attackEnemyUnits = (dependencies, memory, unit) => {
    const { enemyUnitsToAttack } = memory.targets;
    if (!(unit.attack().value() > 0 && enemyUnitsToAttack.length > 0) ||
        !(0, takesTheField_1.takesTheField)(dependencies, unit)) {
        return false;
    }
    // Only enemies on terrain this unit can cross: with none, or none it has a path to, it's free for the missions
    //  after this one, such as a ship exploring by sea. Nor one a cautious leader's unit would refuse to fight
    //  (`leavesAlone`, civ-clone/web-renderer#2361).
    return (0, mission_1.pursue)(dependencies, memory, unit, enemyUnitsToAttack, enemyUnitsToAttack
        .filter((tile) => (((0, traits_1.isA)(unit, Types_1.Land) && tile.isLand()) ||
        ((0, traits_1.isA)(unit, Types_1.Naval) && tile.isWater())) &&
        !(0, attackOdds_1.leavesAlone)(dependencies, unit, tile))
        .sort((0, mission_1.nearest)(unit)));
};
exports.attackEnemyUnits = attackEnemyUnits;
const attackEnemyCity = (dependencies, memory, unit) => {
    const { enemyCitiesToAttack } = memory.targets;
    if (!((0, traits_1.isA)(unit, Types_1.Land) &&
        unit.attack().value() > 0 &&
        enemyCitiesToAttack.length > 0) ||
        !(0, takesTheField_1.takesTheField)(dependencies, unit)) {
        return false;
    }
    return (0, mission_1.pursue)(dependencies, memory, unit, enemyCitiesToAttack, 
    // Only those of a player its leader would march on.
    enemyCitiesToAttack
        .filter((tile) => {
        const city = dependencies.cityRegistry.getByTile(tile);
        return (city === null || (0, marchesOn_1.marchesOn)(dependencies, unit.player(), city.player()));
    })
        .sort((0, mission_1.nearest)(unit)));
};
exports.attackEnemyCity = attackEnemyCity;
// With nothing left to explore on its own landmass, a land unit that can fight goes to explore another, by sea
//  (`lib/Unit/overseas`, civ-clone/web-renderer#211): first to its port, where `TravelOverseas` takes over.
const goOverseas = (dependencies, memory, unit) => {
    if (!((0, traits_1.isA)(unit, Types_1.Land) && unit.attack().value() > 0) ||
        (0, overseas_1.isFounder)(unit) ||
        !(0, takesTheField_1.mayExplore)(dependencies, unit)) {
        return false;
    }
    const player = unit.player(), passenger = (0, overseas_1.planPassenger)(dependencies, player, memory, unit, 'explorer', memory.targets.landTilesToExplore);
    if (!passenger) {
        return false;
    }
    (0, overseas_1.travel)(dependencies, player, memory, unit, passenger);
    return true;
};
exports.goOverseas = goOverseas;
// With no enemy city it can reach and nothing to explore on its own landmass, an attacker goes for an enemy city
//  overseas it's strong enough to take on (`lib/Unit/overseas`, civ-clone/web-renderer#374): first to its port.
const invadeOverseas = (dependencies, memory, unit) => {
    if (!(0, takesTheField_1.mayInvade)(dependencies, unit)) {
        return false;
    }
    const player = unit.player(), passenger = (0, overseas_1.planInvasion)(dependencies, player, memory, unit);
    if (!passenger) {
        return false;
    }
    (0, overseas_1.travel)(dependencies, player, memory, unit, passenger);
    return true;
};
exports.invadeOverseas = invadeOverseas;
exports.missions = [
    exports.defendUndefendedCity,
    exports.liberateCity,
    exports.attackEnemyCity,
    (dependencies, memory, unit) => (0, takesTheField_1.mayExplore)(dependencies, unit) && (0, explore_1.exploreLand)(dependencies, memory, unit),
    exports.invadeOverseas,
    exports.goOverseas,
    explore_1.exploreSea,
    exports.attackEnemyUnits,
];
const assignMission = (dependencies, memory, unit) => {
    exports.missions.some((mission) => mission(dependencies, memory, unit));
};
exports.assignMission = assignMission;
exports.default = exports.assignMission;
//# sourceMappingURL=assignMission.js.map