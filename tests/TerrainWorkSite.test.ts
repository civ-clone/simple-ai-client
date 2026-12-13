import { shouldIrrigate, shouldMine, shouldRoad } from '../lib/Civ1/terrain';
import Effect from '@civ-clone/core-rule/Effect';
import { Monarchy } from '@civ-clone/civ1-government/Governments';
import Player from '@civ-clone/core-player/Player';
import River from '@civ-clone/base-terrain-feature-river/River';
import TerrainWorkSite from '@civ-clone/base-strategy-terrain-work/Rules/TerrainWorkSite';
import Tile from '@civ-clone/core-world/Tile';
import { expect } from 'chai';
import unitGame from './lib/unitGame';

describe('TerrainWorkSite', (): void => {
  it('should leave out work on the spot that a rule refuses, and keep what it allows', async (): Promise<void> => {
    // Grassland, a city at 3,2 working 3,1 (a river runs through it) and the Hills at 1,1.
    const setup = await unitGame('7G7G7G7G7G', 5, 7, Monarchy),
      tile: Tile = setup.world.get(3, 1),
      asked: string[] = [];

    setup.addCity(3, 2, 1);
    setup.game.terrainFeatures.register(new River(tile.terrain()));

    expect(shouldIrrigate(setup.dependencies, setup.player, tile)).true;
    expect(shouldRoad(setup.dependencies, setup.player, tile)).true;

    // As Culture does outside a player's borders: roads only.
    setup.game.rules.register(
      new TerrainWorkSite(
        new Effect((tile: Tile, player: Player, job: string): boolean => {
          asked.push(job);

          return job === 'road';
        })
      )
    );

    expect(shouldIrrigate(setup.dependencies, setup.player, tile)).false;
    expect(shouldRoad(setup.dependencies, setup.player, tile)).true;
    expect(asked).to.include.members(['irrigation', 'road']);
  });

  it('should leave out a mine a rule refuses', async (): Promise<void> => {
    // Grassland, but for Hills at 4,1, which a city at 3,2 works.
    const setup = await unitGame('7G4GH2G7G7G7G', 5, 7, Monarchy),
      hills: Tile = setup.world.get(4, 1),
      asked: string[] = [];

    setup.addCity(3, 2, 1);

    expect(shouldMine(setup.dependencies, setup.player, hills)).true;

    setup.game.rules.register(
      new TerrainWorkSite(
        new Effect((tile: Tile, player: Player, job: string): boolean => {
          asked.push(job);

          return job === 'road';
        })
      )
    );

    expect(shouldMine(setup.dependencies, setup.player, hills)).false;
    expect(asked).to.include('mine');
  });
});
