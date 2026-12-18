// Generic: opening negotiations with the players one of our units meets, and seeing them through.
import { IInteraction } from '@civ-clone/core-diplomacy/Interaction';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import { ChoiceMeta } from '@civ-clone/core-client/ChoiceMeta';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import Unit from '@civ-clone/core-unit/Unit';
import answer from '@civ-clone/core-diplomacy/Negotiation/answer';
import mayNegotiate from '@civ-clone/library-diplomacy/lib/mayNegotiate';
import playersMet, {
  playersAdded,
} from '@civ-clone/library-diplomacy/lib/playersMet';

declare global {
  interface ChoiceMetaDataMap {
    'negotiation.next-step': IAction;
  }
}

const awaitTimeout = (delay: number, reason?: any) =>
  new Promise<void>((resolve, reject) =>
    setTimeout(() => (reason === undefined ? resolve() : reject(reason)), delay)
  );

// How long a computer player is given to answer a step.
export const ANSWER_TIMEOUT = 500;

// The times in a row everyone asked may say nothing (a computer player that didn't answer in time, or answered with
//  nothing) before the negotiation is ended for them: asked again without end, one that never answers would hold its
//  player's turn, and so the game, for ever (civ-clone/web-renderer#877). A person is waited for however long they
//  take, so this never ends a meeting they are thinking about.
export const MOST_UNANSWERED = 5;

// Who chooses the next step of `negotiation` from `offered`: the player whose steps they are, or, when they're more
//  than one player's, whoever the last interaction was for. Usually those are the same, but not always: after the
//  hand-over in a meeting at peace, the other player's acknowledgement is for the computer player, and the next move
//  is the other player's (civ-clone/web-renderer#450). The page's own client asks the same way.
export const choosers = (
  negotiation: Negotiation,
  offered: IAction[]
): Player[] => {
  const actors = Array.from(new Set(offered.map((step) => step.by()))),
    lastInteraction = negotiation.lastInteraction();

  if (actors.length === 1) {
    return actors;
  }

  return lastInteraction !== null
    ? lastInteraction.for()
    : negotiation.players().slice(1);
};

export const handleNegotiation = async (
  dependencies: Dependencies,
  player: Player,
  other: Player
): Promise<Negotiation> => {
  const negotiation = new Negotiation(player, other, dependencies.ruleRegistry);

  negotiation.proceed(
    new Initiate(player, negotiation, dependencies.ruleRegistry) as IAction
  );

  let unanswered = 0;

  while (!negotiation.terminated()) {
    const said = negotiation.interactions().length;

    // The steps on offer, worked out once for the first player asked: each call makes new actions.
    let offered: IAction[] | null = negotiation.nextSteps();

    const players = choosers(negotiation, offered);

    await players.reduce(
      async (promise, participant) =>
        promise
          .then(async () => {
            const client = dependencies.clientRegistry.getByPlayer(participant),
              nextSteps = offered ?? negotiation.nextSteps(),
              resultPromise = Promise.race([
                client.chooseFromList(
                  new ChoiceMeta(
                    nextSteps,
                    'negotiation.next-step',
                    negotiation
                  )
                ),
                client instanceof AIClient
                  ? awaitTimeout(
                      ANSWER_TIMEOUT,
                      new Error(
                        `Timeout waiting for ${client.player().id()} (${
                          client.player().civilization().sourceClass().name
                        }) - sent ${nextSteps.length} options`
                      )
                    )
                  : new Promise<void>(() => {}),
              ]);

            offered = null;

            const interaction = await resultPromise;

            if (!interaction) {
              return;
            }

            // An answer is settled before it's recorded, so a deal that can't be carried out isn't recorded as accepted.
            if (interaction instanceof Resolution) {
              await answer(interaction, dependencies.ruleRegistry);
            } else {
              negotiation.proceed(interaction);
            }

            // Sleep for a bit to ensure any other async actions have taken place
            await awaitTimeout(20);
          })
          .catch((reason) => console.error(reason)),
      Promise.resolve()
    );

    if (negotiation.terminated()) {
      break;
    }

    unanswered =
      negotiation.interactions().length === said ? unanswered + 1 : 0;

    if (unanswered >= MOST_UNANSWERED) {
      // A rule that throws on the ending is reported as one that throws on an answer is: the negotiation has ended
      //  by then, as the step is recorded before the rules hear of it.
      try {
        negotiation.proceed(
          new Terminate(
            player,
            negotiation,
            dependencies.ruleRegistry
          ) as IAction
        );
      } catch (reason) {
        console.error(reason);
      }
    }
  }

  dependencies.interactionRegistry.register(negotiation as IInteraction);

  return negotiation;
};

// Negotiates, one after another, with each other player `unit` meets where it stands (`playersMet`: those with a unit
//  next to it, and whoever the ruleset adds) and that may negotiate with `player` now. With `addedOnly`, only with
//  those the ruleset adds (`playersAdded`): who a unit meets for standing where it is, before it has moved.
export const canNegotiate = async (
  dependencies: Dependencies,
  player: Player,
  unit: Unit,
  { addedOnly = false }: { addedOnly?: boolean } = {}
): Promise<void> => {
  const met = addedOnly
    ? playersAdded(unit, dependencies.ruleRegistry)
    : playersMet(unit, dependencies.unitRegistry, dependencies.ruleRegistry);

  if (met.length === 0) {
    return;
  }

  await met
    // How often players talk is the ruleset's to say (`MayNegotiate`).
    .filter((other) =>
      mayNegotiate(
        player,
        other,
        dependencies.ruleRegistry,
        dependencies.interactionRegistry,
        dependencies.turn
      )
    )
    .reduce(
      (promise, other): Promise<any> =>
        promise.then(() => handleNegotiation(dependencies, player, other)),
      Promise.resolve()
    );
};

// Negotiates with whoever the ruleset has each of `player`'s units meet where it stands (`playersAdded`), one unit
//  after another, as a turn starts: every unit, fortified or sentried as well as those about to move, so that one that
//  stands still still meets those the ruleset says it does (civ-clone/web-renderer#1801). With no `Meets` rule, nobody.
export const meetWhereStanding = async (
  dependencies: Dependencies,
  player: Player
): Promise<void> => {
  for (const unit of dependencies.unitRegistry.getByPlayer(player)) {
    if (unit.destroyed()) {
      continue;
    }

    // A rule that throws is reported, and the other units still meet whoever they meet: thrown, it would end the
    //  player's turn before any unit had moved.
    try {
      await canNegotiate(dependencies, player, unit, { addedOnly: true });
    } catch (error) {
      console.error(error);
    }
  }
};

export default canNegotiate;
