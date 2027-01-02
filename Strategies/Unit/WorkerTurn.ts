import { judgesCitySites } from '@civ-clone/base-strategy-ai/Rules/CitySite';
// Generic: a worker's turn: found a city, irrigate, mine or build a road where it stands, or else take a city site to
//  head for, then move. With no site to head for and no step worth taking, it joins one of the player's cities, or
//  waits in one (`lib/Unit/idleWorker`), rather than step back and forth at random (civ-clone/web-renderer#230,
//  #243). Always handles a worker.
import Terraforms from '@civ-clone/base-unit-trait-terraforms/Terraforms';
import FoundsCities from '@civ-clone/base-unit-trait-founds-cities/FoundsCities';
import moveUnit, { hasStepWorthTaking } from '../../lib/Unit/moveUnit';
import { ActionLookup } from '@civ-clone/base-strategy-ai/lib/actionLookup';
import AIStrategy from '@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Player from '@civ-clone/core-player/Player';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Unit from '@civ-clone/core-unit/Unit';
import idleWorker from '../../lib/Unit/idleWorker';
import {
  isPassenger,
  planPassenger,
  reachesOverseas,
  settlesOverseas,
  travel,
} from '../../lib/Unit/overseas';
import settlerWork, { isBoxedIn } from '../../lib/Unit/settlerWork';
import unitTurnContextFor from '@civ-clone/base-strategy-ai/Strategies/lib/unitTurnContextFor';

// Takes or carries on with a terrain job, whatever city sites there are. Whether there was one.
export type TakeTerrainJob = (
  player: Player,
  memory: Memory,
  unit: Unit,
  actions: ActionLookup
) => Promise<boolean>;

export class WorkerTurn extends AIStrategy {
  private _takeTerrainJob: TakeTerrainJob | null;

  constructor(
    dependencies: Dependencies,
    knowledge: Knowledge,
    takeTerrainJob: TakeTerrainJob | null = null
  ) {
    super(dependencies, knowledge);

    this._takeTerrainJob = takeTerrainJob;
  }

  // A unit that `FoundsCities` or `Terraforms`.
  handles(action: PlayerAction): boolean {
    const value = action.value();

    return (
      value instanceof Unit &&
      (value.hasTrait(FoundsCities) || value.hasTrait(Terraforms))
    );
  }

  async attempt(action: PlayerAction<Unit>): Promise<boolean> {
    const player = action.player(),
      unit = action.value(),
      memory = this.memoryFor(player),
      { actions, target, tile } = unitTurnContextFor(
        this.dependencies(),
        action
      ),
      { buildIrrigation, buildMine, buildRoad, foundCity } = actions;

    // One that founds no cities has nothing to do with sites for them: it works the land whether or not `TerrainWork`
    //  left it to go to one, and otherwise joins a city or waits in one.
    if (!unit.hasTrait(FoundsCities)) {
      if (!(await this._takeTerrainJob?.(player, memory, unit, actions))) {
        await idleWorker(
          this.dependencies(),
          player,
          memory,
          this.knowledge(),
          unit,
          actions
        );
      }

      return true;
    }

    // One of the founders its leader sends overseas before home is full, with no site of its own yet:
    //  it goes for one overseas, if there is one it could be ferried to (`lib/Unit/overseas`, civ-clone/web-renderer#374).
    if (
      !memory.unitTargetData.has(unit) &&
      settlesOverseas(this.dependencies(), player, memory, unit)
    ) {
      const passenger = planPassenger(
        this.dependencies(),
        player,
        memory,
        unit,
        'founder',
        memory.targets.goodSitesForCities
      );

      if (passenger) {
        if (!travel(this.dependencies(), player, memory, unit, passenger)) {
          await moveUnit(
            this.dependencies(),
            player,
            memory,
            this.knowledge(),
            unit
          );
        }

        return true;
      }
    }

    settlerWork(
      this.dependencies(),
      player,
      memory,
      this.knowledge(),
      unit,
      tile,
      target,
      {
        buildIrrigation,
        buildMine,
        buildRoad,
        foundCity,
      }
    );

    // Shut in where it is, with no way to any site (`isBoxedIn`): it works the land, or joins a city or waits in one, until
    //  it may try again. `TerrainWork` leaves a worker with a site in reach to go to it.
    if (
      !unit.destroyed() &&
      unit.active() &&
      unit.moves().value() >= 0.1 &&
      isBoxedIn(this.dependencies(), memory, unit)
    ) {
      if (!(await this._takeTerrainJob?.(player, memory, unit, actions))) {
        await idleWorker(
          this.dependencies(),
          player,
          memory,
          this.knowledge(),
          unit,
          actions
        );
      }

      return true;
    }

    // `TerrainWork` has found it no terrain job, and `settlerWork` no site and nothing to do where it stands.
    if (
      !unit.destroyed() &&
      unit.active() &&
      unit.moves().value() >= 0.1 &&
      unit.tile() === tile &&
      !memory.unitTargetData.has(unit) &&
      !hasStepWorthTaking(
        this.dependencies(),
        player,
        memory,
        this.knowledge(),
        unit
      )
    ) {
      // A city site on another landmass, with nothing to do here: it goes overseas (`lib/Unit/overseas`,
      //  civ-clone/web-renderer#374), from its port.
      //  Not one of a leader's who stays ashore (`reachesOverseas`), unless it's on its way.
      const passenger =
        isPassenger(memory, unit) ||
        reachesOverseas(this.dependencies(), player, unit.city())
          ? planPassenger(
              this.dependencies(),
              player,
              memory,
              unit,
              'founder',
              memory.targets.goodSitesForCities
            )
          : null;

      if (passenger) {
        if (!travel(this.dependencies(), player, memory, unit, passenger)) {
          await moveUnit(
            this.dependencies(),
            player,
            memory,
            this.knowledge(),
            unit
          );
        }

        return true;
      }

      await idleWorker(
        this.dependencies(),
        player,
        memory,
        this.knowledge(),
        unit,
        actions
      );

      return true;
    }

    // Settlers with moves to spare once they reach their site found their city there, rather than stepping off it again.
    if (
      judgesCitySites(this.dependencies().ruleRegistry) &&
      memory.unitPathData.get(unit)?.end() === memory.unitTargetData.get(unit)
    ) {
      const from = unit.tile();

      await moveUnit(
        this.dependencies(),
        player,
        memory,
        this.knowledge(),
        unit,
        { stopAtPathEnd: true, stopIfBlocked: true }
      );

      if (unit.destroyed() || !unit.active() || unit.tile() !== from) {
        return true;
      }
    }

    await moveUnit(this.dependencies(), player, memory, this.knowledge(), unit);

    return true;
  }
}

export default WorkerTurn;
