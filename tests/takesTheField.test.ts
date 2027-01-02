import { Horseman, Trireme, Warrior } from '@civ-clone/civ1-unit/Units';
import takesTheField, {
  mayExplore,
  mayInvade,
} from '../lib/Unit/takesTheField';
import BasePathFinder from '@civ-clone/simple-world-path/BasePathFinder';
import Attacker from '@civ-clone/base-strategy-ai/Rules/Attacker';
import City from '@civ-clone/core-city/City';
import { Despotism } from '@civ-clone/civ1-government/Governments';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Player from '@civ-clone/core-player/Player';
import MilitaryStrength from '@civ-clone/core-power/Rules/MilitaryStrength';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import WarStrain from '@civ-clone/base-leader-personality/Rules/Player/WarStrain';
import { expect } from 'chai';
import { goOverseas, invadeOverseas } from '../lib/Unit/assignMission';
import civ1ConquestPolicy from '../lib/Civ1/conquest';
import { overseasStateFor } from '../lib/Unit/overseas';
import unitGame from './lib/unitGame';

// Two islands, at x 0-3 and x 6 on, 5 tall.
const setUp = async (
  strain: number,
  map: string,
  width: number,
  known: (tile: Tile) => boolean = (): boolean => true
) => {
  const setup = await unitGame(map, 5, width, Despotism, known);

  setup.game.rules.register(new WarStrain(new Effect(() => strain)));

  const city = setup.addCity(3, 2, 5);

  [0, 1].forEach(() => setup.fortify(setup.addUnit(Warrior, 3, 2, city)));

  return { ...setup, city };
};

describe("a weary leader's attackers (civ-clone/web-renderer#2361)", (): void => {
  it("aren't held up overseas, where they'd dig in for good and keep the rest at home", async (): Promise<void> => {
    // Land the player hasn't seen at the far end of the second island.
    const { addUnit, city, dependencies, takeTurns } = await setUp(
        1,
        '4G2O9G1O'.repeat(5),
        16,
        (tile: Tile): boolean => tile.x() < 9 || tile.x() > 14
      ),
      first = addUnit(Horseman, 0, 1, city),
      landed = addUnit(Horseman, 6, 2, city);

    expect(takesTheField(dependencies, first)).true;
    expect(takesTheField(dependencies, landed)).true;

    await takeTurns(3);

    expect(landed.tile().x()).above(6);
  });

  it("don't count once dug in away from home", async (): Promise<void> => {
    const { addUnit, city, dependencies, fortify } = await setUp(
        1,
        '4G2O3G1O'.repeat(5),
        10
      ),
      landed = addUnit(Horseman, 7, 2, city),
      home = addUnit(Horseman, 3, 2, city);

    expect(takesTheField(dependencies, home)).false;

    fortify(landed);

    expect(takesTheField(dependencies, home)).true;
  });

  it('count from when they are bound overseas to explore, too', async (): Promise<void> => {
    const { addUnit, city, dependencies, player, world } = await setUp(
        1,
        '4G2O3G1O'.repeat(5),
        10
      ),
      memory = dependencies.memoryRegistry.memoryFor(player),
      units = [0, 1, 2].map((): Unit => addUnit(Horseman, 3, 2, city));

    addUnit(Trireme, 4, 0, city);
    memory.targets.landTilesToExplore = [0, 1, 2, 3, 4].map(
      (y: number): Tile => world.get(7, y)
    );

    expect(
      units.map((unit: Unit): boolean => goOverseas(dependencies, memory, unit))
    ).eql([true, false, false]);
  });

  it("don't step out to look around either", async (): Promise<void> => {
    const { addUnit, city, takeTurns } = await setUp(
        8,
        '4G2O3G1O'.repeat(5),
        10,
        (tile: Tile): boolean => tile.x() >= 2 && tile.x() <= 4
      ),
      unit = addUnit(Horseman, 3, 2, city);

    await takeTurns(4);

    expect(unit.destroyed() || unit.tile() === city.tile()).true;
  });

  it("aren't held up where a rival's city cuts them off from home", async (): Promise<void> => {
    // Land one tile wide at x 6-8, with a rival's city on it.
    const row = '6G3O6G1O',
      { addUnit, city, dependencies, game, world } = await setUp(
        8,
        `${row}${row}15G1O${row}${row}`,
        16
      ),
      unit = addUnit(Horseman, 13, 2, city);

    // Paths that keep out of other players' cities in this game, not in the shared one.
    class PathFinder extends BasePathFinder {
      constructor(unit: Unit, start: Tile, end: Tile) {
        super(unit, start, end, game.rules, game.cities, game.units);
      }
    }

    game.pathFinders.unregister(BasePathFinder);
    game.pathFinders.register(PathFinder);

    expect(takesTheField(dependencies, unit)).false;

    const rival = new Player(game.rules);

    game.playerWorlds.register(new PlayerWorld(rival, world));

    const theirs = new City(
      rival,
      world.get(7, 2),
      '',
      game.rules,
      game.workedTiles
    );

    if (!game.cities.includes(theirs)) {
      game.cities.register(theirs);
    }

    // Looked for once a turn.
    game.turn.increment();

    expect(takesTheField(dependencies, unit)).true;
  });

  it("aren't taken to have a way back by another's, to a city further off than they'd look", async (): Promise<void> => {
    // A long way round along the top, a pocket at the bottom left, and a city at the right that only the top leads to.
    const { addCity, addUnit, dependencies, game, world } = await unitGame(
        '18G2O' + '7G9O2G2O'.repeat(3) + '14G6O' + '20O',
        6,
        20,
        Despotism
      ),
      rival = new Player(game.rules);

    class PathFinder extends BasePathFinder {
      constructor(unit: Unit, start: Tile, end: Tile) {
        super(unit, start, end, game.rules, game.cities, game.units);
      }
    }

    game.pathFinders.unregister(BasePathFinder);
    game.pathFinders.register(PathFinder);
    game.rules.register(new WarStrain(new Effect(() => 9)));
    game.playerWorlds.register(new PlayerWorld(rival, world));

    const [home] = [addCity(0, 0), addCity(0, 2), addCity(1, 4)];

    addCity(16, 2);

    // A rival's line between the three cities on the left and the rest.
    [0, 1, 2, 3, 4].forEach((y: number): void => {
      const warrior = new Warrior(null, rival, world.get(3, y), game.rules);

      if (!game.units.includes(warrior)) {
        game.units.register(warrior);
      }
    });

    // The first's way back, to the city on the right, is through where the second stands, whose own three nearest
    //  cities are all behind the line.
    const first = addUnit(Horseman, 13, 4, home),
      second = addUnit(Horseman, 7, 0, home);

    expect(takesTheField(dependencies, first)).false;
    expect(takesTheField(dependencies, second)).true;
  });

  it("don't invade for a leader who may have only one or two out", async (): Promise<void> => {
    const { addUnit, city, dependencies } = await setUp(
        0.5,
        '4G2O3G1O'.repeat(5),
        10
      ),
      few = addUnit(Horseman, 3, 2, city);

    expect(takesTheField(dependencies, few)).true;
    expect(mayInvade(dependencies, few)).false;

    const many = await setUp(0.25, '4G2O3G1O'.repeat(5), 10);

    expect(
      mayInvade(many.dependencies, many.addUnit(Horseman, 3, 2, many.city))
    ).true;
  });

  it('counts as attackers those the rule set says are, however they defend', async (): Promise<void> => {
    const { addUnit, city, dependencies, game } = await setUp(
        1,
        '4G2O3G1O'.repeat(5),
        10
      ),
      warrior = addUnit(Warrior, 3, 2, city),
      horseman = addUnit(Horseman, 3, 2, city);

    // One may be out, and a Horseman is.
    addUnit(Horseman, 0, 1, city);
    expect(mayExplore(dependencies, warrior)).true;
    expect(mayExplore(dependencies, horseman)).false;

    game.rules.register(
      new Attacker(
        new Criterion((UnitType: typeof Unit) => UnitType === Warrior),
        new Effect(() => true)
      ),
      new Attacker(
        new Criterion((UnitType: typeof Unit) => UnitType === Horseman),
        new Effect(() => false)
      )
    );

    addUnit(Warrior, 0, 2, city);
    expect(mayExplore(dependencies, warrior)).false;
    expect(mayExplore(dependencies, horseman)).true;
  });

  // A rival's city, held by one Warrior, at `x`, 2, and what weighs the two up.
  const addRival = (
    { game, world }: Awaited<ReturnType<typeof setUp>>,
    x: number
  ): City => {
    const rival = new Player(game.rules);

    game.rules.register(
      new MilitaryStrength(
        new Effect((unit: Unit) => ({
          attack: unit.attack().value(),
          defence: unit.defence().value(),
        }))
      )
    );
    game.players.register(rival);
    game.playerWorlds.register(new PlayerWorld(rival, world));

    const theirs = new City(
        rival,
        world.get(x, 2),
        '',
        game.rules,
        game.workedTiles
      ),
      warrior = new Warrior(null, rival, world.get(x, 2), game.rules);

    if (!game.cities.includes(theirs)) {
      game.cities.register(theirs);
    }

    if (!game.units.includes(warrior)) {
      game.units.register(warrior);
    }

    return theirs;
  };

  it('are called back from port when their leader stops invading', async (): Promise<void> => {
    let strain = 0.25;

    const setup = await setUp(0, '4G2O3G1O'.repeat(5), 10),
      { addUnit, city, dependencies, game, player, takeTurns } = setup,
      memory = dependencies.memoryRegistry.memoryFor(player),
      { passengers } = overseasStateFor(memory);

    game.rules.register(new WarStrain(new Effect(() => strain)));
    addRival(setup, 7);
    // Off the city's coast, not beside it to be boarded.
    const ship = addUnit(Trireme, 4, 0, city),
      unit = addUnit(Horseman, 3, 2, city);

    // One city, so four may be out, then two.
    expect(invadeOverseas(dependencies, memory, unit)).true;
    expect(passengers.get(unit)?.role).equal('invader');

    strain = 0.5;

    expect(invadeOverseas(dependencies, memory, addUnit(Horseman, 3, 2, city)))
      .false;

    // Still waiting, with no ship to take it.
    ship.destroy();

    await takeTurns();

    expect(passengers.has(unit)).false;
  });

  it("have no city to campaign for where their leader's too weary to", async (): Promise<void> => {
    const targetAt = async (strain: number): Promise<City | null> => {
      const setup = await setUp(strain, '16G'.repeat(5), 16);

      addRival(setup, 12);

      // Strong enough to be the stronger.
      [0, 1, 2, 3].forEach(() => setup.addUnit(Horseman, 3, 2, setup.city));

      return civ1ConquestPolicy.target(
        setup.dependencies,
        { spaceshipRegistry: { getBy: () => [] } } as any,
        setup.player
      );
    };

    expect((await targetAt(0))?.tile().x()).equal(12);
    expect(await targetAt(8)).null;
  });
});
