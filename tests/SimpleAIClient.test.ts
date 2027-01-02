import {
  AdvancedFlight,
  Alphabet,
  Astronomy,
  AtomicTheory,
  Automobile,
  Banking,
  BridgeBuilding,
  BronzeWorking,
  CeremonialBurial,
  Chemistry,
  Chivalry,
  CodeOfLaws,
  Combustion,
  Communism,
  Computers,
  Conscription,
  Construction,
  Corporation,
  Currency,
  Democracy,
  Electricity,
  Electronics,
  Engineering,
  Explosives,
  Feudalism,
  Flight,
  FusionPower,
  GeneticEngineering,
  Gunpowder,
  HorsebackRiding,
  Industrialization,
  Invention,
  IronWorking,
  LaborUnion,
  Literacy,
  Magnetism,
  MapMaking,
  Masonry,
  MassProduction,
  Mathematics,
  Medicine,
  Metallurgy,
  Monarchy,
  Mysticism,
  Navigation,
  NuclearFission,
  NuclearPower,
  Philosophy,
  Physics,
  Plastics,
  Pottery,
  Railroad,
  Recycling,
  Refining,
  Religion,
  Robotics,
  Rocketry,
  SpaceFlight,
  SteamEngine,
  Steel,
  Superconductor,
  TheoryOfGravity,
  TheRepublic,
  TheWheel,
  Trade,
  University as UniversityAdvance,
  Writing,
} from '@civ-clone/civ1-science/Advances';
import {
  Aqueduct,
  Bank,
  Barracks,
  Cathedral,
  CityWalls,
  Colosseum,
  Courthouse,
  Factory,
  Granary,
  HydroPlant,
  Library,
  ManufacturingPlant,
  Marketplace,
  MassTransit,
  NuclearPlant,
  Palace,
  PowerPlant,
  RecyclingCenter,
  SdiDefence,
  Temple,
  University,
} from '@civ-clone/civ1-city-improvement/CityImprovements';
import {
  Artillery,
  Battleship,
  Bomber,
  Cannon,
  Caravan,
  Carrier,
  Catapult,
  Chariot,
  Cruiser,
  Diplomat,
  Fighter,
  Frigate,
  Horseman,
  Ironclad,
  Knight,
  MechanizedInfantry,
  Musketman,
  Nuclear,
  Rifleman,
  Sail,
  Settlers,
  Spearman,
  Submarine,
  Swordman,
  Tank,
  Transport,
  Trireme,
  Warrior,
} from '@civ-clone/civ1-unit/Units';
import {
  Luxuries as LuxuriesTradeRate,
  Research as ResearchTradeRate,
  Tax as TaxTradeRate,
} from '@civ-clone/civ1-trade-rate/TradeRates';
import AdvanceRegistry from '@civ-clone/core-science/AdvanceRegistry';
import AvailableCityBuildItemsRegistry from '@civ-clone/core-city-build/AvailableCityBuildItemsRegistry';
import AvailableGovernmentRegistry from '@civ-clone/core-government/AvailableGovernmentRegistry';
import AvailableTradeRateRegistry from '@civ-clone/core-trade-rate/AvailableTradeRateRegistry';
import BasePathFinder from '@civ-clone/simple-world-path/BasePathFinder';
import BuildItem from '@civ-clone/core-city-build/BuildItem';
import { IBuildable } from '@civ-clone/core-city-build/Buildable';
import ChoiceMeta from '@civ-clone/core-client/ChoiceMeta';
import City from '@civ-clone/core-city/City';
import CityBuildRegistry from '@civ-clone/core-city-build/CityBuildRegistry';
import CityGrowthRegistry from '@civ-clone/core-city-growth/CityGrowthRegistry';
import CityImprovementRegistry from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import CityNameRegistry from '@civ-clone/core-civilization/CityNameRegistry';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import CivilizationRegistry from '@civ-clone/core-civilization/CivilizationRegistry';
import Client from '@civ-clone/core-client/Client';
import ClientRegistry from '@civ-clone/core-client/ClientRegistry';
import CurrentPlayerRegistry from '@civ-clone/core-player/CurrentPlayerRegistry';
import { Fortified } from '@civ-clone/civ1-unit/UnitImprovements';
import GoodyHutRegistry from '@civ-clone/core-goody-hut/GoodyHutRegistry';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import LandMassRegistry from '@civ-clone/core-world/LandMassRegistry';
import LayoutRegistry from '@civ-clone/core-spaceship/LayoutRegistry';
import LeaderRegistry from '@civ-clone/core-civilization/LeaderRegistry';
import PathFinderRegistry from '@civ-clone/core-world-path/PathFinderRegistry';
import Player from '@civ-clone/core-player/Player';
import PlayerGovernmentRegistry from '@civ-clone/core-government/PlayerGovernmentRegistry';
import PlayerRegistry from '@civ-clone/core-player/PlayerRegistry';
import PlayerResearchRegistry from '@civ-clone/core-science/PlayerResearchRegistry';
import PlayerTradeRatesRegistry from '@civ-clone/core-trade-rate/PlayerTradeRatesRegistry';
import PlayerTreasuryRegistry from '@civ-clone/core-treasury/PlayerTreasuryRegistry';
import PlayerWorld from '@civ-clone/core-player-world/PlayerWorld';
import PlayerWorldRegistry from '@civ-clone/core-player-world/PlayerWorldRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import SimpleAIClient from '../SimpleAIClient';
import SpaceshipRegistry from '@civ-clone/core-spaceship/SpaceshipRegistry';
import StrategyNoteRegistry from '@civ-clone/core-strategy/StrategyNoteRegistry';
import StrategyRegistry from '@civ-clone/core-strategy/StrategyRegistry';
import { createStrategies } from '../registerStrategies';
import Path from '@civ-clone/core-world-path/Path';
import assignMission, { attackEnemyUnits } from '../lib/Unit/assignMission';
import reachableTiles from '@civ-clone/base-strategy-ai/lib/Unit/reachable';
import settlerWork from '../lib/Unit/settlerWork';
import MandatoryPlayerAction from '@civ-clone/core-player/MandatoryPlayerAction';
import MissionAndMove from '../Strategies/Unit/MissionAndMove';
import civ1Knowledge from '../lib/Civ1/knowledge';
import { instance as memoryRegistryInstance } from '@civ-clone/base-strategy-ai/lib/MemoryRegistry';
import TerrainFeatureRegistry from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import TileImprovementRegistry from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import TraitRegistry from '@civ-clone/core-civilization/TraitRegistry';
import TransportRegistry from '@civ-clone/core-unit-transport/TransportRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import TurnEnd from '@civ-clone/core-player/Rules/TurnEnd';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Moved from '@civ-clone/core-unit/Rules/Moved';
import UnitImprovement from '@civ-clone/core-unit-improvement/UnitImprovement';
import UnitImprovementRegistry from '@civ-clone/core-unit-improvement/UnitImprovementRegistry';
import UnitRegistry from '@civ-clone/core-unit/UnitRegistry';
import WonderRegistry from '@civ-clone/core-wonder/WonderRegistry';
import WorkedTileRegistry from '@civ-clone/core-city/WorkedTileRegistry';
import World from '@civ-clone/core-world/World';
import Year from '@civ-clone/core-game-year/Year';
import cityBuildingComplete from '@civ-clone/civ1-city/Rules/City/building-complete';
import cityCanBeWorked from '@civ-clone/civ1-city/Rules/City/can-be-worked';
import cityCaptured from '@civ-clone/civ1-city/Rules/City/captured';
import cityCost from '@civ-clone/civ1-city/Rules/City/cost';
import cityCreated from '@civ-clone/civ1-city/Rules/City/created';
import cityDestroyed from '@civ-clone/civ1-city/Rules/City/destroyed';
import cityFoodExhausted from '@civ-clone/civ1-city/Rules/City/food-exhausted';
import cityFoodStorage from '@civ-clone/civ1-city/Rules/City/food-storage';
import cityGrow from '@civ-clone/civ1-city/Rules/City/grow';
import cityGrowthCost from '@civ-clone/civ1-city/Rules/City/growth-cost';
import cityHappinessCityCelebrateLeader from '@civ-clone/civ1-city-happiness/Rules/City/celebrate-leader';
import cityHappinessCityCivilDisorder from '@civ-clone/civ1-city-happiness/Rules/City/civil-disorder';
import cityHappinessCityCost from '@civ-clone/civ1-city-happiness/Rules/City/cost';
import cityHappinessCityYield from '@civ-clone/civ1-city-happiness/Rules/City/yield';
import cityHappinessPlayerAction from '@civ-clone/civ1-city-happiness/Rules/Player/action';
import cityHappinessPlayerTurnStart from '@civ-clone/civ1-city-happiness/Rules/Player/turn-start';
import cityImprovementCityBuild from '@civ-clone/civ1-city-improvement/Rules/City/build';
import cityImprovementCityBuildCost from '@civ-clone/civ1-city-improvement/Rules/City/build-cost';
import cityImprovementCityCaptured from '@civ-clone/civ1-city-improvement/Rules/City/captured';
import cityImprovementCityCost from '@civ-clone/civ1-city-improvement/Rules/City/cost';
import cityImprovementCityCreated from '@civ-clone/civ1-city-improvement/Rules/City/created';
import cityImprovementCityDestroyed from '@civ-clone/civ1-city-improvement/Rules/City/destroyed';
import cityImprovementCityGrow from '@civ-clone/civ1-city-improvement/Rules/City/grow';
import cityImprovementCityYieldModifier from '@civ-clone/civ1-city-improvement/Rules/City/yield-modifier';
import cityImprovementCreated from '@civ-clone/civ1-city-improvement/Rules/CityImprovement/created';
import cityImprovementUnitCreated from '@civ-clone/civ1-city-improvement/Rules/Unit/created';
import cityPlayerAction from '@civ-clone/civ1-city/Rules/Player/action';
import cityProcessYield from '@civ-clone/civ1-city/Rules/City/process-yield';
import cityShrink from '@civ-clone/civ1-city/Rules/City/shrink';
import cityTileReassigned from '@civ-clone/civ1-city/Rules/City/tile-reassigned';
import cityTiles from '@civ-clone/civ1-city/Rules/City/tiles';
import cityUnitDefeated from '@civ-clone/civ1-city/Rules/Unit/defeated';
import cityUnitMoved from '@civ-clone/civ1-city/Rules/Unit/moved';
import cityUnitUnsupported from '@civ-clone/civ1-city/Rules/Unit/unsupported';
import cityYield from '@civ-clone/civ1-city/Rules/City/yield';
import DiplomacyDependencies from '@civ-clone/civ1-diplomacy/lib/Dependencies';
import diplomacyDeclarationExpired from '@civ-clone/civ1-diplomacy/Rules/Declaration/expired';
import diplomacyNegotiationInteraction from '@civ-clone/civ1-diplomacy/Rules/Negotiation/interaction';
import diplomacyNegotiationStep from '@civ-clone/civ1-diplomacy/Rules/Negotiation/step';
import diplomacyProposalResolved from '@civ-clone/civ1-diplomacy/Rules/Proposal/resolved';
import diplomacyUnitMoved from '@civ-clone/civ1-diplomacy/Rules/Unit/moved';
import { config as chaiConfig, expect } from 'chai';
import gameYearTurnYear from '@civ-clone/civ1-game-year/Rules/Turn/year';
import goodyHutAction from '@civ-clone/civ1-goody-hut/Rules/GoodyHut/action';
import goodyHutActionPerformed from '@civ-clone/civ1-goody-hut/Rules/GoodyHut/action-performed';
import goodyHutDiscovered from '@civ-clone/civ1-goody-hut/Rules/GoodyHut/discovered';
import goodyHutDistribution from '@civ-clone/civ1-goody-hut/Rules/GoodyHut/distribution';
import goodyHutUnit from '@civ-clone/civ1-goody-hut/Rules/GoodyHut/unit';
import goodyHutUnitMoved from '@civ-clone/civ1-goody-hut/Rules/Unit/moved';
import goodyHutWorldBuilt from '@civ-clone/civ1-goody-hut/Rules/World/built';
import {
  Anarchy as AnarchyGovernment,
  Despotism as DespotismGovernment,
  Monarchy as MonarchyGovernment,
} from '@civ-clone/civ1-government/Governments';
import PendingEffectRegistry from '@civ-clone/core-pending-effect/PendingEffectRegistry';
import { pendingRevolution } from '@civ-clone/civ1-government/lib/revolution';
import governmentAnarchyDuration from '@civ-clone/civ1-government/Rules/Player/anarchy-duration';
import governmentAvailability from '@civ-clone/civ1-government/Rules/Governments/availability';
import governmentPlayerAction from '@civ-clone/civ1-government/Rules/Player/action';
import governmentPlayerAdded from '@civ-clone/civ1-government/Rules/Player/added';
import governmentPlayerGovernmentChanged from '@civ-clone/civ1-government/Rules/Player/government-changed';
import governmentRevolutionTerms from '@civ-clone/civ1-government/Rules/Player/revolution-terms';
import playerAction from '@civ-clone/civ1-player/Rules/Player/action';
import playerAdded from '@civ-clone/civ1-player/Rules/Player/added';
import playerCityLost from '@civ-clone/civ1-player/Rules/City/lost';
import playerDefeated from '@civ-clone/civ1-player/Rules/Player/defeated';
import playerSpawn from '@civ-clone/civ1-player/Rules/Player/spawn';
import playerTileImprovementBuilt from '@civ-clone/civ1-player/Rules/TileImprovement/built';
import playerTurnStart from '@civ-clone/civ1-player/Rules/Player/turn-start';
import playerUnitDestroyed from '@civ-clone/civ1-player/Rules/Unit/destroyed';
import playerUnitVisibility from '@civ-clone/civ1-player/Rules/Unit/visibility';
import playerVisibilityChanged from '@civ-clone/civ1-player/Rules/Player/visibility-changed';
import playerWorldBuilt from '@civ-clone/civ1-player/Rules/World/built';
import registerCityNames from '@civ-clone/civ1-civilization/registerCityNames';
import registerCivilizations from '@civ-clone/civ1-civilization/registerCivilizations';
import registerLeaders from '@civ-clone/civ1-civilization/registerLeaders';
import registerTraits from '@civ-clone/civ1-civilization/registerTraits';
import scienceCityCaptured from '@civ-clone/civ1-science/Rules/City/captured';
import scienceCityProcessYield from '@civ-clone/civ1-science/Rules/City/process-yield';
import sciencePlayerAction from '@civ-clone/civ1-science/Rules/Player/action';
import sciencePlayerAdded from '@civ-clone/civ1-science/Rules/Player/added';
import scienceResearchComplete from '@civ-clone/civ1-science/Rules/Research/complete';
import scienceResearchCost from '@civ-clone/civ1-science/Rules/Research/cost';
import scienceResearchRequirements from '@civ-clone/civ1-science/Rules/Research/requirements';
import scienceResearchStarted from '@civ-clone/civ1-science/Rules/Research/started';
import simpleRLELoader from '@civ-clone/simple-world-generator/tests/lib/simpleRLELoader';
import spaceshipActive from '@civ-clone/civ1-spaceship/Rules/Spaceship/active';
import spaceshipBuilt from '@civ-clone/civ1-spaceship/Rules/Spaceship/built';
import spaceshipChanceOfSuccess from '@civ-clone/civ1-spaceship/Rules/Spaceship/chance-of-success';
import spaceshipChooseSlot from '@civ-clone/civ1-spaceship/Rules/Spaceship/choose-slot';
import spaceshipCityBuild from '@civ-clone/civ1-spaceship/Rules/City/build';
import spaceshipCityBuildCost from '@civ-clone/civ1-spaceship/Rules/City/build-cost';
import spaceshipCityBuildingComplete from '@civ-clone/civ1-spaceship/Rules/City/building-complete';
import spaceshipFlightTime from '@civ-clone/civ1-spaceship/Rules/Spaceship/flight-time';
import spaceshipLanded from '@civ-clone/civ1-spaceship/Rules/Spaceship/landed';
import spaceshipLost from '@civ-clone/civ1-spaceship/Rules/Spaceship/lost';
import spaceshipPlayerAction from '@civ-clone/civ1-spaceship/Rules/Player/action';
import spaceshipTurnEnd from '@civ-clone/civ1-spaceship/Rules/Turn/end';
import spaceshipYield from '@civ-clone/civ1-spaceship/Rules/Spaceship/yield';
import tradeRateCityYield from '@civ-clone/civ1-trade-rate/Rules/City/yield';
import tradeRatePlayerAction from '@civ-clone/civ1-trade-rate/Rules/Player/action';
import tradeRatePlayerAdded from '@civ-clone/civ1-trade-rate/Rules/Player/added';
import tradeRatePlayerTurnStart from '@civ-clone/civ1-trade-rate/Rules/Player/turn-start';
import treasuryCityProcessYield from '@civ-clone/civ1-treasury/Rules/City/process-yield';
import treasuryCitySpend from '@civ-clone/civ1-treasury/Rules/City/spend';
import treasuryPlayerAction from '@civ-clone/civ1-treasury/Rules/Player/action';
import treasuryPlayerAdded from '@civ-clone/civ1-treasury/Rules/Player/added';
import treasuryPlayerTreasuryUpdated from '@civ-clone/civ1-treasury/Rules/Player/treasury-updated';
import unitAction from '@civ-clone/civ1-unit/Rules/Unit/action';
import unitActivate from '@civ-clone/civ1-unit/Rules/Unit/activate';
import unitCanStow from '@civ-clone/civ1-unit/Rules/Unit/canStow';
import unitCityBuild from '@civ-clone/civ1-unit/Rules/City/build';
import unitCityBuildCost from '@civ-clone/civ1-unit/Rules/City/buildCost';
import unitCityBuildingComplete from '@civ-clone/civ1-unit/Rules/City/buildingComplete';
import unitCreated from '@civ-clone/civ1-unit/Rules/Unit/created';
import unitDefeated from '@civ-clone/civ1-unit/Rules/Unit/defeated';
import unitDestroyed from '@civ-clone/civ1-unit/Rules/Unit/destroyed';
import unitLostAtSea from '@civ-clone/civ1-unit/Rules/Unit/lostAtSea';
import unitMoved from '@civ-clone/civ1-unit/Rules/Unit/moved';
import unitMovementCost from '@civ-clone/civ1-unit/Rules/Unit/movementCost';
import unitPlayerAction from '@civ-clone/civ1-unit/Rules/Player/action';
import unitPlayerTurnEnd from '@civ-clone/civ1-unit/Rules/Player/turnEnd';
import unitStowed from '@civ-clone/civ1-unit/Rules/Unit/stowed';
import unitUnsupported from '@civ-clone/civ1-unit/Rules/Unit/unsupported';
import unitValidateMove from '@civ-clone/civ1-unit/Rules/Unit/validateMove';
import unitStrength from '@civ-clone/civ1-unit/Rules/Unit/strength';
import unitTraits from '@civ-clone/civ1-unit/Rules/Unit/traits';
import unitYield from '@civ-clone/civ1-unit/Rules/Unit/yield';
import { RequirementRegistry } from '@civ-clone/core-requirement/RequirementRegistry';
import { obsoletedBy as wonderObsoletedBy } from '@civ-clone/civ1-wonder/Requirements';
import wonderCityBuild from '@civ-clone/civ1-wonder/Rules/City/build';
import wonderCityBuildCost from '@civ-clone/civ1-wonder/Rules/City/build-cost';
import wonderCityBuildingComplete from '@civ-clone/civ1-wonder/Rules/City/building-complete';
import wonderCityCost from '@civ-clone/civ1-wonder/Rules/City/cost';
import wonderCityDestroyed from '@civ-clone/civ1-wonder/Rules/City/destroyed';
import wonderCityYield from '@civ-clone/civ1-wonder/Rules/City/yield';
import wonderCityYieldModifier from '@civ-clone/civ1-wonder/Rules/City/yield-modifier';
import wonderObsolete from '@civ-clone/civ1-wonder/Rules/Wonder/obsolete';
import wonderPlayerResearchComplete from '@civ-clone/civ1-wonder/Rules/Player/research-complete';
import wonderUnitYield from '@civ-clone/civ1-wonder/Rules/Unit/yield';
import worldEngineStart from '@civ-clone/civ1-world/Rules/Engine/start';
import worldGeneratorPickGenerator from '@civ-clone/civ1-world/Rules/WorldGenerator/pick-generator';
import worldPlayerPickStartTile from '@civ-clone/civ1-world/Rules/Player/pick-start-tile';
import worldTerrainCreated from '@civ-clone/civ1-world/Rules/Terrain/created';
import worldTerrainDistribution from '@civ-clone/civ1-world/Rules/Terrain/distribution';
import worldTerrainDistributionGroups from '@civ-clone/civ1-world/Rules/Terrain/distribution-groups';
import worldTerrainFeature from '@civ-clone/civ1-world/Rules/Terrain/feature';
import worldTileImprovementAvailable from '@civ-clone/civ1-world/Rules/TileImprovement/available';
import worldTileImprovementBuilt from '@civ-clone/civ1-world/Rules/TileImprovement/built';
import worldTileImprovementPillaged from '@civ-clone/civ1-world/Rules/TileImprovement/pillaged';
import worldTileYield from '@civ-clone/civ1-world/Rules/Tile/yield';
import worldTileYieldModifier from '@civ-clone/civ1-world/Rules/Tile/yield-modifier';
import Built from '@civ-clone/core-world/Rules/Built';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Impassable from '@civ-clone/core-world-path/Rules/Impassable';
import Unit from '@civ-clone/core-unit/Unit';
import Tile from '@civ-clone/core-world/Tile';
import {
  Attack,
  Fortify,
  LandAircraft,
  Move,
} from '@civ-clone/civ1-unit/Actions';
import garrison from '../lib/Unit/garrison';
import Dependencies, {
  createDependencies,
} from '@civ-clone/base-strategy-ai/lib/Dependencies';
import buildItemInCity, {
  ProductionPolicy,
  defaultProductionPolicy,
} from '../lib/Civ1/buildItemInCity';
import ChooseProduction from '../Strategies/Civ1/ChooseProduction';
import { createMemory } from '@civ-clone/base-strategy-ai/lib/Memory';
import { Colossus, Lighthouse, Pyramids } from '@civ-clone/civ1-wonder/Wonders';
import Wonder from '@civ-clone/core-wonder/Wonder';
import { Production as ProductionYield } from '@civ-clone/civ1-world/Yields';
import { instance as rngInstance } from '@civ-clone/core-random';

// A failed comparison of two game objects, such as a unit's tile and a city's, had mocha's reporter write out a diff of
//  everything the two reach, the whole game, and run out of memory rather than report the failure
//  (civ-clone/web-renderer#614). chai's message still names both sides. chai's config is the run's, so this holds for
//  the other test files too.
chaiConfig.showDiff = false;

describe('SimpleAIClient', (): void => {
  const advanceRegistry = new AdvanceRegistry(),
    availableBuildItemsRegistry = new AvailableCityBuildItemsRegistry(),
    availableGovernmentRegistry = new AvailableGovernmentRegistry(),
    availableTradeRateRegistry = new AvailableTradeRateRegistry(),
    cityBuildRegistry = new CityBuildRegistry(),
    cityGrowthRegistry = new CityGrowthRegistry(),
    cityImprovementRegistry = new CityImprovementRegistry(),
    cityNameRegistry = new CityNameRegistry(),
    cityRegistry = new CityRegistry(),
    clientRegistry = new ClientRegistry(),
    civilizationRegistry = new CivilizationRegistry(),
    currentPlayerRegistry = new CurrentPlayerRegistry(),
    goodyHutRegistry = new GoodyHutRegistry(),
    interactionRegistry = new InteractionRegistry(),
    layoutRegistry = new LayoutRegistry(),
    leaderRegistry = new LeaderRegistry(),
    pathFinderRegistry = new PathFinderRegistry(),
    pendingEffectRegistry = new PendingEffectRegistry(),
    playerGovernmentRegistry = new PlayerGovernmentRegistry(),
    playerRegistry = new PlayerRegistry(),
    playerResearchRegistry = new PlayerResearchRegistry(),
    playerTradeRatesRegistry = new PlayerTradeRatesRegistry(),
    playerTreasuryRegistry = new PlayerTreasuryRegistry(),
    playerWorldRegistry = new PlayerWorldRegistry(),
    ruleRegistry = new RuleRegistry(),
    // What makes a Wonder obsolete is in the game's requirements (civ-clone/web-renderer#37): civ1-wonder's entries,
    //  describing only, as its rules are built from the factories below.
    requirementRegistry = new RequirementRegistry(ruleRegistry),
    spaceshipRegistry = new SpaceshipRegistry(),
    strategyNoteRegistry = new StrategyNoteRegistry(),
    terrainFeatureRegistry = new TerrainFeatureRegistry(),
    tileImprovementRegistry = new TileImprovementRegistry(),
    traitRegistry = new TraitRegistry(),
    transportRegistry = new TransportRegistry(),
    turn = new Turn(),
    wonderRegistry = new WonderRegistry(),
    year = new Year(),
    unitImprovementRegistry = new UnitImprovementRegistry(),
    unitRegistry = new UnitRegistry(),
    workedTileRegistry = new WorkedTileRegistry(ruleRegistry),
    // The client's strategies act on the same registries it's given.
    strategyRegistry = new StrategyRegistry(),
    simpleWorldLoader = simpleRLELoader(ruleRegistry, terrainFeatureRegistry),
    takeTurns = async (
      client: Client,
      n: number = 1,
      callable: () => void = () => {}
    ): Promise<void> => {
      while (n--) {
        const player = client.player();

        ruleRegistry.process(TurnStart, player);

        await client.takeTurn();

        ruleRegistry.process(TurnEnd, player);

        callable();

        turn.increment();
      }
    },
    createClients = async (n: number = 1): Promise<Client[]> =>
      Promise.all(
        new Array(n).fill(0).map(async (): Promise<Client> => {
          const player = new Player(ruleRegistry),
            client = new SimpleAIClient(
              player,
              cityRegistry,
              cityBuildRegistry,
              cityGrowthRegistry,
              goodyHutRegistry,
              pathFinderRegistry,
              playerGovernmentRegistry,
              playerResearchRegistry,
              playerTreasuryRegistry,
              playerWorldRegistry,
              ruleRegistry,
              terrainFeatureRegistry,
              tileImprovementRegistry,
              unitImprovementRegistry,
              unitRegistry,
              undefined,
              clientRegistry,
              interactionRegistry,
              turn,
              undefined,
              strategyNoteRegistry,
              workedTileRegistry,
              pendingEffectRegistry,
              strategyRegistry
            ),
            availableCivilizations = civilizationRegistry.entries();

          const ChosenCivilization = await client.chooseFromList(
            new ChoiceMeta(availableCivilizations, 'choose-civilization')
          );

          player.setCivilization(new ChosenCivilization());

          const availableLeaders =
            leaderRegistry.getByCivilization(ChosenCivilization);

          const ChosenLeader = await client.chooseFromList(
            new ChoiceMeta(availableLeaders, 'choose-leader')
          );

          player.civilization().setLeader(new ChosenLeader());

          playerRegistry.register(player);
          clientRegistry.register(client);

          return client;
        })
      );

  availableGovernmentRegistry.register(
    AnarchyGovernment,
    DespotismGovernment,
    MonarchyGovernment
  );

  advanceRegistry.register(
    AdvancedFlight,
    Alphabet,
    Astronomy,
    AtomicTheory,
    Automobile,
    Banking,
    BridgeBuilding,
    BronzeWorking,
    CeremonialBurial,
    Chemistry,
    Chivalry,
    CodeOfLaws,
    Combustion,
    Communism,
    Computers,
    Conscription,
    Construction,
    Corporation,
    Currency,
    Democracy,
    Electricity,
    Electronics,
    Engineering,
    Explosives,
    Feudalism,
    Flight,
    FusionPower,
    GeneticEngineering,
    Gunpowder,
    HorsebackRiding,
    Industrialization,
    Invention,
    IronWorking,
    LaborUnion,
    Literacy,
    Magnetism,
    MapMaking,
    Masonry,
    MassProduction,
    Mathematics,
    Medicine,
    Metallurgy,
    Monarchy,
    Mysticism,
    Navigation,
    NuclearFission,
    NuclearPower,
    Philosophy,
    Physics,
    Plastics,
    Pottery,
    Railroad,
    Recycling,
    Refining,
    Religion,
    Robotics,
    Rocketry,
    SpaceFlight,
    SteamEngine,
    Steel,
    Superconductor,
    TheRepublic,
    TheWheel,
    TheoryOfGravity,
    Trade,
    UniversityAdvance,
    Writing
  );

  availableBuildItemsRegistry.register(
    ...([
      Artillery,
      Battleship,
      Bomber,
      Cannon,
      Caravan,
      Carrier,
      Catapult,
      Chariot,
      Cruiser,
      Diplomat,
      Fighter,
      Frigate,
      Horseman,
      Ironclad,
      Knight,
      MechanizedInfantry,
      Musketman,
      Nuclear,
      Rifleman,
      Sail,
      Settlers,
      Spearman,
      Submarine,
      Swordman,
      Tank,
      Transport,
      Trireme,
      Warrior,
    ] as IBuildable[]),
    ...([
      Aqueduct,
      Bank,
      Barracks,
      Cathedral,
      CityWalls,
      Colosseum,
      Courthouse,
      Factory,
      Granary,
      HydroPlant,
      Library,
      ManufacturingPlant,
      Marketplace,
      MassTransit,
      NuclearPlant,
      Palace,
      PowerPlant,
      RecyclingCenter,
      SdiDefence,
      Temple,
      University,
    ] as IBuildable[])
  );

  availableTradeRateRegistry.register(
    LuxuriesTradeRate,
    ResearchTradeRate,
    TaxTradeRate
  );

  registerCivilizations(civilizationRegistry);
  registerLeaders(leaderRegistry);
  registerTraits(traitRegistry);

  // civ1-diplomacy's negotiation rules take the game's registries in one object. Given the interaction registry
  //  alone, the first negotiation two players' units started threw, and the unit that started it was skipped
  //  (civ-clone/web-renderer#614).
  const diplomacyDependencies: DiplomacyDependencies = {
    cityRegistry,
    clientRegistry,
    // No difficulty is chosen here, so the meetings play at King's, as a game without one does.
    gameDifficultyRegistry: {
      get: (): null => null,
    } as unknown as DiplomacyDependencies['gameDifficultyRegistry'],
    interactionRegistry,
    landMassRegistry: new LandMassRegistry(),
    playerGovernmentRegistry,
    playerRegistry,
    playerResearchRegistry,
    playerTreasuryRegistry,
    ruleRegistry,
    traitRegistry,
    turn,
    unitRegistry,
  };

  ruleRegistry.register(
    // The Civ1 unit traits, which civ1-unit's rules below ask units about.
    ...unitTraits(),
    ...cityBuildingComplete(),
    ...cityCanBeWorked(cityRegistry, unitRegistry, workedTileRegistry),
    ...cityCaptured(
      cityRegistry,
      unitRegistry,
      cityGrowthRegistry,
      cityBuildRegistry,
      undefined,
      playerWorldRegistry,
      workedTileRegistry
    ),
    ...cityCost(cityGrowthRegistry, playerGovernmentRegistry, unitRegistry),
    ...cityCreated(
      tileImprovementRegistry,
      cityBuildRegistry,
      cityGrowthRegistry,
      cityRegistry,
      playerWorldRegistry,
      ruleRegistry,
      availableBuildItemsRegistry,
      undefined,
      workedTileRegistry
    ),
    ...cityDestroyed(
      tileImprovementRegistry,
      cityRegistry,
      undefined,
      unitRegistry,
      workedTileRegistry
    ),
    ...cityFoodExhausted(),
    ...cityFoodStorage(ruleRegistry),
    ...cityGrow(cityGrowthRegistry, playerWorldRegistry, workedTileRegistry),
    ...cityGrowthCost(),
    ...cityHappinessCityCelebrateLeader(
      cityGrowthRegistry,
      undefined,
      playerGovernmentRegistry
    ),
    ...cityHappinessCityCivilDisorder(cityGrowthRegistry),
    ...cityHappinessCityCost(
      ruleRegistry,
      cityGrowthRegistry,
      cityImprovementRegistry,
      playerGovernmentRegistry,
      playerResearchRegistry,
      unitRegistry
    ),
    ...cityHappinessCityYield(
      cityGrowthRegistry,
      playerGovernmentRegistry,
      unitRegistry
    ),
    ...cityHappinessPlayerAction(cityRegistry),
    ...cityHappinessPlayerTurnStart(
      cityRegistry,
      ruleRegistry,
      undefined,
      cityGrowthRegistry,
      playerGovernmentRegistry,
      undefined,
      undefined,
      cityImprovementRegistry
    ),
    ...cityImprovementCityBuild(
      cityImprovementRegistry,
      playerResearchRegistry
    ),
    ...cityImprovementCityBuildCost(),
    ...cityImprovementCityCaptured(cityImprovementRegistry),
    ...cityImprovementCityCost(cityImprovementRegistry, playerResearchRegistry),
    ...cityImprovementCityCreated(cityRegistry, cityImprovementRegistry),
    ...cityImprovementCityDestroyed(cityImprovementRegistry),
    ...cityImprovementCityGrow(cityImprovementRegistry),
    ...cityImprovementCityYieldModifier(cityImprovementRegistry),
    ...cityImprovementCreated(cityImprovementRegistry),
    ...cityImprovementUnitCreated(
      cityImprovementRegistry,
      unitImprovementRegistry
    ),
    ...cityPlayerAction(cityBuildRegistry, cityRegistry),
    ...cityProcessYield(
      cityBuildRegistry,
      cityGrowthRegistry,
      unitRegistry,
      ruleRegistry
    ),
    ...cityShrink(cityGrowthRegistry, playerWorldRegistry, workedTileRegistry),
    ...cityTileReassigned(
      playerWorldRegistry,
      cityGrowthRegistry,
      workedTileRegistry
    ),
    ...cityTiles(),
    ...cityUnitDefeated(cityRegistry, cityGrowthRegistry),
    ...cityUnitMoved(ruleRegistry, workedTileRegistry),
    ...cityUnitUnsupported(),
    ...cityYield(cityImprovementRegistry, playerGovernmentRegistry),
    ...diplomacyDeclarationExpired(),
    ...diplomacyNegotiationInteraction(diplomacyDependencies),
    ...diplomacyNegotiationStep(diplomacyDependencies, rngInstance),
    ...diplomacyProposalResolved(diplomacyDependencies, rngInstance),
    ...diplomacyUnitMoved(interactionRegistry, unitRegistry),
    ...gameYearTurnYear(),
    ...goodyHutAction(playerResearchRegistry, cityRegistry),
    ...goodyHutActionPerformed(),
    ...goodyHutDiscovered(goodyHutRegistry),
    ...goodyHutDistribution(goodyHutRegistry),
    ...goodyHutUnit(goodyHutRegistry, undefined, ruleRegistry),
    ...goodyHutUnitMoved(goodyHutRegistry),
    // ...goodyHutWorldBuilt(goodyHutRegistry, ruleRegistry), // To add in as needed when testing `Player`s proclivity for `GoodyHut`s.
    ...governmentAvailability(playerResearchRegistry),
    // Two turns of Anarchy, whatever the draw, so the test knows when it ends.
    ...governmentAnarchyDuration(() => 0.25),
    ...governmentPlayerAction(
      playerGovernmentRegistry,
      pendingEffectRegistry,
      turn
    ),
    ...governmentPlayerAdded(
      availableGovernmentRegistry,
      playerGovernmentRegistry,
      ruleRegistry
    ),
    ...governmentPlayerGovernmentChanged(undefined, playerWorldRegistry),
    ...governmentRevolutionTerms(),
    ...playerAction(),
    ...playerAdded(),
    ...playerCityLost(cityRegistry, ruleRegistry),
    ...playerDefeated(currentPlayerRegistry, playerRegistry),
    ...playerSpawn(ruleRegistry),
    ...playerTileImprovementBuilt(playerRegistry, playerWorldRegistry),
    ...playerTurnStart(ruleRegistry, cityRegistry, unitRegistry),
    ...playerUnitDestroyed(cityRegistry, ruleRegistry),
    ...playerUnitVisibility(playerWorldRegistry),
    ...playerVisibilityChanged(),
    // The players' views of a world as it's built, but not the Settlers it gives every registered client at a start
    //  tile: each test places the units it's about. Since civ1-player 0.1.9 keeps the civilization a client has already
    //  chosen, those Settlers are there as soon as the world is, seeing the land around them and standing among the
    //  test's own units, and a client a failed test leaves registered gets more in every later test
    //  (civ-clone/web-renderer#614).
    ...playerWorldBuilt(
      civilizationRegistry,
      clientRegistry,
      undefined,
      playerRegistry,
      playerWorldRegistry,
      ruleRegistry,
      leaderRegistry,
      undefined,
      cityNameRegistry,
      traitRegistry
    ).filter(
      (rule): boolean =>
        rule.id() !== 'civ1-player:world/built/choose-start-tiles'
    ),
    ...scienceCityCaptured(playerResearchRegistry, undefined, clientRegistry),
    ...scienceCityProcessYield(playerResearchRegistry, ruleRegistry),
    ...sciencePlayerAction(playerResearchRegistry),
    ...sciencePlayerAdded(
      advanceRegistry,
      playerResearchRegistry,
      ruleRegistry
    ),
    ...scienceResearchComplete(),
    ...scienceResearchCost(),
    ...scienceResearchRequirements(),
    ...scienceResearchStarted(),
    ...spaceshipActive(),
    ...spaceshipBuilt(),
    ...spaceshipChanceOfSuccess(),
    ...spaceshipChooseSlot(),
    ...spaceshipCityBuild(
      wonderRegistry,
      playerResearchRegistry,
      spaceshipRegistry
    ),
    ...spaceshipCityBuildCost(),
    ...spaceshipCityBuildingComplete(
      playerRegistry,
      spaceshipRegistry,
      layoutRegistry,
      ruleRegistry,
      turn,
      year
    ),
    ...spaceshipFlightTime(),
    ...spaceshipLanded(),
    ...spaceshipLost(
      spaceshipRegistry,
      layoutRegistry,
      ruleRegistry,
      turn,
      year
    ),
    ...spaceshipPlayerAction(spaceshipRegistry),
    ...spaceshipTurnEnd(spaceshipRegistry, playerRegistry),
    ...spaceshipYield(),
    ...tradeRateCityYield(availableTradeRateRegistry, playerTradeRatesRegistry),
    ...tradeRatePlayerAction(playerTradeRatesRegistry),
    ...tradeRatePlayerAdded(
      availableTradeRateRegistry,
      playerTradeRatesRegistry
    ),
    ...tradeRatePlayerTurnStart(
      ruleRegistry,
      cityRegistry,
      availableTradeRateRegistry
    ),
    ...treasuryCityProcessYield(
      playerTreasuryRegistry,
      ruleRegistry,
      cityImprovementRegistry
    ),
    // With no arguments: it took a rule registry it never used, and no longer does (civ-clone/civ1-treasury#7).
    ...treasuryCitySpend(),
    ...treasuryPlayerAction(cityRegistry, cityBuildRegistry),
    ...treasuryPlayerAdded(
      playerTreasuryRegistry,
      cityBuildRegistry,
      ruleRegistry
    ),
    ...treasuryPlayerTreasuryUpdated(),
    ...unitAction(
      cityNameRegistry,
      cityRegistry,
      ruleRegistry,
      tileImprovementRegistry,
      unitImprovementRegistry,
      unitRegistry,
      terrainFeatureRegistry,
      transportRegistry,
      turn,
      interactionRegistry,
      workedTileRegistry,
      pathFinderRegistry,
      strategyNoteRegistry
    ),
    ...unitActivate(unitImprovementRegistry),
    ...unitCanStow(),
    ...unitCityBuild(playerResearchRegistry),
    ...unitCityBuildCost(),
    ...unitCityBuildingComplete(cityGrowthRegistry),
    ...unitCreated(unitRegistry),
    ...unitDefeated(
      cityRegistry,
      ruleRegistry,
      tileImprovementRegistry,
      unitRegistry
    ),
    ...unitDestroyed(unitRegistry, unitImprovementRegistry),
    ...unitLostAtSea(),
    ...unitMoved(
      transportRegistry,
      ruleRegistry,
      undefined,
      undefined,
      cityRegistry,
      turn,
      interactionRegistry
    ),
    ...unitMovementCost(tileImprovementRegistry, transportRegistry),
    ...unitPlayerAction(unitRegistry),
    ...unitPlayerTurnEnd(
      unitRegistry,
      cityRegistry,
      transportRegistry,
      strategyNoteRegistry,
      ruleRegistry
    ),
    ...unitStowed(),
    ...unitUnsupported(),
    ...unitValidateMove(),
    ...unitStrength(
      cityRegistry,
      cityImprovementRegistry,
      unitImprovementRegistry
    ),
    ...unitYield(unitImprovementRegistry, ruleRegistry, transportRegistry),
    ...wonderCityBuild(
      playerResearchRegistry,
      wonderRegistry,
      undefined,
      requirementRegistry
    ),
    ...wonderCityBuildCost(),
    ...wonderCityBuildingComplete(
      cityBuildRegistry,
      playerResearchRegistry,
      ruleRegistry,
      wonderRegistry
    ),
    ...wonderCityCost(
      cityImprovementRegistry,
      playerGovernmentRegistry,
      playerResearchRegistry,
      unitRegistry,
      wonderRegistry,
      undefined,
      requirementRegistry
    ),
    ...wonderCityDestroyed(wonderRegistry),
    ...wonderCityYield(
      playerResearchRegistry,
      wonderRegistry,
      requirementRegistry
    ),
    ...wonderCityYieldModifier(
      playerResearchRegistry,
      wonderRegistry,
      cityImprovementRegistry,
      undefined,
      requirementRegistry
    ),
    ...wonderObsolete(),
    ...wonderPlayerResearchComplete(
      playerResearchRegistry,
      ruleRegistry,
      wonderRegistry,
      requirementRegistry
    ),
    ...wonderUnitYield(
      wonderRegistry,
      playerResearchRegistry,
      requirementRegistry
    ),
    ...worldEngineStart(ruleRegistry),
    ...worldGeneratorPickGenerator(),
    ...worldPlayerPickStartTile(),
    ...worldTerrainCreated(ruleRegistry),
    ...worldTerrainDistribution(),
    ...worldTerrainDistributionGroups(),
    ...worldTerrainFeature(terrainFeatureRegistry),
    ...worldTileImprovementAvailable(
      playerResearchRegistry,
      tileImprovementRegistry
    ),
    ...worldTileImprovementBuilt(tileImprovementRegistry),
    ...worldTileImprovementPillaged(tileImprovementRegistry),
    ...worldTileYield(tileImprovementRegistry, terrainFeatureRegistry),
    ...worldTileYieldModifier(tileImprovementRegistry, playerGovernmentRegistry)
  );

  registerCityNames(cityNameRegistry);

  requirementRegistry.add(null, ...wonderObsoletedBy);

  const dependencies = createDependencies({
    cityBuildRegistry,
    cityGrowthRegistry,
    cityRegistry,
    clientRegistry,
    goodyHutRegistry,
    interactionRegistry,
    pathFinderRegistry,
    pendingEffectRegistry,
    playerGovernmentRegistry,
    playerResearchRegistry,
    playerTreasuryRegistry,
    playerWorldRegistry,
    requirementRegistry,
    ruleRegistry,
    strategyNoteRegistry,
    terrainFeatureRegistry,
    tileImprovementRegistry,
    turn,
    unitImprovementRegistry,
    unitRegistry,
    workedTileRegistry,
  });

  strategyRegistry.register(...createStrategies(dependencies));

  pathFinderRegistry.register(BasePathFinder);

  it('should move land units around to explore the available map', async (): Promise<void> => {
    //   0123
    // 0 ~~~~
    // 1 ~###
    // 2 ~###
    // 3 ~###
    const [client] = await createClients(),
      world = await simpleWorldLoader('5O3GO3GO3G', 4, 4),
      player = client.player(),
      playerWorld = playerWorldRegistry.getByPlayer(player);

    expect(world.entries().length).to.equal(16);
    expect(playerWorld.entries().length).to.equal(0);

    const unit = new Warrior(null, player, world.get(1, 1), ruleRegistry);

    expect(playerWorld.entries().length).to.equal(9);

    expect(unit.visibility().value()).to.equal(1);

    await takeTurns(client, 3);

    expect(playerWorld.entries().length).to.equal(16);

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(unit);
  });

  it('should move naval units around to explore the available map', async (): Promise<void> => {
    //   0123
    // 0 ~~~~
    // 1 ~~~~
    // 2 ~~~~
    // 3 ~~~~
    const [client] = await createClients(),
      world = await simpleWorldLoader('16O', 4, 4),
      player = client.player(),
      playerWorld = playerWorldRegistry.getByPlayer(player),
      unit = new Sail(
        null,
        player,
        world.get(1, 1),
        ruleRegistry,
        transportRegistry
      );

    expect(playerWorld.entries().length).to.equal(9);

    await takeTurns(client);

    expect(playerWorld.entries().length).to.equal(16);

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(unit as Unit);
  });

  it('should not embark a land unit with nothing to go overseas for (civ-clone/web-renderer#211)', async (): Promise<void> => {
    //   01234
    // 0 ~~~~~
    // 1 ~#~~~
    // 2 ~~~~~
    // 3 ~~~~~
    // 4 ~~~~~
    const [client] = await createClients(),
      world = await simpleWorldLoader('6OG18O', 5, 5),
      player = client.player(),
      unit = new Warrior(null, player, world.get(1, 1), ruleRegistry),
      transport = new Sail(
        null,
        player,
        world.get(2, 2),
        ruleRegistry,
        transportRegistry
      );

    await takeTurns(client);

    // Compared by position: a failed comparison of two tiles prints the whole world.
    expect([unit.tile().x(), unit.tile().y()]).to.deep.equal([1, 1]);
    expect(transportRegistry.hasUnit(unit)).to.false;

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(unit, transport as Unit);
  });

  it('should disembark land units from naval transport units', async (): Promise<void> => {
    //   0123
    // 0 ~~~~
    // 1 ~#~~
    // 2 ~~~~
    // 3 ~~~~
    const [client] = await createClients(),
      world = await simpleWorldLoader('5OG10O', 4, 4),
      player = client.player(),
      unit = new Warrior(null, player, world.get(2, 2), ruleRegistry),
      transport = new Sail(
        null,
        player,
        world.get(2, 2),
        ruleRegistry,
        transportRegistry
      );

    transport.stow(unit);

    await takeTurns(client);

    expect(unit.tile()).to.equal(world.get(1, 1));

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(unit, transport as Unit);
  });

  it('should set a path to a capturable enemy city', async (): Promise<void> => {
    //   012345
    // 0 ~~~~~~
    // 1 ~####~
    // 2 ~~~~~#
    // 3 ~~###~
    // 4 ~#~~~~
    // 5 ~~####
    const [client] = await createClients(),
      world = await simpleWorldLoader('7O4G6OG2O3G2OG6O4G', 6, 6),
      player = client.player(),
      enemy = new Player(ruleRegistry),
      unit = new Warrior(null, player, world.get(1, 1), ruleRegistry),
      playerWorld = playerWorldRegistry.getByPlayer(player);

    playerWorldRegistry.register(new PlayerWorld(enemy, world));

    const city = new City(
      enemy,
      world.get(5, 5),
      '',
      ruleRegistry,
      workedTileRegistry
    );

    playerWorld.register(...world.entries());

    await takeTurns(client, 12);

    expect(unit.tile()).to.equal(city.tile());
    expect(city.player()).to.equal(player);

    cityRegistry.unregister(city);
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player, enemy);
    playerRegistry.unregister(player, enemy);
    unitRegistry.unregister(unit);
  });

  it('should path to and fortify a fortifiable unit in an undefended friendly city', async (): Promise<void> => {
    //   012345
    // 0 ~~~~~~
    // 1 ~####~
    // 2 ~~~~~#
    // 3 ~~###~
    // 4 ~#~~~~
    // 5 ~~####
    const [client] = await createClients(),
      world = await simpleWorldLoader('7O4G6OG2O3G2OG6O4G', 6, 6),
      player = client.player(),
      unit = new Warrior(null, player, world.get(1, 1), ruleRegistry),
      playerWorld = playerWorldRegistry.getByPlayer(player);

    playerWorld.register(...world.entries());

    const city = new City(
      player,
      world.get(5, 5),
      '',
      ruleRegistry,
      workedTileRegistry
    );

    await takeTurns(client, 14);

    expect(unit.tile()).to.equal(city.tile());
    expect(
      unitImprovementRegistry
        .getByUnit(unit)
        .some(
          (unitImprovement: UnitImprovement) =>
            unitImprovement instanceof Fortified
        )
    ).to.true;

    cityRegistry.unregister(city);
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(unit);
  });

  it('should build a city and defend it', async (): Promise<void> => {
    //   01234
    // 0 #####
    // 1 #####
    // 2 #####
    // 3 #####
    // 4 #####
    const [client] = await createClients(),
      world = await simpleWorldLoader('25Gd', 5, 5),
      player = client.player(),
      unit = new Settlers(null, player, world.get(1, 1), ruleRegistry),
      playerWorld = playerWorldRegistry.getByPlayer(player);

    expect(playerWorld.entries()).length(9);

    await takeTurns(client);

    const [city] = cityRegistry.getByPlayer(player);

    expect(city).instanceof(City);
    expect(city.tilesWorked().entries()).length(2);
    expect(unit.destroyed()).true;

    const cityBuild = cityBuildRegistry.getByCity(city);

    expect(cityBuild.building()).instanceof(BuildItem);
    expect(cityBuild.building()!.item()).equal(Warrior);

    await takeTurns(client, 5);

    expect(cityBuild.progress().value()).equal(0);

    const [producedUnit] = unitRegistry.getByTile(city.tile());

    expect(producedUnit).instanceof(Warrior);
    expect(producedUnit.busy()).not.null;

    cityRegistry.unregister(city);
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });

  it('should give every unit its orders, however many it has (civ-clone/web-renderer#2493)', async (): Promise<void> => {
    const [client] = await createClients(),
      // Nothing to explore, defend or attack.
      world = await simpleWorldLoader('4O1G4O', 3, 3),
      player = client.player(),
      units = Array.from(
        { length: 1100 },
        (): Unit => new Warrior(null, player, world.get(1, 1), ruleRegistry)
      ),
      consoleLog = console.log;

    let logged = 0;

    // The action limit logs the unit it stopped at.
    console.log = () => logged++;

    try {
      await takeTurns(client);
    } finally {
      console.log = consoleLog;
    }

    expect(units.filter((unit: Unit): boolean => unit.active())).length(0);
    expect(logged).equal(0);

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
    // Over a thousand units take a while on a busy machine.
  }).timeout(20000);

  it("should keep moving its other units when one unit's move throws", async (): Promise<void> => {
    const [client] = await createClients(),
      world = await simpleWorldLoader('400G', 20, 20),
      player = client.player(),
      brokenUnit = new Warrior(null, player, world.get(5, 5), ruleRegistry),
      unit = new Warrior(null, player, world.get(15, 15), ruleRegistry),
      start = unit.tile(),
      brokenRule = new Moved(
        new Effect((movedUnit: Unit): void => {
          if (movedUnit === brokenUnit) {
            throw new Error('A broken rule');
          }
        })
      ),
      consoleError = console.error;

    ruleRegistry.register(brokenRule);
    console.error = () => {};

    try {
      await takeTurns(client);
    } finally {
      console.error = consoleError;
      ruleRegistry.unregister(brokenRule);
    }

    expect(unit.tile()).not.equal(start);
    expect(brokenUnit.moves().value()).equal(0);

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });

  (
    [
      [Fighter, 3],
      [Bomber, 6],
    ] as [typeof Fighter | typeof Bomber, number][]
  ).forEach(([UnitType, turns]) =>
    it(`should bring a ${UnitType.name} home before it runs out of fuel`, async (): Promise<void> => {
      const [client] = await createClients(),
        world = await simpleWorldLoader('400G', 20, 20),
        player = client.player(),
        playerWorld = playerWorldRegistry.getByPlayer(player),
        city = new City(
          player,
          world.get(10, 10),
          '',
          ruleRegistry,
          workedTileRegistry
        ),
        unit = new UnitType(null, player, world.get(10, 10), ruleRegistry),
        seen = playerWorld.entries().length;

      await takeTurns(client, turns);

      expect(unit.destroyed()).false;
      expect(playerWorld.entries().length).greaterThan(seen);

      cityRegistry.unregister(city);
      clientRegistry.unregister(client);
      currentPlayerRegistry.unregister(player);
      playerRegistry.unregister(player);
      unitRegistry.unregister(...unitRegistry.getByPlayer(player));
    })
  );
  it('should fly a Fighter from a Carrier and bring it back, with no city to land in', async (): Promise<void> => {
    const [client] = await createClients(),
      world = await simpleWorldLoader('400G', 20, 20),
      player = client.player(),
      // On land, so the AI can't move it: the Fighter has to find it where it left it.
      carrier = new Carrier(
        null,
        player,
        world.get(10, 10),
        ruleRegistry,
        transportRegistry
      ),
      fighter = new Fighter(null, player, world.get(10, 11), ruleRegistry);

    const [land] = fighter.actions(carrier.tile());

    expect(land).instanceof(LandAircraft);

    land.perform();

    expect(transportRegistry.hasUnit(fighter)).true;

    const flown: Tile[] = [],
      recordFlight = new Moved(
        new Effect((movedUnit: Unit): void => {
          if (movedUnit === fighter) {
            flown.push(fighter.tile());
          }
        })
      );

    ruleRegistry.register(recordFlight);

    try {
      await takeTurns(client, 3);
    } finally {
      ruleRegistry.unregister(recordFlight);
    }

    expect(flown.some((tile: Tile): boolean => tile !== carrier.tile())).true;
    expect(fighter.destroyed()).false;

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });
  it('should let a Fighter take off from a full Carrier it can come back to, with no city to land in', async (): Promise<void> => {
    const [client] = await createClients(),
      world = await simpleWorldLoader('400G', 20, 20),
      player = client.player(),
      carrier = new Carrier(
        null,
        player,
        world.get(10, 10),
        ruleRegistry,
        transportRegistry
      ),
      aboard = new Array(8)
        .fill(0)
        .map(() => new Fighter(null, player, carrier.tile(), ruleRegistry)),
      [fighter] = aboard;

    aboard.forEach((unit: Unit): void => {
      expect(carrier.stow(unit)).true;
    });

    expect(carrier.hasCapacity()).false;

    fighter.moves().set(fighter.movement());

    // Taking off frees its slot, so the Carrier is still somewhere to come back to.
    expect(
      (client as SimpleAIClient).scoreUnitMove(fighter, world.get(11, 10))
    ).greaterThan(-1);

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });
  it('should go through Anarchy to Monarchy once it knows Monarchy', async (): Promise<void> => {
    const [client] = await createClients(),
      player = client.player(),
      playerGovernment = playerGovernmentRegistry.getByPlayer(player);

    await simpleWorldLoader('4G', 2, 2);

    playerResearchRegistry.getByPlayer(player).addAdvance(Monarchy);

    expect(playerGovernment.is(DespotismGovernment)).true;

    await takeTurns(client);

    expect(playerGovernment.is(AnarchyGovernment)).true;

    await takeTurns(client);

    expect(playerGovernment.is(AnarchyGovernment)).true;

    await takeTurns(client);

    expect(playerGovernment.is(MonarchyGovernment)).true;
    expect(pendingRevolution(playerGovernment, pendingEffectRegistry)).null;

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
  });
  // Building a world hands each registered player a civilization and takes it out of the registry, and there are
  //  fewer civilizations than tests, so the tests below put them back once they've run out.
  const withCivilizations = (): void => {
    if (civilizationRegistry.entries().length === 0) {
      registerCivilizations(civilizationRegistry);
      registerLeaders(leaderRegistry);
    }
  };

  it('should send a ship with nothing else to do to explore unknown sea', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('64O', 8, 8),
      player = client.player(),
      trireme = new Trireme(
        null,
        player,
        world.get(1, 1),
        ruleRegistry,
        transportRegistry
      ),
      memory = memoryRegistryInstance.memoryFor(player);

    (client as SimpleAIClient).preProcessTurn();

    expect(memory.targets.seaTilesToExplore).not.empty;

    assignMission(dependencies, memory, trireme);

    const path = memory.unitPathData.get(trireme);

    expect(path).instanceof(Path);
    expect(memory.targets.seaTilesToExplore).not.include(path!.end());

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });

  it('should move a Trireme off the coast only with a move to spare and the coast beside it', async (): Promise<void> => {
    withCivilizations();

    //   0123456
    // 0 #~~~~~~
    // 1 ~~~~~~~
    // 2 ~~~~~~~   (1, 1) is on the coast, (2, 2) is next to it, and (3, 3) is further out.
    const [client] = await createClients(),
      world = await simpleWorldLoader('G48O', 7, 7),
      player = client.player(),
      trireme = new Trireme(
        null,
        player,
        world.get(1, 1),
        ruleRegistry,
        transportRegistry
      ),
      moveTo = (x: number, y: number): Move =>
        new Move(trireme.tile(), world.get(x, y), trireme, ruleRegistry),
      canReturn = (move: Move): boolean =>
        civ1Knowledge.canReturnAfter(dependencies, player, trireme, move);

    expect(world.get(1, 1).isCoast()).true;
    expect(world.get(2, 2).isCoast()).false;

    trireme.moves().set(3);

    expect(canReturn(moveTo(1, 0))).true;
    expect(canReturn(moveTo(2, 2))).true;
    expect(canReturn(moveTo(3, 3))).false;

    trireme.moves().set(1);

    expect(canReturn(moveTo(1, 0))).true;
    expect(canReturn(moveTo(2, 2))).false;

    // Off the coast with a move left, it can move back, but an attack would use it up there.
    trireme.setTile(world.get(2, 2));

    expect(canReturn(moveTo(1, 1))).true;
    expect(
      canReturn(
        new Attack(trireme.tile(), world.get(3, 3), trireme, ruleRegistry)
      )
    ).false;

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });

  it('should know which tiles a unit can reach by land or by sea', async (): Promise<void> => {
    //   012345
    // 0 ##~##~
    // 1 ##~##~   The map wraps east to west, so the two seas are apart, and so are the two islands.
    const world = await simpleWorldLoader('2GO2GO2GO2GO', 2, 6),
      player = new Player(ruleRegistry),
      playerWorld = new PlayerWorld(player, world);

    playerWorldRegistry.register(playerWorld);

    const warrior = new Warrior(null, player, world.get(0, 0), ruleRegistry),
      trireme = new Trireme(
        null,
        player,
        world.get(2, 0),
        ruleRegistry,
        transportRegistry
      ),
      byLand = reachableTiles(warrior)!,
      bySea = reachableTiles(trireme)!;

    expect(byLand.has(world.get(1, 1))).true;
    expect(byLand.has(world.get(3, 0))).false;
    expect(byLand.has(world.get(2, 0))).false;
    expect(bySea.has(world.get(2, 1))).true;
    expect(bySea.has(world.get(5, 0))).false;
    expect(bySea.has(world.get(1, 0))).false;

    unitRegistry.unregister(warrior, trireme);
    playerWorldRegistry.unregister(playerWorld);
  });

  it('should send a ship to explore the sea before it hunts enemy units', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('64O', 8, 8),
      player = client.player(),
      enemy = new Player(ruleRegistry);

    playerWorldRegistry.register(new PlayerWorld(enemy, world));
    playerWorldRegistry
      .getByPlayer(player)
      .register(
        ...world.entries().filter((tile: Tile): boolean => tile.x() <= 4)
      );

    const trireme = new Trireme(
        null,
        player,
        world.get(1, 1),
        ruleRegistry,
        transportRegistry
      ),
      enemyShip = new Trireme(
        null,
        enemy,
        world.get(2, 2),
        ruleRegistry,
        transportRegistry
      ),
      memory = memoryRegistryInstance.memoryFor(player);

    (client as SimpleAIClient).preProcessTurn();

    expect(memory.targets.enemyUnitsToAttack).include(enemyShip.tile());
    expect(memory.targets.seaTilesToExplore).not.empty;

    const seaTilesToExplore = [...memory.targets.seaTilesToExplore];

    assignMission(dependencies, memory, trireme);

    const end = memory.unitPathData.get(trireme)?.end();

    expect(end).not.equal(enemyShip.tile());
    expect(seaTilesToExplore).include(end);

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player, enemy);
    playerRegistry.unregister(player, enemy);
    unitRegistry.unregister(trireme, enemyShip);
  });

  // Land to the west, sea to the east, and the sea beyond x = 6 unexplored. `ships` Triremes are already in the sea,
  //  and with `inland`, the player has a second city. The coastal city makes `shields` net shields: by default 2, which
  //  finish a Trireme (40 shields) in 20 turns.
  const shipTest = async (
    ships: number,
    advance: typeof MapMaking | null,
    inland: boolean = true,
    map: string = '5G5O5G5O5G5O5G5O5G5O',
    knownUpTo: number = 6,
    shields: number = 2,
    knownFrom: number = 0
  ): Promise<unknown> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader(map, 5, 10),
      player = client.player();

    playerWorldRegistry
      .getByPlayer(player)
      .register(
        ...world
          .entries()
          .filter(
            (tile: Tile): boolean =>
              tile.x() >= knownFrom && tile.x() <= knownUpTo
          )
      );

    if (advance) {
      playerResearchRegistry.getByPlayer(player).addAdvance(advance);
    }

    const city = new City(
        player,
        world.get(4, 2),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      defender = new Warrior(null, player, city.tile(), ruleRegistry);

    unitImprovementRegistry.register(new Fortified(defender));
    city.yields = () => [new ProductionYield(shields)];

    if (inland) {
      new City(player, world.get(0, 2), '', ruleRegistry, workedTileRegistry);
    }

    new Array(ships)
      .fill(0)
      .forEach(
        () =>
          new Trireme(
            null,
            player,
            world.get(5, 0),
            ruleRegistry,
            transportRegistry
          )
      );

    await takeTurns(client);

    const building = cityBuildRegistry.getByCity(city).building()?.item();

    cityRegistry.unregister(...cityRegistry.getByPlayer(player));
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));

    return building;
  };

  it('should build a Trireme in a coastal city once it knows Map Making, with no ship and sea to explore', async (): Promise<void> => {
    expect(await shipTest(0, MapMaking)).equal(Trireme);
  });

  it('should not build another ship while it has one', async (): Promise<void> => {
    expect(await shipTest(1, MapMaking)).not.equal(Trireme);
  });

  it('should not build a ship before Map Making', async (): Promise<void> => {
    expect(await shipTest(0, null)).not.equal(Trireme);
  });

  // A player bound to its island explores from its only city (civ-clone/web-renderer#632): here it knows the whole of
  //  it, and it has no room for another city.
  it('should build a ship in its only city once bound to its island', async (): Promise<void> => {
    expect(await shipTest(0, MapMaking, false)).equal(Trireme);
  });

  // Its island's west end is unknown, so it may yet have room there.
  it('should not build a ship in its only city while it has land to explore', async (): Promise<void> => {
    expect(
      await shipTest(0, MapMaking, false, '5G5O5G5O5G5O5G5O5G5O', 6, 2, 1)
    ).not.equal(Trireme);
  });

  // civ-clone/web-renderer#212: 40 turns at 1 net shield.
  it('should not build a ship it cannot finish within 20 turns', async (): Promise<void> => {
    expect(
      await shipTest(0, MapMaking, true, undefined, undefined, 1)
    ).not.equal(Trireme);
  });

  // A lake of three tiles east of the city, whose far shore the player hasn't seen, so it looks like sea to explore.
  it('should not build a ship on a lake', async (): Promise<void> => {
    expect(
      await shipTest(0, MapMaking, true, '10G5GO4G5GO4G5GO4G10G', 5)
    ).not.equal(Trireme);
  });

  it('should target an enemy unit next to one of its units', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('25G', 5, 5),
      player = client.player(),
      enemy = new Player(ruleRegistry);

    playerWorldRegistry.register(new PlayerWorld(enemy, world));
    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const unit = new Warrior(null, player, world.get(1, 1), ruleRegistry),
      enemyUnit = new Warrior(null, enemy, world.get(2, 1), ruleRegistry),
      memory = memoryRegistryInstance.memoryFor(player);

    (client as SimpleAIClient).preProcessTurn();

    expect(memory.targets.enemyUnitsToAttack).include(enemyUnit.tile());

    assignMission(dependencies, memory, unit);

    expect(memory.unitPathData.get(unit)?.end()).equal(enemyUnit.tile());

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player, enemy);
    playerRegistry.unregister(player, enemy);
    unitRegistry.unregister(unit, enemyUnit);
  });

  it('should have Settlers claim the nearest good city site and set off for it', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('80G', 5, 16),
      player = client.player();

    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const city = new City(
        player,
        world.get(2, 2),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      // Close enough to the city that its own tile isn't a good site, and outside the city's tiles, so there's no
      //  road or irrigation to build.
      settlers = new Settlers(null, player, world.get(6, 2), ruleRegistry),
      memory = memoryRegistryInstance.memoryFor(player);

    await takeTurns(client);

    const site = memory.unitTargetData.get(settlers);

    expect(site).instanceof(Tile);
    expect(site!.distanceFrom(city.tile())).greaterThan(4);
    expect(site!.distanceFrom(world.get(6, 2))).equal(1);

    cityRegistry.unregister(city);
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });

  // Desert everywhere but the top row, where a city can feed itself: no tile passes `shouldBuildCity`, so a worker
  //  looking for a good site would never find one.
  const firstCityTest = async (
    turnValue: number,
    withCity: boolean
  ): Promise<{ city: City | undefined; settlers: Unit; start: Tile }> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('7G42D', 7, 7),
      player = client.player();

    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const existing = withCity
        ? new City(
            player,
            world.get(0, 0),
            '',
            ruleRegistry,
            workedTileRegistry
          )
        : null,
      start = world.get(4, 4),
      settlers = new Settlers(null, player, start, ruleRegistry),
      turnBefore = turn.value();

    expect(cityRegistry.getByPlayer(player)).length(withCity ? 1 : 0);
    expect(civ1Knowledge.shouldBuildCity(dependencies, player, start)).false;

    turn.set(turnValue);

    try {
      await takeTurns(client);
    } finally {
      turn.set(turnBefore);
    }

    const city = cityRegistry
      .getByPlayer(player)
      .find((city: City): boolean => city !== existing);

    cityRegistry.unregister(...cityRegistry.getByPlayer(player));
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));

    return { city, settlers, start };
  };

  it('should found its first city where its Settlers stand by turn 5, even with no good site', async (): Promise<void> => {
    const { city, settlers, start } = await firstCityTest(5, false);

    expect(city).instanceof(City);
    expect(city!.tile()).equal(start);
    expect(settlers.destroyed()).true;
  });

  it('should keep looking for a good site for its first city before turn 5', async (): Promise<void> => {
    const { city, settlers } = await firstCityTest(1, false);

    expect(city).undefined;
    expect(settlers.destroyed()).false;
  });

  it('should not found a city on a poor site once it has a city', async (): Promise<void> => {
    const { city, settlers } = await firstCityTest(50, true);

    expect(city).undefined;
    expect(settlers.destroyed()).false;
  });

  it('should found its first city wherever it stands on the Earth, as the world says, not the option', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('7G42D', 7, 7),
      player = client.player(),
      start = world.get(3, 3),
      engine = dependencies.engine;

    try {
      expect(civ1Knowledge.shouldBuildCity(dependencies, player, start)).false;

      // The option chooses the Earth's generator, before there is a world, and isn't saved: alone, it says nothing.
      engine.setOption('earth', true);

      expect(civ1Knowledge.shouldBuildCity(dependencies, player, start)).false;

      engine.setOption('earth', false);

      // As a world the Earth made records (core-world's `World#generatorId()`), and a loaded one keeps.
      (world as unknown as { _generatorId: string })._generatorId = 'earth';

      expect(civ1Knowledge.shouldBuildCity(dependencies, player, start)).true;
    } finally {
      engine.setOption('earth', false);
      clientRegistry.unregister(client);
      currentPlayerRegistry.unregister(player);
      playerRegistry.unregister(player);
    }
  });

  it('should not offer a tile another unit is already heading for', async (): Promise<void> => {
    withCivilizations();

    //   0123
    // 0 ~~~~
    // 1 ~###
    // 2 ~###
    // 3 ~###
    const [client] = await createClients(),
      world = await simpleWorldLoader('5O3GO3GO3G', 4, 4),
      player = client.player(),
      unit = new Warrior(null, player, world.get(1, 1), ruleRegistry),
      memory = memoryRegistryInstance.memoryFor(player),
      heading = world.get(2, 2);

    (client as SimpleAIClient).preProcessTurn();

    expect(memory.targets.landTilesToExplore).include(heading);

    memory.unitPathData.set(
      unit,
      Path.for(unit, unit.tile(), heading, pathFinderRegistry)
    );

    (client as SimpleAIClient).preProcessTurn();

    expect(memory.targets.landTilesToExplore).not.include(heading);
    expect(memory.targets.landTilesToExplore).not.empty;

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(unit);
  });
  it('should hunt the nearest enemy unit it has a path to, and none it has no path to', async (): Promise<void> => {
    withCivilizations();

    //   01234
    // 0 ##~#~   the warrior at 1,0; an enemy on the island at 3,0
    // 1 #~~~~
    // 2 #~~~~
    // 3 #~~~~
    // 4 #~~~~   another enemy at 0,2, farther but on the same land (the map wraps)
    const [client] = await createClients(),
      world = await simpleWorldLoader('2GOGOG4OG4OG4OG4O', 5, 5),
      player = client.player(),
      enemy = new Player(ruleRegistry);

    playerWorldRegistry.register(new PlayerWorld(enemy, world));
    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const unit = new Warrior(null, player, world.get(1, 0), ruleRegistry),
      unreachable = new Warrior(null, enemy, world.get(3, 0), ruleRegistry),
      reachable = new Warrior(null, enemy, world.get(0, 2), ruleRegistry),
      memory = memoryRegistryInstance.memoryFor(player);

    (client as SimpleAIClient).preProcessTurn();

    expect(memory.targets.enemyUnitsToAttack).include.members([
      unreachable.tile(),
      reachable.tile(),
    ]);
    expect(unreachable.tile().distanceFrom(unit.tile())).lessThan(
      reachable.tile().distanceFrom(unit.tile())
    );

    expect(attackEnemyUnits(dependencies, memory, unit)).true;
    expect(memory.unitPathData.get(unit)?.end()).equal(reachable.tile());

    memory.unitPathData.delete(unit);
    memory.targets.enemyUnitsToAttack.splice(0);
    memory.targets.enemyUnitsToAttack.push(unreachable.tile());

    // With nothing it can reach, the mission leaves the unit to the ones after it.
    expect(attackEnemyUnits(dependencies, memory, unit)).false;
    expect(memory.unitPathData.has(unit)).false;

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player, enemy);
    playerRegistry.unregister(player, enemy);
    unitRegistry.unregister(unit, unreachable, reachable);
  });

  it('should have Settlers claim the nearest site they have a path to, searching for none they cannot reach', async (): Promise<void> => {
    withCivilizations();

    // As above: the settlers at 1,0; a site on the island at 3,0, and a farther one at 0,2 on the same land.
    const [client] = await createClients(),
      world = await simpleWorldLoader('2GOGOG4OG4OG4OG4O', 5, 5),
      player = client.player();

    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const settlers = new Settlers(null, player, world.get(1, 0), ruleRegistry),
      island = world.get(3, 0),
      sameLand = world.get(0, 2),
      memory = memoryRegistryInstance.memoryFor(player),
      sites = memory.targets.goodSitesForCities,
      searchedFor: Tile[] = [],
      pathFor = Path.for,
      // Compared as coordinates: a failing assertion on the tiles themselves would format the whole world.
      at = (tile: Tile | undefined): string | undefined =>
        tile && `${tile.x()},${tile.y()}`;

    expect(island.distanceFrom(settlers.tile())).lessThan(
      sameLand.distanceFrom(settlers.tile())
    );

    Path.for = (unit, start, end, pathFinderRegistry) => {
      searchedFor.push(end);

      return pathFor(unit, start, end, pathFinderRegistry);
    };

    try {
      sites.splice(0, sites.length, island, sameLand);

      settlerWork(
        dependencies,
        player,
        memory,
        civ1Knowledge,
        settlers,
        settlers.tile(),
        undefined,
        {}
      );

      expect(at(memory.unitTargetData.get(settlers))).equal('0,2');
      expect(at(memory.unitPathData.get(settlers)?.end())).equal('0,2');
      expect(sites.map(at)).members(['3,0']);
      expect(searchedFor.map(at)).members(['0,2']);

      // With only the island left, the settlers claim nothing and search for nothing.
      memory.unitTargetData.delete(settlers);
      memory.unitPathData.delete(settlers);
      searchedFor.splice(0);

      settlerWork(
        dependencies,
        player,
        memory,
        civ1Knowledge,
        settlers,
        settlers.tile(),
        undefined,
        {}
      );

      expect(memory.unitTargetData.has(settlers)).false;
      expect(memory.unitPathData.has(settlers)).false;
      expect(sites.map(at)).members(['3,0']);
      expect(searchedFor.map(at)).members([]);
    } finally {
      Path.for = pathFor;
      sites.splice(0);
      clientRegistry.unregister(client);
      currentPlayerRegistry.unregister(player);
      playerRegistry.unregister(player);
      unitRegistry.unregister(...unitRegistry.getByPlayer(player));
    }
  });

  it('should keep a unit on its way to where it was going when other targets come up', async (): Promise<void> => {
    withCivilizations();

    //   0123
    // 0 ~~~~
    // 1 ~###
    // 2 ~###
    // 3 ~###
    const [client] = await createClients(),
      world = await simpleWorldLoader('5O3GO3GO3G', 4, 4),
      player = client.player(),
      unit = new Warrior(null, player, world.get(1, 1), ruleRegistry),
      memory = memoryRegistryInstance.memoryFor(player),
      destination = world.get(3, 3);

    (client as SimpleAIClient).preProcessTurn();

    memory.unitPathData.set(
      unit,
      Path.for(unit, unit.tile(), destination, pathFinderRegistry)
    );

    (client as SimpleAIClient).preProcessTurn();

    // Nearer tiles to explore, which a new mission would pick instead.
    expect(
      memory.targets.landTilesToExplore.some(
        (tile: Tile): boolean =>
          tile.distanceFrom(unit.tile()) < destination.distanceFrom(unit.tile())
      )
    ).true;

    await new MissionAndMove(dependencies, civ1Knowledge).attempt(
      new MandatoryPlayerAction(player, unit)
    );

    expect(memory.unitPathData.get(unit)?.end()).equal(destination);

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(unit);
  });

  it('should send a ship to explore even while there are cities to liberate', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('64O', 8, 8),
      player = client.player(),
      trireme = new Trireme(
        null,
        player,
        world.get(1, 1),
        ruleRegistry,
        transportRegistry
      ),
      memory = memoryRegistryInstance.memoryFor(player);

    (client as SimpleAIClient).preProcessTurn();

    // A ship can't liberate a city, so a city waiting to be liberated mustn't keep it from exploring.
    memory.targets.citiesToLiberate.push(world.get(6, 6));

    expect(trireme.attack().value()).greaterThan(0);
    expect(memory.targets.seaTilesToExplore).not.empty;

    assignMission(dependencies, memory, trireme);

    expect(memory.unitPathData.get(trireme)).instanceof(Path);

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });
  it('should not step onto a tile its routes go round, but for a battle', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('25G', 5, 5),
      player = client.player(),
      enemy = new Player(ruleRegistry),
      ahead = world.get(2, 2),
      chariot = new Chariot(null, player, world.get(1, 2), ruleRegistry),
      score = (): number =>
        (client as SimpleAIClient).scoreUnitMove(chariot, ahead),
      keepOff = new Impassable(
        new Criterion((unit: Unit, to: Tile): boolean => to === ahead),
        new Effect((): boolean => true)
      );

    playerWorldRegistry.register(new PlayerWorld(enemy, world));
    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    expect(score()).greaterThan(-1);
    ruleRegistry.register(keepOff);
    expect(score()).equal(-10);

    const defender = new Warrior(null, enemy, ahead, ruleRegistry);

    expect(score()).greaterThan(0);

    ruleRegistry.unregister(keepOff);
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player, enemy);
    playerRegistry.unregister(player, enemy);
    unitRegistry.unregister(defender, chariot);
  });

  it('should prefer attacking a defender it beats by a wider margin', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('25G', 5, 5),
      player = client.player(),
      enemy = new Player(ruleRegistry);

    playerWorldRegistry.register(new PlayerWorld(enemy, world));
    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const defender = new Warrior(null, enemy, world.get(2, 2), ruleRegistry),
      chariot = new Chariot(null, player, world.get(1, 2), ruleRegistry),
      horseman = new Horseman(null, player, world.get(3, 2), ruleRegistry),
      chariotScore = (client as SimpleAIClient).scoreUnitMove(
        chariot,
        defender.tile()
      ),
      horsemanScore = (client as SimpleAIClient).scoreUnitMove(
        horseman,
        defender.tile()
      );

    // Chariot (3) and Horseman (2) against a Warrior (1): everything else about the two moves is the same.
    expect(chariot.attack().value()).greaterThan(horseman.attack().value());
    expect(chariotScore).greaterThan(horsemanScore);

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player, enemy);
    playerRegistry.unregister(player, enemy);
    unitRegistry.unregister(defender, chariot, horseman);
  });

  it("should judge an attack at the strength it would be fought at, so City Walls take a Warrior's attack on a Warrior out of every combat term", async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('25G', 5, 5),
      player = client.player(),
      enemy = new Player(ruleRegistry);

    playerWorldRegistry.register(new PlayerWorld(enemy, world));
    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const city = new City(
        enemy,
        world.get(2, 2),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      defender = new Warrior(null, enemy, city.tile(), ruleRegistry),
      attacker = new Warrior(null, player, world.get(1, 2), ruleRegistry),
      unwalledScore = (client as SimpleAIClient).scoreUnitMove(
        attacker,
        city.tile()
      ),
      cityWalls = new CityWalls(city, ruleRegistry);

    cityImprovementRegistry.register(cityWalls);

    const walledScore = (client as SimpleAIClient).scoreUnitMove(
      attacker,
      city.tile()
    );

    // A Warrior (1) against a Warrior (1) earns the even-odds and 2/3-odds terms. Behind City Walls the defender fights
    //  at 3, below 2/3 odds, so the attack earns nothing and the AI has no reason to make it.
    expect(attacker.attack().value()).equal(defender.defence().value());
    expect(unwalledScore).greaterThan(0);
    expect(walledScore).equal(0);

    cityImprovementRegistry.unregister(cityWalls);
    cityRegistry.unregister(city);
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player, enemy);
    playerRegistry.unregister(player, enemy);
    unitRegistry.unregister(defender, attacker);
  });

  it('should fortify a stronger unit in a city in place of a weaker fortified one', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('25G', 5, 5),
      player = client.player();

    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const city = new City(
        player,
        world.get(2, 2),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      warrior = new Warrior(null, player, city.tile(), ruleRegistry),
      musketman = new Musketman(null, player, city.tile(), ruleRegistry),
      fortify = musketman
        .actions()
        .find((action): boolean => action instanceof Fortify) as Fortify;

    unitImprovementRegistry.register(new Fortified(warrior));
    warrior.setActive(false);

    expect(fortify).instanceof(Fortify);
    expect(musketman.defence().value()).greaterThan(warrior.defence().value());
    expect(
      garrison(
        dependencies,
        musketman,
        city.tile(),
        unitRegistry.getByTile(city.tile()),
        fortify,
        civ1Knowledge
      )
    ).true;
    expect(warrior.active()).true;

    cityRegistry.unregister(city);
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });
  // A generator that would pick the last of anything, so a test would tell a random pick from a deliberate choice,
  //  should production ever draw one again (it's ranked: civ-clone/web-renderer#378).
  const lastPick = (): Dependencies =>
    createDependencies({
      ...dependencies,
      randomNumberGenerator: (): number => 0.999,
    });

  // A size 1 city of a new player's on grassland, with `defenders` Warriors on its tile, fortified or not, for the city
  //  production tests. `cleanUp` unregisters everything.
  const productionCity = async (
    defenders: number,
    fortified: boolean,
    x: number = 2
  ): Promise<{
    city: City;
    cleanUp: () => void;
    player: Player;
    world: World;
  }> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('50G', 5, 10),
      player = client.player();

    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const city = new City(
      player,
      world.get(x, 2),
      '',
      ruleRegistry,
      workedTileRegistry
    );

    new Array(defenders).fill(0).forEach((): void => {
      const unit = new Warrior(null, player, city.tile(), ruleRegistry);

      if (fortified) {
        unitImprovementRegistry.register(new Fortified(unit));
      }
    });

    return {
      city,
      cleanUp: (): void => {
        cityRegistry.unregister(...cityRegistry.getByPlayer(player));
        clientRegistry.unregister(client);
        currentPlayerRegistry.unregister(player);
        playerRegistry.unregister(player);
        unitRegistry.unregister(...unitRegistry.getByPlayer(player));
      },
      player,
      world,
    };
  };

  const isUnit = (item: unknown): boolean =>
    Object.prototype.isPrototypeOf.call(Unit, item);

  it('should build a defender in a city with none', async (): Promise<void> => {
    const { city, cleanUp, player } = await productionCity(0, false);

    buildItemInCity(lastPick(), player, createMemory().targets, city);

    expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(Warrior);

    cleanUp();
  });

  // Its garrison keeps one unit in a city this size, so a second would only walk off, and the city would build another.
  [false, true].forEach((fortified: boolean): void =>
    it(`should not build a second defender in a small city with one ${
      fortified ? '' : 'un'
    }fortified`, async (): Promise<void> => {
      const { city, cleanUp, player } = await productionCity(1, fortified);

      buildItemInCity(lastPick(), player, createMemory().targets, city);

      expect(isUnit(cityBuildRegistry.getByCity(city).building()!.item()))
        .false;

      cleanUp();
    })
  );

  it('should fortify a lone defender in a small city that Settlers are also in', async (): Promise<void> => {
    const { city, cleanUp, player } = await productionCity(0, false),
      settlers = new Settlers(null, player, city.tile(), ruleRegistry),
      warrior = new Warrior(null, player, city.tile(), ruleRegistry),
      fortify = warrior
        .actions()
        .find((action): boolean => action instanceof Fortify) as Fortify;

    expect(unitRegistry.getByTile(city.tile())).members([settlers, warrior]);
    expect(
      garrison(
        dependencies,
        warrior,
        city.tile(),
        unitRegistry.getByTile(city.tile()),
        fortify,
        civ1Knowledge
      )
    ).true;

    cleanUp();
  });

  it('should not build an attacker when nothing it can build is one', async (): Promise<void> => {
    const { city, cleanUp, player, world } = await productionCity(1, true),
      targets = createMemory().targets;

    // Warriors only, which attack no better than they defend.
    targets.enemyCitiesToAttack.push(world.get(9, 4));

    buildItemInCity(lastPick(), player, targets, city);

    expect(isUnit(cityBuildRegistry.getByCity(city).building()!.item())).false;

    cleanUp();
  });

  it('should count attackers its other cities are building towards the ones it wants', async (): Promise<void> => {
    const { city, cleanUp, player, world } = await productionCity(1, true),
      other = new City(
        player,
        world.get(7, 2),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      targets = createMemory().targets;

    playerResearchRegistry.getByPlayer(player).addAdvance(HorsebackRiding);
    unitImprovementRegistry.register(
      new Fortified(new Warrior(null, player, other.tile(), ruleRegistry))
    );
    targets.enemyCitiesToAttack.push(world.get(9, 4));

    // Two cities want two attackers: one is out, and the other city is building the second.
    new Horseman(null, player, world.get(5, 0), ruleRegistry);
    cityBuildRegistry.getByCity(other).build(Horseman);

    buildItemInCity(lastPick(), player, targets, city);

    expect(isUnit(cityBuildRegistry.getByCity(city).building()!.item())).false;

    cleanUp();
  });

  it('should build an attacker while it has fewer than one per city and an enemy city to attack', async (): Promise<void> => {
    const { city, cleanUp, player, world } = await productionCity(1, true),
      targets = createMemory().targets;

    playerResearchRegistry.getByPlayer(player).addAdvance(HorsebackRiding);
    targets.enemyCitiesToAttack.push(world.get(9, 4));
    // Enough to finish Horsemen (20 shields) within the default policy's 10 turns.
    city.yields = () => [new ProductionYield(2)];

    buildItemInCity(lastPick(), player, targets, city);

    expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(
      Horseman
    );

    cleanUp();
  });

  it('should build something other than a unit once it has an attacker for each city, even with an enemy city to attack', async (): Promise<void> => {
    const { city, cleanUp, player, world } = await productionCity(1, true),
      targets = createMemory().targets;

    playerResearchRegistry.getByPlayer(player).addAdvance(HorsebackRiding);
    targets.enemyCitiesToAttack.push(world.get(9, 4));
    new Horseman(null, player, world.get(6, 2), ruleRegistry);

    buildItemInCity(lastPick(), player, targets, city);

    expect(isUnit(cityBuildRegistry.getByCity(city).building()!.item())).false;

    cleanUp();
  });

  it('should build the cheapest unit that can fight to explore with, while there is land to explore', async (): Promise<void> => {
    const { city, cleanUp, player, world } = await productionCity(1, true),
      targets = createMemory().targets;

    // So the best defender, a Phalanx, isn't also the cheapest fighter.
    playerResearchRegistry.getByPlayer(player).addAdvance(BronzeWorking);
    targets.landTilesToExplore.push(world.get(9, 4));
    // Enough to finish Warriors (10 shields) within the default policy's 10 turns.
    city.yields = () => [new ProductionYield(1)];

    buildItemInCity(lastPick(), player, targets, city);

    expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(Warrior);

    cleanUp();
  });

  // civ-clone/web-renderer#212. At 2 shields a turn, the default policy's 10 turns buy a unit of up to 20 shields.
  it('should build an attacker it can finish soon over a stronger one it cannot', async (): Promise<void> => {
    const { city, cleanUp, player, world } = await productionCity(1, true),
      targets = createMemory().targets;

    // A Legion (3 attack, 20 shields) and a Catapult (6 attack, 40 shields).
    playerResearchRegistry.getByPlayer(player).addAdvance(IronWorking);
    playerResearchRegistry.getByPlayer(player).addAdvance(Mathematics);
    targets.enemyCitiesToAttack.push(world.get(9, 4));
    city.yields = () => [new ProductionYield(2)];

    buildItemInCity(lastPick(), player, targets, city);

    expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(
      Swordman
    );

    cleanUp();
  });

  it('should build the stronger attacker when the shields it has stored let it finish soon', async (): Promise<void> => {
    const { city, cleanUp, player, world } = await productionCity(1, true),
      targets = createMemory().targets;

    playerResearchRegistry.getByPlayer(player).addAdvance(IronWorking);
    playerResearchRegistry.getByPlayer(player).addAdvance(Mathematics);
    targets.enemyCitiesToAttack.push(world.get(9, 4));
    city.yields = () => [new ProductionYield(2)];
    cityBuildRegistry.getByCity(city).progress().set(35);

    buildItemInCity(lastPick(), player, targets, city);

    expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(
      Catapult
    );

    cleanUp();
  });

  it('should build a defender it can finish soon over a stronger one it cannot', async (): Promise<void> => {
    const { city, cleanUp, player } = await productionCity(0, false);

    // Riflemen (5 defence, 30 shields) and Mech. Inf. (6 defence, 50 shields); Gunpowder makes Warriors obsolete.
    [Gunpowder, Conscription, LaborUnion].forEach((advance) =>
      playerResearchRegistry.getByPlayer(player).addAdvance(advance)
    );
    city.yields = () => [new ProductionYield(3)];

    buildItemInCity(lastPick(), player, createMemory().targets, city);

    expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(
      Rifleman
    );

    cleanUp();
  });

  it('should build the cheapest defender in a city with none that makes no shields to spare', async (): Promise<void> => {
    const { city, cleanUp, player } = await productionCity(0, false);

    // A Phalanx (2 defence, 20 shields) and Warriors (1 defence, 10 shields).
    playerResearchRegistry.getByPlayer(player).addAdvance(BronzeWorking);
    city.yields = () => [new ProductionYield(0)];

    buildItemInCity(lastPick(), player, createMemory().targets, city);

    expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(Warrior);

    cleanUp();
  });

  it("should rebuild a city's last defender by the player's own production policy", async (): Promise<void> => {
    const { city, cleanUp, player } = await productionCity(1, true),
      [defender] = unitRegistry.getByTile(city.tile()),
      policyAskedFor: Player[] = [],
      // Willing to wait for a Phalanx (20 shields) at 1 shield a turn, where the default policy builds Warriors.
      patient: ProductionPolicy = {
        ...defaultProductionPolicy,
        buildTurns: { ...defaultProductionPolicy.buildTurns, unit: 20 },
      },
      ownStrategies = new StrategyRegistry();

    playerResearchRegistry.getByPlayer(player).addAdvance(BronzeWorking);
    city.yields = () => [new ProductionYield(1)];
    // As `civ1-unit`'s `Defeated` rule leaves it before this client hears of it.
    unitRegistry.unregister(defender);

    ownStrategies.register(
      new ChooseProduction(dependencies, civ1Knowledge, (asked: Player) => {
        policyAskedFor.push(asked);

        return patient;
      })
    );

    new SimpleAIClient(
      player,
      cityRegistry,
      cityBuildRegistry,
      cityGrowthRegistry,
      goodyHutRegistry,
      pathFinderRegistry,
      playerGovernmentRegistry,
      playerResearchRegistry,
      playerTreasuryRegistry,
      playerWorldRegistry,
      ruleRegistry,
      terrainFeatureRegistry,
      tileImprovementRegistry,
      unitImprovementRegistry,
      unitRegistry,
      undefined,
      clientRegistry,
      interactionRegistry,
      turn,
      undefined,
      strategyNoteRegistry,
      workedTileRegistry,
      pendingEffectRegistry,
      ownStrategies
    ).unitDestroyed(defender, null);

    expect(policyAskedFor.length).equal(1);
    expect(policyAskedFor[0] === player).true;
    expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(
      Spearman
    );

    cleanUp();
  });

  it("should rebuild a city's last defender by the default policy with no ChooseProduction to ask", async (): Promise<void> => {
    const { city, cleanUp, player } = await productionCity(1, true),
      [defender] = unitRegistry.getByTile(city.tile());

    playerResearchRegistry.getByPlayer(player).addAdvance(BronzeWorking);
    city.yields = () => [new ProductionYield(1)];
    unitRegistry.unregister(defender);

    new SimpleAIClient(
      player,
      cityRegistry,
      cityBuildRegistry,
      cityGrowthRegistry,
      goodyHutRegistry,
      pathFinderRegistry,
      playerGovernmentRegistry,
      playerResearchRegistry,
      playerTreasuryRegistry,
      playerWorldRegistry,
      ruleRegistry,
      terrainFeatureRegistry,
      tileImprovementRegistry,
      unitImprovementRegistry,
      unitRegistry,
      undefined,
      clientRegistry,
      interactionRegistry,
      turn,
      undefined,
      strategyNoteRegistry,
      workedTileRegistry,
      pendingEffectRegistry,
      new StrategyRegistry()
    ).unitDestroyed(defender, null);

    expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(Warrior);

    cleanUp();
  });

  it("should rebuild a city's last defender without buying it for a player with no treasury", async (): Promise<void> => {
    const { city, cleanUp, player } = await productionCity(1, true),
      [defender] = unitRegistry.getByTile(city.tile());

    // A ruleset with no treasury yet (Civ2's, until it has one) registers none for the player.
    playerTreasuryRegistry.unregister(
      ...playerTreasuryRegistry.getByPlayer(player)
    );
    playerResearchRegistry.getByPlayer(player).addAdvance(BronzeWorking);
    city.yields = () => [new ProductionYield(1)];
    unitRegistry.unregister(defender);

    expect(playerTreasuryRegistry.getByPlayer(player)).length(0);

    new SimpleAIClient(
      player,
      cityRegistry,
      cityBuildRegistry,
      cityGrowthRegistry,
      goodyHutRegistry,
      pathFinderRegistry,
      playerGovernmentRegistry,
      playerResearchRegistry,
      playerTreasuryRegistry,
      playerWorldRegistry,
      ruleRegistry,
      terrainFeatureRegistry,
      tileImprovementRegistry,
      unitImprovementRegistry,
      unitRegistry,
      undefined,
      clientRegistry,
      interactionRegistry,
      turn,
      undefined,
      strategyNoteRegistry,
      workedTileRegistry,
      pendingEffectRegistry,
      new StrategyRegistry()
    ).unitDestroyed(defender, null);

    expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(Warrior);

    cleanUp();
  });

  it('should not build an explorer that it cannot finish soon', async (): Promise<void> => {
    const { city, cleanUp, player, world } = await productionCity(1, true),
      targets = createMemory().targets;

    targets.landTilesToExplore.push(world.get(9, 4));
    city.yields = () => [new ProductionYield(0)];

    buildItemInCity(lastPick(), player, targets, city);

    expect(cityBuildRegistry.getByCity(city).building()!.item()).not.equal(
      Warrior
    );

    cleanUp();
  });

  // Settlers cost 40 shields. The arena prefers them built however few shields the city makes.
  [0, 1].forEach((shields: number): void =>
    it(`should build Settlers in a size 2 city making ${shields} net shields`, async (): Promise<void> => {
      const { city, cleanUp, player } = await productionCity(1, true);

      cityGrowthRegistry.getByCity(city).grow();
      city.yields = () => [new ProductionYield(shields)];

      buildItemInCity(lastPick(), player, createMemory().targets, city);

      expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(
        Settlers
      );

      cleanUp();
    })
  );

  // A city's yields come one per tile and unit, so a city making 3 shields has no single Production yield over 1.
  it('should start a Wonder in its most productive city, one at a time', async (): Promise<void> => {
    const { city, cleanUp, player, world } = await productionCity(1, true),
      other = new City(
        player,
        world.get(7, 2),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      fortified = new Warrior(null, player, other.tile(), ruleRegistry);

    unitImprovementRegistry.register(new Fortified(fortified));
    playerResearchRegistry.getByPlayer(player).addAdvance(BronzeWorking);
    availableBuildItemsRegistry.register(Colossus as unknown as IBuildable);

    // 5 shields: the Colossus (200 shields) in 40 turns, within the default policy's 100, and over its minimum of 2.
    city.yields = () => [
      new ProductionYield(1),
      new ProductionYield(1),
      new ProductionYield(1),
      new ProductionYield(1),
      new ProductionYield(1),
    ];
    other.yields = () => [new ProductionYield(1)];

    try {
      buildItemInCity(lastPick(), player, createMemory().targets, other);

      expect(cityBuildRegistry.getByCity(other).building()!.item()).not.equal(
        Colossus
      );

      buildItemInCity(lastPick(), player, createMemory().targets, city);

      expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(
        Colossus
      );

      // Now the more productive, but the first city is already building a Wonder.
      other.yields = () => [new ProductionYield(6)];

      buildItemInCity(lastPick(), player, createMemory().targets, other);

      expect(cityBuildRegistry.getByCity(other).building()!.item()).not.equal(
        Colossus
      );
    } finally {
      availableBuildItemsRegistry.unregister(Colossus as unknown as IBuildable);
    }

    cleanUp();
  });

  it('should build a Wonder when a city has production to spare', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('25G', 5, 5),
      player = client.player();

    playerWorldRegistry.getByPlayer(player).register(...world.entries());
    playerResearchRegistry.getByPlayer(player).addAdvance(BronzeWorking);
    availableBuildItemsRegistry.register(Colossus as unknown as IBuildable);

    const city = new City(
        player,
        world.get(2, 2),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      units = [
        new Warrior(null, player, city.tile(), ruleRegistry),
        new Warrior(null, player, city.tile(), ruleRegistry),
      ];

    // Two fortified defenders, so production gets as far as considering a Wonder, and more than 4 shields to spend.
    units.forEach((unit: Unit): void =>
      unitImprovementRegistry.register(new Fortified(unit))
    );
    city.yields = () => [new ProductionYield(5)];

    try {
      buildItemInCity(lastPick(), player, createMemory().targets, city);

      expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(
        Colossus
      );
    } finally {
      availableBuildItemsRegistry.unregister(Colossus as unknown as IBuildable);
    }

    cityRegistry.unregister(city);
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });
  it("should only start what it can finish within the policy's turns, whatever the random number generator gives", async (): Promise<void> => {
    // City Walls cost 120 shields: 120 turns at 1.
    const picks: unknown[] = [];

    for (const draw of [0, 0.2, 0.4, 0.6, 0.8, 0.999]) {
      const { city, cleanUp, player } = await productionCity(1, true);

      playerResearchRegistry.getByPlayer(player).addAdvance(Masonry);
      city.yields = () => [new ProductionYield(1)];

      buildItemInCity(
        createDependencies({
          ...dependencies,
          randomNumberGenerator: (): number => draw,
        }),
        player,
        createMemory().targets,
        city
      );

      picks.push(cityBuildRegistry.getByCity(city).building()!.item());

      cleanUp();
    }

    expect(picks).not.include(CityWalls);
  });

  it('should not build Barracks or City Walls in a city under no threat, whatever the random number generator gives', async (): Promise<void> => {
    // At 3 net shields, Barracks (40 shields) take 14 turns and City Walls (120) 40, both within the policy's 40.
    const picks: unknown[] = [];

    for (const draw of [0, 0.2, 0.4, 0.6, 0.8, 0.999]) {
      const { city, cleanUp, player } = await productionCity(1, true);

      playerResearchRegistry.getByPlayer(player).addAdvance(Masonry);
      city.yields = () => [new ProductionYield(3)];

      buildItemInCity(
        createDependencies({
          ...dependencies,
          randomNumberGenerator: (): number => draw,
        }),
        player,
        createMemory().targets,
        city
      );

      picks.push(cityBuildRegistry.getByCity(city).building()!.item());

      cleanUp();
    }

    expect(picks).not.include(Barracks);
    expect(picks).not.include(CityWalls);
  });

  it('should build the cheapest improvement worth having when it can finish nothing soon', async (): Promise<void> => {
    const { city, cleanUp, player } = await productionCity(1, true);

    // A Temple and Barracks cost 40 shields each, Warriors 10.
    playerResearchRegistry.getByPlayer(player).addAdvance(CeremonialBurial);
    city.yields = () => [new ProductionYield(0)];

    // Whatever the random number generator gives.
    [0, 0.999].forEach((draw: number): void => {
      buildItemInCity(
        createDependencies({
          ...dependencies,
          randomNumberGenerator: (): number => draw,
        }),
        player,
        createMemory().targets,
        city
      );

      expect(cityBuildRegistry.getByCity(city).building()!.item()).equal(
        Temple
      );
    });

    cleanUp();
  });

  // civ-clone/web-renderer#212: a Wonder in a city with the default policy's 2 net shields and 100 turns to spare, that
  //  would do something for the player.
  const wonderChoice = async (
    WonderType: typeof Wonder,
    shields: number,
    setUp: (player: Player, city: City) => void = (): void => {}
  ): Promise<unknown> => {
    const { city, cleanUp, player } = await productionCity(1, true);

    [BronzeWorking, MapMaking, Masonry].forEach((advance) =>
      playerResearchRegistry.getByPlayer(player).addAdvance(advance)
    );
    availableBuildItemsRegistry.register(WonderType as unknown as IBuildable);
    city.yields = () => [new ProductionYield(shields)];
    setUp(player, city);

    try {
      buildItemInCity(lastPick(), player, createMemory().targets, city);

      return cityBuildRegistry.getByCity(city).building()!.item();
    } finally {
      availableBuildItemsRegistry.unregister(
        WonderType as unknown as IBuildable
      );
      cleanUp();
    }
  };

  it('should not start a Wonder it cannot finish within 100 turns', async (): Promise<void> => {
    // The Pyramids cost 300 shields: 150 turns at 2.
    expect(await wonderChoice(Pyramids, 2)).not.equal(Pyramids);
  });

  it('should start a Wonder it can finish within 100 turns', async (): Promise<void> => {
    // The Colossus costs 200 shields: 100 turns at 2.
    expect(await wonderChoice(Colossus, 2)).equal(Colossus);
  });

  it('should not start a Wonder in a city making fewer than 2 net shields, even with the shields stored to finish it soon', async (): Promise<void> => {
    expect(
      await wonderChoice(Colossus, 1, (player, city) =>
        cityBuildRegistry.getByCity(city).progress().set(190)
      )
    ).not.equal(Colossus);
  });

  it('should not start a Wonder that is obsolete', async (): Promise<void> => {
    expect(
      await wonderChoice(Colossus, 10, (player) =>
        playerResearchRegistry.getByPlayer(player).addAdvance(Electricity)
      )
    ).not.equal(Colossus);
  });

  it('should not start the Lighthouse with no ships', async (): Promise<void> => {
    expect(await wonderChoice(Lighthouse, 10)).not.equal(Lighthouse);
  });

  it('should start the Lighthouse with a ship', async (): Promise<void> => {
    expect(
      await wonderChoice(Lighthouse, 10, (player, city) => {
        new Trireme(null, player, city.tile(), ruleRegistry, transportRegistry);
      })
    ).equal(Lighthouse);
  });

  it("should target the destroyer's cities, not its own, when one of its cities is destroyed", async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('49G', 7, 7),
      player = client.player(),
      enemy = new Player(ruleRegistry);

    playerWorldRegistry.register(new PlayerWorld(enemy, world));
    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const ours = new City(
        player,
        world.get(1, 1),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      theirs = new City(
        enemy,
        world.get(5, 5),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      lost = new City(
        player,
        world.get(1, 5),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      memory = memoryRegistryInstance.memoryFor(player);

    (client as SimpleAIClient).cityLost(lost, enemy, true);

    expect(memory.targets.enemyCitiesToAttack).include(theirs.tile());
    expect(memory.targets.enemyCitiesToAttack).not.include(ours.tile());

    cityRegistry.unregister(ours, theirs, lost);
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player, enemy);
    playerRegistry.unregister(player, enemy);
  });

  it('should target the units of whoever destroyed one of its units', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('25G', 5, 5),
      player = client.player(),
      enemy = new Player(ruleRegistry);

    playerWorldRegistry.register(new PlayerWorld(enemy, world));
    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const unit = new Warrior(null, player, world.get(1, 1), ruleRegistry),
      attacker = new Horseman(null, enemy, world.get(2, 1), ruleRegistry),
      memory = memoryRegistryInstance.memoryFor(player);

    (client as SimpleAIClient).unitDestroyed(unit, enemy);

    expect(memory.targets.enemyUnitsToAttack).include(attacker.tile());

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player, enemy);
    playerRegistry.unregister(player, enemy);
    unitRegistry.unregister(unit, attacker);
  });
  it('should forget a unit destroyed in combat', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('25G', 5, 5),
      player = client.player(),
      enemy = new Player(ruleRegistry);

    playerWorldRegistry.register(new PlayerWorld(enemy, world));

    const unit = new Warrior(null, player, world.get(1, 1), ruleRegistry),
      memory = memoryRegistryInstance.memoryFor(player);

    memory.lastUnitMoves.set(unit, [unit.tile()]);
    memory.unitTargetData.set(unit, world.get(3, 3));
    memory.unitPathData.set(
      unit,
      Path.for(unit, unit.tile(), world.get(3, 3), pathFinderRegistry)
    );

    (client as SimpleAIClient).unitDestroyed(unit, enemy);

    expect(memory.lastUnitMoves.has(unit)).false;
    expect(memory.unitTargetData.has(unit)).false;
    expect(memory.unitPathData.has(unit)).false;

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player, enemy);
    playerRegistry.unregister(player, enemy);
    unitRegistry.unregister(unit);
  });

  it('should forget units destroyed any other way at the start of its turn', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('25G', 5, 5),
      player = client.player(),
      unit = new Warrior(null, player, world.get(1, 1), ruleRegistry),
      memory = memoryRegistryInstance.memoryFor(player);

    memory.lastUnitMoves.set(unit, [unit.tile()]);

    unit.destroy();

    (client as SimpleAIClient).preProcessTurn();

    expect(memory.lastUnitMoves.has(unit)).false;

    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });
  it('should fall back to its usual pick, not throw, when a city has production to spare but no Wonder to build', async (): Promise<void> => {
    withCivilizations();

    const [client] = await createClients(),
      world = await simpleWorldLoader('25G', 5, 5),
      player = client.player();

    playerWorldRegistry.getByPlayer(player).register(...world.entries());

    const city = new City(
        player,
        world.get(2, 2),
        '',
        ruleRegistry,
        workedTileRegistry
      ),
      units = [
        new Warrior(null, player, city.tile(), ruleRegistry),
        new Warrior(null, player, city.tile(), ruleRegistry),
      ];
    let draws = 0;

    // As in the Wonder test, production gets as far as considering a Wonder, but none is available.
    units.forEach((unit: Unit): void =>
      unitImprovementRegistry.register(new Fortified(unit))
    );
    city.yields = () => [new ProductionYield(5)];

    buildItemInCity(
      createDependencies({
        ...dependencies,
        randomNumberGenerator: (): number => {
          draws++;

          return 0.999;
        },
      }),
      player,
      createMemory().targets,
      city
    );

    const building = cityBuildRegistry.getByCity(city).building();

    expect(building).not.null;
    expect(Object.prototype.isPrototypeOf.call(Wonder, building!.item())).false;
    // Production is ranked, not drawn at random (civ-clone/web-renderer#378).
    expect(draws).equal(0);

    cityRegistry.unregister(city);
    clientRegistry.unregister(client);
    currentPlayerRegistry.unregister(player);
    playerRegistry.unregister(player);
    unitRegistry.unregister(...unitRegistry.getByPlayer(player));
  });
});
