"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isFunded = void 0;
const ProductionFunding_1 = require("@civ-clone/base-strategy-ai/Rules/ProductionFunding");
// Whether the rule set funds what `city` builds, so that it's bought whole only to defend the city, and never paid into
//  another way.
const isFunded = (dependencies, city) => dependencies.playerTreasuryRegistry
    .getByPlayer(city.player())
    .some((treasury) => (0, ProductionFunding_1.productionFunding)(dependencies.ruleRegistry, city, treasury) !== null);
exports.isFunded = isFunded;
exports.default = exports.isFunded;
//# sourceMappingURL=isFunded.js.map