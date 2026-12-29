import { ActionLookup } from '@civ-clone/base-strategy-ai/lib/actionLookup';
import AIStrategy from '@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Player from '@civ-clone/core-player/Player';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Unit from '@civ-clone/core-unit/Unit';
export type TakeTerrainJob = (
  player: Player,
  memory: Memory,
  unit: Unit,
  actions: ActionLookup
) => Promise<boolean>;
export declare class WorkerTurn extends AIStrategy {
  private _takeTerrainJob;
  constructor(
    dependencies: Dependencies,
    knowledge: Knowledge,
    takeTerrainJob?: TakeTerrainJob | null
  );
  handles(action: PlayerAction): boolean;
  attempt(action: PlayerAction<Unit>): Promise<boolean>;
}
export default WorkerTurn;
