import { Horseman, Trireme, Warrior } from '@civ-clone/civ1-unit/Units';
import takesTheField, { holdsAttackersBack } from '../lib/Unit/takesTheField';
import { Despotism } from '@civ-clone/civ1-government/Governments';
import Effect from '@civ-clone/core-rule/Effect';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import WarStrain from '@civ-clone/base-leader-personality/Rules/Player/WarStrain';
import { expect } from 'chai';
import { goOverseas } from '../lib/Unit/assignMission';
import unitGame from './lib/unitGame';

// Two islands, at x 0-3 and x 6 on, 5 tall.
const setUp = async (
  strain: number,
  map: string,
  width: number,
  known: (tile: Tile) => boolean = (): boolean => true
) => {
  const setup = await unitGame(map.repeat(5), 5, width, Despotism, known);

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
        '4G2O9G1O',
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
        '4G2O3G1O',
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
        '4G2O3G1O',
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
        '4G2O3G1O',
        10,
        (tile: Tile): boolean => tile.x() >= 2 && tile.x() <= 4
      ),
      unit = addUnit(Horseman, 3, 2, city);

    await takeTurns(4);

    expect(unit.destroyed() || unit.tile() === city.tile()).true;
  });

  it("don't campaign while there are more of them than may be out", async (): Promise<void> => {
    const { addUnit, city, dependencies, player } = await setUp(
      1,
      '4G2O3G1O',
      10
    );

    addUnit(Horseman, 3, 2, city);

    expect(holdsAttackersBack(dependencies, player)).false;

    addUnit(Horseman, 3, 2, city);

    expect(holdsAttackersBack(dependencies, player)).true;
  });
});
