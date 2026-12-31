import AIStrategy from '@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy';
import ChooseFromList from '@civ-clone/core-strategy-ai-client/PlayerActions/ChooseFromList';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
/** The list's key, which the ruleset declares. */
export declare const TRADE_GOODS_KEY = "city.trade-goods";
export declare class TradeGoodsAnswer extends AIStrategy {
    handles(action: PlayerAction): boolean;
    attempt(action: ChooseFromList): boolean;
}
export default TradeGoodsAnswer;
