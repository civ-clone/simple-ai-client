// Generic: whether a rule set says what a computer player pays into each of its cities' builds (`ProductionFunding`,
//  Civilization II's), in place of the shared AI's own ways of spending on them.
import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import { productionFunding } from '@civ-clone/base-strategy-ai/Rules/ProductionFunding';

// Whether the rule set funds what `city` builds, so that it's bought whole only to defend the city, and never paid into
//  another way.
export const isFunded = (dependencies: Dependencies, city: City): boolean =>
  dependencies.playerTreasuryRegistry
    .getByPlayer(city.player())
    .some(
      (treasury: PlayerTreasury): boolean =>
        productionFunding(dependencies.ruleRegistry, city, treasury) !== null
    );

export default isFunded;
