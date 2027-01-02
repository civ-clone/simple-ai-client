import Attacker from '@civ-clone/base-strategy-ai/Rules/Attacker';
import BasePathFinder from '@civ-clone/simple-world-path/BasePathFinder';
import {
  Carrier,
  Horseman,
  Settlers,
  Trireme,
  Warrior,
} from '@civ-clone/civ1-unit/Units';
import OverseasReach from '@civ-clone/base-leader-personality/Rules/Player/OverseasReach';
import OverseasRoom from '@civ-clone/base-leader-personality/Rules/Player/OverseasRoom';
import OverseasSettlers from '@civ-clone/base-leader-personality/Rules/Player/OverseasSettlers';
import Effect from '@civ-clone/core-rule/Effect';
import Tile from '@civ-clone/core-world/Tile';
import Criterion from '@civ-clone/core-rule/Criterion';
import CanEnter from '@civ-clone/core-unit/Rules/CanEnter';
import reachableTiles from '@civ-clone/base-strategy-ai/lib/Unit/reachable';
import { routableTiles } from '../lib/Unit/goesRound';
import Impassable from '@civ-clone/core-world-path/Rules/Impassable';
import MilitaryStrength from '@civ-clone/core-power/Rules/MilitaryStrength';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import { Despotism } from '@civ-clone/civ1-government/Governments';
import { MapMaking } from '@civ-clone/civ1-science/Advances';
import City from '@civ-clone/core-city/City';
import { Game } from '@civ-clone/core-game/Game';
import { IBuildable } from '@civ-clone/core-city-build/Buildable';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import { Production } from '@civ-clone/civ1-world/Yields';
import Unit from '@civ-clone/core-unit/Unit';
import { Unload } from '@civ-clone/library-unit/Actions';
import cityImprovementRules from '@civ-clone/civ1-city-improvement/registerRules';
import cityRules from '@civ-clone/civ1-city/registerRules';
import { createDependencies } from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { createMemory } from '@civ-clone/base-strategy-ai/lib/Memory';
import { dependenciesFor } from '../registerStrategies';
import { expect } from 'chai';
import { ferryShipFor } from '../lib/City/explorerShip';
import governmentRules from '@civ-clone/civ1-government/registerRules';
import {
  dropPassenger,
  INVADERS,
  invasionTargets,
  isFerrying,
  overseasStateFor,
  planGarrison,
  planInvasion,
  planPassenger,
  reachesOverseas,
  settlesOverseas,
  shareOfTile,
  travel,
} from '../lib/Unit/overseas';
import civ1Knowledge from '../lib/Civ1/knowledge';
import ferry from '../lib/Unit/ferry';
import simpleRLELoader from '@civ-clone/simple-world-generator/tests/lib/simpleRLELoader';
import unitRules from '@civ-clone/civ1-unit/registerRules';
import unloadTransport, {
  freeLanding,
  landsOn,
  landingsAfterUnload,
} from '../lib/Unit/unloadTransport';
import { ActiveUnit } from '@civ-clone/civ1-unit/PlayerActions';
import TravelOverseas from '../Strategies/Unit/TravelOverseas';
import WorkerTurn from '../Strategies/Unit/WorkerTurn';
import worldRules from '@civ-clone/civ1-world/registerRules';

// Two islands, A at x 0-3 and B at x 6-8, 5 tall. The sea at x 4 touches only A, at x 5 only B, and at x 9 both (the map
//  wraps). The player's port is on A's coast at (3, 2).
const setUp = async () => {
  const game = new Game();

  game.availableGovernments.register(Despotism);
  game.availableCityBuildItems.register(
    ...([Warrior, Trireme] as unknown as IBuildable[])
  );

  cityRules(game);
  cityImprovementRules(game);
  governmentRules(game);
  unitRules(game);
  worldRules(game);

  const world = await simpleRLELoader(game.rules, game.terrainFeatures)(
      '4G2O3G1O'.repeat(5),
      5,
      10
    ),
    player = new Player(game.rules);

  const research = new PlayerResearch(player, game.advances, game.rules);

  game.playerResearch.register(research);
  // For Triremes.
  research.addAdvance(MapMaking);
  game.playerWorlds.register(new PlayerWorld(player, world));
  game.playerWorlds.getByPlayer(player).register(...world.entries());
  game.playerGovernments.getByPlayer(player).set(new Despotism());

  const port = new City(
    player,
    world.get(3, 2),
    '',
    game.rules,
    game.workedTiles
  );

  port.yields = () => [new Production(10)];

  const dependencies = createDependencies(dependenciesFor(game)),
    memory = createMemory(),
    trireme = (x: number, y: number): Unit =>
      new Trireme(null, player, world.get(x, y), game.rules, game.transports);

  return { dependencies, game, memory, player, port, trireme, world };
};

describe('overseas (civ-clone/web-renderer#211, #374)', (): void => {
  it('sends a unit to a target on another island, from the port nearest it, and not to one on its own', async (): Promise<void> => {
    const { dependencies, game, memory, player, port, trireme, world } =
        await setUp(),
      explorer = new Warrior(null, player, world.get(1, 1), game.rules);

    trireme(4, 2);

    expect(
      planPassenger(dependencies, player, memory, explorer, 'explorer', [
        world.get(0, 0),
      ])
    ).null;

    const passenger = planPassenger(
      dependencies,
      player,
      memory,
      explorer,
      'explorer',
      [world.get(0, 0), world.get(7, 2)]
    );

    expect(passenger?.target).equal(world.get(7, 2));
    expect(passenger?.port).equal(port);
  });

  it('boards a transport alongside its port, and waits in port without one', async (): Promise<void> => {
    const { dependencies, game, memory, player, trireme, world } =
        await setUp(),
      explorer = new Warrior(null, player, world.get(3, 2), game.rules),
      ship = trireme(4, 0),
      passenger = planPassenger(
        dependencies,
        player,
        memory,
        explorer,
        'explorer',
        [world.get(7, 2)]
      )!;

    // The ship isn't alongside: it waits.
    expect(travel(dependencies, player, memory, explorer, passenger)).true;
    expect(game.transports.hasUnit(explorer)).false;
    expect(passenger.since).not.null;

    explorer.moves().set(1);
    explorer.setActive(true);
    ship.setTile(world.get(4, 2));

    expect(travel(dependencies, player, memory, explorer, passenger)).true;
    expect(game.transports.hasUnit(explorer)).true;
  });

  it("unloads passengers only beside their target's island", async (): Promise<void> => {
    const { dependencies, game, memory, player, trireme, world } =
        await setUp(),
      explorer = new Warrior(null, player, world.get(3, 2), game.rules),
      ship = trireme(4, 2) as Unit & { stow(unit: Unit): boolean },
      passenger = planPassenger(
        dependencies,
        player,
        memory,
        explorer,
        'explorer',
        [world.get(7, 2)]
      )!,
      unloadAt = (x: number) => {
        ship.setTile(world.get(x, 2));
        ship.moves().set(1);
        ship.setActive(true);

        return unloadTransport(
          dependencies,
          memory,
          ship,
          ship.tile(),
          ship.actions().find((action) => action instanceof Unload) as
            | Unload
            | undefined
        );
      };

    ship.stow(explorer);
    overseasStateFor(memory).origins.set(explorer, new Set([world.get(3, 2)]));

    expect(passenger.target).equal(world.get(7, 2));
    expect(unloadAt(4)).false;
    expect(unloadAt(5)).true;
    expect(overseasStateFor(memory).passengers.has(explorer)).false;
  });

  it("doesn't unload where every landing beside its target is another player's (civ-clone/web-renderer#1606)", async (): Promise<void> => {
    const { dependencies, game, memory, player, trireme, world } =
        await setUp(),
      rival = new Player(game.rules),
      explorer = new Warrior(null, player, world.get(3, 2), game.rules),
      ship = trireme(5, 2) as Unit & { stow(unit: Unit): boolean },
      unload = () => {
        ship.moves().set(1);
        ship.setActive(true);

        return unloadTransport(
          dependencies,
          memory,
          ship,
          ship.tile(),
          ship.actions().find((action) => action instanceof Unload) as
            | Unload
            | undefined
        );
      };

    planPassenger(dependencies, player, memory, explorer, 'explorer', [
      world.get(7, 2),
    ]);
    ship.stow(explorer);
    overseasStateFor(memory).origins.set(explorer, new Set([world.get(3, 2)]));

    game.playerWorlds.register(new PlayerWorld(rival, world));

    // The three squares of the target's island beside the ship: a rival's units on two, its empty city on the third.
    const guards = [world.get(6, 1), world.get(6, 3)].map(
        (tile) => new Warrior(null, rival, tile, game.rules)
      ),
      city = new City(rival, world.get(6, 2), '', game.rules, game.workedTiles);

    game.units.register(...guards);
    game.cities.register(city);

    expect(unload()).false;
    expect(game.transports.hasUnit(explorer)).true;

    // Nor with cargo it knows nothing about: no plan, and no landmass it set out from.
    dropPassenger(memory, explorer);
    overseasStateFor(memory).origins.delete(explorer);

    expect(unload()).false;

    // One square freed: it lands.
    game.units.unregister(guards[0]);

    expect(unload()).true;
  });

  describe('cargo bound elsewhere (civ-clone/web-renderer#1620)', (): void => {
    const unloadHere = async (x: number) => {
      const setup = await setUp(),
        { dependencies, game, player, trireme, world } = setup,
        memory = dependencies.memoryRegistry.memoryFor(player),
        ship = trireme(x, 2) as Unit & { stow(unit: Unit): boolean },
        warrior = (): Unit =>
          new Warrior(null, player, world.get(3, 2), game.rules),
        // Aboard, as a unit that boarded is: on the ship's square.
        board = (...units: Unit[]): void =>
          units.forEach((unit: Unit): void => {
            unit.setTile(ship.tile());
            ship.stow(unit);
          }),
        unloaded = (): boolean => {
          ship.moves().set(1);
          ship.setActive(true);

          return unloadTransport(
            dependencies,
            memory,
            ship,
            ship.tile(),
            ship.actions().find((action) => action instanceof Unload) as
              | Unload
              | undefined
          );
        },
        // The unit's own turn at sea, after the unload has woken it.
        turn = async (unit: Unit): Promise<void> => {
          await new TravelOverseas(dependencies, civ1Knowledge).attempt(
            new ActiveUnit(player, unit)
          );
        };

      return { ...setup, board, memory, ship, turn, unloaded, warrior };
    };

    it("lands only the passengers bound for the coast it's beside, and the rest keep their plans aboard", async (): Promise<void> => {
      const {
          board,
          dependencies,
          game,
          memory,
          player,
          turn,
          unloaded,
          warrior,
          world,
        } = await unloadHere(5),
        here = warrior(),
        elsewhere = warrior();

      planPassenger(dependencies, player, memory, here, 'explorer', [
        world.get(7, 2),
      ]);
      // Bound for the island it set out from: a plan `planPassenger` wouldn't make, but one aboard for a coast the ship
      //  isn't beside.
      overseasStateFor(memory).passengers.set(elsewhere, {
        ...overseasStateFor(memory).passengers.get(here)!,
        target: world.get(1, 2),
      });
      board(here, elsewhere);

      expect(overseasStateFor(memory).passengers.has(elsewhere)).true;
      expect(unloaded()).true;
      expect(overseasStateFor(memory).passengers.has(here)).false;
      expect(overseasStateFor(memory).passengers.has(elsewhere)).true;
      expect(landingsAfterUnload(dependencies, elsewhere)!.length).to.equal(0);
      // Asleep aboard again.
      expect(elsewhere.active()).false;
      // The ship waits while the passenger bound here is still aboard.
      expect(unloaded()).true;

      await turn(here);
      await turn(elsewhere);

      expect(here.tile().x()).to.equal(6);
      expect(game.transports.hasUnit(here)).false;
      expect(elsewhere.tile() === world.get(5, 2)).true;
      expect(game.transports.hasUnit(elsewhere)).true;
      // Once it's ashore, the one staying aboard doesn't keep the ship for the rest of the turn.
      expect(unloaded()).false;
    });

    it("counts the player's own city as a free landing, and not another player's city or units (freeLanding, which unloading and the ferry share)", async (): Promise<void> => {
      const { dependencies, game, player, port, world } = await unloadHere(5),
        rival = new Player(game.rules);

      game.playerWorlds.register(new PlayerWorld(rival, world));
      game.cities.register(
        port,
        new City(rival, world.get(7, 2), '', game.rules, game.workedTiles)
      );
      game.units.register(
        new Warrior(null, rival, world.get(7, 3), game.rules)
      );

      expect(
        [port.tile(), world.get(7, 1), world.get(7, 2), world.get(7, 3)].map(
          (tile) => freeLanding(dependencies, player, tile)
        )
      ).to.deep.equal([true, true, false, false]);
    });

    it("doesn't make for a shore its passengers can't step on to (civ-clone/web-renderer#1620)", async (): Promise<void> => {
      const {
          board,
          dependencies,
          game,
          memory,
          player,
          ship,
          warrior,
          world,
        } = await unloadHere(4),
        explorer = warrior();

      planPassenger(dependencies, player, memory, explorer, 'explorer', [
        world.get(7, 2),
      ]);
      board(explorer);
      // The target's island, seen from the only sea the ship can reach: closed to land units.
      dependencies.ruleRegistry.register(
        new CanEnter(
          new Criterion((unit: Unit, to: Tile): boolean => to.x() === 6),
          new Effect((): boolean => false)
        )
      );
      ship.setActive(true);

      expect(await ferry(dependencies, player, memory, civ1Knowledge, ship))
        .false;
      expect(ship.tile() === world.get(4, 2)).true;
      expect(overseasStateFor(memory).passengers.has(explorer)).false;
      expect(game.transports.hasUnit(explorer)).true;
    });

    it("doesn't unload beside, nor make for, a shore its cargo's routes go round, such as a treaty partner's borders", async (): Promise<void> => {
      const {
          board,
          dependencies,
          memory,
          player,
          ship,
          unloaded,
          warrior,
          world,
        } = await unloadHere(5),
        explorer = warrior();

      planPassenger(dependencies, player, memory, explorer, 'explorer', [
        world.get(7, 2),
      ]);
      board(explorer);
      expect(landsOn(dependencies, explorer, world.get(6, 2), world.get(5, 2)))
        .true;
      // The target's island, which a partner holds.
      dependencies.ruleRegistry.register(
        new Impassable(
          new Criterion(
            (unit: Unit, to: Tile): boolean => to.x() >= 6 && to.x() <= 8
          ),
          new Effect((): boolean => true)
        )
      );
      ship.setActive(true);

      expect(landsOn(dependencies, explorer, world.get(6, 2), world.get(5, 2)))
        .false;
      expect(unloaded()).false;
      // With nowhere to land, it gives up its plan rather than ride for ever.
      expect(await ferry(dependencies, player, memory, civ1Knowledge, ship))
        .false;
      expect(overseasStateFor(memory).passengers.has(explorer)).false;
    });

    it("doesn't make for a shore past water its routes go round, such as a treaty partner's strait", async (): Promise<void> => {
      const { board, dependencies, memory, player, ship, warrior, world } =
          await unloadHere(4),
        explorer = warrior();

      planPassenger(dependencies, player, memory, explorer, 'explorer', [
        world.get(7, 2),
      ]);
      board(explorer);

      // The sea beside the target's island: reached by sea, but by no route once a partner holds it.
      expect(routableTiles(ship, dependencies.ruleRegistry)).to.eql(
        reachableTiles(ship)
      );
      dependencies.ruleRegistry.register(
        new Impassable(
          new Criterion(
            (unit: Unit, to: Tile): boolean =>
              to.isWater() && (to.x() === 5 || to.x() === 9)
          ),
          new Effect((): boolean => true)
        )
      );

      expect(
        routableTiles(ship, dependencies.ruleRegistry)!.has(world.get(5, 2))
      ).false;
      expect(reachableTiles(ship)!.has(world.get(5, 2))).true;

      ship.moves().set(3);
      ship.setActive(true);

      // It gives the plan up rather than wait for a way there.
      expect(await ferry(dependencies, player, memory, civ1Knowledge, ship))
        .false;
      expect(overseasStateFor(memory).passengers.has(explorer)).false;
    });

    it('lets passengers that can land nowhere near their target go ashore back home, rather than ride for ever', async (): Promise<void> => {
      const {
          board,
          dependencies,
          memory,
          player,
          ship,
          unloaded,
          warrior,
          world,
        } = await unloadHere(4),
        explorer = warrior();

      planPassenger(dependencies, player, memory, explorer, 'explorer', [
        world.get(7, 2),
      ]);
      board(explorer);
      overseasStateFor(memory).origins.set(
        explorer,
        new Set(
          [0, 1, 2, 3].flatMap((x) =>
            [0, 1, 2, 3, 4].map((y) => world.get(x, y))
          )
        )
      );
      // The whole of the target's island is closed to land units.
      dependencies.ruleRegistry.register(
        new CanEnter(
          new Criterion(
            (unit: Unit, to: Tile): boolean => to.x() >= 6 && to.x() <= 8
          ),
          new Effect((): boolean => false)
        )
      );
      ship.setActive(true);

      expect(await ferry(dependencies, player, memory, civ1Knowledge, ship))
        .false;
      expect(overseasStateFor(memory).passengers.has(explorer)).false;
      expect(overseasStateFor(memory).origins.has(explorer)).false;
      // Beside its own island, it's unloaded there.
      expect(unloaded()).true;
      expect(landingsAfterUnload(dependencies, explorer)!.length).above(0);
    });

    it('keeps cargo bound elsewhere asleep in port, so the ship carries it off and leaves the rest', async (): Promise<void> => {
      const {
          board,
          dependencies,
          game,
          memory,
          player,
          port,
          ship,
          unloaded,
          warrior,
          world,
        } = await unloadHere(3),
        kept = warrior(),
        lander = warrior();

      game.cities.register(port);
      planPassenger(dependencies, player, memory, kept, 'explorer', [
        world.get(7, 2),
      ]);
      board(kept, lander);
      // Set out from the other island: this one is new to it.
      overseasStateFor(memory).origins.set(
        lander,
        new Set(
          [6, 7, 8].flatMap((x) => [0, 1, 2, 3, 4].map((y) => world.get(x, y)))
        )
      );

      expect(unloaded()).true;
      expect(kept.active()).false;
      expect(landingsAfterUnload(dependencies, kept)!.length).to.equal(0);

      ship.moves().set(3);
      ship.setActive(true);
      ship.action(
        ship
          .actions(world.get(4, 2))
          .find((action) => action.constructor.name === 'Move')!
      );

      expect(ship.tile() === world.get(4, 2)).true;
      expect(game.transports.hasUnit(kept)).true;
      expect(game.transports.hasUnit(lander)).false;
      expect(lander.tile() === port.tile()).true;
    });

    it('lands cargo with no plan only away from the island it set out from, where the ship touches both', async (): Promise<void> => {
      const {
          board,
          dependencies,
          game,
          memory,
          turn,
          unloaded,
          warrior,
          world,
        } = await unloadHere(9),
        cargo = warrior();

      board(cargo);

      overseasStateFor(memory).origins.set(
        cargo,
        new Set(
          [0, 1, 2, 3].flatMap((x) => [1, 2, 3].map((y) => world.get(x, y)))
        )
      );

      expect(unloaded()).true;
      expect(
        landingsAfterUnload(dependencies, cargo)!.map((tile) => tile.x())
      ).to.deep.equal([8, 8, 8]);
      // Kept until it's ashore, in case it can't step off this turn.
      expect(overseasStateFor(memory).origins.has(cargo)).true;

      // Next turn, the unload forgotten: still not back home.
      game.turn.increment();
      cargo.moves().set(1);
      cargo.setActive(true);

      expect(landingsAfterUnload(dependencies, cargo)).null;

      await turn(cargo);

      expect(cargo.tile().x()).to.equal(8);
      expect(game.transports.hasUnit(cargo)).false;
      expect(overseasStateFor(memory).origins.has(cargo)).false;
    });
  });

  it('unloads a transport once a turn, and keeps it in port for the turn while its cargo is aboard', async (): Promise<void> => {
    const { dependencies, game, memory, player, trireme, world } =
        await setUp(),
      explorer = new Warrior(null, player, world.get(3, 2), game.rules),
      ship = trireme(5, 2) as Unit & { stow(unit: Unit): boolean },
      unload = () => {
        ship.moves().set(1);
        ship.setActive(true);
        ship.stow(explorer);

        return unloadTransport(
          dependencies,
          memory,
          ship,
          ship.tile(),
          ship.actions().find((action) => action instanceof Unload) as
            | Unload
            | undefined
        );
      };

    // Cargo from before a load goes ashore anywhere it hasn't just come from.
    expect(unload()).true;
    // Asked again with the cargo still aboard, it stays put for the turn rather than unload it again.
    expect(unload()).true;
    expect(ship.moves().value()).to.equal(0);

    game.turn.increment();

    expect(unload()).true;
  });

  it('builds a transport in a port where passengers have waited, unless one is free', async (): Promise<void> => {
    const { dependencies, game, memory, player, port, trireme, world } =
        await setUp(),
      explorer = new Warrior(null, player, world.get(3, 2), game.rules),
      ship = trireme(5, 0);

    overseasStateFor(memory).passengers.set(explorer, {
      target: world.get(7, 2),
      role: 'explorer',
      port,
      since: 0,
    });

    game.turn.increment();
    game.turn.increment();

    // An empty transport is free to come.
    expect(ferryShipFor(dependencies, player, memory, port)).null;

    game.units.unregister(ship);

    expect(ferryShipFor(dependencies, player, memory, port)).equal(Trireme);

    // A Carrier's room is for aircraft: it's no room for passengers (M2b).
    const carrier = new Carrier(null, player, world.get(5, 0), game.rules);

    game.units.register(carrier);

    expect(carrier.hasCapacity()).true;
    expect(ferryShipFor(dependencies, player, memory, port)).equal(Trireme);
  });

  it('sends a defender to a city on another island that is short of defenders, one at a time (#441)', async (): Promise<void> => {
    const { dependencies, game, memory, player, trireme, world } =
        await setUp(),
      defender = new Warrior(null, player, world.get(1, 1), game.rules),
      another = new Warrior(null, player, world.get(1, 2), game.rules),
      island = new City(
        player,
        world.get(7, 2),
        '',
        game.rules,
        game.workedTiles
      );

    trireme(4, 2);

    const passenger = planGarrison(
      dependencies,
      civ1Knowledge,
      player,
      memory,
      defender
    );

    expect(passenger?.role).equal('garrison');
    expect(passenger?.target === island.tile()).true;
    // That city has one on its way.
    expect(planGarrison(dependencies, civ1Knowledge, player, memory, another))
      .null;
  });

  it('counts a transport as ferrying while it has cargo or ferried last turn (#440)', async (): Promise<void> => {
    const { dependencies, game, memory, player, trireme, world } =
        await setUp(),
      ship = trireme(4, 2) as Unit & { stow(unit: Unit): boolean };

    expect(isFerrying(dependencies, memory, ship)).false;

    overseasStateFor(memory).ferried.set(ship, dependencies.turn.value());

    expect(isFerrying(dependencies, memory, ship)).true;

    game.turn.increment();
    game.turn.increment();

    expect(isFerrying(dependencies, memory, ship)).false;

    ship.stow(new Warrior(null, player, world.get(3, 2), game.rules));

    expect(isFerrying(dependencies, memory, ship)).true;
  });

  describe('invasions (#374)', (): void => {
    // An enemy with an undefended city on island B, and the units' power counted as their attack and defence.
    const withEnemy = async () => {
      const setup = await setUp(),
        { game, world } = setup,
        enemy = new Player(game.rules);

      game.rules.register(
        new MilitaryStrength(
          new Effect((unit: Unit) => ({
            attack: unit.attack().value(),
            defence: unit.defence().value(),
          }))
        )
      );
      game.playerWorlds.register(new PlayerWorld(enemy, world));

      const city = new City(
        enemy,
        world.get(7, 2),
        '',
        game.rules,
        game.workedTiles
      );

      setup.trireme(4, 2);

      return { ...setup, city, enemy };
    };

    it("sends an attacker for an enemy's city on another island", async (): Promise<void> => {
      const { city, dependencies, game, memory, player, world } =
          await withEnemy(),
        horseman = new Horseman(null, player, world.get(1, 1), game.rules),
        passenger = planInvasion(dependencies, player, memory, horseman);

      expect(passenger?.role).equal('invader');
      expect(passenger?.target === city.tile()).true;
    });

    it('leaves alone a city of a player at peace, or one too strong there', async (): Promise<void> => {
      const atPeace = await withEnemy();

      atPeace.game.interactions.register(
        new Peace(
          atPeace.player,
          atPeace.enemy,
          new Never(),
          atPeace.game.rules
        )
      );

      expect(
        planInvasion(
          atPeace.dependencies,
          atPeace.player,
          atPeace.memory,
          new Horseman(
            null,
            atPeace.player,
            atPeace.world.get(1, 1),
            atPeace.game.rules
          )
        )
      ).null;

      const strong = await withEnemy();

      for (let i = 0; i < 3; i++) {
        new Warrior(
          strong.city,
          strong.enemy,
          strong.city.tile(),
          strong.game.rules
        );
      }

      expect(
        planInvasion(
          strong.dependencies,
          strong.player,
          strong.memory,
          new Horseman(
            null,
            strong.player,
            strong.world.get(1, 1),
            strong.game.rules
          )
        )
      ).null;
    });

    it('drops its plan for a city, and makes no other, once the rival there is too strong (#2493)', async (): Promise<void> => {
      const { city, dependencies, enemy, game, memory, player, world } =
          await withEnemy(),
        [going, staying] = [0, 1].map(
          (y: number): Unit =>
            new Horseman(null, player, world.get(1, y), game.rules)
        );

      expect(
        planInvasion(dependencies, player, memory, going)?.target ===
          city.tile()
      ).true;

      // It's still the player's rival this turn, as that's settled once a turn, but not a weak one.
      for (let i = 0; i < 6; i++) {
        new Warrior(city, enemy, city.tile(), game.rules);
      }

      expect(planInvasion(dependencies, player, memory, going)).null;
      expect(overseasStateFor(memory).passengers.has(going)).false;
      expect(planInvasion(dependencies, player, memory, staying)).null;
    });

    it('targets no destroyed city (#1163)', async (): Promise<void> => {
      const { city, dependencies, enemy, game, memory, player, world } =
          await withEnemy(),
        // A second city of the enemy's on island B, still standing, keeps it the rival.
        standing = new City(
          enemy,
          world.get(7, 4),
          '',
          game.rules,
          game.workedTiles
        ),
        horseman = new Horseman(null, player, world.get(1, 1), game.rules);

      expect(invasionTargets(dependencies, player, horseman)).length(2);

      city.destroy();

      const targets = invasionTargets(dependencies, player, horseman);

      expect(targets).length(1);
      expect(targets[0] === standing.tile()).true;
      expect(
        planInvasion(dependencies, player, memory, horseman)?.target ===
          standing.tile()
      ).true;

      standing.destroy();

      expect(invasionTargets(dependencies, player, horseman)).length(0);
      expect(planInvasion(dependencies, player, memory, horseman)).null;
    });

    it('sends up to INVADERS invaders for the same city, and not a defender', async (): Promise<void> => {
      const { dependencies, game, memory, player, world } = await withEnemy(),
        invaders = Array.from(
          { length: INVADERS + 1 },
          (value: unknown, i: number): Unit =>
            new Horseman(null, player, world.get(i % 4, i % 5), game.rules)
        );

      expect(
        invaders.map(
          (unit: Unit): boolean =>
            planInvasion(dependencies, player, memory, unit) !== null
        )
      ).eql([...Array(INVADERS).fill(true), false]);
      expect(
        planInvasion(
          dependencies,
          player,
          memory,
          new Warrior(null, player, world.get(1, 1), game.rules)
        )
      ).null;
    });

    it('sends whatever the rule set says is for attacking', async (): Promise<void> => {
      const { dependencies, game, memory, player, world } = await withEnemy(),
        unit = new Warrior(null, player, world.get(1, 1), game.rules);

      game.rules.register(new Attacker(new Effect(() => true)));
      expect(planInvasion(dependencies, player, memory, unit)).not.null;
    });
  });

  it('sails a transport out of its port city to the sea beside it, where passengers can board', async (): Promise<void> => {
    const { dependencies, game, memory, player, port, trireme, world } =
        await setUp(),
      explorer = new Warrior(null, player, world.get(3, 2), game.rules),
      ship = trireme(3, 2);

    planPassenger(dependencies, player, memory, explorer, 'explorer', [
      world.get(7, 2),
    ])!.since = 0;
    ship.setActive(true);

    expect(await ferry(dependencies, player, memory, civ1Knowledge, ship)).true;
    expect(ship.tile().isWater()).true;
    expect(ship.tile().isNeighbourOf(port.tile())).true;
  });

  it("sends overseas the share of founders its leader's OverseasSettlers says, once home is filling up", async (): Promise<void> => {
    const { dependencies, game, memory, player, world } = await setUp(),
      settlers = Array.from(
        { length: 40 },
        (_, index: number): Unit =>
          // Ids of its own, as the share is picked by id: otherwise it follows how many units the tests before made.
          Object.assign(
            new Settlers(null, player, world.get(1, 1), game.rules),
            { id: (): string => `Settlers-${index}` }
          )
      ),
      share = (): number =>
        settlers.filter((unit: Unit): boolean =>
          settlesOverseas(dependencies, player, memory, unit)
        ).length;

    expect(share()).equal(0);

    game.rules.register(new OverseasSettlers(new Effect(() => 0.5)));

    expect(share()).within(10, 30);

    // Not while home has plenty of room.
    memory.targets.goodSitesForCities.push(
      ...[0, 1, 2, 3, 4, 5].map((y: number) => world.get(y % 4, y % 5))
    );

    expect(share()).equal(0);
    expect(
      settlesOverseas(
        dependencies,
        player,
        memory,
        new Warrior(null, player, world.get(1, 1), game.rules)
      )
    ).false;
  });

  describe('a seafarer, with room left at home (civ-clone/web-renderer#2361)', (): void => {
    // Leaders whose every founder may go early, with `room` more sites than usual still at home.
    const seafarer = async () => {
      const the = await setUp(),
        { dependencies, game, player, world } = the,
        room = { sites: 0 },
        foundAt = (...at: [number, number][]): void =>
          at.forEach(([x, y]): void => {
            const city = new City(
              player,
              world.get(x, y),
              '',
              game.rules,
              game.workedTiles
            );

            if (!game.cities.includes(city)) {
              game.cities.register(city);
            }
          }),
        // The player's own, which the strategies read too.
        memory = dependencies.memoryRegistry.memoryFor(player),
        goesFrom = (x: number, y: number): boolean =>
          settlesOverseas(
            dependencies,
            player,
            memory,
            new Settlers(null, player, world.get(x, y), game.rules)
          );

      if (!game.cities.includes(the.port)) {
        game.cities.register(the.port);
      }

      game.rules.register(
        new OverseasSettlers(new Effect(() => 1)),
        new OverseasRoom(new Effect(() => room.sites))
      );

      return { ...the, foundAt, goesFrom, memory, room };
    };

    it('sends founders overseas once it has three cities', async (): Promise<void> => {
      const { foundAt, goesFrom, memory, room, world } = await seafarer();

      // Six sites at home: as many as count as plenty.
      memory.targets.goodSitesForCities.push(
        ...[0, 1, 2, 3, 4, 5].map((y: number) => world.get(y % 4, y % 5))
      );
      room.sites = 1;
      foundAt([0, 0]);

      expect(goesFrom(1, 1)).false;

      foundAt([0, 4]);

      expect(goesFrom(1, 1)).true;

      // Nor with more room than that.
      memory.targets.goodSitesForCities.push(world.get(2, 3));

      expect(goesFrom(1, 1)).false;

      room.sites = 0;

      expect(goesFrom(1, 1)).false;
    });

    it("doesn't wait to have explored home, as others do", async (): Promise<void> => {
      const { foundAt, game, goesFrom, memory, player, room, world } =
          await seafarer(),
        known = new PlayerWorld(player, world),
        unseen = world.get(1, 3);

      foundAt([0, 0], [0, 4]);
      known.register(
        ...world.entries().filter((tile: Tile): boolean => tile !== unseen)
      );
      game.playerWorlds.unregister(game.playerWorlds.getByPlayer(player));
      game.playerWorlds.register(known);
      memory.targets.landTilesToExplore.push(unseen);

      expect(goesFrom(1, 1)).false;

      room.sites = 1;

      expect(goesFrom(1, 1)).true;
    });

    it('founds where it lands, beside a colony with a port, rather than sail home again', async (): Promise<void> => {
      const {
          dependencies,
          foundAt,
          game,
          goesFrom,
          memory,
          player,
          room,
          trireme,
          world,
        } = await seafarer(),
        site = world.get(8, 4),
        landed = new Settlers(null, player, site, game.rules);

      game.pathFinders.register(BasePathFinder);
      foundAt([0, 0], [0, 4], [6, 2]);
      trireme(5, 2);
      room.sites = 100;
      memory.targets.goodSitesForCities.push(site, world.get(1, 2));

      expect(goesFrom(1, 1)).true;
      expect(goesFrom(8, 4)).false;

      await new WorkerTurn(dependencies, civ1Knowledge).attempt(
        new ActiveUnit(player, landed)
      );

      expect(overseasStateFor(memory).passengers.has(landed)).false;
      expect(landed.tile()).equal(site);
      expect(landed.destroyed() || landed.busy() !== null).true;
    });

    it("doesn't send a founder that has sailed already out early again", async (): Promise<void> => {
      const {
          dependencies,
          foundAt,
          game,
          memory,
          player,
          port,
          room,
          trireme,
          world,
        } = await seafarer(),
        founder = new Settlers(null, player, port.tile(), game.rules),
        goes = (): boolean =>
          settlesOverseas(dependencies, player, memory, founder);

      foundAt([0, 0], [0, 4]);
      room.sites = 100;
      trireme(4, 2);

      expect(goes()).true;

      const passenger = planPassenger(
        dependencies,
        player,
        memory,
        founder,
        'founder',
        [world.get(6, 2)]
      )!;

      // Not for its plan alone: only once it's aboard.
      expect(goes()).true;
      expect(travel(dependencies, player, memory, founder, passenger)).true;
      expect(founder.tile()).equal(world.get(4, 2));

      // Home again, its site taken.
      dropPassenger(memory, founder);
      founder.setTile(port.tile());

      expect(goes()).false;

      // As anybody else's does again, with no liking for the sea.
      room.sites = 0;

      expect(goes()).true;
    });

    it('has no homeland to leave while no landmass has most of its cities', async (): Promise<void> => {
      const { foundAt, goesFrom, memory, room, world } = await seafarer();

      room.sites = 100;
      // Plenty on both.
      [0, 1, 2, 6, 7, 8].forEach((x: number): void => {
        memory.targets.goodSitesForCities.push(
          world.get(x, 1),
          world.get(x, 3)
        );
      });
      foundAt([0, 0], [0, 4], [6, 0], [6, 2]);

      expect([goesFrom(1, 1), goesFrom(8, 4)]).eql([true, false]);

      foundAt([6, 4]);

      expect([goesFrom(1, 1), goesFrom(8, 4)]).eql([false, false]);
    });
  });

  it("leaves at home the founders of the cities a leader who stays ashore won't send, once it has three (civ-clone/web-renderer#2361)", async (): Promise<void> => {
    const { dependencies, game, player, port, world } = await setUp(),
      cities = [
        port,
        ...[
          [0, 0],
          [0, 4],
        ].map(
          ([x, y]): City =>
            new City(player, world.get(x, y), '', game.rules, game.workedTiles)
        ),
      ],
      sending = (): number =>
        cities.filter((city: City): boolean =>
          reachesOverseas(dependencies, player, city)
        ).length;

    cities.forEach((city: City): void => {
      if (!game.cities.includes(city)) {
        game.cities.register(city);
      }
    });

    expect(sending()).equal(3);

    let reach = 0;

    game.rules.register(new OverseasReach(new Effect(() => reach)));

    expect(sending()).equal(0);
    // Nothing holds back a founder with no city.
    expect(reachesOverseas(dependencies, player, null)).true;

    reach = 1;

    expect(sending()).equal(3);

    // A player with fewer cities isn't held to a small island.
    reach = 0;
    game.cities.unregister(cities[2]);

    expect(sending()).equal(3);
  });

  it('spreads the cities that send founders overseas evenly over the map (civ-clone/web-renderer#2361)', (): void => {
    const columns = [...Array(80).keys()],
      rows = [...Array(50).keys()],
      sent = (x: number, y: number): boolean => shareOfTile(x, y) < 25,
      share = (tiles: boolean[]): number =>
        tiles.filter(Boolean).length / tiles.length;

    expect(share(columns.flatMap((x) => rows.map((y) => sent(x, y))))).closeTo(
      0.25,
      0.03
    );

    // Nor all or none of any corner of it.
    [0, 20, 40, 60].forEach((left) =>
      [0, 25].forEach((top) =>
        expect(
          share(
            columns
              .slice(left, left + 20)
              .flatMap((x) => rows.slice(top, top + 25).map((y) => sent(x, y)))
          )
        ).closeTo(0.25, 0.08)
      )
    );
  });
});
