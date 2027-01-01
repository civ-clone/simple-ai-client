// Generic: the move executor. Follows the unit's path while it has one, otherwise takes the best-scored neighbouring
//  step, until the unit has no moves left, negotiating with any neighbours it meets on the way.
import { isA } from '@civ-clone/core-unit/traits';
import {
  AbortMove,
  BribeUnit,
  EstablishEmbassy,
  IndustrialSabotage,
  InciteRevolt,
  InvestigateCity,
  MeetWithLeader,
  Move,
  Overruled,
  StealTechnology,
} from '@civ-clone/library-unit/Actions';
import Action from '@civ-clone/core-unit/Action';
import Airlift from '@civ-clone/base-unit-action-airlift/Airlift';
import BuildAirbase from '@civ-clone/base-unit-action-build-airbase/BuildAirbase';
import BuildFortress from '@civ-clone/base-unit-action-build-fortress/BuildFortress';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Paradrop from '@civ-clone/base-unit-action-paradrop/Paradrop';
import Player from '@civ-clone/core-player/Player';
import SabotageUnit from '@civ-clone/base-unit-action-sabotage-unit/SabotageUnit';
import Tile from '@civ-clone/core-world/Tile';
import TransformTerrain from '@civ-clone/base-unit-action-transform-terrain/TransformTerrain';
import Unit from '@civ-clone/core-unit/Unit';
import { Naval } from '@civ-clone/library-unit/Types';
import canNegotiate from '../Diplomacy/negotiate';
import coastalPath, { coastalPathToAny } from './coastalPath';
import { isFerrying } from './overseas';
import { mayEnter } from '@civ-clone/base-strategy-ai/lib/Unit/reachable';
import { noOrders } from '@civ-clone/base-strategy-ai/lib/Unit/orders';
import scoreUnitMove, {
  offersAlliedRepair,
  takesAlliedRepair,
  takesPartnersCity,
} from './scoreUnitMove';
import { alliedCityAt, hasTreaty } from '../Player/treaties';
import lookupActions from '@civ-clone/base-strategy-ai/lib/actionLookup';
import neighbourOf from '../neighbourOf';
import shuffle from '../shuffle';
import worthSabotaging from './sabotage';
import { findsSomethingToSteal, missionsChosen } from './envoys';

// Whether any step from where `unit` stands scores above nothing: a hut, an enemy, unknown tiles it could go on to, a
//  tile it's heading towards, and so on. Without one, the greedy step would pick among steps worth nothing at random.
// The actions on a tile the AI will take. A Diplomat walking into a city only steals, or sabotages where it can't
//  (`diplomatMission`): v474.05's computer players never incite or subvert a city (Rome on 640K a Day, p353), or
//  establish embassies, investigate cities or meet kings (civ-clone/web-renderer#58); where the rules choose its
//  mission (Civ2's `MissionChoice`), `Envoys` sends it. Nor does it call off a move onto a partner's land, or take what
//  a Senate overrules (civ-clone/web-renderer#287).
export const actionsToTake = (actions: Action[]): Action[] =>
  actions.filter(
    (action: Action): boolean =>
      !(
        action instanceof EstablishEmbassy ||
        action instanceof InvestigateCity ||
        action instanceof IndustrialSabotage ||
        action instanceof InciteRevolt ||
        action instanceof MeetWithLeader ||
        action instanceof BribeUnit ||
        action instanceof AbortMove ||
        action instanceof Overruled ||
        // Orders the AI doesn't give yet: a paradrop or an airlift is offered beside a move, and on a square a move
        //  isn't (ZOC, say) would be the first left, and building a fortress or an airbase or transforming the terrain
        //  isn't a step.
        action instanceof Paradrop ||
        action instanceof Airlift ||
        action instanceof BuildFortress ||
        action instanceof BuildAirbase ||
        action instanceof TransformTerrain
      )
  );

// Whether `action` would break a peace treaty. A computer player keeps its treaties: it ends one only by declaring war
//  when it meets the other player, or by quietly dropping a peace it never meant (civ-clone/web-renderer#427), so
//  nothing it does on the map breaks one. An action breaks one when it has an `enemy()`, which is what civ1-unit's
//  `moved/break-peace-treaty` rule ends the peace with: a sneak attack, capture, move or pillage, or a Diplomat's.
export const breaksTreaty = (action: unknown): boolean =>
  typeof (action as { enemy?: unknown } | undefined)?.enemy === 'function';

// Whether `action` breaks a treaty (`breaksTreaty`) or takes a treaty partner's city, which Civ1 lets a unit aboard a
//  ship do with no treaty broken (`scoreUnitMove`'s `takesPartnersCity`). A computer player does neither.
export const wrongsPartner = (
  dependencies: Dependencies,
  player: Player,
  action: Action | undefined
): boolean =>
  breaksTreaty(action) ||
  (action !== undefined &&
    lookupActions([action]).captureCity !== undefined &&
    takesPartnersCity(dependencies, player, action.to()));

// A computer player's Diplomat at another player's city, where the rules don't choose its mission (Civ1): it steals,
//  and where the city has been robbed, or it would find nothing, it sabotages the city instead (civd `DIPLOMAT.C`
//  `dip_menu`, civ-clone/web-renderer#972). `null` at a treaty partner's city, which it leaves alone; `undefined`
//  anywhere else, or where sabotage isn't offered.
export const diplomatMission = (
  dependencies: Dependencies,
  player: Player,
  actions: Action[]
): Action | null | undefined => {
  const sabotage = actions.find(
    (action: Action): boolean => action.constructor === IndustrialSabotage
  );

  if (sabotage === undefined || missionsChosen(dependencies.ruleRegistry)) {
    return undefined;
  }

  // A treaty partner's city is left alone: sabotage there breaks no treaty here, but a computer player keeps its
  //  treaties (`breaksTreaty`), and v474.05's Diplomat steals from it only with the treaty broken first.
  if (
    hasTreaty(
      dependencies,
      player,
      (sabotage as unknown as IndustrialSabotage).city().player()
    )
  ) {
    return null;
  }

  const steal = actions.find(
    (action: Action): boolean => action.constructor === StealTechnology
  ) as unknown as StealTechnology | undefined;

  return steal !== undefined &&
    findsSomethingToSteal(dependencies, player, steal.city())
    ? (steal as unknown as Action)
    : sabotage;
};

// The action the AI takes on a tile, of `actions`, or none: the first it will take, unless that would break a peace
//  treaty (`breaksTreaty`).
export const actionToTake = (
  dependencies: Dependencies,
  player: Player,
  actions: Action[]
): Action | null => {
  const mission = diplomatMission(dependencies, player, actions);

  if (mission !== undefined) {
    return mission;
  }

  const [action] = actionsToTake(actions);

  if (!action || breaksTreaty(action)) {
    return null;
  }

  // Nor, in Civ1, a theft that would find nothing: the Diplomat would stay where it is, with its moves, and try it
  //  again. (Civ2's Spies can steal from a city already robbed.)
  if (
    action.constructor === StealTechnology &&
    !missionsChosen(dependencies.ruleRegistry) &&
    !findsSomethingToSteal(
      dependencies,
      player,
      (action as unknown as StealTechnology).city()
    )
  ) {
    return null;
  }

  // The repair in an ally's city only for a damaged unit (`takesAlliedRepair`): a wandering unit takes steps worth
  //  nothing. Any other action there (a Caravan's, a Diplomat's) is the unit's own.
  if (
    offersAlliedRepair(lookupActions([action])) &&
    alliedCityAt(dependencies, player, action.to()) !== null &&
    !takesAlliedRepair(action.unit())
  ) {
    return null;
  }

  // Nor a treaty partner's city, which Civ1 lets a unit aboard a ship take with no treaty broken (`scoreUnitMove`).
  if (
    lookupActions([action]).captureCity !== undefined &&
    takesPartnersCity(dependencies, player, action.to())
  ) {
    return null;
  }

  // A Spy's sabotage comes before moving and attacking, so it's what a step onto another player's lone unit does:
  //  only against a unit worth the Spy's risk.
  if (
    action instanceof SabotageUnit &&
    !worthSabotaging(dependencies, player, action.unit(), action.to())
  ) {
    return null;
  }

  // The `instanceof` checks narrow it to types that aren't assignable to `Action` (civ-clone/web-renderer#21).
  return action as unknown as Action;
};

export const hasStepWorthTaking = (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  unit: Unit
): boolean =>
  unit
    .tile()
    .getNeighbours()
    .some(
      (tile: Tile): boolean =>
        scoreUnitMove(dependencies, player, memory, knowledge, unit, tile) > 0
    );

export interface MoveOptions {
  // Whether, with no path, the unit takes a step worth nothing (picked at random among the best) rather than stopping.
  //  A unit that only wanders walks back and forth for ever (civ-clone/web-renderer#230).
  wander?: boolean;
  // Whether to stop, moves to spare and orders left to the caller, once the unit's path ends or fails, rather than
  //  carrying on with the greedy step: for a unit that has something to do where its path ends.
  stopAtPathEnd?: boolean;
  // Whether to stop as well, moves to spare and orders left to the caller, where the path is blocked, rather than taking
  //  the greedy step there: for a unit whose caller plans what it does next (`NavalWar`).
  stopIfBlocked?: boolean;
  // With no path and no step worth taking, a chance to give the unit something else to do with the moves it has left,
  //  such as a new mission once the last one's path has ended: returns whether it set the unit a new path. Asked at
  //  most `IDLE_CHECKS` times a turn.
  onIdle?: () => boolean;
}

const IDLE_CHECKS = 3;

// The most steps that cost nothing a unit takes off its path in one call, for each move it has a turn. Along a railroad
//  a step costs nothing, and a unit stepping back and forth there kept every move it had, and its player's turn never
//  ended (civ-clone/web-renderer#377). Steps that cost something end when its moves do.
const FREE_STEPS_PER_MOVE = 3;

// Takes `action` for `unit`, and returns whether it did anything: moved the unit, spent some of its moves or ended its
//  turn. A step that does none of those is chosen again each time round, until the loop check gives up
//  (civ-clone/web-renderer#446).
const takeAction = (unit: Unit, action: Action): boolean => {
  const tile = unit.tile(),
    moves = unit.moves().value();

  unit.action(action);

  return (
    !unit.active() || unit.tile() !== tile || unit.moves().value() !== moves
  );
};

export const moveUnit = async (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  unit: Unit,
  {
    stopAtPathEnd = false,
    stopIfBlocked = false,
    wander = true,
    onIdle,
  }: MoveOptions = {}
): Promise<void> => {
  let loopCheck = 0,
    idleChecks = 0,
    freeSteps = 0,
    // The places a ship has looked for a way along the coast to (`coastalPath`), once each.
    alongCoast = new Set<Tile>();

  // Whoever the ruleset has a unit meet for standing where it is (`Meets`) is met before the unit does anything: a
  //  unit that ended its last turn beside them would otherwise act first (civ-clone/web-renderer#733). The players
  //  with a unit next door are still met only once it has moved.
  await canNegotiate(dependencies, player, unit, { addedOnly: true });

  while (unit.active() && unit.moves().value() >= 0.1) {
    if (loopCheck++ > 1e3) {
      console.log('SimpleAIClient#moveUnit: loopCheck: aborting');
      console.log(
        `${unit.player().civilization().name()} ${unit.constructor.name}`
      );
      console.log(unit.actions());
      console.log(unit.actionsForNeighbours());
      noOrders(dependencies, unit);

      return;
    }

    const path = memory.unitPathData.get(unit);

    if (!path && stopAtPathEnd) {
      return;
    }

    if (path) {
      const target = path.shift(),
        // Only a neighbour can be moved to. Once a step is blocked, the rest of the path is further away each time
        //  round, and asking for the actions on a distant tile runs a path search to see whether `GoTo` is on offer:
        //  40% of a late-game turn (civ-clone/web-renderer#306).
        moves =
          target && target.isNeighbourOf(unit.tile())
            ? unit.actions(target).filter((action) => action instanceof Move)
            : [],
        // Passing through, fly over a `City` or `Carrier` rather than landing on it, which would end the turn.
        [move] =
          path.length > 0 && unit.moves().value() > 1
            ? [
                ...moves.filter((action) => action.constructor === Move),
                ...moves,
              ]
            : moves;

      const destination = path.end() ?? target;

      if (
        move &&
        destination &&
        !wrongsPartner(dependencies, player, move as Action) &&
        !knowledge.canReturnAfter(dependencies, player, unit, move as Action) &&
        isA(unit, Naval) &&
        !alongCoast.has(destination)
      ) {
        // A ship the ruleset keeps near the coast takes the way along it to the same place, if there is one
        //  (civ-clone/web-renderer#632). Without one, the path goes, and a new mission (`onIdle`) can send it
        //  somewhere else: each place is tried once a turn.
        const playerWorld =
            dependencies.playerWorldRegistry.getByPlayer(player),
          known = (tile: Tile): boolean => playerWorld.includes(tile),
          // Whether there is still something to see from `tile`: the survey is from before the ship moved.
          showsMore = (tile: Tile): boolean =>
            tile
              .getNeighbours()
              .some((neighbour: Tile): boolean => !known(neighbour)),
          exploring =
            !stopAtPathEnd &&
            !stopIfBlocked &&
            destination.isWater() &&
            showsMore(destination) &&
            !isFerrying(dependencies, memory, unit),
          toExplore = new Set<Tile>(
            exploring ? [destination, ...memory.targets.seaTilesToExplore] : []
          ),
          // Water another player's ship holds, or the rules close to this one, would stop it on the way, or start a fight.
          isOpen = (tile: Tile): boolean =>
            known(tile) &&
            dependencies.unitRegistry
              .getByTile(tile)
              .every((other: Unit): boolean => other.player() === player) &&
            mayEnter(unit, tile, dependencies.ruleRegistry),
          // One exploring goes to the nearest coast it can reach with something to see, rather than as near as it can get
          //  to that one.
          coastal =
            (exploring
              ? coastalPathToAny(
                  unit,
                  (tile: Tile): boolean =>
                    toExplore.has(tile) && showsMore(tile),
                  { known: isOpen }
                )
              : null) ??
            coastalPath(unit, destination, {
              known,
              canEnter: (tile: Tile): boolean =>
                dependencies.cityRegistry.getByTile(tile)?.player() === player,
            });

        alongCoast.add(destination);

        if (coastal !== null) {
          memory.unitPathData.set(unit, coastal);

          continue;
        }
      }

      // A step on the path that would wrong a treaty partner drops the path, and the unit's next step is scored afresh
      //  (civ-clone/web-renderer#1625).
      if (
        wrongsPartner(dependencies, player, move as Action | undefined) ||
        (move &&
          !knowledge.canReturnAfter(dependencies, player, unit, move as Action))
      ) {
        memory.unitPathData.delete(unit);

        continue;
      }

      if (move) {
        if (!takeAction(unit, move as Action)) {
          memory.unitPathData.delete(unit);
          noOrders(dependencies, unit);

          return;
        }

        if (path.length === 0) {
          memory.unitPathData.delete(unit);
        }

        await canNegotiate(dependencies, player, unit);

        continue;
      }

      if (path.length > 0) {
        // restart the loop
        continue;
      }

      memory.unitPathData.delete(unit);

      if (stopIfBlocked) {
        return;
      }
    }

    // The step straight on from the unit's last one. Among steps that score the same, a unit carries straight on, and
    //  otherwise picks one at random: it used to drift north, the first step listed (civ-clone/web-renderer#284).
    const lastSteps = memory.lastUnitMoves.get(unit) || [],
      [from, to] = lastSteps.slice(-2),
      heading =
        from && to === unit.tile()
          ? from
              .getNeighbouringDirections()
              .find((direction) => neighbourOf(from, direction) === to)
          : undefined,
      ahead = heading ? neighbourOf(unit.tile(), heading) : null;

    // Shuffled before sorting (which is stable), so that the other steps that score the same are equally likely to be
    //  taken.
    const [target] = shuffle(
      unit
        .tile()
        .getNeighbours()
        .map((tile: Tile): [Tile, number] => [
          tile,
          scoreUnitMove(dependencies, player, memory, knowledge, unit, tile),
        ])
        .filter(([, score]: [Tile, number]): boolean =>
          wander ? score > -1 : score > 0
        ),
      (): number => dependencies.randomNumberGenerator()
    )
      .sort(
        ([tileA, a]: [Tile, number], [tileB, b]: [Tile, number]): number =>
          b - a || Number(tileB === ahead) - Number(tileA === ahead)
      )
      .map(([tile]: [Tile, number]): Tile => tile);

    if (!target) {
      if (onIdle && idleChecks++ < IDLE_CHECKS && onIdle()) {
        continue;
      }

      // TODO: could do something a bit more intelligent here
      noOrders(dependencies, unit);

      return;
    }

    const action = actionToTake(dependencies, player, unit.actions(target)),
      lastMoves = memory.lastUnitMoves.get(unit) || [],
      currentTarget = memory.unitTargetData.get(unit);

    if (!action) {
      // TODO: could do something a bit more intelligent here
      noOrders(dependencies, unit);

      return;
    }

    if (currentTarget === target) {
      memory.unitTargetData.delete(unit);
    }

    lastMoves.push(target);

    memory.lastUnitMoves.set(unit, lastMoves.slice(-50));

    const movesBefore = unit.moves().value();

    if (!takeAction(unit, action as Action)) {
      noOrders(dependencies, unit);

      return;
    }

    if (
      unit.active() &&
      unit.moves().value() >= movesBefore &&
      ++freeSteps >= Math.max(1, unit.movement().value()) * FREE_STEPS_PER_MOVE
    ) {
      noOrders(dependencies, unit);

      return;
    }

    // Between one step and the next, as before the first: a unit with moves to spare that has come beside whoever
    //  the ruleset has it meet there talks before it steps again (civ-clone/web-renderer#733). The players with a
    //  unit next door are still met once the moves are made.
    if (!unit.destroyed()) {
      await canNegotiate(dependencies, player, unit, { addedOnly: true });
    }
  }

  await canNegotiate(dependencies, player, unit);

  // If we're here, we still have some moves left, let's clear them up.
  // TODO: This might not be necessary, just remove all checks for >= .1 moves left...
  if (unit.moves().value() > 0) {
    noOrders(dependencies, unit);
  }
};

// Walks `unit` along its path and stops where the path ends, with any moves to spare left to the caller: how a worker
//  gets to its terrain job (`TerrainWork`).
export const travelToPathEnd = (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge,
  unit: Unit
): Promise<void> =>
  moveUnit(dependencies, player, memory, knowledge, unit, {
    stopAtPathEnd: true,
    wander: false,
  });

export default moveUnit;
