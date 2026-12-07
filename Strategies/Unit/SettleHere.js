"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettleHere = void 0;
// Generic: a worker founds a city where it stands when the rule set says to (`SettlesHere`), on a square it would never
//  set out for. Handles the action only when it founds the city; otherwise the worker's turn carries on as usual. Ahead
//  of the terrain work, which would otherwise keep a worker with no site to go to busy on such a square.
const FoundsCities_1 = require("@civ-clone/base-unit-trait-founds-cities/FoundsCities");
const AIStrategy_1 = require("@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy");
const SettlesHere_1 = require("../../Rules/Player/SettlesHere");
const Unit_1 = require("@civ-clone/core-unit/Unit");
const unitTurnContextFor_1 = require("@civ-clone/base-strategy-ai/Strategies/lib/unitTurnContextFor");
class SettleHere extends AIStrategy_1.default {
    // A unit that `FoundsCities`.
    handles(action) {
        const value = action.value();
        return value instanceof Unit_1.default && value.hasTrait(FoundsCities_1.default);
    }
    attempt(action) {
        const { actions: { foundCity }, tile, } = (0, unitTurnContextFor_1.default)(this.dependencies(), action);
        if (!foundCity ||
            !this.dependencies()
                .ruleRegistry.process(SettlesHere_1.default, action.player(), tile)
                .some((settles) => settles)) {
            return false;
        }
        action.value().action(foundCity);
        return true;
    }
}
exports.SettleHere = SettleHere;
exports.default = SettleHere;
//# sourceMappingURL=SettleHere.js.map