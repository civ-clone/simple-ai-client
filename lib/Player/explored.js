"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.explored = exports.claimed = void 0;
const overseas_1 = require("../Unit/overseas");
// Where the player's units are going: each one's target and the end of its path, and each passenger's target. The
//  survey leaves these off its board while they're claimed, so a site its Settlers are walking to, or the last land
//  its explorer is heading for, would otherwise look gone.
const claimed = (memory) => [
    ...memory.unitTargetData.values(),
    ...[...memory.unitPathData.values()]
        .map((path) => path.end())
        .filter((tile) => tile !== undefined),
    ...[...(0, overseas_1.overseasStateFor)(memory).passengers.entries()]
        .filter(([unit]) => !unit.destroyed())
        .map(([, passenger]) => passenger.target),
];
exports.claimed = claimed;
// Whether `tile`, a land tile the player knows, has a neighbour it doesn't: land still to explore.
const unexplored = (dependencies, player, tile) => {
    const playerWorld = dependencies.playerWorldRegistry.getByPlayer(player);
    return tile
        .getNeighbours()
        .some((neighbour) => !playerWorld.includes(neighbour));
};
// Whether the player has explored `landmass`: it knows every tile of it, or there's no land tile left to explore on it,
//  on the survey's board or claimed by one of its units. The survey counts a coastal tile beside unseen sea as land to
//  explore, so a small island the player has seen all of would never be explored by that alone.
const explored = (dependencies, player, memory, landmass, heading) => {
    const playerWorld = dependencies.playerWorldRegistry.getByPlayer(player);
    if ([...landmass].every((tile) => playerWorld.includes(tile))) {
        return true;
    }
    return (!memory.targets.landTilesToExplore.some((tile) => landmass.has(tile)) &&
        !heading.some((tile) => landmass.has(tile) && unexplored(dependencies, player, tile)));
};
exports.explored = explored;
exports.default = exports.explored;
//# sourceMappingURL=explored.js.map