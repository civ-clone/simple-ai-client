"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TradeGoodsAnswer = exports.TRADE_GOODS_KEY = void 0;
// Generic: answers what a Caravan just built should carry (`city.trade-goods`), which a ruleset with goods asks of a
//  person, where the turn is played for them. It takes the first offered: one of the city's supplies wherever it has one
//  free, as a ruleset offers food last. A random pick, which any other list gets, would send food away.
const AIStrategy_1 = require("@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy");
const ChooseFromList_1 = require("@civ-clone/core-strategy-ai-client/PlayerActions/ChooseFromList");
/** The list's key, which the ruleset declares. */
exports.TRADE_GOODS_KEY = 'city.trade-goods';
class TradeGoodsAnswer extends AIStrategy_1.default {
    handles(action) {
        return (action instanceof ChooseFromList_1.default &&
            action.value().meta().key() === exports.TRADE_GOODS_KEY);
    }
    attempt(action) {
        const data = action.value(), [first] = data.meta().choices();
        if (first === undefined) {
            return false;
        }
        data.choose(first.value());
        return true;
    }
}
exports.TradeGoodsAnswer = TradeGoodsAnswer;
exports.default = TradeGoodsAnswer;
//# sourceMappingURL=TradeGoodsAnswer.js.map