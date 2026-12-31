import unitGame, { UnitGame, at, paces } from './lib/unitGame';
import { ActiveUnit } from '@civ-clone/civ1-unit/PlayerActions';
import City from '@civ-clone/core-city/City';
import { Despotism, Monarchy } from '@civ-clone/civ1-government/Governments';
import { Food } from '@civ-clone/library-city/Yields';
import { reduceYield } from '@civ-clone/core-yield/lib/reduceYields';
import Player from '@civ-clone/core-player/Player';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import { Mine, Road } from '@civ-clone/civ1-world/TileImprovements';
import { Settlers } from '@civ-clone/civ1-unit/Units';
import TerrainWork from '@civ-clone/base-strategy-terrain-work/Strategies/Unit/TerrainWork';
import { unitYield } from '@civ-clone/core-unit/Rules/Yield';
import { travelToPathEnd } from '../lib/Unit/moveUnit';
import Tile from '@civ-clone/core-world/Tile';
import CanEnter from '@civ-clone/core-unit/Rules/CanEnter';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import { Worker } from '@civ-clone/library-unit/Types';
import Terraforms from '@civ-clone/base-unit-trait-terraforms/Terraforms';
import { unitTraits } from '@civ-clone/core-unit/Rules/UnitTraits';
import WorkerTurn from '../Strategies/Unit/WorkerTurn';
import civ1Knowledge from '../lib/Civ1/knowledge';
import { civ1TerrainPolicy } from '../lib/Civ1/terrain';
import { couldFeedAnother, couldJoin } from '../lib/Unit/idleWorker';
import { expect } from 'chai';
import { instance as memoryRegistryInstance } from '@civ-clone/base-strategy-ai/lib/MemoryRegistry';
import {
  terrainJobs,
  terrainWork,
} from '@civ-clone/base-strategy-terrain-work/lib/Unit/terrainWork';

// A worker that's never offered `JoinCity`: Civ1's rule offers it to units that found cities alone. It moves as Settlers
//  do, and improves terrain (`Terraforms`) but founds no city.
class Labourer extends Worker {}

const withLabourers = <T extends UnitGame>(setup: T): T => {
  setup.game.rules.register(
    ...unitYield(Labourer, 0, 1, 1, 1),
    ...unitTraits('simple-ai-client:test/unit/trait', Labourer, Terraforms)
  );

  return setup;
};

const sizeOf = ({ game }: UnitGame, city: City): number =>
  game.cityGrowth.getByCity(city).size();

// Roads on every tile `city` could work: with them, and on Forest, there's no terrain job for Settlers there, by Civ1's
//  policy or by `settlerWork`'s own checks.
const roadEverything = ({ game }: UnitGame, city: City): void =>
  city
    .tiles()
    .entries()
    .forEach((tile: Tile): void =>
      game.tileImprovements.register(new Road(tile))
    );

//   0123456789AB
// 0 GGGGFFFFFFFG
// 1 GGGGFFFFFFFG
// 2 GGGGFFFFFFFG
// A city at 1,1 has Grassland to feed its Settlers. Forest is no place for a city, nor worth improving in Civ1, and
//  with no water the Grassland can't be irrigated.
const MAP = '4G7FG4G7FG4G7FG';

describe('idle Settlers', (): void => {
  it('should have Settlers with no city site, terrain job or step worth taking join the city they are in', async (): Promise<void> => {
    const setup = await unitGame(MAP, 3, 12, Despotism),
      city = setup.addCity(1, 1, 3),
      settlers = setup.addUnit(Settlers, 1, 1, city);

    roadEverything(setup, city);
    await setup.takeTurns(1);

    expect(settlers.destroyed()).true;
    expect(sizeOf(setup, city)).to.equal(4);
  });

  it('should send Settlers with nothing to do to the nearest city, without pacing, and have them join it', async (): Promise<void> => {
    const setup = await unitGame(MAP, 3, 12, Despotism),
      city = setup.addCity(1, 1, 1),
      // Out of the city's reach: six tiles either way round.
      settlers = setup.addUnit(Settlers, 7, 1, city),
      tiles: string[] = [at(settlers)];

    roadEverything(setup, city);
    await setup.takeTurns(8, () => {
      if (!settlers.destroyed()) {
        tiles.push(at(settlers));
      }
    });

    expect(paces(tiles)).false;
    // Six tiles by the shortest way round, the last few by road, joining as it arrives.
    expect(tiles.length).to.be.below(7);
    expect(settlers.destroyed()).true;
    expect(sizeOf(setup, city)).to.equal(2);
  });

  it('should take a terrain job rather than join a city', async (): Promise<void> => {
    const setup = await unitGame(MAP, 3, 12, Despotism),
      // No roads: the Grassland is worth a road in Civ1.
      city = setup.addCity(1, 1, 3),
      settlers = setup.addUnit(Settlers, 1, 1, city);

    await setup.takeTurns(1);

    expect(settlers.destroyed()).false;
    expect(
      terrainJobs(memoryRegistryInstance.memoryFor(setup.player)).has(settlers)
    ).true;
    expect(sizeOf(setup, city)).to.equal(3);
  });

  it('should have a worker that founds no cities work the land, whatever city sites there are', async (): Promise<void> => {
    const setup = withLabourers(await unitGame(MAP, 3, 12, Despotism)),
      city = setup.addCity(1, 1, 3),
      memory = memoryRegistryInstance.memoryFor(setup.player),
      labourer = setup.addUnit(Labourer, 1, 1, city),
      site = setup.world.get(3, 1);

    memory.targets.goodSitesForCities.push(site);

    // Civ1 wants no worker kept on the land with one city, so `TerrainWork` leaves it to go to the site.
    expect(
      await new WorkerTurn(
        setup.dependencies,
        civ1Knowledge,
        (player, memory, unit, actions) =>
          terrainWork(
            setup.dependencies,
            player,
            memory,
            civ1TerrainPolicy,
            unit,
            actions,
            () =>
              travelToPathEnd(
                setup.dependencies,
                player,
                memory,
                civ1Knowledge,
                unit
              )
          )
      ).attempt(new ActiveUnit(setup.player, labourer))
    ).true;

    expect(terrainJobs(memory).has(labourer)).true;
    expect(memory.unitTargetData.get(labourer)).not.equal(site);
    expect(memory.targets.goodSitesForCities).include(site);
  });

  it('should head for a city site rather than join a city', async (): Promise<void> => {
    const setup = await unitGame(MAP, 3, 12, Despotism),
      city = setup.addCity(1, 1, 3),
      memory = memoryRegistryInstance.memoryFor(setup.player),
      settlers = setup.addUnit(Settlers, 1, 1, city),
      site = setup.world.get(6, 1),
      action = new ActiveUnit(setup.player, settlers);

    roadEverything(setup, city);

    // As the survey would offer it at the start of the turn.
    setup.game.rules.process(TurnStart, setup.player);
    memory.targets.goodSitesForCities.push(site);

    // In the order the strategies are registered: no terrain job is wanted while there's a site within reach.
    expect(
      await new TerrainWork(
        setup.dependencies,
        civ1Knowledge,
        civ1TerrainPolicy,
        travelToPathEnd
      ).attempt(action)
    ).false;
    expect(
      await new WorkerTurn(setup.dependencies, civ1Knowledge).attempt(action)
    ).true;

    expect(settlers.destroyed()).false;
    expect(memory.unitTargetData.get(settlers)).to.equal(site);
    expect(sizeOf(setup, city)).to.equal(3);
  });

  // civ-clone/web-renderer#1897
  it('should pass over a city site the rules keep it off, for the next', async (): Promise<void> => {
    const setup = await unitGame(MAP, 3, 12, Despotism),
      city = setup.addCity(1, 1, 3),
      memory = memoryRegistryInstance.memoryFor(setup.player),
      settlers = setup.addUnit(Settlers, 1, 1, city),
      [kept, site] = [setup.world.get(5, 1), setup.world.get(6, 1)];

    roadEverything(setup, city);
    setup.dependencies.ruleRegistry.register(
      new CanEnter(
        new Criterion((unit: unknown, to: Tile): boolean => to === kept),
        new Effect((): boolean => false)
      )
    );
    setup.game.rules.process(TurnStart, setup.player);
    memory.targets.goodSitesForCities.push(kept, site);

    expect(
      await new WorkerTurn(setup.dependencies, civ1Knowledge).attempt(
        new ActiveUnit(setup.player, settlers)
      )
    ).true;
    expect(memory.unitTargetData.get(settlers) === site).true;
    expect(memory.targets.goodSitesForCities.includes(kept)).true;
  });
});

describe('where idle Settlers go', (): void => {
  //   0123456789ABCDEF
  // 0 FFFGGGGGFFFGGGGG
  // 1 FFFGGGGGFFFGGGGG
  // 2 FFFGGGGGFFFGGGGG
  // Roads everywhere: no terrain job, nothing worth a step, and three tiles a turn. A city at 5,1, `near`, three tiles
  //  from Settlers at 8,1, and one at 13,1, `far`, five tiles away, each with Grassland about it to feed another
  //  citizen. On `HUNGRY`, all Forest, neither could.
  //  On `FAR_FED`, only the far one could.
  const FED = '3F5G3F5G3F5G3F5G3F5G3F5G',
    HUNGRY = '48F',
    FAR_FED = '11F5G11F5G11F5G',
    OWN_SQUARE = '16F5F1G10F16F';

  const setUp = async (nearSize: number, farSize: number, map = FED) => {
    const setup = await unitGame(map, 3, 16, Despotism),
      near = setup.addCity(5, 1, nearSize),
      far = setup.addCity(13, 1, farSize);

    setup.world
      .entries()
      .forEach((tile: Tile): void =>
        setup.game.tileImprovements.register(new Road(tile))
      );

    return { ...setup, near, far };
  };

  // One turn of new Settlers' at `x`, which have their moves. Not a whole turn of the player's: a city on Forest
  //  starves at the start of one, and a city of size 10 would shrink to 9, which Settlers can join.
  const turn = async (setup: UnitGame, x: number) =>
    turnOf(setup, setup.addUnit(Settlers, x, 1));

  // Another turn of `settlers`', with their moves back, as at the start of a turn.
  const turnOf = async (setup: UnitGame, settlers: Settlers) => {
    settlers.moves().set(settlers.movement().value());
    settlers.setActive(true);

    await new WorkerTurn(setup.dependencies, civ1Knowledge).attempt(
      new ActiveUnit(setup.player, settlers)
    );

    return settlers;
  };

  it('should go to the nearest city they could join, past a nearer one they could not, and join it', async (): Promise<void> => {
    const setup = await setUp(10, 1),
      settlers = await turn(setup, 8);

    expect(settlers.destroyed()).false;
    expect(settlers.tile().distanceFrom(setup.far.tile())).to.be.below(5);

    await turnOf(setup, settlers);

    expect(settlers.destroyed()).true;
    expect(sizeOf(setup, setup.far)).to.equal(2);
    expect(sizeOf(setup, setup.near)).to.equal(10);
  });

  it('should join a city they reach with moves to spare on the same turn', async (): Promise<void> => {
    const setup = await setUp(1, 1),
      // Two tiles from `near`, by road.
      settlers = await turn(setup, 7);

    expect(settlers.destroyed()).true;
    expect(sizeOf(setup, setup.near)).to.equal(2);
  });

  // civ-clone/web-renderer#1015: a city that would run short of food with one more citizen is no city to join.
  it('should not join a city that could not feed them, but wait in it', async (): Promise<void> => {
    const setup = await setUp(1, 1, HUNGRY),
      settlers = await turn(setup, 5);

    expect(settlers.destroyed()).false;
    expect(at(settlers)).to.equal('5,1');
    expect(sizeOf(setup, setup.near)).to.equal(1);
  });

  it('should not head for a city that could not feed them when they could join it', async (): Promise<void> => {
    const setup = await setUp(1, 1, HUNGRY),
      settlers = await turn(setup, 7);

    // With none to join it heads for the nearest of any, and waits there.
    expect(settlers.destroyed()).false;
    expect(at(settlers)).to.equal('5,1');

    await turnOf(setup, settlers);

    expect(settlers.destroyed()).false;
    expect(sizeOf(setup, setup.near)).to.equal(1);
  });

  it('should pass a nearer city that could not feed them for one that could', async (): Promise<void> => {
    const setup = await setUp(1, 1, FAR_FED),
      settlers = await turn(setup, 8);

    expect(settlers.destroyed()).false;
    expect(settlers.tile().distanceFrom(setup.far.tile())).to.be.below(5);

    await turnOf(setup, settlers);

    expect(settlers.destroyed()).true;
    expect(sizeOf(setup, setup.far)).to.equal(2);
    expect(sizeOf(setup, setup.near)).to.equal(1);
  });

  // Joining frees the food the city was paying to feed its own Settlers, which is counted: on `OWN_SQUARE`, where
  //  only the near city's own square is Grassland, it could feed its own Settlers as a citizen, but not another city's.
  it('should count the food a city stops paying to feed its own Settlers', async (): Promise<void> => {
    const setup = await setUp(1, 1, OWN_SQUARE),
      own = setup.addUnit(Settlers, 5, 1, setup.near),
      others = setup.addUnit(Settlers, 5, 1, setup.far);

    expect(couldFeedAnother(setup.dependencies, own, setup.near)).true;
    expect(couldFeedAnother(setup.dependencies, others, setup.near)).false;

    await turnOf(setup, others);

    expect(others.destroyed()).false;
    expect(sizeOf(setup, setup.near)).to.equal(1);

    await turnOf(setup, own);

    expect(own.destroyed()).true;
    expect(sizeOf(setup, setup.near)).to.equal(2);
  });

  // The square counted is the one the new citizen would be given, which isn't always the one with the most food: under
  //  Monarchy a city working one mined Coal Hills square gives the next citizen the other (1 food, 5 shields) before
  //  the Grassland beside it (2 food), and with no food to spare that leaves it one short.
  it('should count the food of the square the new citizen would work, not the most any free square gives', async (): Promise<void> => {
    const setup = await unitGame('16F3F2Hc1F2G8F16F', 3, 16, Monarchy);

    [3, 4].forEach((x: number): void =>
      setup.game.tileImprovements.register(new Mine(setup.world.get(x, 1)))
    );

    const city = setup.addCity(5, 1, 1),
      settlers = setup.addUnit(Settlers, 5, 1, setup.addCity(13, 1, 1)),
      food = (tile: Tile): number =>
        reduceYield(city.tileYields(tile, city.tileYieldRules()), Food);

    expect(
      city
        .tilesWorked()
        .entries()
        .map((tile: Tile): string => `${tile.x()},${tile.y()}`)
    ).eql(['5,1', '3,1']);
    expect(reduceYield(city.yields(), Food)).to.equal(0);
    expect([food(setup.world.get(4, 1)), food(setup.world.get(6, 1))]).eql([
      1, 2,
    ]);
    expect(couldFeedAnother(setup.dependencies, settlers, city)).false;
  });

  it('should wait in the city they are in with none they could join', async (): Promise<void> => {
    const setup = await setUp(10, 10),
      settlers = await turn(setup, 5);

    expect(settlers.destroyed()).false;
    expect(at(settlers)).to.equal('5,1');
    expect(settlers.moves().value()).to.equal(0);
    expect(sizeOf(setup, setup.near)).to.equal(10);
  });

  it('should go to the nearest city of any with none they could join', async (): Promise<void> => {
    const setup = await setUp(10, 10),
      settlers = await turn(setup, 8);

    expect(settlers.destroyed()).false;
    expect(at(settlers)).to.equal('5,1');
  });

  it("should not join another player's city", async (): Promise<void> => {
    const setup = await setUp(10, 1),
      other = new Player(setup.game.rules);

    setup.game.playerWorlds.register(new PlayerWorld(other, setup.world));

    const theirs = new City(
      other,
      setup.world.get(10, 1),
      'Theirs',
      setup.game.rules,
      setup.game.workedTiles
    );

    setup.game.cities.register(theirs);

    const settlers = setup.addUnit(Settlers, 9, 1);

    expect(couldJoin(setup.dependencies, settlers, theirs)).false;
    expect(couldJoin(setup.dependencies, settlers, setup.far)).true;
    expect(couldJoin(setup.dependencies, settlers, setup.near)).false;
  });

  it('should not count a city as one to join for a kind of worker that is never offered the join', async (): Promise<void> => {
    const setup = withLabourers(await setUp(10, 1)),
      labourer = setup.addUnit(Labourer, 9, 1),
      settlers = setup.addUnit(Settlers, 9, 1);

    // With their moves, as on their turn.
    [labourer, settlers].forEach((unit) =>
      unit.moves().set(unit.movement().value())
    );

    expect(couldJoin(setup.dependencies, labourer, setup.far)).false;
    expect(couldJoin(setup.dependencies, settlers, setup.far)).true;
  });

  it('should send a kind of worker that is never offered the join to the nearest city, not to one Settlers could join', async (): Promise<void> => {
    const setup = withLabourers(await setUp(10, 1)),
      labourer = setup.addUnit(Labourer, 8, 1);

    labourer.moves().set(labourer.movement().value());
    labourer.setActive(true);

    await new WorkerTurn(setup.dependencies, civ1Knowledge).attempt(
      new ActiveUnit(setup.player, labourer)
    );

    expect(labourer.destroyed()).false;
    expect(at(labourer)).to.equal('5,1');
    expect(sizeOf(setup, setup.far)).to.equal(1);
  });
});
