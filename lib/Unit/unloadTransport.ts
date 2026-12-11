// Generic: a transport at the coast unloads its cargo where it's meant to go ashore, then waits.
//  - Passengers with an overseas plan (`lib/Unit/overseas`) go ashore only beside their target's landmass.
//  - Other cargo goes ashore anywhere but the landmass it set out from, or, where that isn't known (cargo from before
//    a load), anywhere it hasn't just come from (civ-clone/web-renderer#211).
//  - Only the cargo meant to go ashore here gives up its plan, and it lands only on the squares meant for it
//    (`landingsAfterUnload`, which `TravelOverseas` asks). The rest wakes with the unload but stays aboard
//    (civ-clone/web-renderer#1620).
import { dropPassenger, originOf, overseasStateFor } from './overseas';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Player from '@civ-clone/core-player/Player';
import { NavalTransport } from '@civ-clone/library-unit/Types';
import Tile from '@civ-clone/core-world/Tile';
import { Sleep, Unload } from '@civ-clone/library-unit/Actions';
import Unit from '@civ-clone/core-unit/Unit';
import { canEnter } from '@civ-clone/core-unit/Rules/CanEnter';
import { continentOf } from '../City/explorers';
import { noOrders } from '@civ-clone/base-strategy-ai/lib/Unit/orders';

// Whether `player`'s units could land on `tile`: no other player's units or city there, though the player's own city
//  is a landing like any other square. Civ1 refuses a land unit on a ship any step onto another player's units, and an
//  empty rival city is taken rather than landed in (civ-clone/web-renderer#1606). A coast held all along is no landing,
//  so the ship sails on rather than unloading its cargo there turn after turn. `ferry`'s landings ask the same.
export const freeLanding = (
  dependencies: Dependencies,
  player: Player,
  tile: Tile
): boolean => {
  const city = dependencies.cityRegistry.getByTile(tile);

  return (
    (city === null || city.player() === player) &&
    dependencies.unitRegistry
      .getByTile(tile)
      .every((other: Unit): boolean => other.player() === player)
  );
};

// Whether `unit`, aboard a transport on `from`, could step ashore on `land`: a free landing (`freeLanding`) the rules
//  let it enter from there (`CanEnter`). `ferry` aims only for water beside such a square, so a ship doesn't wait for
//  ever beside a shore its cargo can't step on to (civ-clone/web-renderer#1620).
export const landsOn = (
  dependencies: Dependencies,
  unit: Unit,
  land: Tile,
  from: Tile
): boolean =>
  land.isLand() &&
  freeLanding(dependencies, unit.player(), land) &&
  canEnter(unit, land, from, dependencies.ruleRegistry);

// The squares beside `tile` where `unit`, aboard a transport there, should go ashore: none where it shouldn't.
export const landingsFor = (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit,
  tile: Tile
): Tile[] => {
  const land = tile
      .getNeighbours()
      .filter((neighbour: Tile): boolean =>
        landsOn(dependencies, unit, neighbour, tile)
      ),
    passenger = overseasStateFor(memory).passengers.get(unit),
    origin = originOf(memory, unit);

  if (passenger) {
    const destination = continentOf(
      dependencies.turn.value(),
      passenger.target
    );

    return land.filter((neighbour: Tile): boolean =>
      destination.has(neighbour)
    );
  }

  if (origin) {
    return land.filter((neighbour: Tile): boolean => !origin.has(neighbour));
  }

  return land.some((neighbour: Tile): boolean =>
    (memory.lastUnitMoves.get(unit) || []).includes(neighbour)
  )
    ? []
    : land;
};

// The squares each unit unloaded this turn is to go ashore on, none for one that stays aboard.
const ashore = new WeakMap<Unit, { turn: number; landings: Tile[] }>();

// Where `unit`, unloaded this turn, is to go ashore: none if it's to stay aboard, and `null` if it wasn't unloaded
//  here this turn.
export const landingsAfterUnload = (
  dependencies: Dependencies,
  unit: Unit
): Tile[] | null => {
  const unloadedAt = ashore.get(unit);

  return unloadedAt?.turn === dependencies.turn.value()
    ? unloadedAt.landings
    : null;
};

// The turn each transport last unloaded.
const unloaded = new WeakMap<object, number>();

// Returns whether it unloaded, in which case the transport waits so the unloaded units can be moved first. Once a turn:
//  in port, its cargo stays aboard as it takes up its own orders, and unloading again woke the units it had just
//  unloaded, which fortified again, for as long as the turn's action limit allowed (civ-clone/web-renderer#377). Asked
//  again with cargo still aboard, it stays where it is for the turn: sailing on would carry off the units that have just
//  fortified in port.
export const unloadTransport = (
  dependencies: Dependencies,
  memory: Memory,
  unit: Unit,
  tile: Tile,
  unload: Unload | undefined
): boolean => {
  const turn = dependencies.turn.value();

  if (!(unit instanceof NavalTransport && unload && tile.isCoast())) {
    return false;
  }

  const cargo = (unit as unknown as { cargo(): Unit[] }).cargo();

  if (unloaded.get(unit) === turn) {
    // Cargo meant to stay aboard (`landingsAfterUnload`) doesn't keep the ship: it sails on with it.
    if (
      cargo.every(
        (passenger: Unit): boolean =>
          landingsAfterUnload(dependencies, passenger)?.length === 0
      )
    ) {
      return false;
    }

    noOrders(dependencies, unit as Unit);

    return true;
  }

  const landings = new Map(
    cargo.map((passenger: Unit): [Unit, Tile[]] => [
      passenger,
      landingsFor(dependencies, memory, passenger, tile),
    ])
  );

  if (![...landings.values()].some((tiles): boolean => tiles.length > 0)) {
    return false;
  }

  unit.action(unload);
  unloaded.set(unit, turn);

  // `Unload` wakes all the cargo. Those going ashore here are passengers no longer, and carry on with their own work
  //  from here. The rest keep their plans and stay aboard for the ship's next landing.
  landings.forEach((tiles: Tile[], passenger: Unit): void => {
    ashore.set(passenger, { turn, landings: tiles });

    // The island it set out from is kept until it's ashore (`TravelOverseas`): one that can't step off this turn isn't
    //  to land back there the next.
    if (tiles.length > 0) {
      dropPassenger(memory, passenger);

      return;
    }

    // Back to sleep aboard, as it boarded: awake, it would take its own turn, in port walking off the ship, which
    //  would then sail without it.
    const sleep = passenger
      .actions(passenger.tile())
      .find((action): boolean => action instanceof Sleep);

    if (sleep) {
      passenger.action(sleep);
    }
  });

  unit.setWaiting();

  // skip out to allow the unloaded units to be moved.
  return true;
};

export default unloadTransport;
