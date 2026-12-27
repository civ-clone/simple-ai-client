"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.neighbourOf = void 0;
// The `Tile` next to `tile` in `direction`, or `null` off an edge of a world that doesn't wrap there, where
//  `Tile#getNeighbour` throws. A `Tile` from a copy of core-world that predates edges has no `neighbour`, and its world
//  wraps both ways, so its `getNeighbour` always finds one.
const neighbourOf = (tile, direction) => {
    // Named here, not read off `Tile`, so that this compiles against a core-world from before edges too.
    const withEdges = tile;
    return typeof withEdges.neighbour === 'function'
        ? withEdges.neighbour(direction)
        : tile.getNeighbour(direction);
};
exports.neighbourOf = neighbourOf;
exports.default = exports.neighbourOf;
//# sourceMappingURL=neighbourOf.js.map