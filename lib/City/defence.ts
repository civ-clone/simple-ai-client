// Generic: how many defenders a city wants. Production builds up to `defendersWanted`, and units stay and fortify, or come
//  in, up to `defendersKept`, which is never fewer: when the units kept fewer than the city built, cities built a
//  defender, it walked off, and they built another.
import { hasTrait } from '@civ-clone/core-unit/traits';
import HomeGuard from '@civ-clone/base-leader-personality/Rules/Player/HomeGuard';
import Fortifies from '@civ-clone/base-unit-trait-fortifies/Fortifies';
import { MartialLaw, Unhappiness } from '@civ-clone/library-city/Yields';
import City from '@civ-clone/core-city/City';
import Cost from '@civ-clone/core-city/Rules/Cost';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { Defence } from '@civ-clone/core-unit/Yields';
import Knowledge, {
  MartialLawPolicy,
} from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Unit from '@civ-clone/core-unit/Unit';
import { product } from '@civ-clone/base-leader-personality/lib/combine';
import Yield from '@civ-clone/core-yield/Yield';
import baseYieldOf from '../Unit/unitType';

// The ruleset's part of martial law: `Knowledge` in `base-strategy-ai` describes it.
export type { MartialLawPolicy } from '@civ-clone/base-strategy-ai/lib/Knowledge';

// A martial law policy that may also say how many citizens each unit keeps content (1 when it doesn't).
export interface MartialLawPolicyWithPerUnit extends MartialLawPolicy {
  perUnit?(dependencies: Dependencies, city: City): number;
}

// More unhappy citizens than any city has, for `calmedWithoutMartialLaw`.
const CROWD = 100;

// The unhappiness in `yields` before anything calms it (`positive`), and how much of it anything but martial law calms
//  (`other`): Temples and the like (`CityImprovementContent`), and Wonders, which give a plain negative `Unhappiness`.
const unhappiness = (yields: Yield[]): { positive: number; other: number } =>
  yields
    .filter((cityYield: Yield): boolean => cityYield instanceof Unhappiness)
    .reduce(
      (totals, cityYield: Yield) => {
        const value = cityYield.value();

        if (value > 0) {
          totals.positive += value;
        } else if (!(cityYield instanceof MartialLaw)) {
          totals.other -= value;
        }

        return totals;
      },
      { positive: 0, other: 0 }
    );

// How many unhappy citizens `city`'s improvements, Wonders and anything else but martial law can make content, by the
//  ruleset's own `Cost` rules, run as `City#yields` runs them but over nothing but a crowd of unhappy citizens. They
//  only say what they can do when they have someone to calm: in a city where something applied before them has
//  calmed everyone, they say nothing. (Civ1's martial law now comes after the improvements, but Shakespeare's Theatre
//  still comes after it.)
const calmedWithoutMartialLaw = (
  dependencies: Dependencies,
  city: City
): number => {
  const yields: Yield[] = [new Unhappiness(CROWD)];

  dependencies.ruleRegistry.get(Cost).forEach((rule: Cost): void => {
    if (!rule.validate(city, yields)) {
      return;
    }

    const costs = rule.process(city, yields);

    if (costs) {
      yields.push(...(costs instanceof Yield ? [costs] : costs));
    }
  });

  return unhappiness(yields).other;
};

// How many units in `city` martial law would use: one for each citizen unhappy before anything calms them, less those
//  its improvements, Wonders and the rest can calm, up to the policy's limit. Those counts are the ruleset's rules' own,
//  so they're the same whether or not the city has made Entertainers yet, and whatever order the rules apply in. A
//  citizen a unit keeps content leaves its tile worked, where an Entertainer gives it up. A caller that has `city`'s
//  yields already passes them in, as working them out isn't cheap (civ-clone/web-renderer#315).
export const martialLawUnitsWanted = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City,
  yields?: Yield[]
): number => {
  const limit = knowledge.martialLaw.limit(dependencies, city);

  if (limit <= 0) {
    return 0;
  }

  const citizens = Math.max(
      0,
      unhappiness(yields ?? city.yields()).positive -
        calmedWithoutMartialLaw(dependencies, city)
    ),
    perUnit =
      (knowledge.martialLaw as MartialLawPolicyWithPerUnit).perUnit?.(
        dependencies,
        city
      ) ?? 1;

  // A unit that keeps more than one citizen content (Civ2's Communism) is wanted for each such share, part shares
  //  included.
  return Math.min(
    limit,
    perUnit === 1 ? citizens : Math.ceil(citizens / perUnit)
  );
};

// `defenders`, as the leader of `city`'s player would have it (`HomeGuard`, civ-clone/web-renderer#2361): a part of one
//  rounded back towards `defenders`, and never none where one is wanted. Rounded up, half as many again was two for every
//  city that wants one, and a leader who guarded its cities spent its first turns on that instead of growing.
const asGuarded = (
  dependencies: Dependencies,
  city: City,
  defenders: number
): number => {
  if (defenders <= 0) {
    return defenders;
  }

  const guard = product(dependencies.ruleRegistry, HomeGuard, city.player()),
    guarded = defenders * guard;

  return Math.max(1, guard > 1 ? Math.floor(guarded) : Math.ceil(guarded));
};

// How many defenders `city` builds or buys up to: the ruleset's judgement (`Knowledge`, civ-clone/web-renderer#423), as
//  its player's leader would have it.
export const defendersWanted = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City
): number =>
  asGuarded(dependencies, city, knowledge.defendersWanted(dependencies, city));

// How many defenders `city` keeps fortified, and calls idle ones in to: at least as many as it builds.
export const defendersKept = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City
): number =>
  Math.max(
    asGuarded(dependencies, city, knowledge.defendersKept(dependencies, city)),
    defendersWanted(dependencies, knowledge, city)
  );

// The units in `city` that martial law is using now, by the ruleset's own rules. A defender keeps order as well as any
//  unit, and so might a unit that couldn't defend the city at all.
export const martialLawUnitsIn = (
  city: City,
  yields: Yield[] = city.yields()
): Unit[] =>
  yields
    .filter((cityYield: Yield): boolean => cityYield instanceof MartialLaw)
    .map((cityYield: Yield): Unit => (cityYield as MartialLaw).unit());

// Whether `city` has at least `count` units that could defend it, counting no further: whether a unit could is asked of
//  the rules, and a big player's cities can hold dozens (civ-clone/web-renderer#2493).
const hasDefenders = (
  dependencies: Dependencies,
  city: City,
  count: number
): boolean => {
  let found = 0;

  return (
    count <= 0 ||
    dependencies.unitRegistry
      .getByTile(city.tile())
      .some((unit: Unit): boolean => isDefender(unit) && ++found >= count)
  );
};

// Whether `city` is short of the defenders it keeps by more than `than`.
export const isShortOfDefenders = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City,
  than: number = 0
): boolean =>
  !hasDefenders(
    dependencies,
    city,
    defendersKept(dependencies, knowledge, city) - than
  );

// Whether `city` wants another defender in it.
export const wantsDefender = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City
): boolean =>
  !hasDefenders(
    dependencies,
    city,
    defendersWanted(dependencies, knowledge, city)
  );

// Whether `city` wants another unit in it for martial law to use.
export const wantsMartialLawUnit = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City,
  yields?: Yield[]
): boolean => {
  // None are wanted where the government has no martial law, whatever the city's yields, which aren't cheap.
  if (knowledge.martialLaw.limit(dependencies, city) <= 0) {
    return false;
  }

  const cityYields = yields ?? city.yields();

  return (
    martialLawUnitsIn(city, cityYields).length <
    martialLawUnitsWanted(dependencies, knowledge, city, cityYields)
  );
};

// Whether `city` wants another unit in it: a defender, or a unit for martial law to use.
export const wantsUnit = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City
): boolean =>
  wantsDefender(dependencies, knowledge, city) ||
  wantsMartialLawUnit(dependencies, knowledge, city);

// Whether `city` needs `unit` to keep order: martial law is using it, and wouldn't have the units it wants without it.
export const keepsOrder = (
  dependencies: Dependencies,
  knowledge: Knowledge,
  city: City,
  unit: Unit
): boolean => {
  // Asked of every unit waiting in a city, so only where there's martial law to use it (civ-clone/web-renderer#315).
  if (knowledge.martialLaw.limit(dependencies, city) <= 0) {
    return false;
  }

  const yields = city.yields(),
    inUse = martialLawUnitsIn(city, yields);

  return (
    inUse.includes(unit) &&
    inUse.length <= martialLawUnitsWanted(dependencies, knowledge, city, yields)
  );
};

// A unit that could defend a city (it `Fortifies`): not, say, Settlers or a ship.
export const isDefender = (unit: Unit): boolean =>
  unit.hasTrait(Fortifies) && unit.defence().value() > 0;

// A type of unit that could defend a city, as `isDefender` judges a unit: not, say, a Diplomat.
export const isDefenderType = (
  dependencies: Dependencies,
  UnitType: object
): boolean =>
  hasTrait(UnitType as typeof Unit, Fortifies, dependencies.ruleRegistry) &&
  baseYieldOf(dependencies, UnitType, Defence) > 0;

// The units on the city's tile that could defend it, fortified or not.
export const defendersIn = (dependencies: Dependencies, city: City): Unit[] =>
  dependencies.unitRegistry.getByTile(city.tile()).filter(isDefender);
