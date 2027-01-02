import { Land } from '@civ-clone/library-unit/Types';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Unit from '@civ-clone/core-unit/Unit';
import { isA } from '@civ-clone/core-unit/traits';
import { isAttackerBy } from '@civ-clone/base-strategy-ai/Rules/Attacker';

// Generic: whether a land unit is one to attack with: what the rule set says of its type (`Attacker`), or with no such rule,
//  whether it attacks better than it defends.
export const isAttacker = (unit: Unit, ruleRegistry: RuleRegistry): boolean =>
  isA(unit, Land) &&
  isAttackerBy(
    ruleRegistry,
    unit.constructor as typeof Unit,
    unit.attack().value(),
    unit.defence().value()
  );

export default isAttacker;
