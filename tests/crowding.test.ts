import { Alphabet, BronzeWorking } from '@civ-clone/civ1-science/Advances';
import {
  Chieftain,
  Emperor,
  Warlord,
} from '@civ-clone/civ1-difficulty/Difficulties';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import Advance from '@civ-clone/core-science/Advance';
import City from '@civ-clone/core-city/City';
import Client from '@civ-clone/core-client/Client';
import { Despotism } from '@civ-clone/civ1-government/Governments';
import Difficulty from '@civ-clone/core-difficulty/Difficulty';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import { CROWDING_SITE_SCORE } from '../Rules/Player/settles-here';
import {
  bareSiteScore,
  citySiteThreshold,
  siteScore,
} from '../lib/Civ1/terrain';
import { Irrigation, Road } from '@civ-clone/civ1-world/TileImprovements';
import { Roman } from '@civ-clone/civ1-civilization/Civilizations';
import Tile from '@civ-clone/core-world/Tile';
import civ1Knowledge from '../lib/Civ1/knowledge';
import SettlesHere from '../Rules/Player/SettlesHere';
import { Settlers } from '@civ-clone/civ1-unit/Units';
import settlesHere, {
  crowdingSiteScore,
  getSpacedRules,
} from '../Rules/Player/settles-here';
import { civ1Distance } from '@civ-clone/civ1-world/lib/civ1Distance';
import { CROWDS_PERSON_RULE, CROWDS_PERSON_SPACED_RULE } from '../RuleIds';
import { Game } from '@civ-clone/core-game/Game';
import { expect } from 'chai';
import registerRules from '../registerRules';
import unitGame from './lib/unitGame';

// Nine rows of fifteen: `map`, Grassland unless given. The computer player knows one advance; another player, a person
//  or a computer player, has a city at (7, 4) and knows `advances`.
const setupWith = async (
  rules: typeof settlesHere,
  Level: typeof Difficulty,
  {
    advances = [Alphabet, BronzeWorking],
    map = '135G',
    person = true,
  }: { advances?: (typeof Advance)[]; map?: string; person?: boolean } = {}
) => {
  const { addUnit, dependencies, game, player, takeTurns, world } =
      await unitGame(map, 9, 15, Despotism),
    other = new Player(game.rules),
    research = new PlayerResearch(other, game.advances, game.rules);

  game.players.register(other);
  game.playerResearch.register(research);
  advances.forEach((AdvanceType) => research.addAdvance(AdvanceType));
  game.playerWorlds.register(new PlayerWorld(other, world));
  game.playerGovernments.getByPlayer(other).set(new Despotism());
  game.clients.register(
    person
      ? new Client(other)
      : Object.assign(Object.create(AIClient.prototype), {
          player: () => other,
        }),
    Object.assign(Object.create(AIClient.prototype), {
      player: () => player,
    })
  );
  game.difficulty.set(Level);
  game.rules.register(
    ...rules(
      game.difficulty,
      game.clients,
      game.playerResearch,
      game.rules,
      game.cities,
      game.terrainFeatures
    )
  );

  const cityAt = (owner: Player, x: number, y: number): City => {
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
    },
    // Whether Settlers standing at (x, y) are to found a city there.
    site = (x: number, y: number): boolean =>
      game.rules
        .process(SettlesHere, player, world.get(x, y))
        .some((settles) => settles),
    // Whether it's a site they would set out for.
    soughtSite = (x: number, y: number): boolean =>
      civ1Knowledge.shouldBuildCity(dependencies, player, world.get(x, y)),
    // Whether Settlers standing at (x, y) with nothing else to do found a city there, through the whole of the
    //  computer player's turn: ahead of any terrain work they would otherwise start.
    settlersAt = async (x: number, y: number): Promise<boolean> => {
      const settlers = addUnit(Settlers, x, y),
        done: string[] = [];

      // What they're told to do, not done: founding a city wants a civilization to name it.
      settlers.action = (action: { constructor: { name: string } }): void => {
        done.push(action.constructor.name);
        settlers.moves().set(0);
      };

      await takeTurns(1);

      settlers.destroy();

      return done.includes('FoundCity');
    },
    // The same, with the city founded: named for a civilization of its own.
    foundsAt = async (x: number, y: number): Promise<boolean> => {
      player.setCivilization(new Roman());
      addUnit(Settlers, x, y);

      await takeTurns(1);

      return game.cities.getByTile(world.get(x, y))?.player() === player;
    },
    theirs = cityAt(other, 7, 4);

  return {
    cityAt,
    foundsAt,
    game,
    player,
    settlersAt,
    site,
    soughtSite,
    theirs,
  };
};

type Options = Parameters<typeof setupWith>[2];

// As v474.05 has it, and keeping to the computer players' spacing, as a rule set may have it instead.
//  The original's on Rivers unless told otherwise: land good enough to settle 2 away, whatever resources it has.
const original = (Level: typeof Difficulty, options?: Options) =>
    setupWith(settlesHere, Level, { map: '135R', ...options }),
  setup = (Level: typeof Difficulty, options?: Options) =>
    setupWith(getSpacedRules, Level, options);

// Ten Desert squares within two of (11, 4): too poor a site to settle up close.
const POORER = `30G${'12G2DG'.repeat(5)}30G`;

describe("Settlers up against a person's cities, as in the original (civ-clone/web-renderer#174)", (): void => {
  it('asks more of a site the nearer it is', (): void => {
    expect([1, 2, 3, 4, 5, 6, 20].map(crowdingSiteScore)).eql([
      13 / 8,
      12 / 8,
      11 / 8,
      10 / 8,
      9 / 8,
      9 / 8,
      9 / 8,
    ]);
  });

  it('founds a city 2 or more from the city of a person who knows more, on a site good enough for how near it is', async (): Promise<void> => {
    const { game, player, site, theirs } = await original(Emperor),
      map = theirs.tile().map(),
      // What the rule should say of (x, y), from the site's score and how far the person's city is.
      expected = (x: number, y: number): boolean => {
        const tile = map.get(x, y),
          distance = civ1Distance(tile, theirs.tile());

        return (
          distance > 1 &&
          bareSiteScore(tile, player, game.rules) >=
            citySiteThreshold(tile) * crowdingSiteScore(distance)
        );
      },
      squares: [number, number][] = [
        [8, 4],
        [8, 5],
        [9, 4],
        [9, 5],
        [9, 6],
        [10, 4],
        [10, 7],
        [11, 4],
        [12, 4],
      ];

    expect(squares.map(([x, y]) => site(x, y))).eql(
      squares.map(([x, y]) => expected(x, y))
    );
    // Never beside it, however good the site; and Rivers are good enough from 2 away.
    expect(
      bareSiteScore(map.get(9, 4), player, game.rules) >=
        citySiteThreshold(map.get(9, 4)) * crowdingSiteScore(2)
    ).true;
    expect([site(8, 4), site(8, 5), site(9, 4), site(9, 5)]).eql([
      false,
      false,
      true,
      true,
    ]);
  });

  it('asks more than Grassland has 2 or 3 away', async (): Promise<void> => {
    const { game, player, site, theirs } = await original(Emperor, {
        map: '135G',
      }),
      map = theirs.tile().map(),
      enough = (x: number, y: number): boolean =>
        bareSiteScore(map.get(x, y), player, game.rules) >=
        citySiteThreshold(map.get(x, y)) *
          crowdingSiteScore(civ1Distance(map.get(x, y), theirs.tile()));

    expect([9, 10, 11, 12].map((x) => site(x, 4))).eql(
      [9, 10, 11, 12].map((x) => enough(x, 4))
    );
    // Grassland with a Shield on every square would still fall short 2 away.
    expect(site(9, 4)).false;
  });

  it('reads the land as the world was made, not what the person has built on it', async (): Promise<void> => {
    const { game, player, site, theirs } = await original(Emperor, {
        map: '135G',
      }),
      map = theirs.tile().map(),
      tile = map.get(9, 4),
      before = bareSiteScore(tile, player, game.rules);

    tile
      .getSurroundingArea(2)
      .entries()
      .forEach((near: Tile): void => {
        game.tileImprovements.register(new Irrigation(near), new Road(near));
        near.clearYieldCache(player);
      });

    expect(siteScore(tile, player)).above(before);
    expect(bareSiteScore(tile, player, game.rules)).equal(before);
    expect(site(9, 4)).false;
  });

  it('reads the land as the world was made where it keeps 4 squares off, too', async (): Promise<void> => {
    const { game, player, site, theirs } = await setup(Emperor, {
        map: POORER,
      }),
      tile = theirs.tile().map().get(11, 4);

    expect(site(11, 4)).false;

    tile
      .getSurroundingArea(2)
      .entries()
      .forEach((near: Tile): void => {
        game.tileImprovements.register(new Irrigation(near), new Road(near));
        near.clearYieldCache(player);
      });

    // Good enough as it stands now, with what's been built on it.
    expect(siteScore(tile, player)).least(
      citySiteThreshold(tile) * CROWDING_SITE_SCORE
    );
    expect(site(11, 4)).false;
  });

  it("founds it 2 away, inside the squares the person's city works, through a whole turn", async (): Promise<void> => {
    const { foundsAt, settlersAt } = await original(Emperor);

    expect(await settlersAt(8, 4)).false;
    expect(await settlersAt(9, 4)).true;
    // And the city is founded, for real.
    expect(await foundsAt(9, 4)).true;
  });

  it('goes by the nearest city alone', async (): Promise<void> => {
    const { cityAt, player, site } = await original(Emperor);

    expect(site(11, 4)).true;

    // Its own city nearer than the person's: not up against the person's any more.
    cityAt(player, 13, 4);

    expect(site(11, 4)).false;

    // Its own as near as the person's: neither.
    const tied = await original(Emperor);

    tied.cityAt(tied.player, 3, 0);

    expect(tied.site(3, 4)).false;

    // Its own further off than the person's, as Civ1 measures, though as many squares away: no matter, where the
    //  rule that keeps 4 squares off minds.
    const further = await original(Emperor),
      spaced = await setup(Emperor);

    further.cityAt(further.player, 14, 8);
    spaced.cityAt(spaced.player, 14, 8);

    expect([further.site(11, 4), spaced.site(11, 4)]).eql([true, false]);
  });

  it('does from Warlord up, not on Chieftain, nor once it knows as many advances, nor against a computer player', async (): Promise<void> => {
    expect((await original(Warlord)).site(11, 4)).true;
    expect((await original(Chieftain)).site(11, 4)).false;
    expect((await original(Emperor, { advances: [Alphabet] })).site(11, 4))
      .false;
    expect((await original(Emperor, { person: false })).site(11, 4)).false;
  });

  it('registers the original rule alone, under its id', async (): Promise<void> => {
    const game = new Game();

    registerRules(game);

    expect(game.rules.getById(CROWDS_PERSON_RULE)).not.null;
    expect(game.rules.getById(CROWDS_PERSON_SPACED_RULE)).null;
  });
});

describe("Settlers up against a person's cities, keeping 4 squares off (civ-clone/web-renderer#174)", (): void => {
  it('founds a city where its Settlers stand, 4 from the city of a person who knows more', async (): Promise<void> => {
    const { settlersAt, site, soughtSite } = await setup(Emperor);

    expect([9, 10, 11].map((x) => site(x, 4))).eql([false, false, true]);
    // 5 away is a site as ever, for anyone.
    expect(soughtSite(12, 4)).true;
    // Not at 3, where they go on to something else; at 4 they found it at once, with terrain there to work on.
    expect(await settlersAt(10, 4)).false;
    expect(await settlersAt(11, 4)).true;
  });

  it("leaves a person's own Settlers, played for them, to the sites they look for", async (): Promise<void> => {
    const { game, player, site } = await setup(Emperor);

    expect(site(11, 4)).true;

    game.clients.unregister(...game.clients.getBy('player', player));
    game.clients.register(new Client(player));

    expect(site(11, 4)).false;
  });

  it('counts a player with no research to count as behind nobody', async (): Promise<void> => {
    const { game, player, site } = await setup(Emperor);

    game.playerResearch.unregister(game.playerResearch.getByPlayer(player));

    expect(site(11, 4)).false;
  });

  it('counts 3 away on the diagonal as too near, as the squares round a city are counted', async (): Promise<void> => {
    const { site } = await setup(Emperor);

    // 3 across and 3 up from the person's city is further than 4 as the crow flies.
    expect([site(10, 1), site(10, 7)]).eql([false, false]);
    expect([site(11, 1), site(11, 7)]).eql([true, true]);
  });

  it('never sets out for such a square', async (): Promise<void> => {
    const { soughtSite } = await setup(Emperor);

    expect([9, 10, 11].map((x) => soughtSite(x, 4))).eql([false, false, false]);
  });

  it('does from Warlord up, and not on Chieftain', async (): Promise<void> => {
    expect((await setup(Warlord)).site(11, 4)).true;
    expect((await setup(Chieftain)).site(11, 4)).false;
  });

  it("doesn't once it knows as many advances as the person", async (): Promise<void> => {
    expect((await setup(Emperor, { advances: [Alphabet] })).site(11, 4)).false;
    expect((await setup(Emperor, { advances: [] })).site(11, 4)).false;
  });

  it("doesn't up against another computer player's city, or its own", async (): Promise<void> => {
    expect((await setup(Emperor, { person: false })).site(11, 4)).false;

    const { cityAt, player, site } = await setup(Emperor);

    // 4 from the person's city, and 4 from its own.
    cityAt(player, 11, 0);

    expect(site(11, 4)).false;
    expect(site(3, 4)).true;

    // The person's city and its own again, on the other side, both 4 away.
    const both = await setup(Emperor);

    both.cityAt(both.player, 11, 8);
    expect(both.site(11, 4)).false;
  });

  it('wants a better site than it otherwise settles', async (): Promise<void> => {
    const { player, site, soughtSite, theirs } = await setup(Emperor, {
        map: POORER,
      }),
      tile = theirs.tile().map().get(11, 4),
      score = siteScore(tile, player),
      threshold = citySiteThreshold(tile);

    // Ten Desert squares leave it short of nine eighths of the threshold, but for what the map's resources add.
    expect(site(11, 4)).equal(score >= threshold * CROWDING_SITE_SCORE);
    expect(score).below(siteScore(tile.map().get(3, 4), player));

    // And a site to set out for, with no city near, if it reaches the threshold itself.
    theirs.destroy();

    expect(soughtSite(11, 4)).equal(score >= threshold);
  });
});
