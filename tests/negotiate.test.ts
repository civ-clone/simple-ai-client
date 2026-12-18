import { ChoiceMeta } from '@civ-clone/core-client/ChoiceMeta';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import {
  MOST_UNANSWERED,
  canNegotiate,
  meetWhereStanding,
  choosers,
  handleNegotiation,
} from '../lib/Diplomacy/negotiate';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import Effect from '@civ-clone/core-rule/Effect';
import MayNegotiate from '@civ-clone/library-diplomacy/Rules/Player/MayNegotiate';
import Meets from '@civ-clone/library-diplomacy/Rules/Unit/Meets';
import Unit from '@civ-clone/core-unit/Unit';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Deal from '@civ-clone/core-deal/Deal';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Step from '@civ-clone/core-diplomacy/Rules/Negotiation/Step';
import Term from '@civ-clone/core-deal/Term';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TermValid from '@civ-clone/core-deal/Rules/TermValid';
import { expect } from 'chai';

// By identity: a failed deep comparison of two players would print the whole game.
const only = (players: Player[], player: Player): boolean =>
  players.length === 1 && players[0] === player;

// A meeting between `computer` and `human`, its last interaction for `lastFor` (or none), and steps made by `by`.
const setUp = (lastFor: 'computer' | 'human' | null) => {
  const ruleRegistry = new RuleRegistry(),
    computer = new Player(ruleRegistry),
    human = new Player(ruleRegistry),
    players = { computer, human },
    negotiation = Object.assign(
      new Negotiation(computer, human, ruleRegistry),
      {
        lastInteraction: () =>
          lastFor === null ? null : { for: () => [players[lastFor]] },
      }
    ) as unknown as Negotiation,
    steps = (...by: ('computer' | 'human')[]): IAction[] =>
      by.map((who) => ({ by: () => players[who] } as unknown as IAction));

  return { computer, human, negotiation, steps };
};

describe('choosers (civ-clone/web-renderer#450)', (): void => {
  it("asks the player whose steps are on offer, even when the last interaction was for the other: the human's move after the hand-over", (): void => {
    // The human's OK to "You respond..." is for the computer player, but the demand and the goodbye are the human's.
    const { human, negotiation, steps } = setUp('computer');

    expect(only(choosers(negotiation, steps('human', 'human')), human)).true;
  });

  it("asks whoever the last interaction was for when the steps are more than one player's", (): void => {
    const { human, negotiation, steps } = setUp('human');

    expect(only(choosers(negotiation, steps('computer', 'human')), human)).true;
  });

  it('asks the player met when nothing has been said yet', (): void => {
    const { human, negotiation, steps } = setUp(null);

    expect(only(choosers(negotiation, steps('computer', 'human')), human)).true;
  });
});

describe('handleNegotiation (civ-clone/web-renderer#877)', (): void => {
  // A meeting under no rules at all, so the only step ever on offer is leaving, with a client for both players that
  //  answers the `answers`th time it's asked and with nothing before that.
  const meet = async (answers: number) => {
    const ruleRegistry = new RuleRegistry(),
      player = new Player(ruleRegistry),
      other = new Player(ruleRegistry),
      registered: unknown[] = [];

    let asked = 0;

    const negotiation = await handleNegotiation(
      {
        ruleRegistry,
        clientRegistry: {
          getByPlayer: () => ({
            chooseFromList: async (
              meta: ChoiceMeta<'negotiation.next-step'>
            ): Promise<IAction | undefined> =>
              ++asked >= answers ? meta.choices()[0].value() : undefined,
          }),
        },
        interactionRegistry: {
          register: (interaction: unknown) => registered.push(interaction),
        },
      } as unknown as Dependencies,
      player,
      other
    );

    return { asked, negotiation, player, registered };
  };

  it('ends a negotiation no one answers, rather than asking for ever', async (): Promise<void> => {
    const { asked, negotiation, player, registered } = await meet(Infinity);

    expect(asked).equal(MOST_UNANSWERED);
    expect(negotiation.terminated()).true;
    expect(negotiation.lastInteraction()).instanceof(Terminate);
    expect(negotiation.lastInteraction()!.by() === player).true;
    expect(registered.length).equal(1);
  });

  it('goes on asking a player who has only been slow, and takes the answer', async (): Promise<void> => {
    const { asked, negotiation } = await meet(MOST_UNANSWERED - 1);

    expect(asked).equal(MOST_UNANSWERED - 1);
    expect(negotiation.terminated()).true;
    // Initiate, then the one answer: nothing was ended for them.
    expect(negotiation.interactions().length).equal(2);
  });
});

describe('handleNegotiation with a deal (civ-clone/web-renderer#2133)', (): void => {
  // A meeting in which the player that opens it puts a deal, of one term the game may or may not be able to give, and
  //  the other agrees to it.
  const meet = async (possible: boolean) => {
    const ruleRegistry = new RuleRegistry(),
      player = new Player(ruleRegistry),
      other = new Player(ruleRegistry),
      given: Term[] = [];

    ruleRegistry.register(
      new TermInRules(new Effect((): boolean => true)),
      new TermValid(new Effect((): boolean => possible)),
      new TermCarriedOut(
        new Effect((term: Term): void => {
          given.push(term);
        })
      ),
      new Step(
        new Effect((negotiation: Negotiation): IAction => {
          const last = negotiation.lastInteraction();

          return last instanceof ProposeDeal
            ? new Accept(other, last, ruleRegistry)
            : last instanceof Resolution
            ? new Terminate(player, negotiation, ruleRegistry)
            : new ProposeDeal(
                new Deal(player, other, new Term(player, other)),
                player,
                negotiation,
                {},
                ruleRegistry
              );
        })
      )
    );

    const negotiation = await handleNegotiation(
      {
        ruleRegistry,
        clientRegistry: {
          getByPlayer: () => ({
            chooseFromList: async (
              meta: ChoiceMeta<'negotiation.next-step'>
            ): Promise<IAction> => meta.choices()[0].value(),
          }),
        },
        interactionRegistry: { register: (): void => {} },
      } as unknown as Dependencies,
      player,
      other
    );

    return {
      given: given.length,
      said: negotiation
        .interactions()
        .map((interaction) => interaction.constructor.name),
    };
  };

  it('gives what was agreed, once', async (): Promise<void> => {
    expect(await meet(true)).eql({
      given: 1,
      said: ['Initiate', 'ProposeDeal', 'Accept', 'Terminate'],
    });
  });

  it('records one that can’t be given as lapsed, not as accepted', async (): Promise<void> => {
    expect(await meet(false)).eql({
      given: 0,
      said: ['Initiate', 'ProposeDeal', 'Lapsed', 'Terminate'],
    });
  });
});

describe('canNegotiate (civ-clone/web-renderer#733)', (): void => {
  class Computer extends AIClient {
    async takeTurn(): Promise<void> {}
  }

  // A unit of a computer player's with a person's unit and another computer player's next to it, under no rules but
  //  those given, so every meeting is left at once. Answers who was met, in order.
  const meetAround = async (
    options: { addedOnly?: boolean } | undefined,
    ...rules: Meets[]
  ): Promise<{ met: Player[]; person: Player; computer: Player }> => {
    const ruleRegistry = new RuleRegistry(),
      // Named, as a computer player that is asked for a step is named in case it never answers.
      named = (): Player =>
        Object.assign(new Player(ruleRegistry), {
          civilization: () => ({ sourceClass: () => ({ name: 'Any' }) }),
        }) as Player,
      player = named(),
      person = named(),
      computer = named(),
      met: Player[] = [],
      choose = async (
        meta: ChoiceMeta<'negotiation.next-step'>
      ): Promise<IAction> => meta.choices()[0].value(),
      clients = new Map<Player, unknown>([
        [
          player,
          Object.assign(new Computer(player), { chooseFromList: choose }),
        ],
        [
          computer,
          Object.assign(new Computer(computer), { chooseFromList: choose }),
        ],
        [person, { chooseFromList: choose }],
      ]),
      neighbours = [{ players: [person] }, { players: [computer, player] }];

    ruleRegistry.register(...rules);

    await canNegotiate(
      {
        ruleRegistry,
        clientRegistry: {
          getByPlayer: (of: Player) => clients.get(of),
        },
        interactionRegistry: {
          getByPlayers: () => [],
          register: (negotiation: Negotiation) =>
            met.push(negotiation.players()[1]),
        },
        turn: { value: () => 1 },
        unitRegistry: {
          getByTile: (tile: { players: Player[] }) =>
            tile.players.map((owner) => ({ player: () => owner })),
        },
      } as unknown as Dependencies,
      player,
      {
        player: () => player,
        tile: () => ({ getNeighbours: () => neighbours }),
      } as unknown as Unit,
      options
    );

    return { met, person, computer };
  };

  it('meets each other player with a unit next door, once', async (): Promise<void> => {
    const { met, person, computer } = await meetAround(undefined);

    expect(met.length).equal(2);
    expect(met[0] === person).true;
    expect(met[1] === computer).true;
  });

  it('meets only the players the ruleset adds when asked to, and nobody with no rule', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      added = new Player(ruleRegistry),
      { met } = await meetAround(
        { addedOnly: true },
        new Meets(new Effect((): Player[] => [added]))
      );

    expect(only(met, added)).true;
    expect((await meetAround({ addedOnly: true })).met.length).equal(0);
  });

  it('meets the players the ruleset adds too (`Meets`)', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      added = new Player(ruleRegistry),
      { met } = await meetAround(
        undefined,
        new Meets(new Effect((): Player[] => [added]))
      );

    expect(met.length).equal(3);
    expect(met[2] === added).true;
  });

  it('does not meet a player the rules say may not negotiate now', async (): Promise<void> => {
    const { met } = await meetAround(
      undefined,
      new MayNegotiate(new Effect((): boolean => false)) as unknown as Meets
    );

    expect(met.length).equal(0);
  });
});

describe('meetWhereStanding (civ-clone/web-renderer#1801)', (): void => {
  class Computer extends AIClient {
    async takeTurn(): Promise<void> {}
  }

  it('meets, for each of the player’s units still in the game, whoever the ruleset has it meet where it stands', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      named = (): Player =>
        Object.assign(new Player(ruleRegistry), {
          civilization: () => ({ sourceClass: () => ({ name: 'Any' }) }),
        }) as Player,
      player = named(),
      others = [named(), named(), named()],
      met: Player[] = [],
      choose = async (
        meta: ChoiceMeta<'negotiation.next-step'>
      ): Promise<IAction> => meta.choices()[0].value(),
      // Each unit meets the player of the same index; the last is destroyed.
      units = others.map(
        (other, index) =>
          ({
            other,
            destroyed: () => index === 2,
            player: () => player,
            tile: () => ({ getNeighbours: () => [] }),
          } as unknown as Unit)
      );

    ruleRegistry.register(
      new Meets(
        new Effect((unit: Unit): Player[] => [
          (unit as unknown as { other: Player }).other,
        ])
      )
    );

    await meetWhereStanding(
      {
        ruleRegistry,
        clientRegistry: {
          getByPlayer: (of: Player) =>
            Object.assign(new Computer(of), { chooseFromList: choose }),
        },
        interactionRegistry: {
          getByPlayers: () => [],
          register: (negotiation: Negotiation) =>
            met.push(negotiation.players()[1]),
        },
        turn: { value: () => 1 },
        unitRegistry: {
          getByPlayer: (of: Player) => (of === player ? units : []),
        },
      } as unknown as Dependencies,
      player
    );

    expect(met.length).equal(2);
    expect(met[0] === others[0]).true;
    expect(met[1] === others[1]).true;
  });

  it('goes on to the next unit when a rule throws for one, and reports it', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      player = new Player(ruleRegistry),
      asked: Unit[] = [],
      units = [0, 1].map(
        () =>
          ({
            destroyed: () => false,
            player: () => player,
          } as unknown as Unit)
      ),
      reported: unknown[] = [],
      consoleError = console.error;

    ruleRegistry.register(
      new Meets(
        new Effect((unit: Unit): Player[] => {
          asked.push(unit);

          if (unit === units[0]) {
            throw new Error('a broken rule');
          }

          return [];
        })
      )
    );

    console.error = (error: unknown): void => {
      reported.push(error);
    };

    try {
      await meetWhereStanding(
        {
          ruleRegistry,
          unitRegistry: { getByPlayer: () => units },
        } as unknown as Dependencies,
        player
      );
    } finally {
      console.error = consoleError;
    }

    expect(asked.length).equal(2);
    expect(reported.length).equal(1);
  });
});
