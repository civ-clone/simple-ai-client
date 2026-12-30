import {
  Chieftain,
  Emperor,
  King,
  Prince,
  Warlord,
} from '@civ-clone/civ1-difficulty/Difficulties';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import CanGainCity from '@civ-clone/core-city/Rules/CanGainCity';
import Effect from '@civ-clone/core-rule/Effect';
import City from '@civ-clone/core-city/City';
import Client from '@civ-clone/core-client/Client';
import { Despotism } from '@civ-clone/civ1-government/Governments';
import Difficulty from '@civ-clone/core-difficulty/Difficulty';
import { Horseman, Warrior } from '@civ-clone/civ1-unit/Units';
import MarchCaution from '@civ-clone/base-leader-personality/Rules/Player/MarchCaution';
import MilitaryStrength from '@civ-clone/core-power/Rules/MilitaryStrength';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import Tile from '@civ-clone/core-world/Tile';
import civ1Knowledge from '../lib/Civ1/knowledge';
import { createMemory } from '@civ-clone/base-strategy-ai/lib/Memory';
import { attackEnemyCity, attackEnemyUnits } from '../lib/Unit/assignMission';
import { expect } from 'chai';
import { knownEnemyCities } from '../lib/Player/rivals';
import { knowsUnseen } from '../lib/Player/knownCities';
import knowsCity from '../Rules/Player/knows-city';
import WarStrain from '@civ-clone/base-leader-personality/Rules/Player/WarStrain';
import assignMission from '../lib/Unit/assignMission';
import Unit from '@civ-clone/core-unit/Unit';
import { overseasStateFor } from '../lib/Unit/overseas';
import takesTheField from '../lib/Unit/takesTheField';
import surveyTargets from '../lib/Turn/surveyTargets';
import unitGame from './lib/unitGame';

// Grassland, of which the computer player knows as far as x 4. A person's city at (10, 1) and another computer
//  player's at (10, 3), neither of which it has seen, and a person's at (3, 1), which it has.
const setup = async (Level: typeof Difficulty, turn: number) => {
  const { addUnit, dependencies, game, player, world } = await unitGame(
      '60G',
      5,
      12,
      Despotism,
      (tile: Tile): boolean => tile.x() <= 4
    ),
    [person, computer] = [0, 1].map(() => {
      const other = new Player(game.rules);

      game.players.register(other);
      game.playerWorlds.register(new PlayerWorld(other, world));
      game.playerWorlds.getByPlayer(other).register(...world.entries());
      game.playerGovernments.getByPlayer(other).set(new Despotism());
      // What a new city can build is read from it (civ1-unit's `city/created` rules, civ-clone/civ1-unit#84).
      game.playerResearch.register(
        new PlayerResearch(other, game.advances, game.rules)
      );

      return other;
    }),
    cityAt = (owner: Player, x: number, y: number): City => {
      const city = new City(
        owner,
        world.get(x, y),
        `City ${x},${y}`,
        game.rules,
        game.workedTiles
      );

      if (!game.cities.includes(city)) {
        game.cities.register(city);
      }

      return city;
    };

  game.clients.register(
    new Client(person),
    Object.assign(Object.create(AIClient.prototype), {
      player: () => computer,
    }),
    Object.assign(Object.create(AIClient.prototype), {
      player: () => player,
    })
  );
  game.difficulty.set(Level);
  game.rules.register(...knowsCity(game.turn, game.difficulty, game.clients));

  while (game.turn.value() < turn) {
    game.turn.increment();
  }

  const unseen = cityAt(person, 10, 1),
    computers = cityAt(computer, 10, 3),
    seen = cityAt(person, 3, 1);

  return { addUnit, computers, dependencies, game, player, seen, unseen };
};

const at = (tiles: Tile[]): string[] =>
  tiles.map((tile: Tile): string => `${tile.x()},${tile.y()}`);

describe("a person's unseen cities (civ-clone/web-renderer#174)", (): void => {
  (
    [
      // The turns played, one less than the turn, times the level must pass 200.
      [Prince, 101, false],
      [Prince, 102, true],
      [Warlord, 201, false],
      [Warlord, 202, true],
      [King, 67, false],
      [King, 68, true],
      [Emperor, 51, false],
      [Emperor, 52, true],
      // Never on Chieftain.
      [Chieftain, 500, false],
    ] as [typeof Difficulty, number, boolean][]
  ).forEach(([Level, turn, known]) =>
    it(`${known ? 'are' : "aren't"} known of on ${
      Level.name
    } at turn ${turn}`, async (): Promise<void> => {
      const { computers, dependencies, player, seen, unseen } = await setup(
          Level,
          turn
        ),
        memory = createMemory();

      // Another computer player's unseen city always is (below).
      expect(knownEnemyCities(dependencies, player)).eql(
        known ? [unseen, computers, seen] : [computers, seen]
      );

      surveyTargets(dependencies, player, memory, civ1Knowledge);

      expect(at(memory.targets.enemyCitiesToAttack).sort()).eql(
        known ? ['10,1', '10,3', '3,1'] : ['10,3', '3,1']
      );
    })
  );

  it("aren't targets while the computer player is at peace with the person", async (): Promise<void> => {
    const { computers, dependencies, game, player, unseen } = await setup(
        Emperor,
        52
      ),
      memory = createMemory();

    game.interactions.register(
      new Peace(player, unseen.player(), new Never(), game.rules)
    );

    // Only the other computer player's, which it is not at peace with.
    expect(knownEnemyCities(dependencies, player)).eql([computers]);

    surveyTargets(dependencies, player, memory, civ1Knowledge);

    expect(at(memory.targets.enemyCitiesToAttack)).not.include('10,1');
  });

  it('are marched on, across squares the computer player has never seen', async (): Promise<void> => {
    const { addUnit, computers, dependencies, player, seen, unseen } =
        await setup(Emperor, 52),
      memory = createMemory(),
      unit = addUnit(Warrior, 0, 1);

    // Only the unseen city is left to go for.
    seen.destroy();
    computers.destroy();

    surveyTargets(dependencies, player, memory, civ1Knowledge);

    expect(at(memory.targets.enemyCitiesToAttack)).eql(['10,1']);
    expect(attackEnemyCity(dependencies, memory, unit)).true;

    const path = memory.unitPathData.get(unit)!;

    expect(path.end()).equal(unseen.tile());
  });

  it('are marched on by a cautious leader only once it is a match for their player (civ-clone/web-renderer#2361)', async (): Promise<void> => {
    const { addUnit, computers, dependencies, game, player, seen, unseen } =
        await setup(Emperor, 52),
      memory = createMemory(),
      unit = addUnit(Warrior, 0, 1),
      marches = (): boolean => {
        // Judged once a turn.
        game.turn.increment();
        memory.unitPathData.delete(unit);
        memory.targets.enemyCitiesToAttack.splice(0);
        surveyTargets(dependencies, player, memory, civ1Knowledge);

        return attackEnemyCity(dependencies, memory, unit);
      };

    seen.destroy();
    computers.destroy();

    let caution = 1;

    game.rules.register(
      new MarchCaution(new Effect(() => caution)),
      new MilitaryStrength(new Effect(() => ({ attack: 1, defence: 1 })))
    );

    // One Warrior each.
    new Warrior(null, unseen.player(), unseen.tile(), game.rules);

    expect(marches()).true;

    new Warrior(null, unseen.player(), unseen.tile(), game.rules);

    expect(marches()).false;

    // Half as strong is enough for a leader half as cautious, and any strength for one who isn't.
    caution = 0.5;

    expect(marches()).true;

    new Warrior(null, unseen.player(), unseen.tile(), game.rules);

    expect(marches()).false;

    caution = 0;

    expect(marches()).true;

    // Nor by a leader too weary of war to send anybody (`WarStrain`), its units or its enemies'.
    let strain = 8;

    game.rules.register(new WarStrain(new Effect(() => strain)));

    const hunts = (): boolean => {
      memory.unitPathData.delete(unit);
      memory.targets.enemyUnitsToAttack = [addUnit(Warrior, 1, 2).tile()];

      return attackEnemyUnits(dependencies, memory, unit);
    };

    new City(player, unit.tile(), 'Home', game.rules, game.workedTiles);

    expect(marches()).false;
    expect(hunts()).false;

    strain = 0;

    expect(marches()).true;
    expect(hunts()).true;
  });

  it('are marched on by no more attackers at once than a weary leader has in the field (civ-clone/web-renderer#2361)', async (): Promise<void> => {
    const { addUnit, dependencies, game, player } = await setup(Emperor, 52),
      home = new City(
        player,
        addUnit(Warrior, 0, 1).tile(),
        'Home',
        game.rules,
        game.workedTiles
      );

    if (!game.cities.includes(home)) {
      game.cities.register(home);
    }

    const unit = addUnit(Horseman, 0, 1);

    expect(takesTheField(dependencies, unit)).true;

    let strain = 3;

    game.rules.register(new WarStrain(new Effect(() => strain)));

    // One for each three cities, so none for a player with one.
    expect(takesTheField(dependencies, unit)).false;

    strain = 1;

    expect(takesTheField(dependencies, unit)).true;

    const out = addUnit(Horseman, 1, 1);

    expect(takesTheField(dependencies, unit)).false;
    // The one out already carries on, but not a second beside it, whatever it left for.
    expect(takesTheField(dependencies, out)).true;

    const explorer = addUnit(Horseman, 1, 1);

    expect(takesTheField(dependencies, explorer)).false;

    explorer.destroy();

    // For a leader with too few cities to send any, one that's out neither fights nor explores, where any other unit may
    //  explore still.
    strain = 3;

    expect(takesTheField(dependencies, out)).false;

    const memory = createMemory(),
      scout = addUnit(Warrior, 1, 1),
      sent = (explorer: Unit): boolean => {
        memory.targets.landTilesToExplore = [addUnit(Warrior, 2, 2).tile()];
        assignMission(dependencies, memory, explorer);

        return memory.unitPathData.has(explorer);
      };

    expect(sent(out)).false;
    expect(sent(scout)).true;

    strain = 1;

    expect(sent(out)).true;

    scout.destroy();

    // One bound for a city overseas is out from when it sets off for its port.
    strain = 1;
    out.destroy();

    expect(takesTheField(dependencies, unit)).true;

    const invader = addUnit(Horseman, 0, 1);

    overseasStateFor(
      dependencies.memoryRegistry.memoryFor(player)
    ).passengers.set(invader, {
      port: home,
      role: 'invader',
      since: null,
      target: unit.tile(),
    });

    expect(takesTheField(dependencies, invader)).true;
    expect(takesTheField(dependencies, unit)).false;

    // One city over a half is two at once: one more.
    strain = 0.5;

    expect(takesTheField(dependencies, unit)).true;

    strain = 0;
    addUnit(Horseman, 2, 1);
    addUnit(Horseman, 1, 2);

    expect(takesTheField(dependencies, unit)).true;
  });

  it("aren't added again to the board a loaded game saved part way through the turn", async (): Promise<void> => {
    const { dependencies, player } = await setup(Emperor, 52),
      memory = createMemory();

    surveyTargets(dependencies, player, memory, civ1Knowledge);

    // A unit sets off for the unseen city before the save, taking it off the board.
    memory.targets.enemyCitiesToAttack.splice(
      memory.targets.enemyCitiesToAttack.findIndex(
        (tile: Tile): boolean => tile.x() === 10
      ),
      1
    );

    // A loaded game starts the player's turn over, with a new memory, and the note the save kept.
    const loaded = createMemory();

    surveyTargets(dependencies, player, loaded, civ1Knowledge);

    // The other computer player's unseen city was on the saved board, and nothing has set off for it.
    expect(at(loaded.targets.enemyCitiesToAttack).sort()).eql(['10,3', '3,1']);
  });
});

describe("another computer player's unseen cities (civ-clone/web-renderer#1687)", (): void => {
  ([Chieftain, Emperor] as (typeof Difficulty)[]).forEach((Level) =>
    it(`are known of from the first turn on ${Level.name}`, async (): Promise<void> => {
      const { computers, dependencies, player, seen } = await setup(Level, 1),
        memory = createMemory();

      expect(knownEnemyCities(dependencies, player)).eql([computers, seen]);

      surveyTargets(dependencies, player, memory, civ1Knowledge);

      expect(at(memory.targets.enemyCitiesToAttack).sort()).eql([
        '10,3',
        '3,1',
      ]);
    })
  );

  it("aren't targets while the two are at peace", async (): Promise<void> => {
    const { computers, dependencies, game, player, seen } = await setup(
        Chieftain,
        1
      ),
      memory = createMemory();

    game.interactions.register(
      new Peace(player, computers.player(), new Never(), game.rules)
    );

    // Known of all the same: it is the treaty that keeps it off the list.
    expect(knowsUnseen(dependencies, player, computers)).true;
    expect(knownEnemyCities(dependencies, player)).eql([seen]);

    surveyTargets(dependencies, player, memory, civ1Knowledge);

    expect(at(memory.targets.enemyCitiesToAttack)).eql(['3,1']);
  });

  it("aren't known unseen to a person, whose automated units these strategies move", async (): Promise<void> => {
    const { computers, dependencies, player, seen } = await setup(Chieftain, 1);

    expect(knowsUnseen(dependencies, player, computers)).true;
    expect(knowsUnseen(dependencies, seen.player(), computers)).false;
  });

  it("aren't set out for by a player who couldn't have them, though it knows of them", async (): Promise<void> => {
    const { computers, dependencies, game, player } = await setup(Chieftain, 1),
      memory = createMemory();

    game.rules.register(
      new CanGainCity(
        new Effect((city: City, other: Player): boolean => other !== player)
      )
    );
    surveyTargets(dependencies, player, memory, civ1Knowledge);

    expect(knowsUnseen(dependencies, player, computers)).true;
    expect(at(memory.targets.enemyCitiesToAttack)).eql([]);
  });
});
