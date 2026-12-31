import { ClientRegistry } from '@civ-clone/core-client/ClientRegistry';
import { GameDifficultyRegistry } from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import { Turn } from '@civ-clone/core-turn-based-game/Turn';
import KnowsCity from './KnowsCity';
export declare const UNSEEN_CITIES_KNOWN_AFTER = 200;
export declare const getRules: (
  turn?: Turn,
  gameDifficultyRegistry?: GameDifficultyRegistry,
  clientRegistry?: ClientRegistry
) => KnowsCity[];
export default getRules;
