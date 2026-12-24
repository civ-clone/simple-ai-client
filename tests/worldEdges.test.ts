// What computer players' units do on a world with edges, one that doesn't wrap (civ-clone/web-renderer#2354), and
//  that a world that wraps is played as it always was.
import { bestStep } from '../lib/Barbarian/raid';
import { createDependencies } from '@civ-clone/base-strategy-ai/lib/Dependencies';
import FillGenerator from '@civ-clone/core-world/tests/lib/FillGenerator';
import { Game } from '@civ-clone/core-game/Game';
import { Grassland } from '@civ-clone/civ1-world/Terrains';
import { Monarchy } from '@civ-clone/civ1-government/Governments';
import { Move } from '@civ-clone/library-unit/Actions';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { Warrior } from '@civ-clone/civ1-unit/Units';
import World from '@civ-clone/core-world/World';
import civ1Knowledge from '../lib/Civ1/knowledge';
import { expect } from 'chai';
import { generateWorld } from '@civ-clone/core-world/tests/lib/buildWorld';
import moveUnit from '../lib/Unit/moveUnit';
import neighbourOf from '../lib/neighbourOf';
import { unitGameOn } from './lib/unitGame';

// A seeded generator (mulberry32), so that the draws are the same each run.
const seeded =
  (seed: number): (() => number) =>
  (): number => {
    seed = (seed + 0x6d2b79f5) | 0;

    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);

    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

const height = 7,
  width = 12;

// Grassland the player knows all of, 12 tiles by 7: with edges all round, or wrapping both ways as worlds always have.
const grassland = (edges: boolean) =>
  unitGameOn(
    (game: Game): Promise<World> =>
      new World(
        new FillGenerator(
          height,
          width,
          Grassland,
          edges ? { wrapX: false, wrapY: false } : {}
        ),
        game.rules
      ).build(),
    Monarchy
  );

// Where a Warrior that last stepped from `from` to `to` goes next, for each of `draws` seeded tries, as `x,y`.
const nextSteps = async (
  edges: boolean,
  from: [number, number],
  to: [number, number],
  seed: number,
  draws: number = 40
): Promise<string[]> => {
  const { addUnit, dependencies, player, world } = await grassland(edges),
    start = world.get(...to),
    warrior = addUnit(Warrior, ...to),
    memory = dependencies.memoryRegistry.memoryFor(player),
    steps: string[] = [];

  expect(world.wrapsX()).to.equal(!edges);
  expect(world.wrapsY()).to.equal(!edges);
  expect(world.tileAt(-1, 3) === null).to.equal(edges);

  dependencies.randomNumberGenerator = seeded(seed);

  for (let i = 0; i < draws; i++) {
    warrior.setTile(start);
    warrior.moves().set(1);
    warrior.setActive(true);
    memory.lastUnitMoves.set(warrior, [world.get(...from), start]);

    await moveUnit(dependencies, player, memory, civ1Knowledge, warrior);

    steps.push(`${warrior.tile().x()},${warrior.tile().y()}`);
  }

  return steps;
};

describe('moveUnit on a world with edges', (): void => {
  it('should work out which way a unit was heading when its last step began in a corner', async (): Promise<void> => {
    // From the corner the first direction asked about, north, is off the map. It stepped south-east, and carries on.
    const steps = await nextSteps(true, [0, 0], [1, 1], 4);

    expect([...new Set(steps)]).to.deep.equal(['2,2']);
  });

  it('should take any step it can when straight on is off the edge', async (): Promise<void> => {
    // Its last step was west, onto the edge: nothing is straight on, so any of the five tiles round it will do.
    const steps = await nextSteps(true, [1, 3], [0, 3], 5, 200),
      taken = [...new Set(steps)].sort();

    expect(taken).to.deep.equal(['0,2', '0,4', '1,2', '1,3', '1,4']);
  });

  it('should take any step it can when straight on is off the corner', async (): Promise<void> => {
    const steps = await nextSteps(true, [10, 5], [11, 6], 6, 200),
      taken = [...new Set(steps)].sort();

    expect(taken).to.deep.equal(['10,5', '10,6', '11,5']);
  });
});

describe('moveUnit on a world that wraps', (): void => {
  it('should carry straight on over the seam, east to west and north to south', async (): Promise<void> => {
    expect([
      ...new Set(await nextSteps(false, [1, 3], [0, 3], 5)),
    ]).to.deep.equal(['11,3']);
    expect([
      ...new Set(await nextSteps(false, [10, 5], [11, 6], 6)),
    ]).to.deep.equal(['0,0']);
    expect([
      ...new Set(await nextSteps(false, [0, 0], [1, 1], 4)),
    ]).to.deep.equal(['2,2']);
  });

  it('should take the same steps for the same draws as before a world could have edges', async (): Promise<void> => {
    // Recorded from the release before this one (0.1.64): the same tiles, in the same order, from the same number of
    //  draws.
    const { addUnit, dependencies, player, world } = await grassland(false),
      start = world.get(0, 0),
      warrior = addUnit(Warrior, 0, 0),
      memory = dependencies.memoryRegistry.memoryFor(player),
      rng = seeded(7),
      steps: string[] = [];

    let draws = 0;

    dependencies.randomNumberGenerator = (): number => {
      draws++;

      return rng();
    };

    for (let i = 0; i < 24; i++) {
      warrior.setTile(start);
      warrior.moves().set(1);
      warrior.setActive(true);
      // By turns: no last step; a last step north-west onto this tile, to carry on over both seams; and one that
      //  ended somewhere else, which must not count.
      memory.lastUnitMoves.set(
        warrior,
        [[], [world.get(1, 1), start], [world.get(1, 1), world.get(2, 2)]][
          i % 3
        ]
      );

      await moveUnit(dependencies, player, memory, civ1Knowledge, warrior);

      steps.push(`${warrior.tile().x()},${warrior.tile().y()}`);
    }

    expect(steps.join(' ')).to.equal(GOLDEN_STEPS);
    expect(draws).to.equal(GOLDEN_DRAWS);
  });
});

const GOLDEN_STEPS =
    '0,1 11,6 1,1 0,1 11,6 1,0 11,6 11,6 11,0 11,6 11,6 11,6 11,6 11,6 0,6 11,1 11,6 1,0 0,1 11,6 1,0 0,6 11,6 0,6',
  GOLDEN_DRAWS = 168;

describe('neighbourOf', (): void => {
  it('should answer null off an edge, and the tile across a seam', async (): Promise<void> => {
    const edged = (await grassland(true)).world,
      wrapping = (await grassland(false)).world;

    expect(neighbourOf(edged.get(0, 0), 'n')).to.be.null;
    expect(neighbourOf(edged.get(0, 0), 'w')).to.be.null;
    expect(neighbourOf(edged.get(11, 6), 'se')).to.be.null;
    expect(neighbourOf(edged.get(0, 0), 'se')).to.equal(edged.get(1, 1));
    expect(neighbourOf(wrapping.get(0, 0), 'nw')).to.equal(wrapping.get(11, 6));
  });

  it("should ask getNeighbour of a tile from a copy of core-world that can't have edges", (): void => {
    const next = {} as Tile,
      asked: string[] = [],
      old = {
        getNeighbour: (direction: string): Tile => {
          asked.push(direction);

          return next;
        },
      } as unknown as Tile;

    expect(neighbourOf(old, 'sw') === next).to.be.true;
    expect(asked).to.deep.equal(['sw']);
  });
});

describe("a raider's step towards its target on a world with edges", (): void => {
  const world = (edges: boolean): Promise<World> =>
    generateWorld(
      new FillGenerator(
        20,
        20,
        Terrain,
        edges ? { wrapX: false, wrapY: false } : {}
      ),
      new RuleRegistry()
    );

  // As `BarbarianClient.test`: the best step for a raider on `from` that may step only onto `allowed`, with every
  //  random roll 0.
  const step = (from: Tile, target: Tile, allowed: Tile[]) => {
    const unit = {
        tile: () => from,
        actions: (to: Tile) =>
          allowed.includes(to) ? [Object.create(Move.prototype)] : [],
      } as unknown as Unit,
      dependencies = createDependencies({
        cityRegistry: { getByTile: () => null } as any,
        randomNumberGenerator: () => 0,
        ruleRegistry: new RuleRegistry(),
        tileImprovementRegistry: { getByTile: () => [] } as any,
        unitRegistry: { getByTile: () => [] } as any,
      });

    return bestStep(dependencies, new Player(new RuleRegistry()), unit, target);
  };

  const at = (tile: Tile): string => `${tile.x()},${tile.y()}`;

  it('should head for a target the direct way, not over an edge', async (): Promise<void> => {
    const map = await world(true),
      from = map.get(2, 2),
      target = map.get(18, 18);

    expect(map.wrapsX()).to.be.false;
    expect(map.wrapsY()).to.be.false;
    expect(map.tileAt(-1, 2)).to.be.null;

    // The target is 16 east and 16 south: 4 west and 4 north if the world wrapped.
    expect(at(step(from, target, from.getNeighbours())!.to)).to.equal('3,3');
    expect(step(from, target, [map.get(3, 3)])!.score).to.equal(8);
    expect(step(from, target, [map.get(1, 1)])!.score).to.equal(4);
  });

  it('should head for it from an edge, where there are fewer steps to take', async (): Promise<void> => {
    const map = await world(true),
      from = map.get(0, 10),
      target = map.get(19, 10);

    expect(from.getNeighbours().length).to.equal(5);
    expect(at(step(from, target, from.getNeighbours())!.to)).to.equal('1,10');
  });

  it("should head the short way round a world from a copy of core-world that can't have edges", async (): Promise<void> => {
    // A world that can't say whether it wraps does: so though this one has edges, the way is worked out as if round it.
    const map = await world(true),
      old = Object.create(map, {
        wrapsX: { value: undefined },
        wrapsY: { value: undefined },
      }) as World,
      from = Object.create(map.get(2, 2), {
        map: { value: (): World => old },
      }) as Tile;

    expect(at(step(from, map.get(18, 18), from.getNeighbours())!.to)).to.equal(
      '1,1'
    );
  });

  it('should head the direct way on the axis with edges and the short way round the other', async (): Promise<void> => {
    // 16 east and 16 south the direct way; 4 west and 4 north over the seams.
    const stepOn = async (options: {
      [key: string]: boolean;
    }): Promise<string> => {
      const map = await generateWorld(
          new FillGenerator(20, 20, Terrain, options),
          new RuleRegistry()
        ),
        from = map.get(2, 2);

      expect(map.wrapsX()).to.equal(options.wrapX !== false);
      expect(map.wrapsY()).to.equal(options.wrapY !== false);

      return at(step(from, map.get(18, 18), from.getNeighbours())!.to);
    };

    // East and west edges only: east the direct way, north over the seam.
    expect(await stepOn({ wrapX: false })).to.equal('3,1');
    // North and south edges only: west over the seam, south the direct way.
    expect(await stepOn({ wrapY: false })).to.equal('1,3');
  });

  it('should still head the short way round a world that wraps, and east or south when both ways are as long', async (): Promise<void> => {
    const map = await world(false),
      from = map.get(2, 2);

    expect(at(step(from, map.get(18, 18), from.getNeighbours())!.to)).to.equal(
      '1,1'
    );
    expect(step(from, map.get(18, 18), [map.get(1, 1)])!.score).to.equal(8);
    expect(step(from, map.get(18, 18), [map.get(3, 3)])!.score).to.equal(4);
    // Exactly half the world away on both axes.
    expect(at(step(from, map.get(12, 12), from.getNeighbours())!.to)).to.equal(
      '3,3'
    );
  });
});
