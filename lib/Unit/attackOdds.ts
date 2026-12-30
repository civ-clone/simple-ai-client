// Generic: the chance an attack wins, for a ruleset whose battles are fought in rounds (a `CombatResolver` rule is
//  registered, as base-combat-rounds' is in Civ2). Without one, `Attack` keeps its single roll and `scoreUnitMove`
//  keeps comparing strengths as it always has, so a game with no resolver (Civ1) never comes here.
import {
  combatOdds,
  rollRange,
} from '@civ-clone/base-combat-rounds/lib/rounds';
import { Attack, Defence } from '@civ-clone/core-unit/Yields';
import AttackConfidence from '@civ-clone/base-leader-personality/Rules/Player/AttackConfidence';
import CombatResolver from '@civ-clone/core-unit/Rules/CombatResolver';
import DefenderRank from '@civ-clone/core-unit/Rules/DefenderRank';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import OddsWanted from '@civ-clone/base-leader-personality/Rules/Player/OddsWanted';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { applyCombatModifiers } from '@civ-clone/base-combat-rounds/lib/CombatModifiers';
import { combatTerms } from '@civ-clone/base-combat-rounds/lib/combatRoundsRules';
import { product } from '@civ-clone/base-leader-personality/lib/combine';
import strength from '@civ-clone/core-unit/strength';

// The steps a strength of 1 is rolled in. base-combat-rounds leaves the scale to the ruleset's resolver and doesn't
//  say what it is, so the odds are worked out at 8 steps to 1, Civilization II's (`unit_attack_strength`). Another
//  scale moves the odds only through ties, which go to the defender.
export const ODDS_STRENGTH_SCALE = 8;

// The odds a unit attacks at: a little better than even, so a battle it's sent into is one it expects to win.
export const ATTACK_ODDS = 0.6;

// The odds a unit attacks at when the enemy stands next to one of its player's cities: the alternative is the enemy
//  attacking the city, so a fair chance is worth taking.
export const DEFEND_CITY_ODDS = 0.25;

// Whether battles are fought in rounds: a `CombatResolver` rule is registered.
export const fightsInRounds = (ruleRegistry: RuleRegistry): boolean =>
  ruleRegistry.get(CombatResolver).length > 0;

// The unit on `tile` that would defend against `attacker`, and the strengths they'd fight at, as `Attack` chooses it:
//  the best `DefenderRank` score when there are such rules, otherwise the strongest defence. Equal scores keep the
//  square's order.
export const defenderFor = (
  ruleRegistry: RuleRegistry,
  attacker: Unit,
  tileUnits: Unit[]
): [Unit, Attack, Defence] | null => {
  const ranked = ruleRegistry.get(DefenderRank).length > 0;

  return (
    tileUnits
      .map((candidate: Unit): [[Unit, Attack, Defence], number] => {
        const [attack, defence] = strength(attacker, candidate, ruleRegistry);

        if (!ranked) {
          return [[candidate, attack, defence], defence.value()];
        }

        const answer = ruleRegistry
            .process(DefenderRank, attacker, candidate, attack, defence)
            .find((score: number | undefined): boolean => score !== undefined),
          score = answer === undefined ? defence.value() : answer;

        return [
          [candidate, attack, defence],
          Number.isNaN(score) ? -Infinity : score,
        ];
      })
      .sort(([, a], [, b]): number => (a === b ? 0 : b > a ? 1 : -1))
      .map(([candidate]) => candidate)[0] ?? null
  );
};

// The chance `attacker` beats whichever unit defends `tile`, from the terms the battle would be fought at (strengths
//  after the ruleset's `CombatModifiers`, the attack scaled by the moves it has left, and both sides' firepower) and
//  the hit points each has left. 0 with no one there to fight.
export const attackOdds = (
  dependencies: Dependencies,
  attacker: Unit,
  tile: Tile
): number => {
  const { ruleRegistry } = dependencies,
    defending = defenderFor(
      ruleRegistry,
      attacker,
      dependencies.unitRegistry.getByTile(tile)
    );

  if (defending === null) {
    return 0;
  }

  const [defender, attack, defence] = defending,
    terms = applyCombatModifiers(
      ruleRegistry,
      attacker,
      defender,
      combatTerms(
        attacker,
        defender,
        attack,
        defence,
        Math.min(1, attacker.moves().value())
      )
    ),
    [attackerHitPoints] = attacker.hitPoints(),
    [defenderHitPoints] = defender.hitPoints();

  return combatOdds(
    rollRange(terms.attack, ODDS_STRENGTH_SCALE),
    rollRange(terms.defence, ODDS_STRENGTH_SCALE),
    attackerHitPoints,
    defenderHitPoints,
    Math.max(0, terms.attackerFirepower),
    Math.max(0, terms.defenderFirepower)
  );
};

// The odds `player` attacks `other`'s units at: `ATTACK_ODDS`, as its leader sees them (`AttackConfidence`) and by how
//  good a chance it wants (`OddsWanted`). A bold leader takes a battle a cautious one would leave
//  (civ-clone/web-renderer#2361).
export const attackOddsAgainst = (
  dependencies: Dependencies,
  player: Player,
  other: Player | null
): number =>
  other === null
    ? ATTACK_ODDS
    : (ATTACK_ODDS * product(dependencies.ruleRegistry, OddsWanted, player)) /
      product(dependencies.ruleRegistry, AttackConfidence, player, other);

// The odds `player` attacks `tile` at (`attackOddsAgainst` whoever holds it), or `DEFEND_CITY_ODDS` when the enemy
//  there is next to one of its cities, if those are lower. Those too are by how good a chance its leader wants
//  (`OddsWanted`): a cautious one's units stay behind the walls where a bold one's go out to meet the enemy.
export const oddsWanted = (
  dependencies: Dependencies,
  player: Player,
  tile: Tile
): number => {
  const wanted = attackOddsAgainst(
    dependencies,
    player,
    dependencies.unitRegistry.getByTile(tile)[0]?.player() ?? null
  );

  return tile
    .getNeighbours()
    .some(
      (neighbour: Tile): boolean =>
        dependencies.cityRegistry.getByTile(neighbour)?.player() === player
    )
    ? Math.min(
        DEFEND_CITY_ODDS *
          product(dependencies.ruleRegistry, OddsWanted, player),
        wanted
      )
    : wanted;
};

// The odds of `unit`'s attack on `tile`, or `null` where they're worse than its player wants (`oddsWanted`).
export const oddsWorthTaking = (
  dependencies: Dependencies,
  player: Player,
  unit: Unit,
  tile: Tile
): number | null => {
  const odds = attackOdds(dependencies, unit, tile);

  return odds < oddsWanted(dependencies, player, tile) ? null : odds;
};

// Whether `unit` leaves the enemy on `tile` be, as its leader wants a better chance than most (`attackOddsAgainst` above
//  `ATTACK_ODDS`) and it hasn't one: sent there, it would only refuse the battle on arrival and stand beside it. Never
//  for any other leader's, or where battles are a single roll, which go for the nearest as they always have.
export const leavesAlone = (
  dependencies: Dependencies,
  unit: Unit,
  tile: Tile
): boolean =>
  fightsInRounds(dependencies.ruleRegistry) &&
  attackOddsAgainst(
    dependencies,
    unit.player(),
    dependencies.unitRegistry.getByTile(tile)[0]?.player() ?? null
  ) > ATTACK_ODDS &&
  oddsWorthTaking(dependencies, unit.player(), unit, tile) === null;

// Whether a planned strike by `unit`, a ship or an aircraft, on whoever holds `tile` is one its leader would take
//  (`attackOddsAgainst`). Not at the lower odds of `oddsWanted` beside one of its cities: it's sent there from afar.
export const strikeWorthTaking = (
  dependencies: Dependencies,
  unit: Unit,
  tile: Tile
): boolean =>
  attackOdds(dependencies, unit, tile) >=
  attackOddsAgainst(
    dependencies,
    unit.player(),
    dependencies.unitRegistry.getByTile(tile)[0]?.player() ?? null
  );

export default attackOdds;
