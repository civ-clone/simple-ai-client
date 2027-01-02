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
import { English, Roman } from '@civ-clone/civ1-civilization/Civilizations';
import { Settlers, Warrior } from '@civ-clone/civ1-unit/Units';
import LandCare from '@civ-clone/base-leader-personality/Rules/Player/LandCare';
import TerrainWorkersWanted from '@civ-clone/base-strategy-ai/Rules/TerrainWorkersWanted';
import { Movement } from '@civ-clone/core-unit/Yields';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import Yield from '@civ-clone/core-unit/Rules/Yield';
import {
  AVOID_TURNS,
  BOXED_IN_AFTER,
  STUCK_TURNS,
  isBoxedIn,
} from '../lib/Unit/settlerWork';
import { civ1TerrainPolicy } from '../lib/Civ1/terrain';
import { expect } from 'chai';

// Twelve by five, all Grassland: a road is worth building on any of a city's tiles.
const MAP = '12G'.repeat(5);

// The same with the sea down two of its columns: a landmass seven tiles wide, and another three wide.
const ISLANDS = '7GO3GO'.repeat(5);

// A game with one city at 1,2, where the rule set judges the tiles in `sites` (`x,y`) sites and no other.
const setUp = async (
  sites: { [xy: string]: CitySiteWorth } | null,
  map: string = MAP
): Promise<UnitGame> => {
  const setup = await unitGame(map, 5, 12, Despotism);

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

  it('should found a city with a move left when they get there, and not wander off', async (): Promise<void> => {
    // Civ IV's have two, and a site an odd number of tiles away is reached with one of them to spare.
    for (const [x, turns] of [
      [5, 2],
      [6, 3],
      [7, 3],
    ]) {
      const setup = await setUp({ [`${x},2`]: roomy(9) });

      setup.game.rules.register(
        new Yield(
          new Criterion(
            (unit: Unit, unitYield): boolean =>
              unit instanceof Settlers && unitYield instanceof Movement
          ),
          new Effect((unit: Unit, unitYield): void => unitYield.add(1))
        )
      );

      expect(await founded(setup, 2, 2, turns)).deep.equal([`${x},2`]);
    }
  });

  it('should give up for the turn with the only way there taken, however far they could go', async (): Promise<void> => {
    // A strip of land a tile wide.
    const setup = await setUp(
        { '6,2': roomy(9) },
        '12O'.repeat(2) + '12G' + '12O'.repeat(2)
      ),
      { game, world } = setup,
      rival = new Player(game.rules);

    rival.setCivilization(new English());
    game.players.register(rival);
    game.units.register(new Warrior(null, rival, world.get(4, 2), game.rules));
    game.rules.register(
      new Yield(
        new Criterion(
          (unit: Unit, unitYield): boolean =>
            unit instanceof Settlers && unitYield instanceof Movement
        ),
        new Effect((unit: Unit, unitYield): void => unitYield.add(5))
      )
    );

    expect(await founded(setup, 2, 2, 3)).deep.equal([]);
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

  it('should leave how many work the land to the rule set while a careful leader has room for a city at home, and hold back no careless one (civ-clone/web-renderer#2361)', async (): Promise<void> => {
    const setup = await setUp({ '6,2': roomy(8), '9,2': crowded(8) }),
      { goodSitesForCities } = setup.dependencies.memoryRegistry.memoryFor(
        setup.player
      ).targets,
      wanted = (): number =>
        civ1TerrainPolicy.workersWanted(setup.dependencies, setup.player);

    let care = 1.5;

    goodSitesForCities.splice(0);
    setup.game.rules.register(
      new TerrainWorkersWanted(new Effect((): number => 2)),
      new LandCare(new Effect((): number => care))
    );

    expect(wanted()).equal(3);

    goodSitesForCities.push(setup.world.get(6, 2));

    expect(wanted()).equal(2);

    // Land the rule set takes for full is no room.
    goodSitesForCities.splice(0, 1, setup.world.get(9, 2));

    expect(wanted()).equal(3);

    // Nor is a tile from the survey that's no site any more.
    goodSitesForCities.splice(0, 1, setup.world.get(4, 2));

    expect(wanted()).equal(3);

    // Whom a careless leader doesn't have work the land can found cities, room or none.
    care = 0.5;

    expect(wanted()).equal(1);

    goodSitesForCities.push(setup.world.get(6, 2));

    expect(wanted()).equal(1);
  });

  it('should have a leader’s care take only the Settlers it can spare from founding cities (civ-clone/web-renderer#2361)', async (): Promise<void> => {
    const setup = await setUp({ '6,2': roomy(8) }),
      wanted = (): number =>
        civ1TerrainPolicy.workersWanted(setup.dependencies, setup.player),
      withSettlers = (count: number): number => {
        while (
          setup.dependencies.unitRegistry.getByPlayer(setup.player).length <
          count
        ) {
          setup.addUnit(Settlers, 2, 2, setup.game.cities.entries()[0]);
        }

        return wanted();
      };

    let care = 2;

    setup.dependencies.memoryRegistry
      .memoryFor(setup.player)
      .targets.goodSitesForCities.push(setup.world.get(6, 2));
    setup.game.rules.register(
      new TerrainWorkersWanted(new Effect((): number => 2)),
      new LandCare(new Effect((): number => care))
    );

    // Twice the rule set's 2, but never the last two.
    expect([3, 4, 5, 6, 9].map(withSettlers)).eql([2, 2, 3, 4, 4]);

    care = 0.5;

    expect(wanted()).equal(1);
  });

  it('should count only the Settlers and the room for a city where a careful leader has one already (civ-clone/web-renderer#2361)', async (): Promise<void> => {
    const setup = await setUp({ '6,2': roomy(8), '9,2': roomy(8) }, ISLANDS),
      { goodSitesForCities } = setup.dependencies.memoryRegistry.memoryFor(
        setup.player
      ).targets,
      [home] = setup.game.cities.entries(),
      settle = (x: number, count: number): void => {
        for (let i = 0; i < count; i++) {
          setup.addUnit(Settlers, x, 2, home);
        }
      },
      wanted = (): number =>
        civ1TerrainPolicy.workersWanted(setup.dependencies, setup.player);

    setup.game.rules.register(
      new TerrainWorkersWanted(new Effect((): number => 2)),
      new LandCare(new Effect((): number => 2))
    );

    // Room only on a landmass it has no city on is no room at home.
    goodSitesForCities.splice(
      0,
      goodSitesForCities.length,
      setup.world.get(9, 2)
    );

    expect(wanted()).equal(4);

    goodSitesForCities.push(setup.world.get(6, 2));

    // Four at home, two of them kept to found cities, and those overseas or at sea spare it none.
    settle(2, 4);
    settle(9, 3);
    settle(7, 1);

    expect(wanted()).equal(2);

    settle(2, 1);

    expect(wanted()).equal(3);
  });

  it('should not have a worker leave the land for a crowded site it stands on', async (): Promise<void> => {
    const setup = await setUp({ '2,2': crowded(15) });

    setup.game.rules.register(
      new TerrainWorkersWanted(new Effect((): number => 1))
    );

    expect(await founded(setup, 2, 2, 3)).deep.equal([]);
  });

  it('should go on to its site over tiles that are none', async (): Promise<void> => {
    const setup = await setUp({ '8,2': roomy(15) }),
      settlers = setup.addUnit(Settlers, 2, 2, setup.game.cities.entries()[0]);

    await setup.takeTurns(2);

    expect(settlers.destroyed()).false;
    expect(settlers.busy()).equal(null);
    expect(at(settlers)).not.equal('2,2');
  });

  it('should keep its own better site close by rather than settle where it stands', async (): Promise<void> => {
    const setup = await setUp({ '3,2': roomy(9), '5,2': roomy(12) }),
      settlers = setup.addUnit(Settlers, 3, 2, setup.game.cities.entries()[0]),
      memory = setup.dependencies.memoryRegistry.memoryFor(setup.player);

    memory.unitTargetData.set(settlers, setup.world.get(5, 2));

    await setup.takeTurns(3);

    expect(
      setup.game.cities
        .entries()
        .slice(1)
        .map((city) => at(city as any))
    ).deep.equal(['5,2']);
  });

  it('should leave a crowded tile for the roomier one it was going to', async (): Promise<void> => {
    const setup = await setUp({ '3,2': crowded(15), '6,2': roomy(8) }),
      settlers = setup.addUnit(Settlers, 3, 2, setup.game.cities.entries()[0]),
      memory = setup.dependencies.memoryRegistry.memoryFor(setup.player);

    memory.unitTargetData.set(settlers, setup.world.get(6, 2));

    await setup.takeTurns(4);

    expect(
      setup.game.cities
        .entries()
        .slice(1)
        .map((city) => at(city as any))
    ).deep.equal(['6,2']);
  });

  it('should give up a site it comes no nearer to, and go to another', async (): Promise<void> => {
    const setup = await setUp({ '6,2': roomy(15), '3,4': roomy(8) }),
      settlers = setup.addUnit(Settlers, 2, 2, setup.game.cities.entries()[0]),
      memory = setup.dependencies.memoryRegistry.memoryFor(setup.player),
      target = setup.world.get(6, 2);

    // As if another player's units turned it back each turn.
    const turnBack = (): void => settlers.setTile(setup.world.get(2, 2));

    memory.unitTargetData.set(settlers, target);

    await setup.takeTurns(STUCK_TURNS, turnBack);

    expect(memory.unitTargetData.get(settlers)).equal(target);

    // Then it has another to go to.
    await setup.takeTurns(4);

    expect(
      setup.game.cities
        .entries()
        .slice(1)
        .map((city) => at(city as any))
    ).deep.equal(['3,4']);
  });

  it('should work the land for a while once it has given up site after site from one place', async (): Promise<void> => {
    const setup = await setUp({
        '6,2': roomy(15),
        '6,4': roomy(14),
        '7,1': roomy(13),
        '8,3': roomy(12),
      }),
      settlers = setup.addUnit(Settlers, 3, 2, setup.game.cities.entries()[0]),
      memory = setup.dependencies.memoryRegistry.memoryFor(setup.player),
      boxedIn = (): boolean => isBoxedIn(setup.dependencies, memory, settlers),
      before = roads(setup),
      turnBack = (): void => {
        if (!boxedIn()) {
          settlers.setTile(setup.world.get(3, 2));
        }
      };

    let turns = 0;

    while (!boxedIn() && turns++ < 2 * STUCK_TURNS * BOXED_IN_AFTER) {
      await setup.takeTurns(1, turnBack);
    }

    expect(boxedIn()).true;
    expect(memory.sitesGivenUp.get(settlers)?.size).equal(BOXED_IN_AFTER);

    await setup.takeTurns(AVOID_TURNS / 2, turnBack);

    // It has built roads, and gone for no site, though there's a fourth it hasn't tried.
    expect(memory.unitTargetData.has(settlers)).false;
    expect(roads(setup)).greaterThan(before);
    expect(setup.game.cities.entries().length).equal(1);
  });

  it('should not take a longer way round for being stuck, nor count what came of a site before', async (): Promise<void> => {
    const setup = await setUp({ '9,2': roomy(15) }),
      settlers = setup.addUnit(Settlers, 2, 2, setup.game.cities.entries()[0]),
      memory = setup.dependencies.memoryRegistry.memoryFor(setup.player),
      target = setup.world.get(9, 2);

    memory.unitTargetData.set(settlers, target);
    // It was nearer once, before its way was shut.
    memory.siteJourneys.set(settlers, {
      target,
      left: 2,
      longest: 3,
      since: setup.game.turn.value() - STUCK_TURNS,
    });

    await setup.takeTurns(1);

    expect(memory.sitesGivenUp.has(settlers)).false;
    expect(memory.unitTargetData.get(settlers)).equal(target);
  });
});
