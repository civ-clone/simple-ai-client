"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.dependenciesFor = exports.createStrategies = void 0;
// Civ1: the strategy pack `SimpleAIClient` plays with, generic strategies given Civ1's `Knowledge` plus the Civ1 ones,
//  registered into a game's `StrategyRegistry`.
const Envoys_1 = require("./Strategies/Unit/Envoys");
const Ferry_1 = require("./Strategies/Unit/Ferry");
const TravelOverseas_1 = require("./Strategies/Unit/TravelOverseas");
const core_game_1 = require("@civ-clone/core-game");
const LayoutRegistry_1 = require("@civ-clone/core-spaceship/LayoutRegistry");
const Dependencies_1 = require("@civ-clone/base-strategy-ai/lib/Dependencies");
const VictoryDependencies_1 = require("@civ-clone/base-strategy-victory/lib/VictoryDependencies");
const conquest_1 = require("./lib/Civ1/conquest");
const spaceRace_1 = require("./lib/Civ1/spaceRace");
const Campaign_1 = require("@civ-clone/base-strategy-victory/Strategies/Unit/Campaign");
const ConquestPolicy_1 = require("@civ-clone/base-strategy-victory/lib/Conquest/ConquestPolicy");
const buildItemInCity_1 = require("./lib/Civ1/buildItemInCity");
const goal_1 = require("@civ-clone/base-strategy-victory/lib/goal");
const BuildSpaceship_1 = require("@civ-clone/base-strategy-victory/Strategies/City/BuildSpaceship");
const Explore_1 = require("@civ-clone/base-strategy-explore/Strategies/Unit/Explore");
const LaunchSpaceship_1 = require("@civ-clone/base-strategy-victory/Strategies/Turn/LaunchSpaceship");
const ResearchForGoal_1 = require("@civ-clone/base-strategy-victory/Strategies/Science/ResearchForGoal");
const defence_1 = require("./lib/Civ1/defence");
const SpaceRacePolicy_1 = require("@civ-clone/base-strategy-victory/lib/Space/SpaceRacePolicy");
const BuildExplorerShip_1 = require("./Strategies/City/BuildExplorerShip");
const ChooseGovernment_1 = require("./Strategies/Civ1/ChooseGovernment");
const ChooseProduction_1 = require("./Strategies/Civ1/ChooseProduction");
const ChooseResearch_1 = require("./Strategies/Science/ChooseResearch");
const FoundCapital_1 = require("./Strategies/Unit/FoundCapital");
const Garrison_1 = require("./Strategies/Unit/Garrison");
const MissionAndMove_1 = require("./Strategies/Unit/MissionAndMove");
const NegotiationAnswers_1 = require("./Strategies/Diplomacy/NegotiationAnswers");
const TradeGoodsAnswer_1 = require("./Strategies/City/TradeGoodsAnswer");
const NoteDisorder_1 = require("./Strategies/City/NoteDisorder");
const PreventDisorder_1 = require("./Strategies/City/PreventDisorder");
const AirWar_1 = require("./Strategies/Unit/AirWar");
const NavalWar_1 = require("./Strategies/Unit/NavalWar");
const RetreatToHeal_1 = require("./Strategies/Unit/RetreatToHeal");
const MeetWhereStanding_1 = require("./Strategies/Turn/MeetWhereStanding");
const ReviewCities_1 = require("./Strategies/Turn/ReviewCities");
const SpendTreasury_1 = require("./Strategies/City/SpendTreasury");
const StandDown_1 = require("./Strategies/Unit/StandDown");
const StartRevolution_1 = require("./Strategies/Civ1/StartRevolution");
const SurveyTargets_1 = require("./Strategies/Turn/SurveyTargets");
const SettleHere_1 = require("./Strategies/Unit/SettleHere");
const TerrainWork_1 = require("@civ-clone/base-strategy-terrain-work/Strategies/Unit/TerrainWork");
const terrainWork_1 = require("@civ-clone/base-strategy-terrain-work/lib/Unit/terrainWork");
const TradeRates_1 = require("./Strategies/Turn/TradeRates");
const UnloadTransport_1 = require("./Strategies/Unit/UnloadTransport");
const WaitForCarrier_1 = require("./Strategies/Unit/WaitForCarrier");
const WakeCarrierAircraft_1 = require("./Strategies/Turn/WakeCarrierAircraft");
const WorkerTurn_1 = require("./Strategies/Unit/WorkerTurn");
const moveUnit_1 = require("./lib/Unit/moveUnit");
const citySites_1 = require("./lib/citySites");
const fuel_1 = require("./lib/Unit/fuel");
const disorder_1 = require("./lib/Civ1/disorder");
const knowledge_1 = require("./lib/Civ1/knowledge");
const spending_1 = require("./lib/Civ1/spending");
const standDown_1 = require("./lib/Civ1/standDown");
const terrain_1 = require("./lib/Civ1/terrain");
const tradeRates_1 = require("./lib/Civ1/tradeRates");
// In the order `SimpleAIClient` has always made its decisions. With no `Priority` rules, the registry keeps this
//  order, so a strategy registered later (another plugin's) comes after all of these unless a `Priority` puts it
//  first.
//
// The goals a player plays to win by (`base-strategy-victory`): the space race (civ-clone/web-renderer#376) and
//  conquest (civ-clone/web-renderer#377). A capital keeps a defender more while its player's ship is in flight, and a
//  player builds more attackers while it plays for conquest.
const createStrategies = (dependencies, civ1 = knowledge_1.default, victoryDependencies = (0, VictoryDependencies_1.createVictoryDependencies)(), layoutRegistry = LayoutRegistry_1.instance) => {
    // Aircraft fuel from base-unit-fuel where a ruleset counts it that way (Civ2); Civ1's own count otherwise.
    const knowledge = (0, spaceRace_1.withSpaceshipDefence)(
    // City sites as the rule set judges them where it does (Civ2); Civ1's own judgement otherwise.
    (0, citySites_1.default)((0, fuel_1.default)(civ1)), victoryDependencies, defence_1.isCapital), 
    // What the ship needs comes from the game's requirements; where its ship isn't Civ1's, it plays for space only on the
    //  rule set's own computer players' terms (`rulesPlaySpaceRace`), and otherwise never.
    civ1SpaceRacePolicy = (0, spaceRace_1.createCiv1SpaceRacePolicy)(dependencies.requirementRegistry, undefined, layoutRegistry, dependencies.ruleRegistry), spaceRace = (0, SpaceRacePolicy_1.spaceRaceGoal)(civ1SpaceRacePolicy), conquest = (0, ConquestPolicy_1.conquestGoal)(conquest_1.default), goals = [spaceRace, conquest], 
    // For the ship and the advances it needs: a campaign doesn't hold them back where the rule set's own computer players
    //  race for space.
    shipGoals = [spaceRace, (0, conquest_1.givingWayToSpace)(conquest, spaceRace)];
    return [
        // `BeforeTurn`, all of them in turn. What the disorder policy notes of the player's cities comes first, before
        //  anything changes them (a revolution, their workers).
        new NoteDisorder_1.default(dependencies, knowledge, disorder_1.default),
        // Talks held as the turn starts can bring peace or war, so before the targets are surveyed.
        new MeetWhereStanding_1.default(dependencies, knowledge),
        new SurveyTargets_1.default(dependencies, knowledge),
        new ReviewCities_1.default(dependencies, knowledge),
        new WakeCarrierAircraft_1.default(dependencies, knowledge),
        new StartRevolution_1.default(dependencies, knowledge),
        // A unit's turn: the first that handles it wins.
        new WaitForCarrier_1.default(dependencies, knowledge),
        new UnloadTransport_1.default(dependencies, knowledge),
        new Ferry_1.default(dependencies, knowledge),
        // Caravans and Diplomats sent on purpose, only where the ruleset makes it worth it (not Civ1); from a ship too, so
        //  ahead of a passenger's turn.
        new Envoys_1.default(dependencies, knowledge),
        new TravelOverseas_1.default(dependencies, knowledge),
        new FoundCapital_1.default(dependencies, knowledge),
        // Where the rule set has Settlers found a city they'd never set out for (Civ1: up against a person's city).
        new SettleHere_1.default(dependencies, knowledge),
        new TerrainWork_1.default(dependencies, (0, citySites_1.default)(knowledge, (0, citySites_1.enoughWorkersWithout)(terrain_1.civ1TerrainPolicy)), terrain_1.civ1TerrainPolicy, moveUnit_1.travelToPathEnd),
        new WorkerTurn_1.default(dependencies, knowledge, (player, memory, unit, actions) => (0, terrainWork_1.default)(dependencies, player, memory, terrain_1.civ1TerrainPolicy, unit, actions, () => (0, moveUnit_1.travelToPathEnd)(dependencies, player, memory, knowledge, unit))),
        // A damaged unit heals before it garrisons, goes on a mission or stands down: only a ruleset that deals damage
        //  (Civ2) ever has one.
        new RetreatToHeal_1.default(dependencies, knowledge),
        // Warships hunt, escort and bombard, only where the ruleset's roles say which units are warships (not Civ1).
        new NavalWar_1.default(dependencies, knowledge),
        // Aircraft, missiles, nuclear weapons and paratroopers, only where the ruleset's roles name them (not Civ1).
        new AirWar_1.default(dependencies, knowledge),
        new Garrison_1.default(dependencies, knowledge),
        new MissionAndMove_1.default(dependencies, knowledge),
        // The attackers with nothing else to do gather for the campaign, if there is one.
        new Campaign_1.default(dependencies, knowledge, conquest, goals, conquest_1.default, victoryDependencies, moveUnit_1.travelToPathEnd),
        new StandDown_1.default(dependencies, knowledge, standDown_1.default),
        // The other mandatory choices.
        new BuildExplorerShip_1.default(dependencies, knowledge),
        new BuildSpaceship_1.default(dependencies, knowledge, spaceRace, shipGoals, civ1SpaceRacePolicy, victoryDependencies),
        new ChooseProduction_1.default(dependencies, knowledge, (player) => (0, goal_1.goalFor)(goals, dependencies, victoryDependencies, player) === conquest
            ? conquest_1.conquestProductionPolicy
            : buildItemInCity_1.defaultProductionPolicy),
        new ResearchForGoal_1.default(dependencies, knowledge, shipGoals, victoryDependencies),
        new ChooseResearch_1.default(dependencies, knowledge),
        new ChooseGovernment_1.default(dependencies, knowledge),
        // `chooseFromList`.
        new NegotiationAnswers_1.default(dependencies, knowledge),
        new TradeGoodsAnswer_1.default(dependencies, knowledge),
        // `AfterTurn`, once the player's units have moved. The rates after the Entertainers, so that luxuries can make up
        //  for the cities they couldn't calm.
        new PreventDisorder_1.default(dependencies, knowledge, disorder_1.default),
        new TradeRates_1.default(dependencies, knowledge, disorder_1.default, tradeRates_1.default),
        // Last: what's left of the treasury once disorder has had its share, and with the rates for the turn ahead set from
        //  the treasury the player earned.
        new SpendTreasury_1.default(dependencies, knowledge, spending_1.default),
        // Once the turn's parts are on the ship.
        new LaunchSpaceship_1.default(dependencies, knowledge, civ1SpaceRacePolicy, victoryDependencies),
        // Standing orders for a player's units (`UnitOrder`): it handles none of the computer players' actions, so it
        //  changes nothing they do.
        new Explore_1.default(dependencies, knowledge),
    ];
};
exports.createStrategies = createStrategies;
// The game's registries, as the strategies take them: `base-strategy-ai`'s, exported from here as it always was, for
//  the callers that import it from here (the arena among them).
exports.dependenciesFor = Dependencies_1.dependenciesFor;
const register = (game) => game.strategies.register(...(0, exports.createStrategies)((0, exports.dependenciesFor)(game), knowledge_1.default, (0, VictoryDependencies_1.victoryDependenciesFor)(game), game.layouts));
exports.register = register;
// The plugin loader imports each package for this side effect, as it does `registerRules`.
(0, exports.register)(core_game_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerStrategies.js.map