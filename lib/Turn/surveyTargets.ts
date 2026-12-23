// Generic: base-strategy-ai's start-of-turn survey (`surveyTargets`), less what lies with the player's allies. The
//  survey lists every other player's city and unit as something to attack or liberate; an ally's can't be attacked, and
//  under Civ2's rules its city can't be entered either (civ2-unit's `allied-repair`), so a unit sent there only stood
//  outside, or was repaired there whole. Civ1 has no alliances, so its board is unchanged.
//  And more: the survey lists only what the player has seen, so the cities its rule set says it knows of unseen
//  (`lib/Player/knownCities`) are added to those to attack.
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Knowledge from '@civ-clone/base-strategy-ai/lib/Knowledge';
import Memory from '@civ-clone/base-strategy-ai/lib/Memory';
import Player from '@civ-clone/core-player/Player';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import City from '@civ-clone/core-city/City';
import canGainCity from '@civ-clone/core-city/lib/canGainCity';
import { isAlly } from '../Player/treaties';
import { isEnemy } from '../Player/rivals';
import { knowsUnseen } from '../Player/knownCities';
import { liveCities } from '../City/liveCities';
import surveyBoard, {
  SurveyNote,
  surveyNoteKey,
} from '@civ-clone/base-strategy-ai/lib/Turn/surveyTargets';

// Takes the tiles `held` says out of `tiles`, in place (`Memory` explains why the lists are kept).
const dropFrom = (tiles: Tile[], held: (tile: Tile) => boolean): void => {
  for (let index = tiles.length - 1; index >= 0; index--) {
    if (held(tiles[index])) {
      tiles.splice(index, 1);
    }
  }
};

export const surveyTargets = (
  dependencies: Dependencies,
  player: Player,
  memory: Memory,
  knowledge: Knowledge
): void => {
  // A game loaded part way through the player's turn takes up the board it saved, which has these cities on it
  //  already, less any a unit has since set off for: they aren't added again.
  const resumed =
    memory.surveyedTurn === null &&
    dependencies.strategyNoteRegistry
      .getByKey<SurveyNote>(surveyNoteKey(player))
      ?.value().turn === dependencies.turn.value();

  surveyBoard(dependencies, player, memory, knowledge);

  if (!resumed) {
    const playerWorld = dependencies.playerWorldRegistry.getByPlayer(player);

    liveCities(dependencies).forEach((city: City): void => {
      const tile = city.tile();

      if (
        city.player() !== player &&
        !playerWorld.includes(tile) &&
        !memory.targets.enemyCitiesToAttack.includes(tile) &&
        // Not a treaty partner's: Civ1 lists no city of a player it's at peace with.
        isEnemy(dependencies, player, city.player()) &&
        knowsUnseen(dependencies, player, city)
      ) {
        memory.targets.enemyCitiesToAttack.push(tile);
      }
    });
  }

  const { targets } = memory,
    allies = new Map<Player, boolean>(),
    ally = (other: Player): boolean => {
      if (!allies.has(other)) {
        allies.set(other, isAlly(dependencies, player, other));
      }

      return allies.get(other)!;
    },
    alliedCity = (tile: Tile): boolean => {
      const city = dependencies.cityRegistry.getByTile(tile);

      return city !== null && ally(city.player());
    };

  dropFrom(targets.citiesToLiberate, alliedCity);
  dropFrom(targets.enemyCitiesToAttack, alliedCity);
  // Nor one it couldn't keep, as a player held to a number of cities couldn't (core-city's `CanGainCity`).
  dropFrom(targets.enemyCitiesToAttack, (tile: Tile): boolean => {
    const city = dependencies.cityRegistry.getByTile(tile);

    return (
      city !== null &&
      city.player() !== player &&
      !canGainCity(city, player, dependencies.ruleRegistry)
    );
  });
  dropFrom(targets.enemyUnitsToAttack, (tile: Tile): boolean => {
    const others = dependencies.unitRegistry
      .getByTile(tile)
      .filter((unit: Unit): boolean => unit.player() !== player);

    return (
      others.length > 0 && others.every((unit: Unit) => ally(unit.player()))
    );
  });
};

export default surveyTargets;
