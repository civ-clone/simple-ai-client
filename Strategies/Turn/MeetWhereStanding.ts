// Generic: as a turn starts, each of the player's units meets whoever the ruleset says it meets where it stands.
import AIStrategy from '@civ-clone/base-strategy-ai/Strategies/lib/AIStrategy';
import BeforeTurn from '@civ-clone/core-strategy-ai-client/PlayerActions/BeforeTurn';
import PlayerAction from '@civ-clone/core-player/PlayerAction';
import { meetWhereStanding } from '../../lib/Diplomacy/negotiate';

export class MeetWhereStanding extends AIStrategy {
  handles(action: PlayerAction): boolean {
    return action instanceof BeforeTurn;
  }

  async attempt(action: BeforeTurn): Promise<boolean> {
    await meetWhereStanding(this.dependencies(), action.player());

    return true;
  }
}

export default MeetWhereStanding;
