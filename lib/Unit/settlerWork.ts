// Generic: a worker founds a city, irrigates, mines or builds a road where it stands, or else claims the nearest good
//  city site it can reach and sets off along a path to it. Either way the move executor runs next.
import { Site, siteAt } from '../citySites';
import { ActionLookup } from '@civ-clone/base-strategy-ai/lib/actionLookup';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Path from '@civ-clone/core-world-path/Path';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { judgesCitySites } from '@civ-clone/base-strategy-ai/Rules/CitySite';
import movesBetween from '../movesBetween';
import reachableTiles, {
  mayEnter,
} from '@civ-clone/base-strategy-ai/lib/Unit/reachable';

// The site the worker should still be heading for, if any. A site is given up when the worker has reached it, when
//  it's no longer a good place for a city (say another city was founded nearby), or when the worker has lost its path
//  and no new one can be found. Giving it up frees it for the survey to offer again.
const siteToKeep = (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  unit: Unit,
  tile: Tile,
  target: Tile | undefined
): Tile | undefined => {
  if (!target) {
    return undefined;
  }

  if (
    target !== tile &&
    knowledge.shouldBuildCity(dependencies, player, target)
  ) {
    if (memory.unitPathData.has(unit)) {
      return target;
    }

    const path = Path.for(unit, tile, target, dependencies.pathFinderRegistry);

    if (path) {
      memory.unitPathData.set(unit, path);

      return target;
    }
  }

  memory.unitTargetData.delete(unit);

  if (memory.unitPathData.get(unit)?.end() === target) {
    memory.unitPathData.delete(unit);
  }

  return undefined;
};

const byDistance = (memory: Memory, tile: Tile): Tile[] =>
  memory.targets.goodSitesForCities.sort(
    (a: Tile, b: Tile): number => a.distanceFrom(tile) - b.distanceFrom(tile)
  );

// The first of `candidates` (every site on the board, the nearest first, if not given) that the worker can reach:
//  claimed as its target, with the path to it, and taken off the board. Whether there was one.
const claimSite = (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit,
  tile: Tile,
  candidates: Tile[] = byDistance(memory, tile)
): boolean => {
  const sites = memory.targets.goodSitesForCities;

  // Only worked out if there's a site to check.
  let reachable: Set<Tile> | null | undefined;

  for (const site of candidates) {
    // Nor a site the rules keep the worker off (`CanEnter`), where no route leads (civ-clone/web-renderer#1897).
    if (site === tile || !mayEnter(unit, site, dependencies.ruleRegistry)) {
      continue;
    }

    if (reachable === undefined) {
      reachable = reachableTiles(unit);
    }

    // On another continent: a search would cover the whole of this one and find nothing. Once ships have shown the
    //  players other continents, most of the board can be sites like that, and searching for each of them, for each
    //  worker with no site, every turn, was most of the game's time.
    if (reachable !== null && !reachable.has(site)) {
      continue;
    }

    const path = Path.for(unit, tile, site, dependencies.pathFinderRegistry);

    if (path) {
      sites.splice(sites.indexOf(site), 1);
      memory.unitTargetData.set(unit, site);
      memory.unitPathData.set(unit, path);

      return true;
    }
  }

  return false;
};

// How far round itself a worker looks for a better site than the nearest: the tiles a city there would work.
const LOOKS_ROUND = 2;

// Where the rule set judges city sites (`CitySite`, Civ2's), a worker goes to one before it works the land: it founds a
//  city where it stands unless there's a better site close by, and otherwise heads for a site, the best of those close
//  by or else the nearest. A crowded site is only for a worker that can reach no other. Whether it had one to found or
//  head for. Never with no such rule (Civ1).
const settleFirst = (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  unit: Unit,
  tile: Tile,
  target: Tile | undefined,
  { foundCity }: ActionLookup
): boolean => {
  if (!judgesCitySites(dependencies.ruleRegistry)) {
    return false;
  }

  const here = foundCity ? siteAt(dependencies, player, tile) : null,
    settle = (): boolean => {
      unit.action(foundCity!);

      return true;
    };

  // On its way to a site, it still founds one on a tile that's as good.
  if (target && here === null) {
    return true;
  }

  const sites = byDistance(memory, tile)
      .map((site: Tile): Site | null => siteAt(dependencies, player, site))
      .filter((site): site is Site => site !== null && site.tile !== tile),
    roomy = sites.filter(({ crowded }) => !crowded),
    close = roomy
      .filter((site) => movesBetween(tile, site.tile) <= LOOKS_ROUND)
      .sort((a, b): number => b.worth - a.worth),
    claim = (sites: Site[]): boolean =>
      claimSite(
        dependencies,
        memory,
        unit,
        tile,
        sites.map((site) => site.tile)
      );

  if (here !== null && !here.crowded) {
    const better = close.filter(({ worth }) => worth > here.worth);

    // Its own target may be the better one, which is off the board.
    if (
      target &&
      movesBetween(tile, target) <= LOOKS_ROUND &&
      (siteAt(dependencies, player, target)?.worth ?? 0) > here.worth
    ) {
      return true;
    }

    return claim(better) || settle();
  }

  if (target) {
    // On a crowded site: it goes on to its own, unless that's crowded too.
    return siteAt(dependencies, player, target)?.crowded === false || settle();
  }

  return (
    claim([...close, ...roomy.filter((site) => !close.includes(site))]) ||
    (here === null ? claim(sites) : settle())
  );
};

export const settlerWork = (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  unit: Unit,
  tile: Tile,
  target: Tile | undefined,
  actions: ActionLookup
): void => {
  const { buildIrrigation, buildMine, buildRoad, foundCity } = actions,
    site = siteToKeep(
      dependencies,
      player,
      memory,
      knowledge,
      unit,
      tile,
      target
    );

  if (settleFirst(dependencies, player, memory, unit, tile, site, actions)) {
    return;
  }

  if (foundCity && knowledge.shouldBuildCity(dependencies, player, tile)) {
    unit.action(foundCity);
  } else if (
    buildIrrigation &&
    knowledge.shouldIrrigate(dependencies, player, tile)
  ) {
    unit.action(buildIrrigation);
  } else if (buildMine && knowledge.shouldMine(dependencies, player, tile)) {
    unit.action(buildMine);
  } else if (buildRoad && knowledge.shouldRoad(dependencies, player, tile)) {
    unit.action(buildRoad);
  } else if (!site && memory.targets.goodSitesForCities.length) {
    claimSite(dependencies, memory, unit, tile);
  }
};

export default settlerWork;
