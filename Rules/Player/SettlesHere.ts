import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
import Tile from '@civ-clone/core-world/Tile';

// Whether a computer player's Settlers found a city on the square they stand on, though it isn't a site they would
//  set out for (`Knowledge#shouldBuildCity`): a rule set says when (`Strategies/Unit/SettleHere`). Any match that says so is
//  enough; with no rule, they found cities only on the sites they look for.
export class SettlesHere extends Rule<[Player, Tile], boolean> {}

export default SettlesHere;
