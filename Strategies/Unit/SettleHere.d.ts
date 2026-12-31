import AIStrategy from '@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Unit from '@civ-clone/core-unit/Unit';
export declare class SettleHere extends AIStrategy {
    handles(action: PlayerAction): boolean;
    attempt(action: PlayerAction<Unit>): boolean;
}
export default SettleHere;
