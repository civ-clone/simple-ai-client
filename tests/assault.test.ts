// Attacking the shore from a ship, and taking an empty city from one (civ-clone/web-renderer#2109). Built on a small Civ1
//  game with battles fought in rounds, as Civ2's are, and a rule of the test's own that offers an attack from a ship to
//  units with a trait (Civ2's `Amphibious`): here a Catapult stands in for Marines.
import {
  Attack,
  CaptureCity,
  SneakAttack,
} from '@civ-clone/library-unit/Actions';
import {
  Bomber,
  Catapult,
  Horseman,
  Trireme,
  Warrior,
} from '@civ-clone/civ1-unit/Units';
import { Firepower, HitPoints } from '@civ-clone/core-unit/Yields';
import { assaultFor, hasAssaulted } from '../lib/Unit/assault';
import Action from '@civ-clone/core-unit/Action';
import ActionRule from '@civ-clone/core-unit/Rules/Action';
import { ActiveUnit } from '@civ-clone/civ1-unit/PlayerActions';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { Monarchy } from '@civ-clone/civ1-government/Governments';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Tile from '@civ-clone/core-world/Tile';
import TravelOverseas from '../Strategies/Unit/TravelOverseas';
import Unit from '@civ-clone/core-unit/Unit';
import UnitYield from '@civ-clone/core-unit/Rules/Yield';
import { Unload } from '@civ-clone/library-unit/Actions';
import Yield from '@civ-clone/core-yield/Yield';
import civ1Knowledge from '../lib/Civ1/knowledge';
import combatRoundsRules from '@civ-clone/base-combat-rounds/lib/combatRoundsRules';
import { expect } from 'chai';
import ferry from '../lib/Unit/ferry';
import { overseasStateFor } from '../lib/Unit/overseas';
import unitGame from './lib/unitGame';
import unloadTransport from '../lib/Unit/unloadTransport';

type Ship = Unit & { stow(unit: Unit): boolean };

// Two islands, A at x 0-3 and B at x 6-8, 5 tall, with sea at x 4-5 and x 9. The rival's city is on B's coast at (6, 2).
const setUp = async ({
  rounds = true,
  amphibious = true,
}: { rounds?: boolean; amphibious?: boolean } = {}) => {
  const setup = await unitGame('4G2O3G1O'.repeat(5), 5, 10, Monarchy),
    { dependencies, game, player, world } = setup,
    memory = dependencies.memoryRegistry.memoryFor(player),
    rival = new Player(game.rules);

  game.players.register(rival);
  game.playerWorlds.register(new PlayerWorld(rival, world));

  if (rounds) {
    game.rules.register(
      ...(
        [
          [HitPoints, 10],
          [Firepower, 1],
        ] as [typeof Yield, number][]
      ).map(
        ([YieldType, value]) =>
          new UnitYield(
            new Criterion(
              (unit: Unit, unitYield: Yield): boolean =>
                unitYield instanceof YieldType
            ),
            new Effect((unit: Unit, unitYield: Yield): void =>
              unitYield.set(value)
            )
          )
      ),
      ...combatRoundsRules({ ruleRegistry: game.rules }, { strengthScale: 8 })
    );
  }

  if (amphibious) {
    game.rules.register(
      new ActionRule(
        new Criterion(
          (unit: Unit, to: Tile, from: Tile = unit.tile()): boolean =>
            (unit instanceof Catapult || unit instanceof Bomber) &&
            unit.moves().value() > 0 &&
            from.isWater() &&
            to.isLand() &&
            to.isNeighbourOf(from) &&
            game.units
              .getByTile(to)
              .some((other: Unit): boolean => other.player() !== unit.player())
        ),
        new Effect(
          (unit: Unit, to: Tile, from: Tile = unit.tile()): Action =>
            (game.interactions
              .getByPlayers(player, rival)
              .some((interaction) => interaction instanceof Peace)
              ? // Civ2 offers the attack across a treaty too, as one that breaks it.
                new SneakAttack(from, to, unit, rival, game.rules, game.units)
              : new Attack(
                  from,
                  to,
                  unit,
                  game.rules,
                  game.units,
                  // The attacker wins every round.
                  () => 0.999
                )) as unknown as Action
        )
      )
    );
  }

  const ship = new Trireme(
      null,
      player,
      world.get(5, 2),
      game.rules,
      game.transports
    ) as unknown as Ship,
    city = new City(rival, world.get(6, 2), '', game.rules, game.workedTiles),
    guard = (x: number, y: number): Unit => {
      const unit = new Warrior(null, rival, world.get(x, y), game.rules);

      if (!game.units.includes(unit)) {
        game.units.register(unit);
      }

      return unit;
    },
    // Bound for the rival's city, asleep aboard the ship with its moves for the turn.
    board = (UnitType: new (...args: any[]) => Unit): Unit => {
      const unit = setup.addUnit(UnitType, 5, 2);

      ship.stow(unit);
      unit.setActive(false);
      unit.moves().set(unit.movement().value());
      overseasStateFor(memory).passengers.set(unit, {
        target: city.tile(),
        role: 'invader',
        port: city,
        since: 0,
      });

      return unit;
    },
    unload = (): boolean => {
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
    turn = (unit: Unit): Promise<boolean> =>
      new TravelOverseas(dependencies, civ1Knowledge).attempt(
        new ActiveUnit(player, unit)
      );

  if (!game.cities.includes(city)) {
    game.cities.register(city);
  }

  if (!game.units.includes(ship)) {
    game.units.register(ship);
  }

  return { ...setup, board, city, guard, memory, rival, ship, turn, unload };
};

// Every square of island B beside the ship at (5, 2) held by the rival.
const holdCoast = ({
  guard,
}: {
  guard: (x: number, y: number) => Unit;
}): Unit[] => [guard(6, 1), guard(6, 2), guard(6, 3)];

describe('attacking from a ship (civ-clone/web-renderer#2109)', (): void => {
  it('wakes a unit that can attack a coast held all along, which attacks once and stays aboard with its plan', async (): Promise<void> => {
    const setup = await setUp(),
      { board, dependencies, game, memory, ship, turn, unload } = setup,
      guards = holdCoast(setup),
      marine = board(Catapult);

    expect(unload()).true;
    expect(marine.active()).true;

    await turn(marine);

    expect(
      guards.filter((unit: Unit): boolean => unit.destroyed()).length
    ).equal(1);
    expect(marine.destroyed()).false;
    expect(marine.tile() === ship.tile()).true;
    expect(game.transports.hasUnit(marine)).true;
    expect(overseasStateFor(memory).passengers.has(marine)).true;
    expect(hasAssaulted(dependencies, marine)).true;

    // Its moves back, as another unload would give it: it doesn't attack again this turn, and the ship stays.
    marine.moves().set(1);

    expect(assaultFor(dependencies, memory, marine)).null;
    expect(unload()).true;
    expect(ship.tile().x()).equal(5);

    // Next turn it does, whether or not its ship is asked first.
    game.turn.increment();
    marine.moves().set(1);
    marine.setActive(true);

    await turn(marine);

    expect(
      guards.filter((unit: Unit): boolean => unit.destroyed()).length
    ).equal(2);
    expect(unload()).true;
  });

  it('leaves asleep a unit that is offered no attack from a ship, and one whose odds are poor', async (): Promise<void> => {
    const setup = await setUp(),
      { board, dependencies, memory, unload } = setup;

    holdCoast(setup);

    const horseman = board(Horseman);

    expect(assaultFor(dependencies, memory, horseman)).null;
    expect(unload()).false;
    expect(horseman.active()).false;

    const weak = await setUp();

    holdCoast(weak);

    const marine = weak.board(Catapult);

    marine.setDamage(9);

    expect(assaultFor(weak.dependencies, weak.memory, marine)).null;
    expect(weak.unload()).false;
  });

  it('keeps a peace: no attack that breaks it, and no empty city taken', async (): Promise<void> => {
    for (const held of [true, false]) {
      const setup = await setUp(),
        {
          board,
          city,
          dependencies,
          game,
          guard,
          memory,
          player,
          rival,
          unload,
        } = setup;

      // Held all along, or with the city empty between its neighbours.
      if (held) {
        holdCoast(setup);
      } else {
        guard(6, 1);
        guard(6, 3);
      }

      const unit = board(held ? Catapult : Horseman);

      expect(assaultFor(dependencies, memory, unit)).not.null;

      game.interactions.register(
        new Peace(player, rival, new Never(), game.rules)
      );

      // Still on offer: it's the computer player that leaves it.
      expect(
        unit
          .actions(city.tile())
          .some((action) =>
            held ? action instanceof SneakAttack : action instanceof CaptureCity
          )
      ).true;
      expect(assaultFor(dependencies, memory, unit)).null;
      expect(unload()).false;
    }
  });

  it("leaves aircraft aboard be: they've no shore they're meant for", async (): Promise<void> => {
    const setup = await setUp(),
      { board, city, dependencies, memory, unload } = setup;

    holdCoast(setup);

    const bomber = board(Bomber);

    overseasStateFor(memory).passengers.delete(bomber);

    expect(
      bomber.actions(city.tile()).some((action) => action instanceof Attack)
    ).true;
    expect(assaultFor(dependencies, memory, bomber)).null;
    expect(unload()).false;
    expect(bomber.moves().value()).equal(bomber.movement().value());
  });

  it('takes an empty city from the ship, with any unit that can, and its voyage is over', async (): Promise<void> => {
    const setup = await setUp(),
      { board, city, dependencies, guard, memory, player, turn, unload } =
        setup;

    guard(6, 1);
    guard(6, 3);

    const horseman = board(Horseman);

    expect(assaultFor(dependencies, memory, horseman) instanceof CaptureCity)
      .true;
    expect(unload()).true;

    await turn(horseman);

    expect(city.player() === player).true;
    expect(horseman.tile() === city.tile()).true;
    expect(overseasStateFor(memory).passengers.has(horseman)).false;
    expect(setup.game.transports.hasUnit(horseman)).false;
  });

  it("takes the city once another unit has beaten its last defender, and attacks nothing where it isn't bound", async (): Promise<void> => {
    const setup = await setUp(),
      { board, city, dependencies, memory, player, turn, unload, world } =
        setup,
      [, defender] = holdCoast(setup),
      marine = board(Catapult),
      second = board(Catapult),
      elsewhere = board(Catapult);

    overseasStateFor(memory).passengers.get(elsewhere)!.target = world.get(
      1,
      2
    );

    expect(assaultFor(dependencies, memory, elsewhere)).null;

    setup.game.units.unregister(
      ...setup.game.units
        .getByPlayer(setup.rival)
        .filter((unit: Unit): boolean => unit !== defender)
    );

    expect(unload()).true;
    expect(elsewhere.active()).false;

    await turn(marine);
    expect(defender.destroyed()).true;
    expect(city.player() === player).false;

    await turn(second);
    expect(city.player() === player).true;
  });

  it('sails for the water beside its target where it can attack it, and otherwise makes for no coast held all along', async (): Promise<void> => {
    const sail = async (amphibious: boolean, moves: number = 1) => {
      const setup = await setUp({ amphibious }),
        { board, city, dependencies, guard, memory, player, ship, world } =
          setup;

      [0, 1, 2, 3, 4].forEach((y: number): Unit => guard(6, y));

      const marine = board(Catapult);

      [ship, marine].forEach((unit: Unit): void =>
        unit.setTile(world.get(4, 4))
      );
      ship.moves().set(1);
      ship.setActive(true);
      marine.moves().set(moves);

      return {
        sailed: await ferry(
          dependencies,
          player,
          memory,
          civ1Knowledge,
          ship as unknown as Unit
        ),
        beside: ship.tile().isNeighbourOf(city.tile()),
        bound: overseasStateFor(memory).passengers.has(marine),
      };
    };

    expect(await sail(true)).deep.equal({
      sailed: true,
      beside: true,
      bound: true,
    });
    // With no moves left it can't be asked: the ship waits for next turn, and the unit stays bound for the city.
    expect(await sail(true, 0)).deep.equal({
      sailed: true,
      beside: false,
      bound: true,
    });
    // As before: nowhere to land, so the unit gives up its plan.
    expect(await sail(false)).deep.equal({
      sailed: false,
      beside: false,
      bound: false,
    });
  });

  it('has its ship wait for it one turn at most, when its odds have fallen and it is asked before the ship each turn', async (): Promise<void> => {
    const setup = await setUp(),
      { board, dependencies, game, guard, memory, player, ship, turn, unload } =
        setup;

    [0, 1, 2, 3, 4].forEach((y: number): Unit => guard(6, y));

    const marine = board(Catapult),
      waited: boolean[] = [];

    marine.setDamage(9);

    for (let turns = 0; turns < 4; turns++) {
      game.turn.increment();
      marine.setActive(true);
      marine.moves().set(1);

      await turn(marine);

      expect(marine.moves().value()).equal(0);
      expect(unload()).false;

      waited.push(
        await ferry(
          dependencies,
          player,
          memory,
          civ1Knowledge,
          ship as unknown as Unit
        )
      );
    }

    expect(waited).deep.equal([true, false, false, false]);
    expect(overseasStateFor(memory).passengers.has(marine)).false;
  });

  it('attacks nothing from a ship where a battle is a single roll (Civ1)', async (): Promise<void> => {
    const setup = await setUp({ rounds: false }),
      { board, dependencies, memory, unload } = setup;

    holdCoast(setup);

    const unit = board(Catapult);

    expect(assaultFor(dependencies, memory, unit)).null;
    expect(unload()).false;
  });
});
