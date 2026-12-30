"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.marchesOn = void 0;
const MarchCaution_1 = require("@civ-clone/base-leader-personality/Rules/Player/MarchCaution");
const rivals_1 = require("./rivals");
const combine_1 = require("@civ-clone/base-leader-personality/lib/combine");
const judged = new WeakMap();
// Judged once a turn for each other player: every attacker with nothing to do asks, and weighing two armies isn't cheap
//  (civ-clone/web-renderer#2493).
const marchesOn = (dependencies, player, other) => {
    const turn = dependencies.turn.value(), known = judged.get(player), { marches } = known && known.turn === turn
        ? known
        : { marches: new Map() };
    if (!marches.has(other)) {
        const share = (0, combine_1.sum)(dependencies.ruleRegistry, MarchCaution_1.default, player, other);
        marches.set(other, share <= 0 ||
            (0, rivals_1.powerOfPlayer)(dependencies, player) >=
                share * (0, rivals_1.powerOfPlayer)(dependencies, other));
        judged.set(player, { turn, marches });
    }
    return marches.get(other);
};
exports.marchesOn = marchesOn;
exports.default = exports.marchesOn;
//# sourceMappingURL=marchesOn.js.map