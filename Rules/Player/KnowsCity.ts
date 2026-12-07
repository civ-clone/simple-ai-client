import City from '@civ-clone/core-city/City';
import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';

// Whether a computer player knows of a city it has never seen: a rule set says when (`lib/Player/knownCities`). Any
//  match that says so is enough; with no rule, it knows only what it has seen.
export class KnowsCity extends Rule<[Player, City], boolean> {}

export default KnowsCity;
