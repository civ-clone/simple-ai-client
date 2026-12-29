// Generic: city sites as the rule set judges them (base-strategy-ai's `CitySite` rules), for a rule set that has any.
//  With none (Civ1), every judgement is the `Knowledge`'s own, as it always was.
import {
  TerrainPolicy,
  terrainJobs,
} from '@civ-clone/base-strategy-terrain-work/lib/Unit/terrainWork';
import {
  citySiteWorth,
  judgesCitySites,
} from '@civ-clone/base-strategy-ai/Rules/CitySite';
import CanFoundCity from '@civ-clone/core-city/Rules/CanFoundCity';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';

export interface Site {
  tile: Tile;
  worth: number;
  crowded: boolean;
}

// What the rule set makes of `tile` as a site for `player`, or `null` where it's none: also where a `CanFoundCity`
//  rule refuses the player (another's territory, with Culture).
export const siteAt = (
  { ruleRegistry }: Dependencies,
  player: Player,
  tile: Tile
): Site | null => {
  const site = citySiteWorth(ruleRegistry, player, tile);

  return site !== null &&
    ruleRegistry
      .process(CanFoundCity, tile, player)
      .every((allowed: boolean): boolean => allowed)
    ? { tile, ...site }
    : null;
};

// `knowledge` with the rule set's own answer to whether a tile is a city site, where it has one. A `crowded` site
//  counts only where `crowded` says so: always, if not given.
export const withCitySites = (
  knowledge: Knowledge,
  crowded: (
    dependencies: Dependencies,
    player: Player,
    tile: Tile
  ) => boolean = () => true
): Knowledge => ({
  ...knowledge,
  shouldBuildCity: (dependencies, player, tile) => {
    if (!judgesCitySites(dependencies.ruleRegistry)) {
      return knowledge.shouldBuildCity(dependencies, player, tile);
    }

    const site = siteAt(dependencies, player, tile);

    return (
      site !== null && (!site.crowded || crowded(dependencies, player, tile))
    );
  },
});

// Whether the player has the terrain workers it wants without any on `tile`: those it's short of don't leave the land for
//  a `crowded` site they happen to stand on.
export const enoughWorkersWithout =
  (policy: TerrainPolicy) =>
  (dependencies: Dependencies, player: Player, tile: Tile): boolean =>
    [
      ...terrainJobs(dependencies.memoryRegistry.memoryFor(player)).keys(),
    ].filter((worker: Unit): boolean => worker.tile() !== tile).length >=
    policy.workersWanted(dependencies, player);

export default withCitySites;
