// Generic: the players a computer player might fight (civ-clone/web-renderer#424, #374). An enemy is a player it has
//  no treaty with: no ceasefire, peace or alliance (`lib/Player/treaties`; Civ1 has only peace). A rival is an enemy
//  it's stronger than, by `core-power`'s `MilitaryStrength` with its leader's `AttackConfidence` on its side, that has
//  a city it knows of and could reach: on a landmass where it has a city, or overseas, from a port it could ferry units
//  from (`lib/Unit/overseas`).
import AttackConfidence from '@civ-clone/base-leader-personality/Rules/Player/AttackConfidence';
import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { canFerryFromLandmassOf } from '../Unit/overseas';
import { continentOf } from '../City/explorers';
import { hasTreaty } from './treaties';
import { knowsCity } from './knownCities';
import { liveCities } from '../City/liveCities';
import { militaryPower, strength } from '@civ-clone/core-power/lib/strength';
import { product } from '@civ-clone/base-leader-personality/lib/combine';

export const isEnemy = (
  dependencies: Dependencies,
  player: Player,
  other: Player
): boolean => other !== player && !hasTreaty(dependencies, player, other);

// The power of `units`, attack and defence together.
export const powerOf = (dependencies: Dependencies, units: Unit[]): number =>
  militaryPower(units, dependencies.ruleRegistry);

export const powerOfPlayer = (
  dependencies: Dependencies,
  player: Player
): number =>
  powerOf(dependencies, dependencies.unitRegistry.getByPlayer(player));

// `player`'s power as its leader sees it against `other`'s: `AttackConfidence` makes a bold leader feel the stronger.
export const confidentPower = (
  dependencies: Dependencies,
  player: Player,
  other: Player,
  power: number = powerOfPlayer(dependencies, player)
): number =>
  power * product(dependencies.ruleRegistry, AttackConfidence, player, other);

// Whether `player`'s power, as its leader sees it against `other`'s (`confidentPower`), is more than `power`. It stops
//  counting `player`'s units once they're enough, so a `MilitaryStrength` rule must never give a unit less than none:
//  one that took power away would be missed when it came later in the count.
export const hasPowerOver = (
  dependencies: Dependencies,
  player: Player,
  other: Player,
  power: number
): boolean => {
  const confidence = product(
      dependencies.ruleRegistry,
      AttackConfidence,
      player,
      other
    ),
    total = { attack: 0, defence: 0 };

  return dependencies.unitRegistry
    .getByPlayer(player)
    .some((unit: Unit): boolean => {
      const { attack, defence } = strength(unit, dependencies.ruleRegistry);

      total.attack += attack;
      total.defence += defence;

      return power < (total.attack + total.defence) * confidence;
    });
};

// The enemy cities `player` knows of, still standing (civ-clone/web-renderer#1163): those it has seen, and those its
//  rule set says it knows of unseen (`knowsCity`).
export const knownEnemyCities = (
  dependencies: Dependencies,
  player: Player
): City[] =>
  liveCities(dependencies).filter(
    (city: City): boolean =>
      isEnemy(dependencies, player, city.player()) &&
      knowsCity(dependencies, player, city)
  );

const rivals = new WeakMap<
  Player,
  { turn: number; rival: Player | null; overseas: boolean }
>();

// `player`'s rival, its campaign's one enemy at a time (Dom, on civ-clone/web-renderer#374): kept while it's still a
//  rival and no rival next door has turned up, and otherwise the nearest, one with a city on a landmass where `player`
//  has one before any overseas.
//  Worked out once a turn, from the game as it is, so nothing needs saving.
export const rivalOf = (
  dependencies: Dependencies,
  player: Player
): Player | null => rivalryOf(dependencies, player).rival;

// Whether `player`'s rival is only overseas: it has no city on a landmass where `player` has one.
export const rivalIsOverseas = (
  dependencies: Dependencies,
  player: Player
): boolean => rivalryOf(dependencies, player).overseas;

const rivalryOf = (
  dependencies: Dependencies,
  player: Player
): { rival: Player | null; overseas: boolean } => {
  const turn = dependencies.turn.value(),
    known = rivals.get(player);

  if (known && known.turn === turn) {
    return known;
  }

  const cities = dependencies.cityRegistry.getByPlayer(player),
    power = powerOfPlayer(dependencies, player),
    landmasses = cities.map(
      (city: City): Set<Tile> => continentOf(turn, city.tile())
    ),
    isNeighbour = (city: City): boolean =>
      landmasses.some((landmass: Set<Tile>): boolean =>
        landmass.has(city.tile())
      ),
    canFerry =
      power > 0 &&
      cities.some((city: City): boolean =>
        canFerryFromLandmassOf(dependencies, player, city.tile())
      ),
    weaker = new Map<Player, boolean>(),
    isWeaker = (other: Player): boolean => {
      if (!weaker.has(other)) {
        weaker.set(
          other,
          powerOfPlayer(dependencies, other) <
            confidentPower(dependencies, player, other, power)
        );
      }

      return weaker.get(other)!;
    },
    distance = (city: City): number =>
      Math.min(
        ...cities.map((own: City): number =>
          own.tile().distanceFrom(city.tile())
        )
      ),
    targets =
      power > 0 && cities.length > 0
        ? knownEnemyCities(dependencies, player).filter(
            (city: City): boolean =>
              (canFerry || isNeighbour(city)) && isWeaker(city.player())
          )
        : [],
    previous = known?.rival ?? null,
    [nearest] = [...targets].sort(
      (a: City, b: City): number =>
        Number(isNeighbour(b)) - Number(isNeighbour(a)) ||
        distance(a) - distance(b)
    ),
    // An overseas rival gives way to one next door.
    keep = targets.some(
      (city: City): boolean =>
        city.player() === previous &&
        (isNeighbour(city) || !isNeighbour(nearest))
    ),
    rival = keep ? previous : nearest?.player() ?? null,
    rivalry = {
      turn,
      rival,
      overseas:
        rival !== null &&
        !targets.some(
          (city: City): boolean => city.player() === rival && isNeighbour(city)
        ),
    };

  rivals.set(player, rivalry);

  return rivalry;
};

export default rivalOf;
