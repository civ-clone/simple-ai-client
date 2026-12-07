import {
  CITY_SPACING,
  citySiteThreshold,
  isCitySiteTerrain,
  siteScore,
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
import SettlesHere from './SettlesHere';
import Tile from '@civ-clone/core-world/Tile';
import { advanceCount } from '@civ-clone/core-science/advanceCount';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ1-difficulty/level';

// What a site up against a person's city has to score, against the usual threshold. Civ1's Settlers found a city on
//  a site scoring 8 that is `15 - score` or more from the nearest city; beside a person's city they're behind, on one
//  scoring 9 that is `14 - score` or more from it (civd `UNITAI.C`).
export const CROWDING_SITE_SCORE = 9 / 8;

// Civ1: above Chieftain, the Settlers of a computer player that knows fewer advances than a person found a city where
//  they stand, close up against that person's city (civd `UNITAI.C`, the Settlers' second chance to found a city:
//  `cur_tier != 0`, the nearest city the person's, and `tech_count[player] < tech_count[civnow]`;
//  civ-clone/web-renderer#174). Only where they stand: such a square is never one they set out for.
//
// The computer players here don't weigh sites as Civ1's do, so the two differences are kept, not the numbers: the
//  site scores an eighth more than the usual threshold, and is one square nearer than a city is otherwise founded, so
//  no city is within 3 and each within 4 is such a person's. The advances are counted as the research costs count
//  them (`advanceCount`).
export const getRules: (
  gameDifficultyRegistry?: GameDifficultyRegistry,
  clientRegistry?: ClientRegistry,
  playerResearchRegistry?: PlayerResearchRegistry,
  ruleRegistry?: RuleRegistry,
  cityRegistry?: CityRegistry,
  terrainFeatureRegistry?: TerrainFeatureRegistry
) => SettlesHere[] = (
  gameDifficultyRegistry: GameDifficultyRegistry = gameDifficultyRegistryInstance,
  clientRegistry: ClientRegistry = clientRegistryInstance,
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  cityRegistry: CityRegistry = cityRegistryInstance,
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance
): SettlesHere[] => {
  // A player with no research of its own to count, as the barbarians, is behind nobody.
  const advances = (player: Player): number | null => {
      try {
        return advanceCount(
          playerResearchRegistry.getByPlayer(player),
          ruleRegistry
        );
      } catch (error) {
        return null;
      }
    },
    crowds = (player: Player, city: City): boolean => {
      if (!isHuman(city.player(), clientRegistry)) {
        return false;
      }

      const [ours, theirs] = [advances(player), advances(city.player())];

      return ours !== null && theirs !== null && ours < theirs;
    };

  return [
    new SettlesHere(
      'simple-ai-client:player/settles-here/person-ahead',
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
      // The site first, the cheaper to ask: no city is looked up for it.
      new Criterion(
        (player: Player, tile: Tile): boolean =>
          isCitySiteTerrain(terrainFeatureRegistry, tile) &&
          siteScore(tile, player) >=
            citySiteThreshold(tile) * CROWDING_SITE_SCORE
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
      new Effect((): boolean => true)
    ),
  ];
};

export default getRules;
