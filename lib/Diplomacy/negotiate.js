"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.meetWhereStanding = exports.canNegotiate = exports.handleNegotiation = exports.choosers = exports.MOST_UNANSWERED = exports.ANSWER_TIMEOUT = void 0;
const AIClient_1 = require("@civ-clone/core-ai-client/AIClient");
const ChoiceMeta_1 = require("@civ-clone/core-client/ChoiceMeta");
const Initiate_1 = require("@civ-clone/core-diplomacy/Negotiation/Initiate");
const Negotiation_1 = require("@civ-clone/core-diplomacy/Negotiation");
const Resolution_1 = require("@civ-clone/core-diplomacy/Proposal/Resolution");
const Terminate_1 = require("@civ-clone/core-diplomacy/Negotiation/Terminate");
const answer_1 = require("@civ-clone/core-diplomacy/Negotiation/answer");
const mayNegotiate_1 = require("@civ-clone/library-diplomacy/lib/mayNegotiate");
const playersMet_1 = require("@civ-clone/library-diplomacy/lib/playersMet");
const awaitTimeout = (delay, reason) => new Promise((resolve, reject) => setTimeout(() => (reason === undefined ? resolve() : reject(reason)), delay));
// How long a computer player is given to answer a step.
exports.ANSWER_TIMEOUT = 500;
// The times in a row everyone asked may say nothing (a computer player that didn't answer in time, or answered with
//  nothing) before the negotiation is ended for them: asked again without end, one that never answers would hold its
//  player's turn, and so the game, for ever (civ-clone/web-renderer#877). A person is waited for however long they
//  take, so this never ends a meeting they are thinking about.
exports.MOST_UNANSWERED = 5;
// Who chooses the next step of `negotiation` from `offered`: the player whose steps they are, or, when they're more
//  than one player's, whoever the last interaction was for. Usually those are the same, but not always: after the
//  hand-over in a meeting at peace, the other player's acknowledgement is for the computer player, and the next move
//  is the other player's (civ-clone/web-renderer#450). The page's own client asks the same way.
const choosers = (negotiation, offered) => {
    const actors = Array.from(new Set(offered.map((step) => step.by()))), lastInteraction = negotiation.lastInteraction();
    if (actors.length === 1) {
        return actors;
    }
    return lastInteraction !== null
        ? lastInteraction.for()
        : negotiation.players().slice(1);
};
exports.choosers = choosers;
const handleNegotiation = async (dependencies, player, other) => {
    const negotiation = new Negotiation_1.default(player, other, dependencies.ruleRegistry);
    negotiation.proceed(new Initiate_1.default(player, negotiation, dependencies.ruleRegistry));
    let unanswered = 0;
    while (!negotiation.terminated()) {
        const said = negotiation.interactions().length;
        // The steps on offer, worked out once for the first player asked: each call makes new actions.
        let offered = negotiation.nextSteps();
        const players = (0, exports.choosers)(negotiation, offered);
        await players.reduce(async (promise, participant) => promise
            .then(async () => {
            const client = dependencies.clientRegistry.getByPlayer(participant), nextSteps = offered !== null && offered !== void 0 ? offered : negotiation.nextSteps(), resultPromise = Promise.race([
                client.chooseFromList(new ChoiceMeta_1.ChoiceMeta(nextSteps, 'negotiation.next-step', negotiation)),
                client instanceof AIClient_1.default
                    ? awaitTimeout(exports.ANSWER_TIMEOUT, new Error(`Timeout waiting for ${client.player().id()} (${client.player().civilization().sourceClass().name}) - sent ${nextSteps.length} options`))
                    : new Promise(() => { }),
            ]);
            offered = null;
            const interaction = await resultPromise;
            if (!interaction) {
                return;
            }
            // An answer is settled before it's recorded, so a deal that can't be carried out isn't recorded as accepted.
            if (interaction instanceof Resolution_1.default) {
                await (0, answer_1.default)(interaction, dependencies.ruleRegistry);
            }
            else {
                negotiation.proceed(interaction);
            }
            // Sleep for a bit to ensure any other async actions have taken place
            await awaitTimeout(20);
        })
            .catch((reason) => console.error(reason)), Promise.resolve());
        if (negotiation.terminated()) {
            break;
        }
        unanswered =
            negotiation.interactions().length === said ? unanswered + 1 : 0;
        if (unanswered >= exports.MOST_UNANSWERED) {
            // A rule that throws on the ending is reported as one that throws on an answer is: the negotiation has ended
            //  by then, as the step is recorded before the rules hear of it.
            try {
                negotiation.proceed(new Terminate_1.default(player, negotiation, dependencies.ruleRegistry));
            }
            catch (reason) {
                console.error(reason);
            }
        }
    }
    dependencies.interactionRegistry.register(negotiation);
    return negotiation;
};
exports.handleNegotiation = handleNegotiation;
// Negotiates, one after another, with each other player `unit` meets where it stands (`playersMet`: those with a unit
//  next to it, and whoever the ruleset adds) and that may negotiate with `player` now. With `addedOnly`, only with
//  those the ruleset adds (`playersAdded`): who a unit meets for standing where it is, before it has moved.
const canNegotiate = async (dependencies, player, unit, { addedOnly = false } = {}) => {
    const met = addedOnly
        ? (0, playersMet_1.playersAdded)(unit, dependencies.ruleRegistry)
        : (0, playersMet_1.default)(unit, dependencies.unitRegistry, dependencies.ruleRegistry);
    if (met.length === 0) {
        return;
    }
    await met
        // How often players talk is the ruleset's to say (`MayNegotiate`).
        .filter((other) => (0, mayNegotiate_1.default)(player, other, dependencies.ruleRegistry, dependencies.interactionRegistry, dependencies.turn))
        .reduce((promise, other) => promise.then(() => (0, exports.handleNegotiation)(dependencies, player, other)), Promise.resolve());
};
exports.canNegotiate = canNegotiate;
// Negotiates with whoever the ruleset has each of `player`'s units meet where it stands (`playersAdded`), one unit
//  after another, as a turn starts: every unit, fortified or sentried as well as those about to move, so that one that
//  stands still still meets those the ruleset says it does (civ-clone/web-renderer#1801). With no `Meets` rule, nobody.
const meetWhereStanding = async (dependencies, player) => {
    for (const unit of dependencies.unitRegistry.getByPlayer(player)) {
        if (unit.destroyed()) {
            continue;
        }
        // A rule that throws is reported, and the other units still meet whoever they meet: thrown, it would end the
        //  player's turn before any unit had moved.
        try {
            await (0, exports.canNegotiate)(dependencies, player, unit, { addedOnly: true });
        }
        catch (error) {
            console.error(error);
        }
    }
};
exports.meetWhereStanding = meetWhereStanding;
exports.default = exports.canNegotiate;
//# sourceMappingURL=negotiate.js.map