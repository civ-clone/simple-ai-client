import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { isAggressive } from '../lib/Unit/airWar';
import Aggressive from '@civ-clone/base-leader-trait-aggression/Aggression/Aggressive';
import AggressionNormal from '@civ-clone/base-leader-trait-aggression/Aggression/Normal';
import Friendly from '@civ-clone/base-leader-trait-aggression/Aggression/Friendly';
import { AggressionScale } from '@civ-clone/core-civilization/LeaderScale';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Leader from '@civ-clone/core-civilization/Leader';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Trait from '@civ-clone/core-civilization/Trait';
import TraitPlace from '@civ-clone/core-civilization/TraitPlace';
import { instance as traitPlaceRegistryInstance } from '@civ-clone/core-civilization/TraitPlaceRegistry';
import TraitRegistry from '@civ-clone/core-civilization/TraitRegistry';
import { expect } from 'chai';

class SomeLeader extends Leader {}

// A trait from no package this one knows of.
class Unheard extends Trait {
  constructor(LeaderType: typeof Leader) {
    super(LeaderType, 0);
  }
}

type TraitType = new (LeaderType: typeof Leader) => Trait;

const ledWith = (
  ...traits: TraitType[]
): { player: Player; traitRegistry: TraitRegistry } => {
  const traitRegistry = new TraitRegistry(),
    player = new Player(new RuleRegistry()),
    civilization = new Civilization();

  traitRegistry.register(
    ...traits.map((TraitType) => new TraitType(SomeLeader))
  );
  player.setCivilization(civilization);
  civilization.setLeader(new SomeLeader(traitRegistry));

  return { player, traitRegistry };
};

describe("the leader's aggression", (): void => {
  it('should read whether it is aggressive from the leader’s trait, and none as the middle', (): void => {
    (
      [
        [Aggressive, true],
        [AggressionNormal, false],
        [Friendly, false],
      ] as [TraitType, boolean][]
    ).forEach(([TraitType, expected]) => {
      const { player, traitRegistry } = ledWith(TraitType);

      expect(isAggressive({ traitRegistry } as Dependencies, player)).to.equal(
        expected
      );
    });

    const { player, traitRegistry } = ledWith();

    expect(isAggressive({ traitRegistry } as Dependencies, player)).to.equal(
      false
    );
  });

  it('should count a trait it has never heard of towards whether it is aggressive', (): void => {
    const place = new TraitPlace(Unheard, AggressionScale, 1),
      { player, traitRegistry } = ledWith(Unheard);

    traitPlaceRegistryInstance.register(place);

    try {
      expect(isAggressive({ traitRegistry } as Dependencies, player)).to.equal(
        true
      );
    } finally {
      traitPlaceRegistryInstance.unregister(place);
    }

    expect(isAggressive({ traitRegistry } as Dependencies, player)).to.equal(
      false
    );
  });
});
