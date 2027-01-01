"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.coastalPathToAny = exports.coastalPath = void 0;
// Generic: a ship's way along the coast (civ-clone/web-renderer#632). A ruleset can keep a ship near the coast (Civ1's
//  Trireme, by `Knowledge#canReturnAfter`) where the path finder sends it straight across open sea: the move executor
//  refused the first step, dropped the path, and the ship never left, so an island's only ship neither explored nor
//  ferried anyone. Every step of this way ends on a water tile beside land, except a last one into a city it can enter.
const Path_1 = require("@civ-clone/core-world-path/Path");
const isCoastalWater = (tile) => tile.isWater() && tile.isCoast();
// The shortest way from `unit`'s tile to `to` over coastal water. When `to` is land, the way ends on it if the ship
//  `canEnter` it, and beside it if not; when it's out at sea, beside it; and with no way there, at the coastal water
//  nearest it, so that a ship sent to explore open sea goes as far as it can and sees more on the way. `null` when
//  the ship is as near as it can get.
const coastalPath = (unit, to, { known = () => true, canEnter = () => false, limit = 2000, } = {}) => {
    const start = unit.tile(), reached = (tile) => tile === to || (!isCoastalWater(to) && tile.isNeighbourOf(to)), parents = new Map([[start, null]]), queue = [start], pathTo = (end) => {
        const steps = [], path = new Path_1.default();
        for (let step = end; step !== start; step = parents.get(step)) {
            steps.unshift(step);
        }
        // Into the city it's going for, from the water beside it.
        if (end !== to && to.isLand() && end.isNeighbourOf(to) && canEnter(to)) {
            steps.push(to);
        }
        steps.forEach((step) => {
            path.push(step);
        });
        return path;
    };
    // Already beside a city it's going for: the one step in.
    if (to.isLand() && start.isNeighbourOf(to) && canEnter(to)) {
        return pathTo(start);
    }
    let nearest = start;
    for (let i = 0; i < queue.length && i < limit; i++) {
        const tile = queue[i];
        if (tile !== start && reached(tile)) {
            return pathTo(tile);
        }
        if (tile.distanceFrom(to) < nearest.distanceFrom(to)) {
            nearest = tile;
        }
        tile.getNeighbours().forEach((neighbour) => {
            if (!parents.has(neighbour) &&
                isCoastalWater(neighbour) &&
                known(neighbour)) {
                parents.set(neighbour, tile);
                queue.push(neighbour);
            }
        });
    }
    return nearest === start ? null : pathTo(nearest);
};
exports.coastalPath = coastalPath;
// The shortest way from `unit`'s tile over coastal water it may cross (`known`) to a tile `isTarget` picks, or `null` if
//  it reaches none: for a ship that stays near the coast, sent to explore. The nearest water to explore is mostly out at
//  sea, or by a coast across it, where such a ship can't go. It used to go as near that as it could and stay there for
//  the rest of the game, with coast of its own left to explore (civ-clone/web-renderer#2361).
const coastalPathToAny = (unit, isTarget, { known = () => true, limit = 2000 } = {}) => {
    const start = unit.tile(), parents = new Map([[start, null]]), queue = [start];
    for (let i = 0; i < queue.length && i < limit; i++) {
        const tile = queue[i];
        if (tile !== start && isTarget(tile)) {
            const steps = [], path = new Path_1.default();
            for (let step = tile; step !== start; step = parents.get(step)) {
                steps.unshift(step);
            }
            steps.forEach((step) => {
                path.push(step);
            });
            return path;
        }
        tile.getNeighbours().forEach((neighbour) => {
            if (!parents.has(neighbour) &&
                isCoastalWater(neighbour) &&
                known(neighbour)) {
                parents.set(neighbour, tile);
                queue.push(neighbour);
            }
        });
    }
    return null;
};
exports.coastalPathToAny = coastalPathToAny;
exports.default = exports.coastalPath;
//# sourceMappingURL=coastalPath.js.map