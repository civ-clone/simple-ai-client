"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MeetWhereStanding = void 0;
// Generic: as a turn starts, each of the player's units meets whoever the ruleset says it meets where it stands.
const AIStrategy_1 = require("@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy");
const BeforeTurn_1 = require("@civ-clone/core-strategy-ai-client/PlayerActions/BeforeTurn");
const negotiate_1 = require("../../lib/Diplomacy/negotiate");
class MeetWhereStanding extends AIStrategy_1.default {
    handles(action) {
        return action instanceof BeforeTurn_1.default;
    }
    async attempt(action) {
        await (0, negotiate_1.meetWhereStanding)(this.dependencies(), action.player());
        return true;
    }
}
exports.MeetWhereStanding = MeetWhereStanding;
exports.default = MeetWhereStanding;
//# sourceMappingURL=MeetWhereStanding.js.map