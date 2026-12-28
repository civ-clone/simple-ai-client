import {
  TRADE_GOODS_KEY,
  TradeGoodsAnswer,
} from '../Strategies/City/TradeGoodsAnswer';
import ChoiceMeta from '@civ-clone/core-client/ChoiceMeta';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import StrategyAIClient from '@civ-clone/core-strategy-ai-client/StrategyAIClient';
import StrategyRegistry from '@civ-clone/core-strategy/StrategyRegistry';
import { createStrategies, dependenciesFor } from '../registerStrategies';
import { Game } from '@civ-clone/core-game';
import { expect } from 'chai';

describe('TradeGoodsAnswer', (): void => {
  const answer = (key: string, choices: unknown[]): Promise<unknown> => {
    const strategyRegistry = new StrategyRegistry(),
      player = new Player(new RuleRegistry());

    strategyRegistry.register(
      ...createStrategies(dependenciesFor(new Game())).filter(
        (strategy) => strategy instanceof TradeGoodsAnswer
      )
    );

    return new StrategyAIClient(player, strategyRegistry).chooseFromList(
      new ChoiceMeta<any>(choices as any[], key as any)
    );
  };

  it('takes the first goods offered, never the food offered last', async (): Promise<void> => {
    for (let turn = 0; turn < 20; turn++) {
      expect(await answer(TRADE_GOODS_KEY, ['Wool', 'Silk', 'Food'])).equal(
        'Wool'
      );
    }
  });
});
