import AIStrategy from '@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import Unit from '@civ-clone/core-unit/Unit';
export declare class AirWar extends AIStrategy {
    handles(action: PlayerAction): boolean;
    attempt(action: PlayerAction<Unit>): Promise<boolean>;
    private goHome;
}
export default AirWar;
