"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chooseResearch = void 0;
const AdvanceGrade_1 = require("@civ-clone/base-leader-personality/Rules/Player/AdvanceGrade");
const pickByGrade_1 = require("@civ-clone/base-leader-personality/lib/pickByGrade");
// Each advance's grade, the `AdvanceGrade` rules that apply to it added together, or `null` for an advance no rule
//  applies to.
const grades = (dependencies, player, choices) => choices.map((AdvanceType) => {
    const matched = dependencies.ruleRegistry.process(AdvanceGrade_1.default, player, AdvanceType);
    return matched.length === 0
        ? null
        : matched.reduce((total, grade) => total + grade, 0);
});
// v474.05's pick (`pickByGrade`): each advance draws a whole number below 4 × its grade, the first highest draw wins,
//  and an advance graded below 0 never wins. One draw per advance. If every advance is graded below 0, the first is
//  researched, as something must be.
const byGrade = (dependencies, choices, gradeOf) => {
    var _a;
    return (_a = (0, pickByGrade_1.default)(choices, (AdvanceType, index) => { var _a; return (_a = gradeOf[index]) !== null && _a !== void 0 ? _a : 0; }, dependencies.randomNumberGenerator)) !== null && _a !== void 0 ? _a : choices[0];
};
// Chooses among the `wanted` advances available or, if there are none, among everything available, and only draws from
//  the random number generator when there's something to choose from: once per advance by grade, or once at random
//  when no `AdvanceGrade` rule applies to the player and any of them, so a rule for one leader's trait leaves the
//  others' choices as they were. Once a player has every advance it wants, and so has stopped researching, that's
//  everything available: the engine still asks it to choose, but its science rate is 0, so nothing comes of it.
const chooseResearch = (dependencies, playerResearch, wanted = []) => {
    const available = playerResearch.available(), availableWanted = available.filter((AdvanceType) => wanted.includes(AdvanceType)), choices = availableWanted.length > 0 ? availableWanted : available;
    if (choices.length === 0) {
        return;
    }
    const gradeOf = grades(dependencies, playerResearch.player(), choices);
    playerResearch.research(gradeOf.some((grade) => grade !== null)
        ? byGrade(dependencies, choices, gradeOf)
        : choices[Math.floor(choices.length * dependencies.randomNumberGenerator())]);
};
exports.chooseResearch = chooseResearch;
exports.default = exports.chooseResearch;
//# sourceMappingURL=chooseResearch.js.map