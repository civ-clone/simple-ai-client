import CitySite, {
  CitySiteWorth,
} from '@civ-clone/base-strategy-ai/Rules/CitySite';
import unitGame, { UnitGame, at } from './lib/unitGame';
import CanFoundCity from '@civ-clone/core-city/Rules/CanFoundCity';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import { Despotism } from '@civ-clone/civ1-government/Governments';
import Effect from '@civ-clone/core-rule/Effect';
import Player from '@civ-clone/core-player/Player';
import { Road } from '@civ-clone/civ1-world/TileImprovements';
import { Roman } from '@civ-clone/civ1-civilization/Civilizations';
import { Settlers } from '@civ-clone/civ1-unit/Units';
import TerrainWorkersWanted from '@civ-clone/base-strategy-ai/Rules/TerrainWorkersWanted';
import Tile from '@civ-clone/core-world/Tile';
import { civ1TerrainPolicy } from '../lib/Civ1/terrain';
import { expect } from 'chai';

// Twelve by five, all Grassland: a road is worth building on any of a city's tiles.
const MAP = '12G'.repeat(5);

// A game with one city at 1,2, where the rule set judges the tiles in `sites` (`x,y`) sites and no other.
const setUp = async (
  sites: { [xy: string]: CitySiteWorth } | null
): Promise<UnitGame> => {
  const setup = await unitGame(MAP, 5, 12, Despotism);

  setup.player.setCivilization(new Roman());
  setup.addCity(1, 2, 2);

  if (sites !== null) {
    setup.game.rules.register(
      new CitySite(
        new Effect(
          (player: Player, tile: Tile): CitySiteWorth =>
            sites[`${tile.x()},${tile.y()}`] ?? { worth: 0, crowded: false }
        )
      )
    );
  }

  return setup;
};

const roomy = (worth: number): CitySiteWorth => ({ worth, crowded: false }),
  crowded = (worth: number): CitySiteWorth => ({ worth, crowded: true });

// The tiles of the player's cities but its first, once its Settlers at `x`, `y` have had `turns` turns.
const founded = async (
  setup: UnitGame,
  x: number,
  y: number,
  turns: number
): Promise<string[]> => {
  setup.addUnit(Settlers, x, y, setup.game.cities.entries()[0]);

  await setup.takeTurns(turns);

  return setup.game.cities
    .entries()
    .slice(1)
    .map((city: City): string => at(city as any));
};

const roads = ({ game }: UnitGame): number =>
  game.tileImprovements
    .entries()
    .filter((improvement): boolean => improvement instanceof Road).length;

describe('city sites a rule set judges (CitySite)', (): void => {
  it('should send Settlers to a site before they work the land', async (): Promise<void> => {
    const setup = await setUp({ '4,2': roomy(8) }),
      before = roads(setup);

    // Beside the city, on a tile with no road.
    expect(await founded(setup, 2, 2, 3)).deep.equal(['4,2']);
    // One in the new city, as in any other.
    expect(roads(setup)).equal(before + 1);
  });

  it('should have them work the land first with no such rule, as in Civ1', async (): Promise<void> => {
    const setup = await setUp(null),
      before = roads(setup),
      settlers = setup.addUnit(Settlers, 2, 2, setup.game.cities.entries()[0]);

    await setup.takeTurns(1);

    expect(settlers.destroyed()).false;
    expect(at(settlers)).equal('2,2');
    expect(settlers.busy()).not.equal(null);

    await setup.takeTurns(2);

    expect(roads(setup)).equal(before + 1);
  });

  it('should go to the best site close by, and past those to the nearest', async (): Promise<void> => {
    expect(
      await founded(
        await setUp({ '3,2': roomy(8), '2,4': roomy(12), '8,2': roomy(15) }),
        2,
        2,
        3
      )
    ).deep.equal(['2,4']);
    expect(
      await founded(await setUp({ '5,2': roomy(8), '8,2': roomy(15) }), 2, 2, 4)
    ).deep.equal(['5,2']);
  });

  it('should found where they stand unless a better site is close by', async (): Promise<void> => {
    expect(
      await founded(
        await setUp({ '2,2': roomy(9), '3,2': roomy(9), '8,2': roomy(15) }),
        2,
        2,
        1
      )
    ).deep.equal(['2,2']);
    expect(
      await founded(await setUp({ '2,2': roomy(9), '3,2': roomy(10) }), 2, 2, 2)
    ).deep.equal(['3,2']);
  });

  it('should take a crowded site only with no other to reach', async (): Promise<void> => {
    expect(
      await founded(await setUp({ '2,2': crowded(8) }), 2, 2, 1)
    ).deep.equal(['2,2']);
    expect(
      await founded(await setUp({ '3,2': crowded(8) }), 2, 2, 2)
    ).deep.equal(['3,2']);
    expect(
      await founded(
        await setUp({ '2,2': crowded(15), '6,2': roomy(8) }),
        2,
        2,
        5
      )
    ).deep.equal(['6,2']);
  });

  it('should pass over a site the rules refuse the player', async (): Promise<void> => {
    const setup = await setUp({ '3,2': roomy(15), '6,2': roomy(8) });

    setup.game.rules.register(
      new CanFoundCity(
        new Criterion((tile: Tile): boolean => tile.x() === 3),
        new Effect((): boolean => false)
      )
    );

    expect(await founded(setup, 2, 2, 5)).deep.equal(['6,2']);
  });

  it('should keep as many Settlers on the land as the rule set wants', async (): Promise<void> => {
    const setup = await setUp({ '6,2': roomy(8) });

    expect(
      civ1TerrainPolicy.workersWanted(setup.dependencies, setup.player)
    ).equal(0);

    setup.game.rules.register(
      new TerrainWorkersWanted(new Effect((): number => 1))
    );

    expect(
      civ1TerrainPolicy.workersWanted(setup.dependencies, setup.player)
    ).equal(1);
    expect(await founded(setup, 2, 2, 5)).deep.equal([]);
  });

  it('should not have a worker leave the land for a crowded site it stands on', async (): Promise<void> => {
    const setup = await setUp({ '2,2': crowded(15) });

    setup.game.rules.register(
      new TerrainWorkersWanted(new Effect((): number => 1))
    );

    expect(await founded(setup, 2, 2, 3)).deep.equal([]);
  });
});
