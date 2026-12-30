// Generic: whether a computer player marches on another's cities (civ-clone/web-renderer#2361). A cautious leader wants
//  to be some share as strong as the other first (`MarchCaution`); with no such rule, or a leader that asks for none,
//  it marches however strong they are.
import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import MarchCaution from '@civ-clone/base-leader-personality/Rules/Player/MarchCaution';
import Player from '@civ-clone/core-player/Player';
import { powerOfPlayer } from './rivals';
import { sum } from '@civ-clone/base-leader-personality/lib/combine';

const judged = new WeakMap<
  Player,
  { turn: number; marches: Map<Player, boolean> }
>();

// Judged once a turn for each other player: every attacker with nothing to do asks, and weighing two armies isn't cheap
//  (civ-clone/web-renderer#2493).
export const marchesOn = (
  dependencies: Dependencies,
  player: Player,
  other: Player
): boolean => {
  const turn = dependencies.turn.value(),
    known = judged.get(player),
    { marches } =
      known && known.turn === turn
        ? known
        : { marches: new Map<Player, boolean>() };

  if (!marches.has(other)) {
    const share = sum(dependencies.ruleRegistry, MarchCaution, player, other);

    marches.set(
      other,
      share <= 0 ||
        powerOfPlayer(dependencies, player) >=
          share * powerOfPlayer(dependencies, other)
    );
    judged.set(player, { turn, marches });
  }

  return marches.get(other)!;
};

export default marchesOn;
