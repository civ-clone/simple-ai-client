import {
  CITY_SPACING,
  bareSiteScore,
  citySiteThreshold,
  isCitySiteTerrain,
  surroundingArea,
} from '../../lib/Civ1/terrain';
import {
  CityRegistry,
  instance as cityRegistryInstance,
} from '@civ-clone/core-city/CityRegistry';
import {
  ClientRegistry,
  instance as clientRegistryInstance,
} from '@civ-clone/core-client/ClientRegistry';
import {
  GameDifficultyRegistry,
  instance as gameDifficultyRegistryInstance,
} from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  TerrainFeatureRegistry,
  instance as terrainFeatureRegistryInstance,
} from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Player from '@civ-clone/core-player/Player';
import { CROWDS_PERSON_RULE, CROWDS_PERSON_SPACED_RULE } from '../../RuleIds';
import SettlesHere from './SettlesHere';
import Tile from '@civ-clone/core-world/Tile';
import { advanceCount } from '@civ-clone/core-science/advanceCount';
import { civ1Distance } from '@civ-clone/civ1-world/lib/civ1Distance';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ1-difficulty/level';

// What a site up against a person's city has to score at the least, against the usual threshold. Civ1's Settlers
//  found a city on a site scoring 8 that is `15 - score` or more from the nearest city; beside a person's city
//  they're behind, on one scoring 9 that is `14 - score` or more from it (civd `UNITAI.C`).
export const CROWDING_SITE_SCORE = 9 / 8;

/**
 * What a site `distance` from the person's city has to score, against the usual threshold: Civ1's `score >= 9` and
 *  `score >= 14 - distance`, with its 8, the least a site is settled at, standing for our threshold. So nine eighths
 *  from 5 away, a quarter more at 4, and half as much again at 2.
 */
export const crowdingSiteScore = (distance: number): number =>
  Math.max(9, 14 - distance) / 8;

type Registries = [
  gameDifficultyRegistry?: GameDifficultyRegistry,
  clientRegistry?: ClientRegistry,
  playerResearchRegistry?: PlayerResearchRegistry,
  ruleRegistry?: RuleRegistry,
  cityRegistry?: CityRegistry,
  terrainFeatureRegistry?: TerrainFeatureRegistry
];

// What both rules ask first: above Chieftain, a computer player's Settlers, in a game a person plays; and whether
//  `player` is behind `city`'s, a person.
const shared = (
  gameDifficultyRegistry: GameDifficultyRegistry,
  clientRegistry: ClientRegistry,
  playerResearchRegistry: PlayerResearchRegistry,
  ruleRegistry: RuleRegistry
) => {
  // A player with no research of its own to count, as the barbarians, is behind nobody.
  const advances = (player: Player): number | null => {
    const [research, ...others] = playerResearchRegistry.getBy(
      'player',
      player
    );

    return research === undefined || others.length > 0
      ? null
      : advanceCount(research, ruleRegistry);
  };

  return {
    criteria: [
      new Criterion((): boolean => levelOf(gameDifficultyRegistry) !== 0),
      new Criterion(
        (player: Player): boolean => !isHuman(player, clientRegistry)
      ),
      // And nothing more to ask in a game the computer plays alone.
      new Criterion((): boolean =>
        clientRegistry
          .entries()
          .some((client): boolean => !(client instanceof AIClient))
      ),
    ],
    crowds: (player: Player, city: City): boolean => {
      if (!isHuman(city.player(), clientRegistry)) {
        return false;
      }

      const [ours, theirs] = [advances(player), advances(city.player())];

      return ours !== null && theirs !== null && ours < theirs;
    },
  };
};

/**
 * Civ1: above Chieftain, the Settlers of a computer player that knows fewer advances than a person found a city where
 *  they stand, close up against that person's city (civd `UNITAI.C`, the Settlers' second chance to found a city:
 *  `cur_tier != 0`, the nearest city the person's, more than 1 away, `tech_count[player] < tech_count[civnow]`, and
 *  the site scoring 9 and `14 - distance`; civ-clone/web-renderer#174). Only where they stand: such a square is never
 *  one they set out for.
 *
 * As v474.05 has it: the nearest city, as Civ1 measures (`civ1Distance`), is such a person's and 2 or more away, and
 *  the closer it is the better the site has to be (`crowdingSiteScore`). Where two cities are as near, both are such
 *  a person's (v474.05 takes the first it finds). The advances are counted as the research costs count them (`advanceCount`). The computer players here
 *  don't weigh sites as Civ1's do, so its scores are read against our threshold, not taken as they are.
 */
export const getRules: (...registries: Registries) => SettlesHere[] = (
  gameDifficultyRegistry: GameDifficultyRegistry = gameDifficultyRegistryInstance,
  clientRegistry: ClientRegistry = clientRegistryInstance,
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  cityRegistry: CityRegistry = cityRegistryInstance,
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance
): SettlesHere[] => {
  const { criteria, crowds } = shared(
    gameDifficultyRegistry,
    clientRegistry,
    playerResearchRegistry,
    ruleRegistry
  );

  return [
    new SettlesHere(
      CROWDS_PERSON_RULE,
      ...criteria,
      new Criterion((player: Player, tile: Tile): boolean =>
        isCitySiteTerrain(terrainFeatureRegistry, tile)
      ),
      new Criterion((player: Player, tile: Tile): boolean => {
        let nearest: City[] = [],
          distance = Infinity;

        cityRegistry.entries().forEach((city: City): void => {
          if (city.destroyed() || city.tile().map() !== tile.map()) {
            return;
          }

          const away = civ1Distance(tile, city.tile());

          if (away < distance) {
            [nearest, distance] = [[city], away];
          } else if (away === distance) {
            nearest.push(city);
          }
        });

        return (
          distance > 1 &&
          nearest.length > 0 &&
          nearest.every((city: City): boolean => crowds(player, city)) &&
          // The land as the world was made, as v474.05 reads it here (`help_probe(2, x + 80, y + 50)`): what the
          //  person has built round their city makes it no better a site.
          bareSiteScore(tile, player, ruleRegistry) >=
            citySiteThreshold(tile) * crowdingSiteScore(distance)
        );
      }),
      new Effect((): boolean => true)
    ),
  ];
};

/**
 * The same, keeping to the spacing the computer players' cities otherwise keep, less a square: no city within 3, each
 *  within 4 such a person's, and the site scoring nine eighths of the threshold. Not registered here: a rule set has
 *  it take the other's place (Civ1 Enhanced's, on to start with).
 */
export const getSpacedRules: (...registries: Registries) => SettlesHere[] = (
  gameDifficultyRegistry: GameDifficultyRegistry = gameDifficultyRegistryInstance,
  clientRegistry: ClientRegistry = clientRegistryInstance,
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  cityRegistry: CityRegistry = cityRegistryInstance,
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance
): SettlesHere[] => {
  const { criteria, crowds } = shared(
    gameDifficultyRegistry,
    clientRegistry,
    playerResearchRegistry,
    ruleRegistry
  );

  return [
    new SettlesHere(
      CROWDS_PERSON_SPACED_RULE,
      ...criteria,
      new Criterion((player: Player, tile: Tile): boolean =>
        isCitySiteTerrain(terrainFeatureRegistry, tile)
      ),
      new Criterion((player: Player, tile: Tile): boolean => {
        let crowded = false;

        for (const near of surroundingArea(tile, CITY_SPACING)) {
          const city = cityRegistry.getByTile(near);

          if (city === null) {
            continue;
          }

          // Within 3 as the squares round it are counted, diagonals too: not as the crow flies.
          if (
            surroundingArea(tile, CITY_SPACING - 1).includes(near) ||
            !crowds(player, city)
          ) {
            return false;
          }

          crowded = true;
        }

        return crowded;
      }),
      // The land last, the dearest to ask: only of a site that is up against a person's city.
      new Criterion(
        (player: Player, tile: Tile): boolean =>
          bareSiteScore(tile, player, ruleRegistry) >=
          citySiteThreshold(tile) * CROWDING_SITE_SCORE
      ),
      new Effect((): boolean => true)
    ),
  ];
};

export default getRules;
