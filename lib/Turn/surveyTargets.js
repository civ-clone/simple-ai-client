"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.surveyTargets = void 0;
const canGainCity_1 = require("@civ-clone/core-city/lib/canGainCity");
const treaties_1 = require("../Player/treaties");
const rivals_1 = require("../Player/rivals");
const knownCities_1 = require("../Player/knownCities");
const liveCities_1 = require("../City/liveCities");
const surveyTargets_1 = require("@civ-clone/base-strategy-ai/lib/Turn/surveyTargets");
// Takes the tiles `held` says out of `tiles`, in place (`Memory` explains why the lists are kept).
const dropFrom = (tiles, held) => {
    for (let index = tiles.length - 1; index >= 0; index--) {
        if (held(tiles[index])) {
            tiles.splice(index, 1);
        }
    }
};
const surveyTargets = (dependencies, player, memory, knowledge) => {
    var _a;
    // A game loaded part way through the player's turn takes up the board it saved, which has these cities on it
    //  already, less any a unit has since set off for: they aren't added again.
    const resumed = memory.surveyedTurn === null &&
        ((_a = dependencies.strategyNoteRegistry
            .getByKey((0, surveyTargets_1.surveyNoteKey)(player))) === null || _a === void 0 ? void 0 : _a.value().turn) === dependencies.turn.value();
    (0, surveyTargets_1.default)(dependencies, player, memory, knowledge);
    if (!resumed) {
        const playerWorld = dependencies.playerWorldRegistry.getByPlayer(player);
        (0, liveCities_1.liveCities)(dependencies).forEach((city) => {
            const tile = city.tile();
            if (city.player() !== player &&
                !playerWorld.includes(tile) &&
                !memory.targets.enemyCitiesToAttack.includes(tile) &&
                // Not a treaty partner's: Civ1 lists no city of a player it's at peace with.
                (0, rivals_1.isEnemy)(dependencies, player, city.player()) &&
                (0, knownCities_1.knowsUnseen)(dependencies, player, city)) {
                memory.targets.enemyCitiesToAttack.push(tile);
            }
        });
    }
    const { targets } = memory, allies = new Map(), ally = (other) => {
        if (!allies.has(other)) {
            allies.set(other, (0, treaties_1.isAlly)(dependencies, player, other));
        }
        return allies.get(other);
    }, alliedCity = (tile) => {
        const city = dependencies.cityRegistry.getByTile(tile);
        return city !== null && ally(city.player());
    };
    dropFrom(targets.citiesToLiberate, alliedCity);
    dropFrom(targets.enemyCitiesToAttack, alliedCity);
    // Nor one it couldn't keep, as a player held to a number of cities couldn't (core-city's `CanGainCity`).
    dropFrom(targets.enemyCitiesToAttack, (tile) => {
        const city = dependencies.cityRegistry.getByTile(tile);
        return (city !== null &&
            city.player() !== player &&
            !(0, canGainCity_1.default)(city, player, dependencies.ruleRegistry));
    });
    dropFrom(targets.enemyUnitsToAttack, (tile) => {
        const others = dependencies.unitRegistry
            .getByTile(tile)
            .filter((unit) => unit.player() !== player);
        return (others.length > 0 && others.every((unit) => ally(unit.player())));
    });
};
exports.surveyTargets = surveyTargets;
exports.default = exports.surveyTargets;
//# sourceMappingURL=surveyTargets.js.map