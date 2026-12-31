import City from '@civ-clone/core-city/City';
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Player from '@civ-clone/core-player/Player';
export declare const knowsUnseen: (
  dependencies: Dependencies,
  player: Player,
  city: City
) => boolean;
export declare const knowsCity: (
  dependencies: Dependencies,
  player: Player,
  city: City
) => boolean;
export default knowsCity;
