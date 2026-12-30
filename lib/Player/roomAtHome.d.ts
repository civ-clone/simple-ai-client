import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Player from '@civ-clone/core-player/Player';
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
