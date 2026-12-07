// Generic: the cities a computer player knows of. Those it has seen, and those its rule set says it knows of without
//  having seen them (`Rules/Player/KnowsCity`: Civ1's computer players learn where a person's cities are as the game
//  goes on, sooner the higher the level).
import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import KnowsCity from '../../Rules/Player/KnowsCity';
import Player from '@civ-clone/core-player/Player';

// Whether a rule says `player` knows of `city`, seen or not.
export const knowsUnseen = (
  dependencies: Dependencies,
  player: Player,
  city: City
): boolean =>
  dependencies.ruleRegistry
    .process(KnowsCity, player, city)
    .some((known: boolean): boolean => known);

export const knowsCity = (
  dependencies: Dependencies,
  player: Player,
  city: City
): boolean =>
  dependencies.playerWorldRegistry.getByPlayer(player).includes(city.tile()) ||
  knowsUnseen(dependencies, player, city);

export default knowsCity;
