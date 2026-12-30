# simple-ai-client

A computer player for `civ1-*` rules, built from [`core-strategy`](https://github.com/civ-clone/core-strategy)
strategies.

`SimpleAIClient` is a
[`StrategyAIClient`](https://github.com/civ-clone/core-strategy-ai-client). Each turn it offers `BeforeTurn` to every
strategy that handles it. Then it offers each of the player's mandatory actions, one at a time, until a strategy
handles it, and finally offers `AfterTurn`. The turn ends at the first action nothing handles, normally `EndTurn`.

The client itself keeps only two things:

- Civ1's handling of failed, unhandled and runaway actions;
- the `cityLost` and `unitDestroyed` hooks that `Rules/` call during other players' turns.

## `BarbarianClient`

The barbarians' client (civ-clone/web-renderer#169), also a `StrategyAIClient`, with a pack of its own in a registry
of its own rather than `SimpleAIClient`'s: `Strategies/Barbarian/Raid` for its units and
`Strategies/Barbarian/BuildRaiders` for its cities. A host gives it to the player `civ1-barbarians` spawns when
`player:spawned` names a barbarian (`isBarbarian` from `base-civilization-barbarian`). It is an `AIClient`, so the
hooks that tell a computer player from a person treat it as one, and `SimpleAIClient`'s `Rules/` leave it alone.

`lib/Barbarian/raid.ts` follows v474.05's `MoveBarbarianUnit`: a raiding ship sails for the city with the best gold
for the distance and lands everyone on an empty square beside it on that city's continent (`barbarians:landed`); a
raider marches on the nearest city of a civilization worth raiding on its continent, scoring each step as Civ1 does
and always entering an enemy city next door; the leader (the Diplomat) keeps to the stack or walks to a friend within
4 squares; raiders near the poles leave the map, and stranded ones give up every fourth turn. What a barbarian city
builds is the strongest attacker the `Build` rules allow it, or the strongest defender.

## The strategy pack

Importing the package (`index.ts`) registers the pack into the game's `StrategyRegistry`, as `registerRules` does for
its rules. For now that's `defaultGame.strategies`. Importing `SimpleAIClient` alone doesn't register it: until the
package index has been imported, the default registry is empty, and the client logs `Can't process` for the first unit
or city action and ends its turn. In `registerStrategies.ts`, `createStrategies(dependencies,
knowledge)` builds the pack and `register(game)` registers it. In registration order:

| Strategy                                     | Handles                                                            | Does                                                                                                                                                                              | Kind    |
| -------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `Strategies/Turn/MeetWhereStanding`          | `BeforeTurn`                                                       | each unit, moving or not, meets whoever the ruleset says it meets where it stands (`Meets`)                                                                                       | generic |
| `Strategies/Turn/SurveyTargets`              | `BeforeTurn`                                                       | refills the target board from what it can see, or a mid-turn save's board                                                                                                         | generic |
| `Strategies/Turn/ReviewCities`               | `BeforeTurn`                                                       | assigns city workers and notes undefended cities                                                                                                                                  | generic |
| `Strategies/Turn/WakeCarrierAircraft`        | `BeforeTurn`                                                       | gives orders to aircraft resting on carriers                                                                                                                                      | generic |
| `Strategies/Civ1/StartRevolution`            | `BeforeTurn`                                                       | starts a revolution when the player would choose another government                                                                                                               | Civ1    |
| `Strategies/Unit/WaitForCarrier`             | a unit's action                                                    | makes an aircraft wait until carriers have moved (handles it only then)                                                                                                           | generic |
| `Strategies/Unit/UnloadTransport`            | a unit's action                                                    | unloads a transport at the coast (handles it only then)                                                                                                                           | generic |
| `Strategies/Unit/FoundCapital`               | a `Worker`'s action                                                | from turn 5, founds a player's first city where it stands (handles it only then)                                                                                                  | generic |
| `TerrainWork` (`base-strategy-terrain-work`) | a `Worker`'s action                                                | goes to and does its terrain job, or takes one if it has no city site to settle (handles it only then)                                                                            | generic |
| `Strategies/Unit/WorkerTurn`                 | a `Worker`'s action                                                | founds a city, irrigates, mines, builds a road or heads for a city site, then moves; with none of that, joins a city                                                              | generic |
| `Strategies/Unit/NavalWar`                   | a warship's action                                                 | hunts enemy ships, escorts its player's loaded transports and bombards enemy coastal cities, only where the ruleset's roles name warships (handles it only then)                  | generic |
| `Strategies/Unit/AirWar`                     | an aircraft's, missile's, nuclear weapon's or paratrooper's action | strikes, raids and returns to refuel; fires nuclear weapons for an aggressive leader; drops paratroopers into empty enemy cities, only where the ruleset's roles name these kinds | generic |
| `Strategies/Unit/Garrison`                   | a unit's action                                                    | fortifies in an under-defended city, which becomes its home (handles it only then)                                                                                                | generic |
| `Strategies/Unit/MissionAndMove`             | a unit's action                                                    | takes a mission if the unit has no target, then moves; handles it unless the unit has nothing to do                                                                               | generic |
| `Strategies/Unit/StandDown`                  | a unit's action                                                    | goes to a city that wants it, is disbanded if not worth its upkeep, or waits in or heads for a city; always handles it                                                            | generic |
| `Strategies/City/BuildExplorerShip`          | a `CityBuild` choice                                               | builds a ship to explore with, if the player has 2+ cities and no ship (handles it only then)                                                                                     | generic |
| `Strategies/Civ1/ChooseProduction`           | a `CityBuild` choice                                               | picks what the city builds, by each player's `ProductionPolicy`                                                                                                                   | Civ1    |
| `Strategies/Science/ChooseResearch`          | a `PlayerResearch` choice                                          | picks research at random, an advance the leader wants first                                                                                                                       | generic |
| `Strategies/Civ1/ChooseGovernment`           | a `PlayerGovernment` choice                                        | picks the government the player would choose, after Anarchy                                                                                                                       | Civ1    |
| `Strategies/Diplomacy/NegotiationAnswers`    | `ChooseFromList` for `negotiation.next-step`                       | answers each negotiation step; any other list gets a random pick                                                                                                                  | generic |
| `Strategies/City/TradeGoodsAnswer`           | `ChooseFromList` for `city.trade-goods`                            | takes the first goods offered for a Caravan just built                                                                                                                            | generic |
| `Strategies/City/PreventDisorder`            | `AfterTurn`                                                        | keeps cities out of civil disorder, by the ruleset's `DisorderPolicy`                                                                                                             | generic |
| `Strategies/Turn/TradeRates`                 | `AfterTurn`                                                        | sets the tax, luxury and science rates, by the ruleset's `TradeRatePolicy`                                                                                                        | generic |
| `Strategies/City/SpendTreasury`              | `AfterTurn`                                                        | spends the treasury over a reserve finishing builds, by the ruleset's `SpendingPolicy`                                                                                            | generic |
| `Explore` (`base-strategy-explore`)          | nothing                                                            | explores with one unit as a standing order (`UnitOrder`): see below                                                                                                               | generic |

A unit with nothing to do (civ-clone/web-renderer#230), no mission, no path and no step that scores above nothing, is
passed over by `MissionAndMove` rather than left to wander, and `StandDown` (`lib/Unit/standDown.ts`) takes it: a unit
that could defend a city goes to the nearest of the player's cities it can reach that still wants a defender or a unit
for martial law, counting those already on their way; failing that it's disbanded if the ruleset's `StandDownPolicy`
says so; otherwise it waits in the city it's in, unfortified and ready for the next mission, or heads for the nearest
city it can reach (a ship for the sea beside one, then into port), or with none, fortifies where it is. Civ1's policy (`lib/Civ1/standDown.ts`) disbands
a unit its home city pays shields for when the city has none to spare. Run for one unit, `MissionAndMove` returning
`false` means the unit has nothing left to explore or attack. A unit whose path ends with moves to spare and no step
worth taking is given its next mission straight away (`moveUnit`'s `onIdle`).

A unit that takes up station in one of the player's cities, fortified there by `Garrison` or left waiting there by
`StandDown`, makes that city its home (`lib/Unit/homeCity.ts`), under any government, so that a city's defenders are its
own units: unless the city couldn't support another unit without going to zero net shields (`Knowledge#unitSupport`),
when it stays homed where it is. Units passing through, or on their way somewhere, keep their home.

Workers improve the terrain on purpose (civ-clone/web-renderer#234). `TerrainWork` (`base-strategy-terrain-work`) gives
a worker a terrain job when it has no city site to settle and none it can reach, or when the player has fewer workers on
terrain jobs than the ruleset's `TerrainPolicy` wants; until it starts work, a worker on a job goes back to settling if a
site comes within reach and the player has the terrain workers it wants without it. A job is the tile, on the player's
cities' tiles and reachable, whose improvement the policy values most for the turns it takes to walk there and do it;
it's checked against what the worker could actually do there (`unit.actions(tile, tile)`), and no two of the player's
units claim the same tile, nor a tile one is heading for. Civ1's policy (`civ1TerrainPolicy` in `lib/Civ1/terrain.ts`)
values irrigation, mines and roads by what `civ1-world`'s yield rules say they add under the player's government (an
irrigated Grassland or River tile adds nothing under Despotism), food at 2, shields at 1.5 and trade at 1, food or
shields half as much again when the city has at most 1 of it to spare, and half for a tile the city doesn't work; it
wants a terrain worker for every six cities, times how keen the leader is to found cities (so every two for a
Perfectionist and every ten for an Expansionist), and times how well the leader looks after its land (`LandCare`). Those
terrain workers don't count towards the Settlers Civ1's production
builds for founding cities (`isFoundingSettlers` in `lib/Civ1/buildItemInCity.ts`); any more on terrain jobs, which took
one for want of a site, do.

Civ1's policy also has workers build a Road, and once the player knows Railroad a Railroad, on each tile of the way
between neighbouring cities (civ-clone/web-renderer#384); once Railroad is known, a Road is worth what the Railroad it
allows would add, so one goes down on a River (#385). Cleaning up a polluted tile is valued by what the
pollution costs the city and how much the leader minds it (`PollutionConcern`, #366).

A worker with no city site it can reach, no terrain job and no step that scores above nothing joins one of the
player's cities (civ-clone/web-renderer#243, #230), as v474.05's computer players do with Settlers they have no use
for (OpenCivOne's `AIEngine.cs`, L1468-1483), rather than walk back and forth: `WorkerTurn` hands it to
`lib/Unit/idleWorker.ts`, which joins the city it's standing in if the unit is offered `JoinCity` there, or else heads
for the nearest of the player's cities it can reach that it could join, and joins on arriving. Which cities it could
join is for the ruleset's `CanJoinCity` rules (`joinableCity` in `base-unit-action-join-city`; Civ1's limit is a city
under size 10), and which units may join for the rule that offers the action, so neither is written here. With no
city it could join, it waits in the city it's in, or heads for the nearest, and takes a site or a job on any later
turn. Civ1's production builds Settlers only when they'd have something to do: a city site on the board that they
could walk to from the city, or a terrain job there that no unit of the player's has claimed (`hasOpenTerrainJob` in
`base-strategy-terrain-work`). With neither, they'd only join a city again, and the shields would be lost. The policy
values jobs that no worker could do, such as irrigation with no water beside the tile, so a job counts only if none of
the player's workers has found it had no action for it: `chooseTerrainJob` remembers each job it passes over for that
reason, as long as the worker had moves left (with none, a unit is offered no actions at all), for `UNDOABLE_TURNS`
(20) turns, or until the improvements on or around the tile or the player's advances change. The cost is at worst
about one Settlers per player in that time, built for such jobs, that finds them out again and joins a city.

`PreventDisorder` (`lib/City/disorder.ts`) runs once the player's units have moved, since where they stand changes how
unhappy a city is. For each city the ruleset's `CivilDisorder` rules would find in disorder at the player's next turn
start, as it stands or once it has grown, it makes Entertainers from the worked tiles giving the least food, then the
fewest shields, then the least trade, until the rules find it calm. It stops short of a food deficit, and of stopping a
city growing to keep it calm at its next size. The cities it can't calm are noted in the player's memory
(`uncalmedCities`, with why), for civ-clone/web-renderer#154's luxury rate. A city that started the turn in disorder
also switches to the first improvement it can build of the policy's list, and spends up to the policy's share of the
treasury on it. Civ1's policy (`lib/Civ1/disorder.ts`) is v474.05's: Temple, Marketplace, Cathedral, Colosseum, and an
eighth of the treasury. Entertainers made this way are put back to work at the end of the next turn, and remade only if
they're still needed.

`TradeRates` (`lib/Turn/adjustTradeRates.ts`) runs straight after it and sets the rates for the turn ahead with
v474.05's routine (`lib/tradeRates.ts`, in tenths): luxuries go up one when a city was in disorder this turn, and down
one every fourth turn while no city is in disorder or on the edge of it; science is the leader's Ideology
(`lib/traits.ts`: Militaristic −1, Civilized 1) plus half of what luxuries leave, one more while the treasury holds more
than the turn number + 100, or none at all once the player has stopped researching (below); tax takes the rest. A player
starts at Ideology + 3 science and 1 luxury. Luxuries also go up one while any city `PreventDisorder` couldn't calm
would otherwise starve or has no tile left to take an Entertainer from, and whenever the luxury rate changes every city
is calmed again. One departure from v474.05: luxuries fall all the way back to 0 when no city needs them, where the
original keeps 1 or 2 for good. Civ1's policy (`lib/Civ1/tradeRates.ts`) reads disorder from `civ1-city-happiness`, and
takes a city larger than 5 with as many happy citizens as unhappy ones to be on the edge.

`SpendTreasury` (`lib/City/spendTreasury.ts`) runs last, so that a city in disorder has had its share of the treasury
and the rates for the turn ahead are set from the gold the player earned. While the treasury holds more than the
policy's reserve it buys whole builds at the ruleset's own price, the most valuable first: a defender, or a unit for
martial law, in a city that wants one; then an improvement, or Settlers in a city larger than 1, that the city would
otherwise take the policy's `minTurns` or more to finish, the most turns saved per gold first; then a Wonder with no
more than the policy's share of it left to build. As in v474.05, nothing is bought before the city has put a shield
into it. Civ1's policy (`lib/Civ1/spending.ts`) keeps 30 gold and 10 more per city, buys builds of 5 turns or more, and Wonders
a quarter from done. With so little kept back, the treasury rarely holds the turn + 100 over which the rates routine
puts a step more into science, so that step mostly goes to tax, and on to builds: the arena found more improvements and
population that way, and no fewer advances.

A player stops researching for good once it has every advance its leader wants (`lib/Science/wantedAdvances.ts`), by
the ruleset's `WantedAdvancesPolicy`. Until then `ChooseResearch` picks among the wanted advances available, if any are,
in the same single random draw. v474.05 stops every AI at Robotics. Civ1's table (`lib/Civ1/wantedAdvances.ts`) starts
there: Militaristic leaders want nothing more; normal militarism and a Friendly mood add Recycling and Nuclear Power;
Civilized leaders add Computers, Genetic Engineering, Space Flight, Plastics, Superconductor and Fusion Power. Future
Technology is never wanted.

`StartRevolution` and `ChooseGovernment` (`lib/Civ1/government.ts`) choose a government the way v474.05's AI does
(OpenCivOne `AIEngine.cs`, every eighth turn there): The Republic, if known, while the tiles the player's cities work
that give trade outnumber what its units away from home would cost in unhappiness (7 − Ideology each, 5 − Ideology in a
city with a Marketplace); otherwise Communism, with more than 10 cities; otherwise Monarchy. The original never chooses
Democracy; this does only when it knows no other government but Despotism, where the original would stay in Despotism.
Every change is a revolution, with its Anarchy (the original changes on the spot), so a player leaves Despotism as soon
as it knows another government and never goes back to it by choice (the original does, when units' upkeep favours it),
and waits 40 turns after a revolution before the next.

Strategies are game-wide and stateless. Each is a thin adapter over a module in `lib/`. It's given the shared
registries (`Dependencies`) and the ruleset's judgements (`Knowledge`; Civ1's are in `lib/Civ1/knowledge.ts`).

The generic toolkit the strategies are built on is in
[`base-strategy-ai`](https://github.com/civ-clone/base-strategy-ai): `Dependencies`, `Knowledge`, the players' memory
(`Memory`, `MemoryRegistry`), the survey (`surveyTargets`), missions (`Mission`, `pursue`), `AIStrategy` and the unit
turn context. Exploring is in [`base-strategy-explore`](https://github.com/civ-clone/base-strategy-explore), including the
exploring terms of the move score (`scoreUnitMove` adds its own around them), and terrain jobs are in
[`base-strategy-terrain-work`](https://github.com/civ-clone/base-strategy-terrain-work), which walks a worker to its job
with this package's move executor (`travelToPathEnd`).

Each player's working memory is looked up by player in `MemoryRegistry`. It holds the player's targets, unit paths and
recent moves, and the cities its last turn left in disorder.

A computer player attacks the cities it knows of: those it has seen, and those a `KnowsCity` rule
(`Rules/Player/KnowsCity`) says it knows of unseen (`lib/Player/knownCities`). The package registers Civ1's
(`Rules/Player/knows-city`): a person's cities, once the turns played times the level (0, Chieftain, to 4, Emperor)
is over 200, so from turn 202 on Warlord, 52 on Emperor, and never on Chieftain; and the other computer players'
cities, from the first turn on every level (`KNOWS_COMPUTER_PLAYERS_CITIES_RULE` in `RuleIds`, for a rule set to hold).

Its Settlers found a city on a site they went looking for, none nearer than 5 squares to another city, or on the
square they stand on when a `SettlesHere` rule (`Rules/Player/SettlesHere`) says so, asked ahead of any terrain work
(`Strategies/Unit/SettleHere`). Civ1's (`Rules/Player/settles-here`, `CROWDS_PERSON_RULE` in `RuleIds`), as v474.05
has it: above Chieftain, where the nearest city is that of a person who knows more advances than their player does,
and 2 or more squares away as Civ1 measures. The nearer it is the better the site has to be: nine eighths of the
usual threshold from 5 away, a quarter more at 4, and half as much again at 2 (Civ1's `score >= 9` and
`score >= 14 - distance`, its 8 standing for our threshold).

`getSpacedRules` (`CROWDS_PERSON_SPACED_RULE`) is the same kept to the computer players' spacing less a square: no
city within 3, each within 4 such a person's, the site scoring nine eighths. It isn't registered here: a rule set
registers it and has it take the other's place, as Civ1 Enhanced does, on to start with.

The unit strategies share one context per action (`unitTurnContextFor`), so a unit's actions are read once per turn,
however many strategies look at it.

Generic files import only `core-*`, `base-*` and `library-*` packages and other generic files. Everything Civ1 is in a
`Civ1/` folder.

## Warships, aircraft and nuclear weapons (civ-clone/web-renderer#1128, #1124)

Only where the ruleset says what each unit type is for, with base-unit-role's `UnitRoles` (Civ2 does; Civ1 declares
none, so none of this happens there). After the original Civ2's computer players (OpenCiv2 `ai.cpp`), in our own terms:

- **Warships** (`lib/Unit/navalWar`): a naval superiority type that carries neither aircraft nor land units. It strikes
  an enemy ship or a city beside it it would beat; escorts one of its player's loaded transports at sea within 2 turns,
  sailing once the transport has moved and ending alongside; hunts the nearest enemy ship within 3 turns it would beat,
  a loaded transport as if half as far; bombards an enemy's defended coastal city it would beat (a surface ship only).
  A coastal city on the sea builds them while an enemy ship or coastal city is within 12: one for every two such ports,
  times how far its leader looks to the sea (`SeaAmbition`), and one for each transport in use, a submarine only for
  ships to hunt.
- **Fighters** (an air superiority type that flies, `lib/Unit/airWar`) go for the nearest enemy unit alone or in the air
  that they would beat, when they can get back to refuel from where they'd strike (`strikeSquares`,
  `ai_air_pick_target`), and otherwise wait in a city. Every strike is also asked of base-unit-fuel's count
  (`canReturnAfter`) as it's made, and an aircraft that can't go on flies home rather than stopping in the air. A city
  builds one more than the enemy aircraft in reach while enemy aircraft or land units come near.
- **Bombers, helicopters and cruise missiles** (an attack type that flies) raid the enemy city in reach this turn that
  scores best by `ai_air_raid_city` (size, defenders, landmass, the player's units beside it), then fly back to refuel.
  A city builds them while a defended enemy city is in reach: one bomber or helicopter for each 3 cities, at most 4,
  and a cruise missile for each 4, at most 2.
- **Nuclear weapons** (a type that `Detonates`) only for a leader whose attack trait is aggressive (base-leader-trait-
  aggression's `Aggressive`), after `ai_nuke_pick_target`: a city larger than 4 of a player at war, with no other
  player's SDI Defence within 3 of it (Civ2's rule stops a strike near one; the original's AI checks only the target), whose owner is more than half as strong (with no nuclear weapons) or more than half again as strong, or holds
  a vendetta, scored by the enemy units around it, fired only from a player with 2 or more. Such a player keeps 2 while
  a target is in reach.
- **Paratroopers** (a type with a role that can `Paradrop`), unmoved in their city and not its last defender, drop into
  an empty enemy city at war within 10 (`ai_orders_paratrooper`); a city builds them while one is in range.
- A Wonder whose `BuildPriority` rules add up to less than nothing for a city (Civ2's Manhattan Project for a leader who
  isn't aggressive) is never built. Civ1's rules never score one below nothing.

**Departures from the original:** a bomber, fighter or missile attacks only at the odds its leader wants (`strikeWorthTaking`),
where the original raids regardless and judges a fighter's target by a formula of its own; helicopters raid as bombers
do (the original leaves them out, having no range); a nuclear weapon flies to its target, so it takes only one in reach
this turn, where the original moves it straight beside any target in reach of one of its player's cities, and "at
war" is a war in force, where the original's is no peace and a nuclear threat; a paratrooper never leaves its city
without a defender, and with nowhere to drop it's a land unit like any other (the original holds it in its city); the original's moving paratroopers between cities to be in range (`ai_assess_paratroopers`),
interceptors waiting in another player's cities, and the diplomatic effects of a nuclear attack on persons are not here;
air units cost two or three land units' shields, so a city may take twice the policy's turns over one. Firing a nuclear weapon at all is only for an
aggressive leader here (the original's targeting has no such test); its targets and a paratrooper's are any cities in
reach, as the original's, seen or not. Distances an aircraft flies are counted in moves (`movesBetween`).

An aircraft that can neither strike nor get home stands down where it is (`NoOrders`); base-unit-fuel counts a turn
aloft when its moves run out on a step, not when it stands down, so it isn't lost for that, and flies home on its next
turn.

## Adding to or overriding the pack

The pack registers no `Priority` rules, so it runs in registration order. A plugin strategy registered later with no
`Priority` rule runs after the whole pack. `StandDown` handles every unit that reaches it, so a unit strategy registered
that way never gets to act.

- **To run ahead of the pack**, give your strategy a `Priority` rule (`Rules/Priority` in `core-strategy`). Any
  `Priority` value puts a strategy ahead of one with none. For example, a plugin that adds Caravans registers a
  strategy whose `handles` matches Caravans' actions, plus a `Priority` rule for it. Its `attempt` returns `true` when
  it has dealt with the Caravan, and `false` to let the pack carry on.
- **To replace one of the pack's strategies**, run ahead of it the same way and always return `true` for the actions
  you take over.
- **To run after one of them**, give both a `Priority` rule, with yours the lower priority. Alternatively, build your
  own registry with `createStrategies(...)` and register yours after it.

`SimpleAIClient`'s last constructor argument is the `StrategyRegistry` to use, and it defaults to the game-wide one. A
client given its own registries needs a strategy registry built over those same registries:
`registry.register(...createStrategies(createDependencies({ cityRegistry, … })))`.

## Running one strategy directly

A strategy can be run for one unit or city, for example to automate a human player's unit:
`await new MissionAndMove(dependenciesFor(game), civ1Knowledge).attempt(action)`. Here `action` is the unit's
mandatory action, which is also where the player comes from.

## Standing orders

`Explore` and `TerrainWork` also carry out a standing order for one of a player's units (`UnitOrder` and
`OrderStrategy` in `base-strategy-ai`), such as a human player's automated explorer or Settlers (civ-clone/web-renderer#198,
#200). Find the pack's instance in the game's registry and run it once per turn for the unit:
`findStrategy(game.strategies, Explore)?.order(new UnitOrder(player, unit))`. An order is synchronous, never attacks or
negotiates, and returns `false` when the unit should be handed back to its player: nothing left to do, or another
player's unit is near. `Explore` handles none of the computer players' actions, so registering it changes nothing they
do.
