import City from '@civ-clone/core-city/City';
import ClientRegistry from '@civ-clone/core-client/ClientRegistry';
import Player from '@civ-clone/core-player/Player';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import PlayerWorldRegistry from '@civ-clone/core-player-world/PlayerWorldRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import SimpleAIClient from '../SimpleAIClient';
import TerrainFeatureRegistry from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Tile from '@civ-clone/core-world/Tile';
import UnitRegistry from '@civ-clone/core-unit/UnitRegistry';
import WorkedTileRegistry from '@civ-clone/core-city/WorkedTileRegistry';
import Captured from '@civ-clone/core-city/Rules/Captured';
import Effect from '@civ-clone/core-rule/Effect';
import lost from '../Rules/City/lost';
import { expect } from 'chai';
import simpleRLELoader from '@civ-clone/simple-world-generator/tests/lib/simpleRLELoader';

describe('City:lost', (): void => {
  it('should tell the AI that lost the city, not the AI that captured it', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      clientRegistry = new ClientRegistry(),
      playerWorldRegistry = new PlayerWorldRegistry(),
      unitRegistry = new UnitRegistry(),
      workedTileRegistry = new WorkedTileRegistry(ruleRegistry),
      world = await simpleRLELoader(ruleRegistry, new TerrainFeatureRegistry())(
        '4G',
        2,
        2
      ),
      createClient = (): SimpleAIClient => {
        const player = new Player(ruleRegistry),
          client = new SimpleAIClient(
            player,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            undefined,
            playerWorldRegistry,
            ruleRegistry,
            undefined,
            undefined,
            undefined,
            unitRegistry,
            undefined,
            clientRegistry
          );

        clientRegistry.register(client);
        playerWorldRegistry.register(new PlayerWorld(player, world));

        return client;
      },
      capturer = createClient(),
      loser = createClient(),
      citiesToLiberate = (client: SimpleAIClient): Tile[] =>
        (client as unknown as { _citiesToLiberate: Tile[] })._citiesToLiberate;

    ruleRegistry.register(...lost(clientRegistry));

    const city = new City(
      loser.player(),
      world.get(0, 0),
      '',
      ruleRegistry,
      workedTileRegistry
    );

    city.capture(capturer.player());

    expect(city.player()).to.equal(capturer.player());
    expect(citiesToLiberate(loser)).to.deep.equal([city.tile()]);
    expect(citiesToLiberate(capturer)).to.deep.equal([]);

    // A size 1 city razed in its capture: the old owner's loss, never a city to liberate, nor the capturer's loss.
    const razed = new City(
      loser.player(),
      world.get(1, 1),
      '',
      ruleRegistry,
      workedTileRegistry
    );

    // What each client is told of it.
    const told: [SimpleAIClient, City, Player | null, boolean][] = [];

    [loser, capturer].forEach((client: SimpleAIClient): void => {
      const cityLost = client.cityLost.bind(client);

      client.cityLost = (
        lostCity: City,
        by: Player | null,
        destroyed: boolean
      ): void => {
        told.push([client, lostCity, by, destroyed]);
        cityLost(lostCity, by, destroyed);
      };
    });

    ruleRegistry.register(
      new Captured(
        new Effect((captured: City): void => {
          if (captured === razed) {
            captured.destroy();
          }
        })
      )
    );
    razed.capture(capturer.player());

    // Once, to the old owner, as destroyed by the capturer: to avenge.
    expect(told).to.deep.equal([[loser, razed, capturer.player(), true]]);
    expect(citiesToLiberate(loser)).to.deep.equal([city.tile()]);
    expect(citiesToLiberate(capturer)).to.deep.equal([]);
  });
});
