"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkerTurn = void 0;
const CitySite_1 = require("@civ-clone/base-strategy-ai/Rules/CitySite");
// Generic: a worker's turn: found a city, irrigate, mine or build a road where it stands, or else take a city site to
//  head for, then move. With no site to head for and no step worth taking, it joins one of the player's cities, or
//  waits in one (`lib/Unit/idleWorker`), rather than step back and forth at random (civ-clone/web-renderer#230,
//  #243). Always handles a worker.
const Terraforms_1 = require("@civ-clone/base-unit-trait-terraforms/Terraforms");
const FoundsCities_1 = require("@civ-clone/base-unit-trait-founds-cities/FoundsCities");
const moveUnit_1 = require("../../lib/Unit/moveUnit");
const AIStrategy_1 = require("@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy");
const Unit_1 = require("@civ-clone/core-unit/Unit");
const idleWorker_1 = require("../../lib/Unit/idleWorker");
const overseas_1 = require("../../lib/Unit/overseas");
const settlerWork_1 = require("../../lib/Unit/settlerWork");
const unitTurnContextFor_1 = require("@civ-clone/base-strategy-ai/Strategies/lib/unitTurnContextFor");
class WorkerTurn extends AIStrategy_1.default {
    constructor(dependencies, knowledge, takeTerrainJob = null) {
        super(dependencies, knowledge);
        this._takeTerrainJob = takeTerrainJob;
    }
    // A unit that `FoundsCities` or `Terraforms`.
    handles(action) {
        const value = action.value();
        return (value instanceof Unit_1.default &&
            (value.hasTrait(FoundsCities_1.default) || value.hasTrait(Terraforms_1.default)));
    }
    async attempt(action) {
        var _a, _b, _c;
        const player = action.player(), unit = action.value(), memory = this.memoryFor(player), { actions, target, tile } = (0, unitTurnContextFor_1.default)(this.dependencies(), action), { buildIrrigation, buildMine, buildRoad, foundCity } = actions;
        // One that founds no cities has nothing to do with sites for them: it works the land whether or not `TerrainWork`
        //  left it to go to one, and otherwise joins a city or waits in one.
        if (!unit.hasTrait(FoundsCities_1.default)) {
            if (!(await ((_a = this._takeTerrainJob) === null || _a === void 0 ? void 0 : _a.call(this, player, memory, unit, actions)))) {
                await (0, idleWorker_1.default)(this.dependencies(), player, memory, this.knowledge(), unit, actions);
            }
            return true;
        }
        // One of the founders its leader sends overseas before home is full, with no site of its own yet:
        //  it goes for one overseas, if there is one it could be ferried to (`lib/Unit/overseas`, civ-clone/web-renderer#374).
        if (!memory.unitTargetData.has(unit) &&
            (0, overseas_1.settlesOverseas)(this.dependencies(), player, memory, unit)) {
            const passenger = (0, overseas_1.planPassenger)(this.dependencies(), player, memory, unit, 'founder', memory.targets.goodSitesForCities);
            if (passenger) {
                if (!(0, overseas_1.travel)(this.dependencies(), player, memory, unit, passenger)) {
                    await (0, moveUnit_1.default)(this.dependencies(), player, memory, this.knowledge(), unit);
                }
                return true;
            }
        }
        (0, settlerWork_1.default)(this.dependencies(), player, memory, this.knowledge(), unit, tile, target, {
            buildIrrigation,
            buildMine,
            buildRoad,
            foundCity,
        });
        // Shut in where it is, with no way to any site (`isBoxedIn`): it works the land, or joins a city or waits in one, until
        //  it may try again. `TerrainWork` leaves a worker with a site in reach to go to it.
        if (!unit.destroyed() &&
            unit.active() &&
            unit.moves().value() >= 0.1 &&
            (0, settlerWork_1.isBoxedIn)(this.dependencies(), memory, unit)) {
            if (!(await ((_b = this._takeTerrainJob) === null || _b === void 0 ? void 0 : _b.call(this, player, memory, unit, actions)))) {
                await (0, idleWorker_1.default)(this.dependencies(), player, memory, this.knowledge(), unit, actions);
            }
            return true;
        }
        // `TerrainWork` has found it no terrain job, and `settlerWork` no site and nothing to do where it stands.
        if (!unit.destroyed() &&
            unit.active() &&
            unit.moves().value() >= 0.1 &&
            unit.tile() === tile &&
            !memory.unitTargetData.has(unit) &&
            !(0, moveUnit_1.hasStepWorthTaking)(this.dependencies(), player, memory, this.knowledge(), unit)) {
            // A city site on another landmass, with nothing to do here: it goes overseas (`lib/Unit/overseas`,
            //  civ-clone/web-renderer#374), from its port.
            //  Not one of a leader's who stays ashore (`reachesOverseas`), unless it's on its way.
            const passenger = (0, overseas_1.isPassenger)(memory, unit) ||
                (0, overseas_1.reachesOverseas)(this.dependencies(), player, unit.city())
                ? (0, overseas_1.planPassenger)(this.dependencies(), player, memory, unit, 'founder', memory.targets.goodSitesForCities)
                : null;
            if (passenger) {
                if (!(0, overseas_1.travel)(this.dependencies(), player, memory, unit, passenger)) {
                    await (0, moveUnit_1.default)(this.dependencies(), player, memory, this.knowledge(), unit);
                }
                return true;
            }
            await (0, idleWorker_1.default)(this.dependencies(), player, memory, this.knowledge(), unit, actions);
            return true;
        }
        // Settlers with moves to spare once they reach their site found their city there, rather than stepping off it again.
        if ((0, CitySite_1.judgesCitySites)(this.dependencies().ruleRegistry) &&
            ((_c = memory.unitPathData.get(unit)) === null || _c === void 0 ? void 0 : _c.end()) === memory.unitTargetData.get(unit)) {
            const from = unit.tile();
            await (0, moveUnit_1.default)(this.dependencies(), player, memory, this.knowledge(), unit, { stopAtPathEnd: true, stopIfBlocked: true });
            if (unit.destroyed() || !unit.active() || unit.tile() !== from) {
                return true;
            }
        }
        await (0, moveUnit_1.default)(this.dependencies(), player, memory, this.knowledge(), unit);
        return true;
    }
}
exports.WorkerTurn = WorkerTurn;
exports.default = WorkerTurn;
//# sourceMappingURL=WorkerTurn.js.map