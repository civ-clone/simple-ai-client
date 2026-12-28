// Generic: answers what a Caravan just built should carry (`city.trade-goods`), which a ruleset with goods asks of a
//  person, where the turn is played for them. It takes the first offered: one of the city's supplies wherever it has one
//  free, as a ruleset offers food last. A random pick, which any other list gets, would send food away.
import AIStrategy from '@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy';
import ChooseFromList from '@civ-clone/core-strategy-ai-client/PlayerActions/ChooseFromList';
import PlayerAction from '@civ-clone/core-player/PlayerAction';

/** The list's key, which the ruleset declares. */
export const TRADE_GOODS_KEY = 'city.trade-goods';

export class TradeGoodsAnswer extends AIStrategy {
  handles(action: PlayerAction): boolean {
    return (
      action instanceof ChooseFromList &&
      (action.value().meta().key() as string) === TRADE_GOODS_KEY
    );
  }

  attempt(action: ChooseFromList): boolean {
    const data = action.value(),
      [first] = data.meta().choices();

    if (first === undefined) {
      return false;
    }

    data.choose(first.value());

    return true;
  }
}

export default TradeGoodsAnswer;
