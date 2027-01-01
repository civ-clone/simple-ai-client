import {
  BribeUnit,
  EstablishEmbassy,
  IndustrialSabotage,
  InciteRevolt,
  InvestigateCity,
  MeetWithLeader,
  SneakStealTechnology,
  StealTechnology,
  SubvertCity,
} from '@civ-clone/library-unit/Actions';
import { Alphabet, Writing } from '@civ-clone/library-science/Advances';
import Action from '@civ-clone/core-unit/Action';
import AdvanceRegistry from '@civ-clone/core-science/AdvanceRegistry';
import AdvanceStolen from '@civ-clone/base-unit-action-steal-technology/AdvanceStolen';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import City from '@civ-clone/core-city/City';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerResearchRegistry from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  actionToTake,
  actionsToTake,
  diplomatMission,
} from '../lib/Unit/moveUnit';
import Effect from '@civ-clone/core-rule/Effect';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import MissionChoice from '@civ-clone/base-unit-agent/Rules/MissionChoice';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import MemoryRegistry from '@civ-clone/base-strategy-ai/lib/MemoryRegistry';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { expect } from 'chai';

describe('Diplomats', (): void => {
  it('should only steal: no embassies, investigating, sabotage, inciting, subverting, meeting kings or bribing', (): void => {
    // Only the class matters to the filter, so the actions are made without running their constructors.
    const offered = [
      EstablishEmbassy,
      InvestigateCity,
      IndustrialSabotage,
      InciteRevolt,
      SubvertCity,
      MeetWithLeader,
      BribeUnit,
      StealTechnology,
      SneakStealTechnology,
    ].map((ActionType) => Object.create(ActionType.prototype) as Action);

    expect(
      actionsToTake(offered).map((action) => action.constructor.name)
    ).to.deep.equal(['StealTechnology', 'SneakStealTechnology']);
  });

  describe('stealing from a player at peace', (): void => {
    // A computer player keeps its treaties, however strong it is (civ-clone/web-renderer#427).
    it('should do nothing, even when much the stronger', (): void => {
      const player = new Player(),
        rival = new Player(),
        dependencies = {
          memoryRegistry: new MemoryRegistry(),
          ruleRegistry: new RuleRegistry(),
          turn: { value: () => 1 },
          unitRegistry: { getByPlayer: () => [] },
        } as unknown as Dependencies,
        steal = Object.assign(Object.create(SneakStealTechnology.prototype), {
          _enemy: rival,
        }) as Action;

      expect(actionToTake(dependencies, player, [steal])).to.null;
    });
  });
  // civ-clone/web-renderer#972: v474.05's computer Diplomat steals, and sabotages the city where it has been robbed or
  //  there's nothing to take (civd `DIPLOMAT.C` `dip_menu`).
  describe("at another player's city", (): void => {
    const setUp = ({
      robbed = false,
      rivalKnows = [Alphabet, Writing],
      barbarian = false,
      atPeace = false,
    }: {
      robbed?: boolean;
      rivalKnows?: (typeof Alphabet)[];
      barbarian?: boolean;
      atPeace?: boolean;
    } = {}) => {
      const ruleRegistry = new RuleRegistry(),
        advanceRegistry = new AdvanceRegistry(),
        playerResearchRegistry = new PlayerResearchRegistry(),
        player = new Player(ruleRegistry),
        rival = new Player(ruleRegistry),
        city = Object.assign(Object.create(City.prototype), {
          player: () => rival,
        }) as City,
        interactions: unknown[] = [],
        [playerResearch, rivalResearch] = [player, rival].map(
          (owner: Player): PlayerResearch =>
            new PlayerResearch(owner, advanceRegistry, ruleRegistry)
        );

      playerResearchRegistry.register(playerResearch, rivalResearch);
      playerResearch.addAdvance(Alphabet);
      rivalKnows.forEach((AdvanceType) =>
        rivalResearch.addAdvance(AdvanceType)
      );

      if (barbarian) {
        rival.setCivilization(new Barbarian());
      }

      if (robbed) {
        interactions.push(
          Object.assign(Object.create(AdvanceStolen.prototype), {
            city: () => city,
          })
        );
      }

      const declared = () =>
          atPeace ? [new Peace(player, rival, new Never(), ruleRegistry)] : [],
        dependencies = {
          interactionRegistry: {
            entries: () => interactions,
            getByPlayers: declared,
            getDeclarationsByPlayers: declared,
          },
          playerResearchRegistry,
          ruleRegistry,
        } as unknown as Dependencies,
        steal = Object.assign(Object.create(StealTechnology.prototype), {
          _city: city,
        }) as Action,
        sabotage = Object.assign(Object.create(IndustrialSabotage.prototype), {
          _city: city,
        }) as Action,
        // Offered as civ1-unit offers them: Steal Technology only against a city not already robbed.
        offered = robbed ? [sabotage] : [steal, sabotage];

      return { dependencies, offered, player, sabotage, steal };
    };

    it('should steal where there is something new to take', (): void => {
      const { dependencies, offered, player, steal } = setUp();

      expect(actionToTake(dependencies, player, offered)).to.equal(steal);
    });

    it('should sabotage a city already robbed', (): void => {
      const { dependencies, offered, player, sabotage } = setUp({
        robbed: true,
      });

      expect(actionToTake(dependencies, player, offered)).to.equal(sabotage);
    });

    it('should sabotage a city whose owner knows nothing new to it', (): void => {
      const { dependencies, offered, player, sabotage } = setUp({
        rivalKnows: [Alphabet],
      });

      expect(actionToTake(dependencies, player, offered)).to.equal(sabotage);
    });

    it("should sabotage a Barbarian city, whose advances v474.05 doesn't know", (): void => {
      const { dependencies, offered, player, sabotage } = setUp({
        barbarian: true,
      });

      expect(actionToTake(dependencies, player, offered)).to.equal(sabotage);
    });

    // At peace civ1-unit offers the theft only as SneakStealTechnology, but sabotage as it is.
    it("should leave a treaty partner's city alone, robbed or not", (): void => {
      [false, true].forEach((robbed: boolean): void => {
        const { dependencies, player, sabotage } = setUp({
            atPeace: true,
            robbed,
          }),
          sneakSteal = Object.create(SneakStealTechnology.prototype) as Action;

        expect(
          actionToTake(
            dependencies,
            player,
            robbed ? [sabotage] : [sneakSteal, sabotage]
          )
        ).to.null;
      });
    });

    it('should take no theft that would find nothing, with sabotage not offered', (): void => {
      const { dependencies, player, steal } = setUp({ rivalKnows: [Alphabet] });

      expect(actionToTake(dependencies, player, [steal])).to.null;
    });

    it('should leave a tile where sabotage is not offered to the usual choice', (): void => {
      const { dependencies, player, steal } = setUp();

      expect(diplomatMission(dependencies, player, [steal])).to.undefined;
    });

    it('should leave it to the rules where they choose the mission (Civ2)', (): void => {
      const { dependencies, offered, player } = setUp({ robbed: true });

      dependencies.ruleRegistry.register(
        new MissionChoice(new Effect((): undefined => undefined))
      );

      expect(diplomatMission(dependencies, player, offered)).to.undefined;
    });

    it('should leave Civ2 to steal from a city already robbed, or with nothing new, as its rules decide', (): void => {
      [{ robbed: true }, { rivalKnows: [Alphabet] }].forEach(
        (options): void => {
          const { dependencies, player, steal } = setUp(options);

          dependencies.ruleRegistry.register(
            new MissionChoice(new Effect((): undefined => undefined))
          );

          expect(actionToTake(dependencies, player, [steal])).to.equal(steal);
        }
      );
    });
  });
});
