import {
  ClientRegistry,
  instance as clientRegistryInstance,
} from '@civ-clone/core-client/ClientRegistry';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Lost from '@civ-clone/core-city/Rules/Lost';
import Player from '@civ-clone/core-player/Player';
import SimpleAIClient from '../../SimpleAIClient';

// The AI that lost a city is told, once, whether it was taken or destroyed, and by whom (civ-clone/web-renderer#627): a
//  size 1 city razed in its capture is the old owner's loss, to avenge, and never a city to liberate, nor the
//  capturer's loss.
export const getRules = (
  clientRegistry: ClientRegistry = clientRegistryInstance
): Lost[] => [
  new Lost(
    'simple-ai-client:city/lost/tell-the-client',
    new Criterion(
      (city: City, player: Player): boolean =>
        clientRegistry.getByPlayer(player) instanceof SimpleAIClient
    ),
    new Effect(
      (
        city: City,
        player: Player,
        by: Player | null,
        cause: unknown,
        destroyed: boolean
      ): void =>
        (clientRegistry.getByPlayer(player) as SimpleAIClient).cityLost(
          city,
          by,
          destroyed
        )
    )
  ),
];

export default getRules;
