import {
  ClientRegistry,
  instance as clientRegistryInstance,
} from '@civ-clone/core-client/ClientRegistry';
import {
  GameDifficultyRegistry,
  instance as gameDifficultyRegistryInstance,
} from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import {
  Turn,
  instance as turnInstance,
} from '@civ-clone/core-turn-based-game/Turn';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { KNOWS_COMPUTER_PLAYERS_CITIES_RULE } from '../../RuleIds';
import KnowsCity from './KnowsCity';
import Player from '@civ-clone/core-player/Player';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ1-difficulty/level';

// When the turns played times the level passes this, the computer players know where a person's cities are.
export const UNSEEN_CITIES_KNOWN_AFTER = 200;

// Civ1: a computer player counts a person's city it has never seen among its targets once the turns played times the
//  level (0, Chieftain, to 4, Emperor) is over 200: from turn 202 on Warlord, 102 on Prince, 68 on King and 52 on
//  Emperor, and never on Chieftain (civd `UNITAI.C`, the cities added with `add_target`; civ-clone/web-renderer#174).
//  Civ1 counts its turns from 0 (`turn_tick`), so its count is one less than the game's turn.
export const getRules: (
  turn?: Turn,
  gameDifficultyRegistry?: GameDifficultyRegistry,
  clientRegistry?: ClientRegistry
) => KnowsCity[] = (
  turn: Turn = turnInstance,
  gameDifficultyRegistry: GameDifficultyRegistry = gameDifficultyRegistryInstance,
  clientRegistry: ClientRegistry = clientRegistryInstance
): KnowsCity[] => [
  new KnowsCity(
    'simple-ai-client:player/knows-city/person',
    new Criterion(
      (): boolean =>
        (turn.value() - 1) * levelOf(gameDifficultyRegistry) >
        UNSEEN_CITIES_KNOWN_AFTER
    ),
    new Criterion((player: Player, city: City): boolean =>
      isHuman(city.player(), clientRegistry)
    ),
    new Effect((): boolean => true)
  ),

  // Civ1: the computer players know where each other's cities are from the first turn, on every level: the same
  //  line counts any city that isn't the person's among a computer player's targets, seen or not (civd `UNITAI.C`,
  //  `civnow != townbuf[i].owner`; civ-clone/web-renderer#1687). Not for a person's own units, which are moved by
  //  these strategies when automated.
  new KnowsCity(
    KNOWS_COMPUTER_PLAYERS_CITIES_RULE,
    new Criterion(
      (player: Player): boolean => !isHuman(player, clientRegistry)
    ),
    new Criterion(
      (player: Player, city: City): boolean =>
        !isHuman(city.player(), clientRegistry)
    ),
    new Effect((): boolean => true)
  ),
];

export default getRules;
