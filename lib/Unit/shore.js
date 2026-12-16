"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shoreFor = void 0;
const explorers_1 = require("../City/explorers");
const overseas_1 = require("./overseas");
// The land beside `tile`, where `unit` is aboard a ship, that it's bound for: its target's landmass for a passenger, and
//  for other cargo any but the landmass it set out from, or, where that isn't known (cargo from before a load), any
//  beside which it hasn't just been (civ-clone/web-renderer#211). `lands` narrows it first.
const shoreFor = (dependencies, memory, unit, tile, lands = () => true) => {
    const land = tile
        .getNeighbours()
        .filter((neighbour) => neighbour.isLand() && lands(neighbour)), passenger = (0, overseas_1.overseasStateFor)(memory).passengers.get(unit), origin = (0, overseas_1.originOf)(memory, unit);
    if (passenger) {
        const destination = (0, explorers_1.continentOf)(dependencies.turn.value(), passenger.target);
        return land.filter((neighbour) => destination.has(neighbour));
    }
    if (origin) {
        return land.filter((neighbour) => !origin.has(neighbour));
    }
    return land.some((neighbour) => (memory.lastUnitMoves.get(unit) || []).includes(neighbour))
        ? []
        : land;
};
exports.shoreFor = shoreFor;
exports.default = exports.shoreFor;
//# sourceMappingURL=shore.js.map