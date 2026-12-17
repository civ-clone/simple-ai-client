"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.routableTiles = exports.goesRound = void 0;
// Generic: whether `unit`'s routes go round `to`, stepping on from `from` (core-world-path's `Impassable` rules): a tile it
//  could move onto, but that no route of its own should, such as one a treaty partner holds, where the step would break
//  the treaty. A ship isn't to make for such a tile, nor its cargo to land on one, as no computer player takes that step.
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Impassable_1 = require("@civ-clone/core-world-path/Rules/Impassable");
const reachable_1 = require("@civ-clone/base-strategy-ai/lib/Unit/reachable");
const goesRound = (unit, to, from, ruleRegistry = RuleRegistry_1.instance) => ruleRegistry.process(Impassable_1.default, unit, to, from).some((round) => round);
exports.goesRound = goesRound;
// The tiles `unit` could reach by the way its routes go (`goesRound`): as `reachableTiles`, but with nothing beyond a tile
//  they go round, such as a strait a treaty partner holds. A ship making for a tile past one finds no path to it, so
//  it would never set off. With nothing to go round, they're `reachableTiles`' own, in its order.
const routableTiles = (unit, ruleRegistry = RuleRegistry_1.instance) => {
    const onto = (0, reachable_1.terrainFor)(unit);
    if (onto === null) {
        return null;
    }
    const reached = new Set([unit.tile()]), queue = [unit.tile()];
    for (let i = 0; i < queue.length; i++) {
        queue[i].getNeighbours().forEach((tile) => {
            if (!reached.has(tile) &&
                onto(tile) &&
                !(0, exports.goesRound)(unit, tile, queue[i], ruleRegistry)) {
                reached.add(tile);
                queue.push(tile);
            }
        });
    }
    return reached;
};
exports.routableTiles = routableTiles;
exports.default = exports.goesRound;
//# sourceMappingURL=goesRound.js.map