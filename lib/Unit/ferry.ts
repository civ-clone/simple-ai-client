// Generic: a transport's turn as a ferry (civ-clone/web-renderer#211, #374), for `Strategies/Unit/Ferry`. With
//  passengers aboard, it sails, once they're all aboard, to the coast nearest their target and unloads them there
//  (`unloadTransport` unloads). Empty, it sails alongside a port where passengers are waiting (`lib/Unit/overseas`),
//  unless another transport is on its way there already. Otherwise it does nothing here, and goes on exploring, and
//  while it's ferrying the player may build another ship to explore with (civ-clone/web-renderer#440).
import {
  ESCORT_WAIT,
  MUSTER_WAIT,
  dropPassenger,
  invadersFor,
  musterWaited,
  isFounder,
  overseasStateFor,
  waitingAt,
} from './overseas';
import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Path from '@civ-clone/core-world-path/Path';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { continentOf } from '../City/explorers';
import { routableTiles } from './goesRound';
import { freeLanding, landsOn } from './unloadTransport';
import { hasAssaulted, isHeld, wouldAssault } from './assault';
import moveUnit from './moveUnit';
import { noOrders } from '@civ-clone/base-strategy-ai/lib/Unit/orders';
import { mayEnter } from '@civ-clone/base-strategy-ai/lib/Unit/reachable';

interface Ferry {
  cargo(): Unit[];
  hasCapacity(): boolean;
}

// The turn a transport took its first passenger aboard, so it doesn't wait for more for ever.
const loading = new WeakMap<Unit, number>();

// The water tile `ship`'s routes can reach (`routableTiles`) that's beside `landmass`, nearest `target`, if any: beside a tile its passengers can
//  step on to, with no other player's city or units on it (civ-clone/web-renderer#374), when `free` says so. That's
//  `unloadTransport`'s own `freeLanding`, so the player's own city counts, and the ship doesn't make for a coast where
//  its cargo won't be unloaded (civ-clone/web-renderer#1620).
const landingFor = (
  dependencies: Dependencies,
  ship: Unit,
  landmass: Set<Tile>,
  target: Tile,
  free: boolean = true,
  cargo: Unit[] = []
): Tile | null => {
  const reachable = routableTiles(ship, dependencies.ruleRegistry),
    // With cargo, a square one of them could step on to from the water (`landsOn`), so that it's unloaded there.
    isFree = (tile: Tile, from: Tile): boolean =>
      !free ||
      (cargo.length > 0
        ? cargo.some((unit: Unit): boolean =>
            landsOn(dependencies, unit, tile, from)
          )
        : freeLanding(dependencies, ship.player(), tile));

  return (
    [...(reachable ?? [])]
      .filter(
        (tile: Tile): boolean =>
          tile.isWater() &&
          tile
            .getNeighbours()
            .some(
              (neighbour: Tile): boolean =>
                landmass.has(neighbour) && isFree(neighbour, tile)
            ) &&
          // Not water the rules keep the ship out of (`CanEnter`, civ-clone/web-renderer#1897).
          mayEnter(ship, tile, dependencies.ruleRegistry)
      )
      .sort(
        (a: Tile, b: Tile): number =>
          a.distanceFrom(target) - b.distanceFrom(target) ||
          a.distanceFrom(ship.tile()) - b.distanceFrom(ship.tile())
      )[0] ?? null
  );
};

// The turn each ship last waited for its passengers to have their moves back (`ferryTurn`).
const held = new WeakMap<Unit, number>();

// The water beside `target` that `ship` can reach from which one of `cargo` would attack it, or take it if it's an empty
//  city (`lib/Unit/assault`), nearest the ship, if any. The original sends its troop ships to the enemy city itself, and
//  wakes everyone aboard beside it (OpenCiv2 `ai_orders_ship_goal_war`, `ai_orders_transport_unload`).
const assaultBerth = (
  dependencies: Dependencies,
  ship: Unit,
  target: Tile,
  cargo: Unit[]
): Tile | null => {
  // The cargo first: nearly always the answer is no, and what the ship can reach is a search of the whole sea.
  const berths = target
    .getNeighbours()
    .filter(
      (tile: Tile): boolean =>
        tile.isWater() &&
        cargo.some((unit: Unit): boolean =>
          wouldAssault(dependencies, unit, target, tile)
        )
    );

  if (berths.length === 0) {
    return null;
  }

  const reachable = routableTiles(ship, dependencies.ruleRegistry);

  return (
    berths
      .filter(
        (tile: Tile): boolean =>
          (tile === ship.tile() || (reachable?.has(tile) ?? false)) &&
          mayEnter(ship, tile, dependencies.ruleRegistry)
      )
      .sort(
        (a: Tile, b: Tile): number =>
          a.distanceFrom(ship.tile()) - b.distanceFrom(ship.tile())
      )[0] ?? null
  );
};

const oneStep = (to: Tile): Path => {
  const path = new Path();

  path.push(to);

  return path;
};

// Sets `ship` off towards `to`, then lets the move executor take it. Returns whether it has a way there.
const sailTo = async (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  ship: Unit,
  to: Tile
): Promise<boolean> => {
  if (ship.tile() === to) {
    noOrders(dependencies, ship);

    return true;
  }

  if (memory.unitPathData.get(ship)?.end() !== to) {
    // One step, as from a port city to the sea beside it, which the path finder finds no way for (it starts on land).
    const path = ship.tile().getNeighbours().includes(to)
      ? oneStep(to)
      : Path.for(ship, ship.tile(), to, dependencies.pathFinderRegistry);

    if (!path) {
      return false;
    }

    memory.unitPathData.set(ship, path);
  }

  // No further than `to`: wandering on with moves to spare took it away again, back into port, where no one can board
  //  it (civ-clone/web-renderer#374).
  await moveUnit(dependencies, player, memory, knowledge, ship, {
    stopAtPathEnd: true,
    wander: false,
  });

  // Arrived, or held up on the way: it waits for next turn rather than be asked again.
  if (ship.active()) {
    noOrders(dependencies, ship);
  }

  return true;
};

// The port beside `ship` that has passengers still waiting in it, if any.
const portBeside = (
  dependencies: Dependencies,
  memory: Memory,
  ship: Unit
): City | null =>
  ship
    .tile()
    .getNeighbours()
    .map((tile: Tile): City | null => dependencies.cityRegistry.getByTile(tile))
    .find(
      (city: City | null): city is City =>
        city !== null && waitingAt(memory, city).length > 0
    ) ?? null;

// Whether a transport with `cargo` aboard sets sail: it's full; or no one else is waiting or on their way to the port
//  it's beside; or it has waited long enough. A lone founder waits a little longer for an escort. Invaders wait for
//  each other.
const readyToSail = (
  dependencies: Dependencies,
  memory: Memory,
  ship: Unit,
  cargo: Unit[]
): boolean => {
  const turn = dependencies.turn.value(),
    since = loading.get(ship) ?? turn,
    waited = turn - since,
    port = portBeside(dependencies, memory, ship),
    { passengers } = overseasStateFor(memory),
    stillComing =
      port !== null &&
      [...passengers.entries()].some(
        ([unit, passenger]): boolean =>
          passenger.port === port && !cargo.includes(unit) && !unit.destroyed()
      );

  // Invaders sail together: once all of them going for their target are aboard, or they've waited long enough.
  const invading = cargo
    .map((unit: Unit) => passengers.get(unit))
    .find((passenger): boolean => passenger?.role === 'invader');

  if (invading) {
    return (
      invadersFor(memory, invading.target).every(([unit]): boolean =>
        unit.tile().isWater()
      ) || musterWaited(dependencies, memory, invading.target) >= MUSTER_WAIT
    );
  }

  if (!(ship as unknown as Ferry).hasCapacity() || waited >= ESCORT_WAIT) {
    return true;
  }

  if (cargo.every(isFounder)) {
    return false;
  }

  return !stillComing;
};

const ferryTurn = async (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  ship: Unit
): Promise<boolean> => {
  // Not `Unit & Ferry`: a type with members of its own isn't assignable to `Unit` (civ-clone/web-renderer#21).
  const cargo = (ship as unknown as Ferry).cargo(),
    { passengers, heading } = overseasStateFor(memory),
    turn = dependencies.turn.value();

  if (cargo.length > 0) {
    heading.delete(ship);

    if (!loading.has(ship)) {
      loading.set(ship, turn);
    }

    const targets = cargo
      .map((unit: Unit): Tile | undefined => passengers.get(unit)?.target)
      .filter((tile): tile is Tile => tile !== undefined);

    // Cargo with no plan (aboard before this, or since a load): `unloadTransport` puts it ashore anywhere new.
    if (targets.length === 0) {
      return false;
    }

    if (!readyToSail(dependencies, memory, ship, cargo)) {
      noOrders(dependencies, ship);

      return true;
    }

    const [target] = targets.sort(
        (a: Tile, b: Tile): number =>
          a.distanceFrom(ship.tile()) - b.distanceFrom(ship.tile())
      ),
      landmass = continentOf(turn, target),
      bound = cargo.filter(
        (unit: Unit): boolean => passengers.get(unit)?.target === target
      ),
      landing =
        assaultBerth(dependencies, ship, target, bound) ??
        landingFor(dependencies, ship, landmass, target, true, bound);

    // Nowhere to land them, and those who might attack `target` from the ship can't be asked until they have their moves
    //  back: they've just boarded, gone back to sleep (`unloadTransport`) or attacked. The ship waits for next turn rather
    //  than have them give up their plans for good, but never two turns running: one that's awake and asked before its
    //  ship has no moves left whenever the ship is asked.
    if (
      !landing &&
      held.get(ship) !== turn - 1 &&
      bound.some(
        (unit: Unit): boolean =>
          isHeld(dependencies, unit, target) &&
          (unit.moves().value() === 0 || hasAssaulted(dependencies, unit))
      )
    ) {
      held.set(ship, turn);
      noOrders(dependencies, ship);

      return true;
    }

    // Nowhere to land them, or already there and not unloaded (`unloadTransport` comes first): not to wait there for
    //  ever.
    if (!landing || landing === ship.tile()) {
      // Nowhere to land those bound for `target`: they give up their plans, and the island they set out from, so that
      //  they can go ashore where they can, home included, rather than ride aboard for ever. Passengers bound elsewhere
      //  keep theirs, for the ship's next landing.
      bound.forEach((unit: Unit): void => {
        dropPassenger(memory, unit);
        overseasStateFor(memory).origins.delete(unit);
      });

      return false;
    }

    return sailTo(dependencies, player, memory, knowledge, ship, landing);
  }

  loading.delete(ship);

  // Empty: alongside the nearest port with passengers waiting in it that no other transport is sailing for.
  const taken = new Set(
      [...heading.entries()]
        .filter(
          ([other]): boolean =>
            other !== ship &&
            !other.destroyed() &&
            (other as unknown as Ferry).hasCapacity()
        )
        .map(([, port]): City => port)
    ),
    ports = [
      ...new Set(
        [...passengers.values()]
          .filter((passenger): boolean => passenger.since !== null)
          .map((passenger): City => passenger.port)
      ),
    ]
      .filter((port: City): boolean => !taken.has(port))
      .sort(
        (a: City, b: City): number =>
          a.tile().distanceFrom(ship.tile()) -
          b.tile().distanceFrom(ship.tile())
      );

  for (const port of ports) {
    const berth = landingFor(
      dependencies,
      ship,
      new Set([port.tile()]),
      port.tile(),
      false
    );

    if (
      berth &&
      (await sailTo(dependencies, player, memory, knowledge, ship, berth))
    ) {
      heading.set(ship, port);

      return true;
    }
  }

  heading.delete(ship);

  return false;
};

export const ferry = async (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  ship: Unit
): Promise<boolean> => {
  const ferried = await ferryTurn(
    dependencies,
    player,
    memory,
    knowledge,
    ship
  );

  if (ferried) {
    overseasStateFor(memory).ferried.set(ship, dependencies.turn.value());
  }

  return ferried;
};

export default ferry;
