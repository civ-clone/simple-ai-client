import {
  AbrahamLincoln,
  ElizabethI,
  GenghisKhan,
  JosephStalin,
  MahatmaGandhi,
  NapoleonI,
  Shaka,
} from '@civ-clone/civ1-civilization/Leaders';
import { Despotism, Monarchy } from '@civ-clone/civ1-government/Governments';
import {
  CeremonialBurial,
  HorsebackRiding,
  MapMaking,
  Pottery,
  Writing,
} from '@civ-clone/civ1-science/Advances';
import {
  Caravan,
  Diplomat,
  Horseman,
  Settlers,
  Trireme,
  Warrior,
} from '@civ-clone/civ1-unit/Units';
import {
  Food,
  Gold,
  Research,
  UnitSupportProduction,
} from '@civ-clone/library-city/Yields';
import {
  Barracks,
  Granary,
  Library,
} from '@civ-clone/civ1-city-improvement/CityImprovements';
import buildItemInCity, {
  chooseUnit,
  isAttacker,
  ProductionPolicy,
  defaultProductionPolicy,
  rankImprovements,
  foundersWanted,
  isFoundingSettlers,
} from '../lib/Civ1/buildItemInCity';
import City from '@civ-clone/core-city/City';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { Fortified } from '@civ-clone/civ1-unit/UnitImprovements';
import { Game } from '@civ-clone/core-game/Game';
import Government from '@civ-clone/core-government/Government';
import { Buildable, IBuildable } from '@civ-clone/core-city-build/Buildable';
import { buildCosts } from '@civ-clone/core-city-build/Rules/BuildCost';
import Leader from '@civ-clone/core-civilization/Leader';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import { Production } from '@civ-clone/civ1-world/Yields';
import { TargetBoard } from '@civ-clone/base-strategy-ai/lib/Memory';
import { Temple } from '@civ-clone/civ1-city-improvement/CityImprovements';
import BuildItem from '@civ-clone/core-city-build/BuildItem';
import { Pyramids } from '@civ-clone/civ1-wonder/Wonders';
import wonderCosts from '@civ-clone/civ1-wonder/Rules/City/build-cost';
import BronzeWorking from '@civ-clone/base-science-advance-bronzeworking/BronzeWorking';
import NonCombatant from '@civ-clone/base-unit-trait-non-combatant/NonCombatant';
import Terraforms from '@civ-clone/base-unit-trait-terraforms/Terraforms';
import TerrainWorkersWanted from '@civ-clone/base-strategy-ai/Rules/TerrainWorkersWanted';
import { hasTrait } from '@civ-clone/core-unit/traits';
import { UnitTraits, unitTraits } from '@civ-clone/core-unit/Rules/UnitTraits';
import SettlersFirst from '@civ-clone/base-strategy-ai/Rules/SettlersFirst';
import Attacker from '@civ-clone/base-strategy-ai/Rules/Attacker';
import { Attack, Defence } from '@civ-clone/core-unit/Yields';
import ExplorersWanted from '@civ-clone/base-strategy-ai/Rules/ExplorersWanted';
import UnitWorth from '@civ-clone/base-strategy-ai/Rules/UnitWorth';
import UnitsWanted from '@civ-clone/base-strategy-ai/Rules/UnitsWanted';
import BuildPriority from '@civ-clone/core-city-build/Rules/BuildPriority';
import BuildWeight from '@civ-clone/base-leader-personality/Rules/Player/BuildWeight';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { autoBuildable } from '@civ-clone/civ1-city/lib/autoBuild';
import rankBuildItems from '@civ-clone/core-city-build/lib/rankBuildItems';
import wonderPriorities from '@civ-clone/civ1-wonder/Rules/City/build-priority';
import Unit from '@civ-clone/core-unit/Unit';
import {
  requiresAdvance,
  requiresWonder,
} from '@civ-clone/civ1-spaceship/Requirements';
import Capitalization from '@civ-clone/base-city-improvement-capitalization/Capitalization';
import Default from '@civ-clone/civ1-default-spaceship-layout/Default';
import { Structural } from '@civ-clone/civ1-spaceship/Parts';
import { instance as layoutRegistryInstance } from '@civ-clone/core-spaceship/LayoutRegistry';
import TraitRegistry from '@civ-clone/core-civilization/TraitRegistry';
import World from '@civ-clone/core-world/World';
import Yield from '@civ-clone/core-yield/Yield';
import cityImprovementRules from '@civ-clone/civ1-city-improvement/registerRules';
import cityRules from '@civ-clone/civ1-city/registerRules';
import { createDependencies } from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { createMemory } from '@civ-clone/base-strategy-ai/lib/Memory';
import { dependenciesFor } from '../registerStrategies';
import { personalityRules } from '@civ-clone/civ1-civilization/registerPersonality';
import registerTraits from '@civ-clone/civ1-civilization/registerTraits';
import { instance as memoryRegistryInstance } from '@civ-clone/base-strategy-ai/lib/MemoryRegistry';
import {
  TerrainJob,
  UNDOABLE_TURNS,
  chooseTerrainJob,
  hasOpenTerrainJob,
  isKnownUndoable,
  terrainJobs,
} from '@civ-clone/base-strategy-terrain-work/lib/Unit/terrainWork';
import { Irrigation, Road } from '@civ-clone/civ1-world/TileImprovements';
import Tile from '@civ-clone/core-world/Tile';
import { civ1TerrainPolicy } from '../lib/Civ1/terrain';
import { landReachableFrom } from '../lib/City/explorers';
import { expect } from 'chai';
import governmentRules from '@civ-clone/civ1-government/registerRules';
import simpleRLELoader from '@civ-clone/simple-world-generator/tests/lib/simpleRLELoader';
import unitRules from '@civ-clone/civ1-unit/registerRules';
import unitSupport from '../lib/Civ1/unitSupport';
import explorerShipFor from '../lib/City/explorerShip';
import civ1Knowledge from '../lib/Civ1/knowledge';
import worldRules from '@civ-clone/civ1-world/registerRules';

type SetUp = {
  city: City;
  dependencies: Dependencies;
  game: Game;
  player: Player;
  targets: TargetBoard;
  world: World;
  // Another city of the player's, on the same continent.
  addCity: (x: number, y: number) => City;
  // What `city` chooses to build, by `policy`.
  choose: (policy?: ProductionPolicy) => unknown;
};

// Two continents, x 0-3 and x 5-8, with Ocean between them and at x 9, where the map wraps.
const twoContinents = '4GO4GO'.repeat(5);

// One Civ1 player under `government`, with one city of `size` at (1, 2) making `shields` net shields, and, if
//  `defended`, a fortified Warrior of its own in it, so it isn't missing a defender. It can build Warriors, Settlers
//  and Temples. With a `leader`, the player has Civ1's leader traits and personality rules; without one, neither.
const setUp = async ({
  defended = true,
  government = Monarchy,
  leader = null,
  map = twoContinents,
  shields = 1,
  size = 1,
}: {
  defended?: boolean;
  government?: typeof Government;
  leader?: typeof Leader | null;
  map?: string;
  shields?: number;
  size?: number;
} = {}): Promise<SetUp> => {
  const game = new Game();

  game.availableGovernments.register(Despotism, Monarchy);
  game.availableCityBuildItems.register(
    ...([Warrior, Settlers, Temple, Trireme] as unknown as IBuildable[])
  );

  cityRules(game);
  cityImprovementRules(game);
  governmentRules(game);
  unitRules(game);
  worldRules(game);

  const world = await simpleRLELoader(game.rules, game.terrainFeatures)(
      map,
      5,
      10
    ),
    player = new Player(game.rules);

  if (leader !== null) {
    const civilization = new Civilization();

    registerTraits(game.traits);
    game.rules.register(...personalityRules(game.traits, game.rules));
    civilization.setLeader(
      new (leader as unknown as new (registry: TraitRegistry) => Leader)(
        game.traits
      )
    );
    player.setCivilization(civilization);
  }

  const playerResearch = new PlayerResearch(player, game.advances, game.rules);

  game.playerResearch.register(playerResearch);
  // For Temples.
  playerResearch.addAdvance(CeremonialBurial);
  game.playerWorlds.register(new PlayerWorld(player, world));
  game.playerWorlds.getByPlayer(player).register(...world.entries());
  game.playerGovernments.getByPlayer(player).set(new government());

  const addCity = (x: number, y: number): City =>
      new City(player, world.get(x, y), '', game.rules, game.workedTiles),
    city = addCity(1, 2),
    cityGrowth = game.cityGrowth.getByCity(city);

  while (cityGrowth.size() < size) {
    cityGrowth.grow();
  }

  if (defended) {
    game.unitImprovements.register(
      new Fortified(new Warrior(city, player, city.tile(), game.rules))
    );
  }

  city.yields = () => [new Production(shields)];

  const dependencies = createDependencies(dependenciesFor(game)),
    targets = createMemory().targets;

  return {
    addCity,
    choose: (policy: ProductionPolicy = defaultProductionPolicy): unknown => {
      buildItemInCity(dependencies, player, targets, city, policy);

      return game.cityBuilds.getByCity(city).building()?.item();
    },
    city,
    dependencies,
    game,
    player,
    targets,
    world,
  };
};

// Land units of the player's out of its cities, on the city's continent.
const unitsOut = (
  { game, player, world }: SetUp,
  count: number,
  UnitType: typeof Unit = Warrior
): void => {
  for (let i = 0; i < count; i++) {
    new UnitType(null, player, world.get(2, i % 5), game.rules);
  }
};

const isUnit = (item: unknown): boolean =>
  Object.prototype.isPrototypeOf.call(Unit, item);

describe('buildItemInCity', (): void => {
  describe('Settlers first, where the rule set says so (SettlersFirst)', (): void => {
    // Land to explore, which is what a city builds first otherwise, and a site for Settlers unless `site` is false.
    const setUpFirst = async ({
      first,
      site = true,
      enemy = false,
      ...options
    }: {
      first: boolean | null;
      site?: boolean;
      enemy?: boolean;
      map?: string;
      defended?: boolean;
      size?: number;
    }): Promise<unknown> => {
      const setup = await setUp({ shields: 2, size: 2, ...options });

      setup.targets.landTilesToExplore.push(setup.world.get(3, 0));

      if (site) {
        setup.targets.goodSitesForCities.push(setup.world.get(3, 4));
      }

      if (enemy) {
        new Warrior(
          null,
          new Player(setup.game.rules),
          setup.city.tile().getNeighbours()[0],
          setup.game.rules
        );
      }

      if (first !== null) {
        setup.game.rules.register(
          new SettlersFirst(new Effect((): boolean => first))
        );
      }

      return setup.choose();
    };

    it('should build them before an explorer only where a rule says so, never in Civ1', async (): Promise<void> => {
      expect(await setUpFirst({ first: true })).equal(Settlers);
      expect(await setUpFirst({ first: false })).equal(Warrior);
      expect(await setUpFirst({ first: null })).equal(Warrior);
    });

    it('should build the defender the city is missing before them', async (): Promise<void> => {
      expect(await setUpFirst({ first: true, defended: false })).equal(Warrior);
    });

    it('should not build them with no site for them to go to, nor work on the land', async (): Promise<void> => {
      // An island of the city's one tile.
      const island = '10O10O1O1G8O10O10O';

      expect(
        await setUpFirst({ first: true, site: false, map: island })
      ).not.equal(Settlers);
      expect(await setUpFirst({ first: true, site: false })).equal(Settlers);
    });

    it('should not build them with an enemy at the city', async (): Promise<void> => {
      expect(await setUpFirst({ first: true, enemy: true })).equal(Warrior);
    });

    it('should not build them in a city of one citizen', async (): Promise<void> => {
      expect(await setUpFirst({ first: true, size: 1 })).equal(Warrior);
    });
  });

  describe('units the rule set asks for (UnitsWanted)', (): void => {
    it('should be built for as much as they are needed, until there are enough', async (): Promise<void> => {
      const setup = await setUp({ shields: 2 }),
        offered: (typeof Unit)[] = [];
      let need = 0,
        have = 0;

      expect(isUnit(setup.choose())).false;

      setup.game.rules.register(
        new UnitsWanted(
          new Effect((city, offers) => {
            offered.push(...offers.map(({ unit }) => unit));

            return { unit: Warrior, need, have, wanted: 1 };
          })
        )
      );

      expect(isUnit(setup.choose())).false;
      expect(offered).include(Warrior);

      need = 50;
      expect(setup.choose()).equal(Warrior);

      have = 1;
      expect(isUnit(setup.choose())).false;
    });

    it('should be weighed by the leader, as what fights is', async (): Promise<void> => {
      const setup = await setUp({ shields: 2 });

      setup.game.rules.register(
        new UnitsWanted(
          new Effect(() => ({ unit: Warrior, need: 50, have: 0, wanted: 1 }))
        ),
        new BuildWeight(
          new Criterion((player, item): boolean => item === Warrior),
          new Effect((): number => 0)
        )
      );

      expect(isUnit(setup.choose())).false;
    });
  });

  describe('what a unit is for, and worth', (): void => {
    it('should know what attacks by what the rule set says it’s for, with one strength for both', async (): Promise<void> => {
      const { game, player, world } = await setUp(),
        warrior = new Warrior(null, player, world.get(2, 2), game.rules);

      // 1 to attack and 1 to defend, as the test's rules have it.
      expect(warrior.attack().value()).equal(warrior.defence().value());
      expect(isAttacker(warrior, game.rules)).false;

      game.rules.register(
        new Attacker(
          new Criterion((UnitType): boolean => UnitType === Warrior),
          new Effect((): boolean => true)
        )
      );
      expect(isAttacker(warrior, game.rules)).true;
    });

    it('should choose by what the rule set makes of a unit’s strength', async (): Promise<void> => {
      const { city, dependencies, game } = await setUp({ shields: 10 }),
        offers = [Warrior, Trireme].map(
          (item) =>
            ({
              item: () => item,
              cost: () => ({ value: () => (item === Trireme ? 40 : 10) }),
            } as any)
        ),
        chosen = () => chooseUnit(dependencies, city, offers, Attack);

      expect(chosen()).equal(Warrior);

      game.rules.register(
        new UnitWorth(
          new Criterion(
            (_, UnitType, YieldType): boolean =>
              UnitType === Trireme && YieldType === Attack
          ),
          new Effect((): number => 9)
        )
      );

      expect(chosen()).equal(Trireme);
      expect(chooseUnit(dependencies, city, offers, Defence)).equal(Warrior);
    });
  });

  describe('explorers (civ-clone/web-renderer#229)', (): void => {
    it('should want no more than the rule set does', async (): Promise<void> => {
      const setup = await setUp({ shields: 2 });

      setup.targets.landTilesToExplore.push(setup.world.get(3, 0));
      unitsOut(setup, 1);
      expect(setup.choose()).equal(Warrior);

      setup.game.rules.register(
        new ExplorersWanted(new Effect((): number => 1))
      );
      expect(isUnit(setup.choose())).false;
    });

    it('should build an explorer for land a unit from the city could reach', async (): Promise<void> => {
      const setup = await setUp({ shields: 2 });

      setup.targets.landTilesToExplore.push(setup.world.get(3, 0));

      expect(setup.choose()).equal(Warrior);
    });

    it('should not build an explorer for land only across the water', async (): Promise<void> => {
      const setup = await setUp({ shields: 2 });

      setup.targets.landTilesToExplore.push(
        setup.world.get(5, 0),
        setup.world.get(8, 4)
      );

      expect(isUnit(setup.choose())).false;
    });

    it("should want no more explorers than the policy's most, however many cities it has", async (): Promise<void> => {
      const setup = await setUp({ shields: 2 });

      // Four cities would want 3 + 2 × 4 = 11 by the default policy, which keeps it to 6.
      setup.addCity(1, 0);
      setup.addCity(1, 4);
      setup.addCity(3, 2);
      unitsOut(setup, 6);
      setup.targets.landTilesToExplore.push(setup.world.get(3, 0));

      expect(isUnit(setup.choose())).false;
      expect(
        isUnit(setup.choose({ ...defaultProductionPolicy, maxExplorers: 7 }))
      ).true;
    });

    it('should count explorers its other cities are building towards the most it wants', async (): Promise<void> => {
      const setup = await setUp({ shields: 2 }),
        other = setup.addCity(3, 2);

      setup.game.cityBuilds.getByCity(other).build(Warrior);
      unitsOut(setup, 5);
      setup.targets.landTilesToExplore.push(setup.world.get(3, 0));

      expect(isUnit(setup.choose())).false;
    });
  });

  describe('unit support (civ-clone/web-renderer#229)', (): void => {
    // Under Monarchy every unit costs a shield, so a city making 1 has none to spare for another. Explorers are built
    //  all the same: with idle units standing down, they're what explores.
    it('should start an explorer for land it can reach, even if it would leave it no shields to spare', async (): Promise<void> => {
      const setup = await setUp({ shields: 1 });

      setup.targets.landTilesToExplore.push(setup.world.get(3, 0));

      expect(setup.choose()).equal(Warrior);
    });

    it('should not start a unit it has no need of', async (): Promise<void> => {
      const setup = await setUp({ shields: 1 });

      expect(isUnit(setup.choose())).false;
    });

    // A defender for another of the player's cities, one with none (civ-clone/web-renderer#378), from a city with as
    //  many Settlers out as it wants.
    const reinforce = (setup: SetUp): unknown => {
      unitsOut(setup, 3, Settlers);
      setup.targets.undefendedCities.push(setup.world.get(3, 2));

      return setup.choose();
    };

    it('should build a defender for another city under Despotism while the city supports fewer units than its size', async (): Promise<void> => {
      // Size 2 with one unit of its own: Despotism supports a second for nothing.
      const setup = await setUp({
        government: Despotism,
        shields: 1,
        size: 2,
      });

      expect(reinforce(setup)).equal(Warrior);
    });

    it('should not build a defender for another city under Despotism once the city supports as many units as its size', async (): Promise<void> => {
      const setup = await setUp({ government: Despotism, shields: 1 });

      expect(isUnit(reinforce(setup))).false;
    });

    // Diplomats and Caravans cost nothing, as in v474.05 (civ-clone/web-renderer#34).
    it('should count a shield to support any unit but a Diplomat or Caravan under Monarchy, as the ruleset charges', async (): Promise<void> => {
      const { city, dependencies, game } = await setUp();

      [Warrior, Settlers, Diplomat, Caravan].forEach((UnitType) => {
        new UnitType(city, city.player(), city.tile(), game.rules);
      });

      expect(unitSupport(dependencies, city)).to.equal(1);
      // The ruleset's own yields, not the test's: the fortified Warrior, the Warrior and the Settlers, a shield each.
      expect(
        City.prototype.yields
          .call(city)
          .filter(
            (cityYield: Yield): boolean =>
              cityYield instanceof UnitSupportProduction
          ).length
      ).to.equal(3);
    });

    it('should count no support for one more Diplomat or Caravan under Monarchy', async (): Promise<void> => {
      const { city, dependencies } = await setUp();

      expect(unitSupport(dependencies, city, Warrior)).to.equal(1);
      expect(unitSupport(dependencies, city, Diplomat)).to.equal(0);
      expect(unitSupport(dependencies, city, Caravan)).to.equal(0);
    });

    it("should not count Diplomats or Caravans against a city's free units under Despotism", async (): Promise<void> => {
      const { city, dependencies, game } = await setUp({
        government: Despotism,
        size: 2,
      });

      [Diplomat, Caravan].forEach((UnitType) => {
        new UnitType(city, city.player(), city.tile(), game.rules);
      });

      // Only the fortified Warrior uses one of the two free units.
      expect(unitSupport(dependencies, city)).to.equal(0);
    });

    it('should still build a defender in a city with none, whatever it costs to support', async (): Promise<void> => {
      const setup = await setUp({ defended: false, shields: 1 });

      expect(setup.choose()).equal(Warrior);
    });
  });

  describe('explorer ships (civ-clone/web-renderer#229)', (): void => {
    // Land at x 0-4 and sea at x 5-9, unexplored beyond x 7: a second city on the coast at (4, 2), with a fortified
    //  Warrior of its own and 20 of a Trireme's 40 shields stored, so that it can finish one within 20 turns even at 1
    //  net shield.
    const shipFor = async (
      shields: number,
      worksTheSea: boolean = false
    ): Promise<unknown> => {
      const setup = await setUp({ map: '5G5O'.repeat(5) }),
        { dependencies, game, player, targets, world } = setup,
        city = setup.addCity(4, 2);

      game.playerResearch.getByPlayer(player).addAdvance(MapMaking);
      game.unitImprovements.register(
        new Fortified(new Warrior(city, player, city.tile(), game.rules))
      );
      city.yields = () => [new Production(shields)];
      game.cityBuilds.getByCity(city).build(Warrior);
      game.cityBuilds.getByCity(city).add(new Yield(20));
      targets.seaTilesToExplore.push(world.get(7, 2));

      if (worksTheSea) {
        game.rules.register(...unitTraits('test', Trireme, Terraforms));
      }

      return explorerShipFor(
        dependencies,
        player,
        { ...createMemory(), targets },
        city,
        civ1Knowledge
      );
    };

    it('should start a ship to explore with in a city with shields to spare for it', async (): Promise<void> => {
      expect(await shipFor(2)).equal(Trireme);
    });

    it('should not send a boat that works the sea, as Civ IV’s Work Boats do', async (): Promise<void> => {
      expect(await shipFor(2, true)).null;
    });

    it('should not start a ship to explore with that would leave the city no shields to spare', async (): Promise<void> => {
      expect(await shipFor(1)).null;
    });
  });

  describe('workers that found no cities', (): void => {
    // Only for the land: it terraforms and founds nothing. Settlers do that work in Civ1 and Civ2.
    class Labourer extends Warrior {}

    const withLabourers = async (
      options: Parameters<typeof setUp>[0]
    ): Promise<SetUp> => {
      const setup = await setUp(options);

      setup.game.availableCityBuildItems.register(
        Labourer as unknown as IBuildable
      );
      setup.game.rules.register(
        ...unitTraits('test', Labourer, NonCombatant, Terraforms)
      );
      // As many Settlers as it wants, all on the land, so that only the land is left to want anything for.
      unitsOut(setup, 3, Settlers);

      return setup;
    };

    it('should build one while there is a job for it and none to do it, and no more than the policy keeps', async (): Promise<void> => {
      // Grassland, worth a road.
      const setup = await withLabourers({ shields: 2, size: 2 });

      expect(setup.choose()).equal(Labourer);

      unitsOut(setup, 1, Labourer);
      expect(setup.choose()).not.equal(Labourer);
    });

    it('should build as many as the rule set wants', async (): Promise<void> => {
      const setup = await withLabourers({ shields: 2, size: 2 });

      setup.game.rules.register(
        new TerrainWorkersWanted(new Effect((): number => 2))
      );
      unitsOut(setup, 1, Labourer);
      expect(setup.choose()).equal(Labourer);

      unitsOut(setup, 1, Labourer);
      expect(setup.choose()).not.equal(Labourer);
    });

    it('should not build Settlers for the land, where they do no work there', async (): Promise<void> => {
      const setup = await setUp({ shields: 2, size: 2 });

      expect(setup.choose()).equal(Settlers);

      setup.game.rules.unregister(
        ...setup.game.rules
          .get(UnitTraits)
          .filter((rule) => /\/Settlers\/Terraforms/i.test(rule.id()))
      );

      expect(hasTrait(Settlers, Terraforms, setup.game.rules)).false;
      expect(setup.choose()).not.equal(Settlers);
    });

    it('should not build one with nothing to do, nor in a city of one citizen', async (): Promise<void> => {
      // Tundra, which isn't worth improving in Civ1.
      expect(
        (
          await withLabourers({
            map: '4TO4TO'.repeat(5),
            shields: 2,
            size: 2,
          })
        ).choose()
      ).not.equal(Labourer);
      expect((await withLabourers({ shields: 2, size: 1 })).choose()).not.equal(
        Labourer
      );
    });
  });

  describe('Settlers (civ-clone/web-renderer#229)', (): void => {
    it('should build Settlers in a city of 2 while the player has fewer than it wants', async (): Promise<void> => {
      const setup = await setUp({ shields: 2, size: 2 });

      unitsOut(setup, 2, Settlers);

      expect(setup.choose()).equal(Settlers);
    });

    // Settlers with no city site and no terrain job would only join a city again (civ-clone/web-renderer#243).
    it('should not build Settlers with no city site they could walk to and no terrain job', async (): Promise<void> => {
      // Tundra, which isn't worth improving in Civ1.
      const setup = await setUp({
        map: '4TO4TO'.repeat(5),
        shields: 2,
        size: 2,
      });

      unitsOut(setup, 2, Settlers);

      expect(setup.choose()).not.equal(Settlers);

      // Only across the water.
      setup.targets.goodSitesForCities.push(setup.world.get(6, 0));

      expect(setup.choose()).not.equal(Settlers);

      setup.targets.goodSitesForCities.push(setup.world.get(3, 0));

      expect(setup.choose()).equal(Settlers);
    });

    // Plains everywhere, with roads: irrigation is the only job worth anything in Civ1, and with no water anywhere no
    //  worker can do it.
    const plainsWithRoads = async () => {
      const setup = await setUp({ map: '50P', shields: 2, size: 2 });

      setup.world
        .entries()
        .forEach((tile: Tile): void =>
          setup.game.tileImprovements.register(new Road(tile))
        );
      unitsOut(setup, 2, Settlers);

      return setup;
    };

    // Room for more Settlers than the city could have on order, so that choosing again isn't held back by the Settlers
    //  it chose last time.
    const roomy: ProductionPolicy = {
      ...defaultProductionPolicy,
      settlers: 10,
    };

    // A worker of the player's with its moves looks for a job, as `terrainWork` does, and finds none it could do.
    const lookForJob = (setup: SetUp, moves: number = 1): TerrainJob | null => {
      const worker = new Settlers(
        null,
        setup.player,
        setup.world.get(2, 2),
        setup.game.rules
      );

      worker.moves().set(moves);

      const job = chooseTerrainJob(
        setup.dependencies,
        setup.player,
        memoryRegistryInstance.memoryFor(setup.player),
        civ1TerrainPolicy,
        worker
      );

      worker.destroy();

      return job;
    };

    it('should not build Settlers for terrain jobs its workers have found they can do none of', async (): Promise<void> => {
      const setup = await plainsWithRoads();

      // By the policy alone there's a job, so Settlers.
      expect(setup.choose(roomy)).equal(Settlers);

      // A worker with no moves left is offered no actions at all, which says nothing about the jobs.
      expect(lookForJob(setup, 0)).null;
      expect(setup.choose(roomy)).equal(Settlers);

      expect(lookForJob(setup)).null;
      expect(setup.choose(roomy)).not.equal(Settlers);
    });

    it('should forget the terrain jobs its workers could do none of after a while, or once something nearby changes', async (): Promise<void> => {
      const setup = await plainsWithRoads(),
        { dependencies, game, player, world } = setup,
        memory = memoryRegistryInstance.memoryFor(player),
        job = { improvement: 'irrigation' as const, tile: world.get(1, 1) };

      expect(lookForJob(setup)).null;
      expect(isKnownUndoable(dependencies, player, memory, job)).true;
      expect(setup.choose(roomy)).not.equal(Settlers);

      for (let turn = 1; turn < UNDOABLE_TURNS; turn++) {
        game.turn.increment();
      }

      expect(isKnownUndoable(dependencies, player, memory, job)).true;

      game.turn.increment();

      expect(isKnownUndoable(dependencies, player, memory, job)).false;
      expect(setup.choose(roomy)).equal(Settlers);

      // Found again, then something changes beside the tile: it might be doable now.
      expect(lookForJob(setup)).null;
      expect(isKnownUndoable(dependencies, player, memory, job)).true;

      game.tileImprovements.register(new Irrigation(world.get(2, 1)));

      expect(isKnownUndoable(dependencies, player, memory, job)).false;
    });

    it('should build Settlers for a terrain job no worker has claimed, with no city site', async (): Promise<void> => {
      // Grassland, worth a road in Civ1.
      const setup = await setUp({ shields: 2, size: 2 }),
        memory = memoryRegistryInstance.memoryFor(setup.player),
        reachable = landReachableFrom(setup.city.tile());

      unitsOut(setup, 2, Settlers);

      expect(setup.targets.goodSitesForCities).empty;
      expect(
        hasOpenTerrainJob(
          setup.dependencies,
          setup.player,
          memory,
          civ1TerrainPolicy,
          reachable
        )
      ).true;
      expect(setup.choose()).equal(Settlers);

      // With every tile the policy names claimed by a worker's job, none is open.
      const jobs = terrainJobs(memory),
        workers = civ1TerrainPolicy.tiles!(
          setup.dependencies,
          setup.player
        ).map((tile: Tile): Settlers => {
          const worker = new Settlers(
            null,
            setup.player,
            tile,
            setup.game.rules
          );

          jobs.set(worker, { improvement: 'road', tile });

          return worker;
        });

      expect(
        hasOpenTerrainJob(
          setup.dependencies,
          setup.player,
          memory,
          civ1TerrainPolicy,
          reachable
        )
      ).false;

      workers.forEach((worker: Settlers): boolean => jobs.delete(worker));
    });

    it('should count its Settlers with no terrain job, and nothing else, towards the ones it wants for founding cities', async (): Promise<void> => {
      const setup = await setUp({ shields: 2, size: 2 }),
        { dependencies, game, player, world } = setup,
        settlers = new Settlers(null, player, world.get(2, 0), game.rules),
        homed = new Settlers(setup.city, player, world.get(2, 1), game.rules),
        warrior = new Warrior(null, player, world.get(2, 2), game.rules);

      expect(isFoundingSettlers(dependencies, player, settlers)).true;
      expect(isFoundingSettlers(dependencies, player, homed)).true;
      expect(isFoundingSettlers(dependencies, player, warrior)).false;
    });

    it("should not count Settlers on terrain jobs towards the ones it wants for founding cities, as many as Civ1's terrain policy wants (civ-clone/web-renderer#234)", async (): Promise<void> => {
      // Eight cities: Civ1 wants a terrain worker, and 3 + floor(8 × 0.5) = 7 Settlers for founding cities.
      const setup = await setUp({ shields: 2, size: 2 }),
        { dependencies, game, player, world } = setup,
        jobs = terrainJobs(memoryRegistryInstance.memoryFor(player)),
        worker = new Settlers(setup.city, player, world.get(2, 1), game.rules);

      [0, 1, 2, 3, 4, 6, 7].forEach((y: number): void => {
        setup.addCity(y < 5 ? 3 : 0, y % 5);
      });
      expect(game.cities.getByPlayer(player).length).equal(8);

      jobs.set(worker, { improvement: 'road', tile: world.get(2, 1) });
      // Six more out, so seven Settlers in all. The terrain worker is the one the policy wants, so it's left out of the
      //  founding Settlers: that makes six of the seven wanted, and the city builds the seventh even though the worker is
      //  its own.
      unitsOut(setup, 6, Settlers);

      expect(isFoundingSettlers(dependencies, player, worker)).false;
      expect(setup.choose()).equal(Settlers);

      // A second terrain worker is one more than the policy wants: it counts.
      const extra = new Settlers(null, player, world.get(3, 1), game.rules);

      jobs.set(extra, { improvement: 'road', tile: world.get(3, 1) });

      expect(isFoundingSettlers(dependencies, player, worker)).false;
      expect(isFoundingSettlers(dependencies, player, extra)).true;
      expect(setup.choose()).not.equal(Settlers);

      // With no job, the first counts too, and the second is the terrain worker the policy wants.
      jobs.delete(worker);

      expect(isFoundingSettlers(dependencies, player, worker)).true;
      expect(isFoundingSettlers(dependencies, player, extra)).false;
      expect(setup.choose()).not.equal(Settlers);

      jobs.delete(extra);
    });

    it('should count Settlers its other cities are building towards the ones it wants', async (): Promise<void> => {
      // Three cities want 3 + floor(3 × 0.5) = 4 by the default policy: two are out, and the other two cities are
      //  building the rest.
      const setup = await setUp({ shields: 2, size: 2 });

      unitsOut(setup, 2, Settlers);
      [setup.addCity(3, 2), setup.addCity(1, 4)].forEach((other: City): void =>
        setup.game.cityBuilds.getByCity(other).build(Settlers)
      );

      expect(setup.choose()).not.equal(Settlers);
      expect(
        setup.choose({ ...defaultProductionPolicy, settlersPerCity: 1 })
      ).equal(Settlers);
    });

    // One city wants 3 + floor(0.5) = 3 by the default policy, times the leader's Expansion
    //  (civ-clone/web-renderer#157): a third for a Perfectionist, five thirds for an Expansionist.
    it('should want a third as many Settlers as a Perfectionist leader', async (): Promise<void> => {
      const gandhi = await setUp({
          leader: MahatmaGandhi,
          shields: 2,
          size: 2,
        }),
        shaka = await setUp({ leader: Shaka, shields: 2, size: 2 });

      unitsOut(gandhi, 1, Settlers);
      unitsOut(shaka, 1, Settlers);

      expect(gandhi.choose()).not.equal(Settlers);
      expect(shaka.choose()).equal(Settlers);
    });

    it('should want five thirds as many Settlers as an Expansionist leader', async (): Promise<void> => {
      const elizabeth = await setUp({
          leader: ElizabethI,
          shields: 2,
          size: 2,
        }),
        shaka = await setUp({ leader: Shaka, shields: 2, size: 2 });

      unitsOut(elizabeth, 4, Settlers);
      unitsOut(shaka, 3, Settlers);

      expect(elizabeth.choose()).equal(Settlers);
      expect(shaka.choose()).not.equal(Settlers);
    });

    // `Expansion` is 1/3 for a Perfectionist, 1 for a leader with no preference and 5/3 for an Expansionist.
    it('should let one city have two founding Settlers out for a leader keener than most to found cities (civ-clone/web-renderer#2361)', async (): Promise<void> => {
      const founders = async (
        leader: typeof Leader | null
      ): Promise<[number, unknown, unknown]> => {
        const setup = await setUp({ leader, shields: 2, size: 2 }),
          { dependencies, game, player, world } = setup,
          wanted = foundersWanted(dependencies, player);

        new Settlers(setup.city, player, world.get(2, 0), game.rules);

        const withOneOut = setup.choose();

        new Settlers(setup.city, player, world.get(2, 1), game.rules);

        return [wanted, withOneOut, setup.choose()];
      };

      const [none, shaka, gandhi, elizabeth] = await Promise.all(
        [null, Shaka, MahatmaGandhi, ElizabethI].map(founders)
      );

      expect(none[0]).equal(1);
      expect(shaka[0]).equal(1);
      expect(gandhi[0]).equal(1);
      expect(elizabeth[0]).equal(2);
      // Napoleon's Expansion is 5/3 × 6/5, which is 2 but for rounding, and Stalin's 6/7.
      expect((await founders(NapoleonI))[0]).equal(2);
      expect((await founders(JosephStalin))[0]).equal(1);

      // With one of the city's own out, only the Expansionist's city builds another, and not a third.
      expect(none[1]).not.equal(Settlers);
      expect(shaka[1]).not.equal(Settlers);
      expect(gandhi[1]).not.equal(Settlers);
      expect(elizabeth[1]).equal(Settlers);
      expect(elizabeth[2]).not.equal(Settlers);
    });

    it('should want more terrain workers for a leader less keen to found cities, and fewer for a keener one (civ-clone/web-renderer#2361)', async (): Promise<void> => {
      const workers = async (
        leader: typeof Leader | null
      ): Promise<number[]> => {
        const setup = await setUp({ leader }),
          { dependencies, player } = setup,
          wanted = (): number =>
            civ1TerrainPolicy.workersWanted(dependencies, player);

        const counts = [wanted()];

        setup.addCity(3, 0);
        counts.push(wanted());

        [1, 2, 3, 4, 6, 7].forEach((y: number): void => {
          setup.addCity(y < 5 ? 3 : 0, y % 5);
        });
        counts.push(wanted());

        return counts;
      };

      // With one city, two and eight: a worker for every six cities, for every two, and for every ten. Gandhi, Friendly
      //  though not Civilized, also looks after his land, for half as many again.
      expect(await workers(null)).eql([0, 0, 1]);
      expect(await workers(Shaka)).eql([0, 0, 1]);
      expect(await workers(MahatmaGandhi)).eql([0, 1, 6]);
      expect(await workers(ElizabethI)).eql([0, 0, 0]);
    });
  });

  // A Library against a defender for another city, with as many Settlers out as any of these leaders wants, ranked
  //  together and weighed by the leader (civ-clone/web-renderer#378). A defender for another city scores 3, which a
  //  Civilized leader weighs 2/3 and a Militaristic one 4/3; a Library 0.5 a beaker, and 10/11 of that for its upkeep
  //  at 9 gold, which they weigh the other way round.
  describe('one ranking, by the leader (civ-clone/web-renderer#378)', (): void => {
    const chooseWith = async (
      leader: typeof Leader,
      research: number,
      prepare: (setup: SetUp) => void = (setup: SetUp): void => {
        setup.targets.undefendedCities.push(setup.world.get(3, 2));
      },
      policy: ProductionPolicy = defaultProductionPolicy
    ): Promise<unknown> => {
      const setup = await setUp({
        government: Despotism,
        leader,
        shields: 3,
        size: 3,
      });

      setup.game.availableCityBuildItems.register(
        Library as unknown as IBuildable
      );
      setup.game.playerResearch.getByPlayer(setup.player).addAdvance(Writing);
      setup.city.yields = () => [
        new Production(3),
        new Research(research),
        new Gold(9),
      ];
      unitsOut(setup, 5, Settlers);
      prepare(setup);

      return setup.choose(policy);
    };

    it('should favour an improvement as a Civilized leader', async (): Promise<void> => {
      // 6 beakers: a Library scores 2.7, under the defender's 3, and 7.2 to a Civilized leader, who is scholarly too, over its 2.
      expect(await chooseWith(Shaka, 6)).equal(Warrior);
      expect(await chooseWith(AbrahamLincoln, 6)).equal(Library);
    });

    it('should favour a unit as a Militaristic leader', async (): Promise<void> => {
      // 8 beakers: a Library scores 3.6, over the defender's 3, and 1.2 to a Militaristic leader, under its 4.
      expect(await chooseWith(Shaka, 8)).equal(Library);
      expect(await chooseWith(GenghisKhan, 8)).equal(Warrior);
    });

    // Explorers aren't weighed by the leader: every leader explores.
    it('should score explorers by how far the player is short of those it wants', async (): Promise<void> => {
      const explore =
        (out: number) =>
        (setup: SetUp): void => {
          setup.targets.landTilesToExplore.push(setup.world.get(3, 0));
          unitsOut(setup, out);
        };

      // It wants 3 + 2 for its one city: 6 with none out, over the Library's 3.6, and 6/5 with 4 out.
      expect(await chooseWith(Shaka, 8, explore(0))).equal(Warrior);
      expect(await chooseWith(Shaka, 8, explore(4))).equal(Library);
      expect(await chooseWith(AbrahamLincoln, 0, explore(0))).equal(Warrior);
    });

    // An attacker scores 0.09 when the player wants no more, a Temple it needs nothing of 0.1, and 10/11 of that for its
    //  upkeep at 9 gold.
    it('should build an attacker when the city needs nothing only for a leader who favours units', async (): Promise<void> => {
      const army = (setup: SetUp): void => {
        setup.game.availableCityBuildItems.register(
          Horseman as unknown as IBuildable
        );
        setup.game.playerResearch
          .getByPlayer(setup.player)
          .addAdvance(HorsebackRiding);
      };

      expect(await chooseWith(Shaka, 0, army)).equal(Temple);
      // Scholarly, so a Library comes first of what the city has no need of.
      expect(await chooseWith(AbrahamLincoln, 0, army)).equal(Library);
      expect(await chooseWith(GenghisKhan, 0, army)).equal(Horseman);
    });

    // Barracks in a city under threat score the ruleset's 100, capped at `fortification` before the leader weighs them:
    //  at 2, 8/3 to a Civilized leader and 2 to the rest, against an explorer, which no leader weighs, at 6 × 2/5 with 3
    //  of the 5 it wants out.
    it('should cap Barracks in a city under threat, and still weigh them by the leader', async (): Promise<void> => {
      const threatened = (setup: SetUp): void => {
          setup.targets.landTilesToExplore.push(setup.world.get(3, 0));
          unitsOut(setup, 3);
          setup.game.availableCityBuildItems.register(
            Barracks as unknown as IBuildable
          );
          new Warrior(
            null,
            new Player(setup.game.rules),
            setup.world.get(3, 4),
            setup.game.rules
          );
        },
        policy: ProductionPolicy = {
          ...defaultProductionPolicy,
          needs: { ...defaultProductionPolicy.needs, fortification: 2 },
        },
        chooseThreatened = (leader: typeof Leader): Promise<unknown> =>
          chooseWith(leader, 0, threatened, policy);

      expect(await chooseThreatened(Shaka)).equal(Warrior);
      expect(await chooseThreatened(AbrahamLincoln)).equal(Barracks);
    });
  });
  // The improvement the city needs most, as a player's city on Auto ranks them (civ-clone/web-renderer#194).
  describe('the improvement a city needs most (civ-clone/web-renderer#194)', (): void => {
    const starving = async (leader: typeof Leader | null = null) => {
      const setup = await setUp({
        government: Despotism,
        leader,
        shields: 3,
        size: 3,
      });

      setup.game.availableCityBuildItems.register(
        ...([Granary, Library, Pyramids] as unknown as IBuildable[])
      );
      [Pottery, Writing].forEach((Advance) =>
        setup.game.playerResearch.getByPlayer(setup.player).addAdvance(Advance)
      );
      setup.game.rules.register(
        ...wonderPriorities(
          setup.game.cities,
          setup.game.cityBuilds,
          setup.game.playerResearch,
          setup.game.units
        )
      );
      unitsOut(setup, 5, Settlers);

      return setup;
    };

    it('should build the improvement a starving city needs most', async (): Promise<void> => {
      const setup = await starving();

      setup.city.yields = () => [new Production(3), new Food(-1), new Gold(2)];

      expect(setup.choose()).equal(Granary);
    });

    it('should build the cheapest everyday improvement when the city needs none in particular', async (): Promise<void> => {
      const setup = await starving();

      setup.city.yields = () => [new Production(3), new Food(4), new Gold(2)];

      expect(setup.choose()).equal(Temple);
    });

    it('should leave what its player undertakes, and no city has, to whatever asks for it', async (): Promise<void> => {
      class Undertaking extends Buildable {
        static build() {
          return new this();
        }
      }

      const setup = await starving(),
        wantIt = (score: number) =>
          new BuildPriority(
            new Criterion(
              (cityBuild: unknown, item: unknown): boolean =>
                item === Undertaking
            ),
            new Effect((): number => score)
          );

      setup.city.yields = () => [new Production(0), new Food(4), new Gold(2)];
      setup.game.availableCityBuildItems.register(Undertaking as any);
      // Cheaper than all else, in a city that will never finish anything.
      setup.game.rules.register(
        ...buildCosts([[Undertaking as any, 1]], 'test:cost')
      );

      expect(setup.choose()).equal(Temple);

      // But not where it's wanted, and can be done.
      setup.city.yields = () => [new Production(3), new Food(4), new Gold(2)];
      setup.game.cityBuilds.getByCity(setup.city).cancel();
      setup.game.rules.register(wantIt(100));

      expect(setup.choose()).equal(Undertaking);
    });

    it('should never build a Wonder its ruleset scores below nothing for the city (civ-clone/web-renderer#1124)', async (): Promise<void> => {
      const setup = await starving(),
        wantPyramids = (score: number) =>
          new BuildPriority(
            new Criterion(
              (cityBuild: unknown, item: unknown): boolean => item === Pyramids
            ),
            new Effect((): number => score)
          );

      setup.game.playerResearch
        .getByPlayer(setup.player)
        .addAdvance(BronzeWorking);
      setup.city.yields = () => [new Production(30), new Food(4), new Gold(2)];
      setup.game.rules.register(...wonderCosts(), wantPyramids(100));

      expect(setup.choose()).equal(Pyramids);

      // Civ2's Manhattan Project for a leader who isn't aggressive, say.
      setup.game.rules.register(wantPyramids(-1000));

      expect(setup.choose()).not.equal(Pyramids);
    });

    const ranked = (setup: SetUp, items: BuildItem[]): unknown[] =>
      rankImprovements(setup.dependencies, setup.player, setup.city, items).map(
        (buildItem: BuildItem) => buildItem.item()
      );

    const neededHere = (setup: SetUp): BuildItem[] =>
      setup.game.cityBuilds
        .getByCity(setup.city)
        .available()
        .filter((buildItem: BuildItem): boolean =>
          [Granary, Library, Pyramids].includes(buildItem.item() as any)
        );

    it('should rank as a city on Auto ranks for a leader with no preference', async (): Promise<void> => {
      const setup = await starving(Shaka);

      setup.city.yields = () => [
        new Production(6),
        new Food(-1),
        new Research(3),
        new Gold(9),
      ];

      const items = neededHere(setup);

      expect(ranked(setup, items)).eql(
        rankBuildItems(
          setup.game.cityBuilds.getByCity(setup.city),
          setup.game.rules,
          autoBuildable,
          () => 1,
          items
        ).map(({ buildItem }) => buildItem.item())
      );
      // The Library ahead of the Pyramids: a computer player pays no upkeep under Civ1's own rules
      //  (civ-clone/web-renderer#1670), so the Library's doesn't count against it.
      expect(ranked(setup, items)).eql([Granary, Library, Pyramids]);
    });

    it("should rank a city's improvements against a Wonder by the leader's Ideology", async (): Promise<void> => {
      const yields = () => [
          new Production(6),
          new Food(2),
          new Research(3),
          new Gold(9),
        ],
        lincoln = await starving(AbrahamLincoln),
        genghis = await starving(GenghisKhan);

      lincoln.city.yields = yields;
      genghis.city.yields = yields;

      // A Library is worth 3 × 0.5 × 10/11 to both; a Civilized leader weighs it 4/3, past the Pyramids' 1.5, and a
      //  Militaristic one 2/3.
      expect(ranked(lincoln, neededHere(lincoln)).slice(0, 2)).eql([
        Library,
        Pyramids,
      ]);
      expect(ranked(genghis, neededHere(genghis)).slice(0, 2)).eql([
        Pyramids,
        Library,
      ]);
    });
  });
});

// Civilization II's rules may hand every player a ship once anyone builds the Apollo Program and make its parts
//  buildable, with the same requirement entries as Civ1's; Civ1's space race must not play there (stage AD brings its
//  own). Its parts are the same classes, so only the layout tells the games apart.
describe("spaceship parts where the game is not on Civ1's layout", (): void => {
  const chooseAmong = async (civ1Layout: boolean): Promise<unknown> => {
    const setup = await setUp({ shields: 3 });

    setup.game.availableCityBuildItems.unregister(
      ...([Warrior, Settlers, Temple, Trireme] as unknown as IBuildable[])
    );
    setup.game.availableCityBuildItems.register(
      ...([Structural, Capitalization] as unknown as IBuildable[])
    );
    setup.game.requirements.add(null, ...requiresWonder, ...requiresAdvance);

    // civ1-default-spaceship-layout registers on the default game's layouts, which the fallback asks.
    if (civ1Layout) {
      layoutRegistryInstance.register(Default);
    }

    try {
      return setup.choose();
    } finally {
      if (civ1Layout) {
        layoutRegistryInstance.unregister(Default);
      }
    }
  };

  it("doesn't build a part through the fallback, but does on Civ1's layout", async (): Promise<void> => {
    expect(await chooseAmong(false)).equal(Capitalization);
    expect(await chooseAmong(true)).equal(Structural);
  });
});
