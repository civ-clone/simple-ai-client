import {
  requiresAdvance,
  requiresWonder,
} from '@civ-clone/civ1-spaceship/Requirements';
import civ1ConquestPolicy, {
  CONQUEST_WEIGHT,
  givingWayToSpace,
} from '../lib/Civ1/conquest';
import ComputerSpaceshipPart from '@civ-clone/base-spaceship/lib/Rules/ComputerSpaceshipPart';
import { SpaceFlight } from '@civ-clone/civ1-science/Advances';
import Layout from '@civ-clone/core-spaceship/Layout';
import LayoutRegistry from '@civ-clone/core-spaceship/LayoutRegistry';
import Requirement from '@civ-clone/core-requirement/Requirement';
import RequirementRegistry from '@civ-clone/core-requirement/RequirementRegistry';
import { createStrategies } from '../registerStrategies';
import Effect from '@civ-clone/core-rule/Effect';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import { Palace } from '@civ-clone/civ1-city-improvement/CityImprovements';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { createDependencies } from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { createVictoryDependencies } from '@civ-clone/base-strategy-victory/lib/VictoryDependencies';
import {
  VictoryGoal,
  goalFor,
} from '@civ-clone/base-strategy-victory/lib/goal';
import { expect } from 'chai';

// `player`'s one city, and an enemy's two on the same land, the second its capital, whose ship is `ship`: in flight,
//  building or none. The rule set's own computer players race for space when `rules` is on.
let turns = 0;

const setUp = (ship: 'flight' | 'building' | 'none', rules: boolean) => {
  const ruleRegistry = new RuleRegistry(),
    requirementRegistry = new RequirementRegistry(new RuleRegistry()),
    player = new Player(ruleRegistry),
    enemy = new Player(ruleRegistry),
    // Land squares in a row, each next to the one before and after.
    tiles: any[] = new Array(6).fill(null).map(() => ({ isLand: () => true })),
    city = (owner: Player, index: number) => ({
      player: () => owner,
      destroyed: () => false,
      tile: () => tiles[index],
    }),
    own = city(player, 0),
    near = city(enemy, 2),
    capital = city(enemy, 5),
    turn = ++turns;

  tiles.forEach((tile, index) =>
    Object.assign(tile, {
      getNeighbours: () => [tiles[index - 1], tiles[index + 1]].filter(Boolean),
      distanceFrom: (other: unknown) => Math.abs(tiles.indexOf(other) - index),
    })
  );

  requirementRegistry.add(
    null,
    ...([...requiresWonder, ...requiresAdvance] as Requirement[])
  );

  if (rules) {
    ruleRegistry.register(new ComputerSpaceshipPart(new Effect(() => null)));
  }

  const dependencies = createDependencies({
      cityImprovementRegistry: {
        getByCity: (target: unknown) =>
          target === capital ? [Object.create(Palace.prototype)] : [],
      } as any,
      cityRegistry: {
        entries: () => [own, near, capital],
        getByPlayer: (owner: Player) =>
          owner === player ? [own] : [near, capital],
      } as any,
      interactionRegistry: new InteractionRegistry(),
      memoryRegistry: {
        memoryFor: () => ({ targets: { goodSitesForCities: [] } }),
      } as any,
      playerWorldRegistry: {
        getByPlayer: () => ({ includes: () => true }),
      } as any,
      // Space Flight could be researched now, so where it races for space it weighs on that.
      playerResearchRegistry: {
        getByPlayer: () => ({
          available: () => [SpaceFlight],
          completed: () => false,
        }),
      } as any,
      requirementRegistry,
      ruleRegistry,
      turn: { value: () => turn } as any,
    }),
    victory = createVictoryDependencies({
      spaceshipRegistry: {
        getActiveByPlayer: () => null,
        getBy: (key: string, owner: Player) =>
          owner === enemy && ship !== 'none'
            ? [
                {
                  launched: () => (ship === 'flight' ? 1990 : false),
                  successful: () => null,
                },
              ]
            : [],
      } as any,
    });

  return {
    dependencies,
    player,
    victory,
    capital,
    weight: () => civ1ConquestPolicy.weight(dependencies, victory, player),
    target: () => civ1ConquestPolicy.target(dependencies, victory, player),
  };
};

describe("conquest of a capital whose ship is in flight (a rule set's own computer players' space race)", (): void => {
  it('makes it the target, at full weight, while its ship is in flight', (): void => {
    const { capital, target, weight } = setUp('flight', true);

    expect(weight()).equal(CONQUEST_WEIGHT);
    expect(target()).equal(capital);
  });

  it('leaves it be while its ship is only being built', (): void => {
    const { capital, target, weight } = setUp('building', true);

    // A third of the world's cities, with no rival: no weight and no target (`rivalOf` finds none stronger).
    expect(weight()).equal(0);
    expect(target()).not.equal(capital);
  });

  it("leaves Civ1's own space race as v474.05 plays it: no such rules, no such target", (): void => {
    const { capital, target, weight } = setUp('flight', false);

    expect(weight()).equal(0);
    expect(target()).not.equal(capital);
  });
});

describe('conquest beside the space race', (): void => {
  const player = {} as Player,
    goal = (name: string, weight: number): VictoryGoal => ({
      name,
      weight: () => weight,
      advances: () => [],
    }),
    // The goal of a player `space` and `conquest` weigh on, by a rule set with rules for its computer players' ships or
    //  Civ1's, with none.
    played = (space: number, conquest: number, rules: boolean) => {
      const ruleRegistry = new RuleRegistry(),
        race = goal('space', space);

      if (rules) {
        ruleRegistry.register(
          new ComputerSpaceshipPart(new Effect(() => null))
        );
      }

      return goalFor(
        [race, givingWayToSpace(goal('conquest', conquest), race)],
        createDependencies({ ruleRegistry }),
        createVictoryDependencies(),
        player
      )?.name;
    };

  it("doesn't hold back the ship where the rule set's own computer players race for space", (): void => {
    expect(played(1, 2, true)).equal('space');
    expect(played(0, 2, true)).equal('conquest');
    expect(played(0, 0, true)).equal(undefined);
  });

  it('comes before it past half its weight in Civ1, as ever', (): void => {
    expect(played(1, 2, false)).equal('conquest');
    expect(played(1, 0.9, false)).equal('space');
  });

  it("is left out of the pack's ship building and its research, but not of the campaign", (): void => {
    class OtherLayout extends Layout {}

    const { dependencies, player, victory } = setUp('flight', true),
      layouts = new LayoutRegistry();

    layouts.register(OtherLayout);

    const strategies = createStrategies(
        dependencies,
        undefined,
        victory,
        layouts
      ),
      // What `name` plays for, of the goals it was given.
      goalOf = (name: string): string | undefined =>
        goalFor(
          (
            strategies.find(
              (strategy) => strategy.constructor.name === name
            ) as unknown as { _goals: VictoryGoal[] }
          )._goals,
          dependencies,
          victory,
          player
        )?.name;

    // A conquest at full weight, and a race for space at 1.
    expect(civ1ConquestPolicy.weight(dependencies, victory, player)).equal(
      CONQUEST_WEIGHT
    );
    expect(goalOf('BuildSpaceship')).equal('space');
    expect(goalOf('ResearchForGoal')).equal('space');
    expect(goalOf('Campaign')).equal('conquest');
  });
});
