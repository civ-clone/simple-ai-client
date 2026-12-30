import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Player from '@civ-clone/core-player/Player';
/**
 * How many units that can found a city `player` has on a landmass it has a city on: not the ones at sea, or landed where
 *  it has none yet, who have a city of their own to go to.
 */
export declare const foundersAtHome: (
  dependencies: Dependencies,
  player: Player
) => number;
/**
 * Whether `player` knows of a site for another city on a landmass it already has one on. Only the sites on the survey's
 *  board count, so not one its Settlers are already heading for, and not one the rule set calls `crowded`: land it takes
 *  for full, where a city may still squeeze in.
 */
export declare const roomAtHome: (
  dependencies: Dependencies,
  player: Player
) => boolean;
export default roomAtHome;
