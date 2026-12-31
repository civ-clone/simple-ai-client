import { CityRegistry } from '@civ-clone/core-city/CityRegistry';
import { ClientRegistry } from '@civ-clone/core-client/ClientRegistry';
import { GameDifficultyRegistry } from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import { PlayerResearchRegistry } from '@civ-clone/core-science/PlayerResearchRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { TerrainFeatureRegistry } from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import SettlesHere from './SettlesHere';
export declare const CROWDING_SITE_SCORE: number;
/**
 * What a site `distance` from the person's city has to score, against the usual threshold: Civ1's `score >= 9` and
 *  `score >= 14 - distance`, with its 8, the least a site is settled at, standing for our threshold. So nine eighths
 *  from 5 away, a quarter more at 4, and half as much again at 2.
 */
export declare const crowdingSiteScore: (distance: number) => number;
type Registries = [
    gameDifficultyRegistry?: GameDifficultyRegistry,
    clientRegistry?: ClientRegistry,
    playerResearchRegistry?: PlayerResearchRegistry,
    ruleRegistry?: RuleRegistry,
    cityRegistry?: CityRegistry,
    terrainFeatureRegistry?: TerrainFeatureRegistry
];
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
export declare const getRules: (...registries: Registries) => SettlesHere[];
/**
 * The same, keeping to the spacing the computer players' cities otherwise keep, less a square: no city within 3, each
 *  within 4 such a person's, and the site scoring nine eighths of the threshold. Not registered here: a rule set has
 *  it take the other's place (Civ1 Enhanced's, on to start with).
 */
export declare const getSpacedRules: (...registries: Registries) => SettlesHere[];
export default getRules;
