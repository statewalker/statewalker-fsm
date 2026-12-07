// The machines of the old fsm.statewalker.com pages (Observable Framework), which the pages
// ported from it run: the light bulb, the self-driving traffic light, the coffee machine and
// the configuration builder's examples.
import type { FsmStateConfig } from "@statewalker/fsm";

export const lightBulb: FsmStateConfig = {
  key: "LightBulb",
  transitions: [
    ["", "*", "Off"],
    ["Off", "toggle", "On"],
    ["On", "toggle", "Off"],
  ],
};

/** A traffic light that advances itself: each color emits `next` after its hold time. */
export const selfDrivingTrafficLight: FsmStateConfig = {
  key: "TrafficLight",
  transitions: [
    ["", "*", "Red"],
    ["Red", "next", "Green"],
    ["Green", "next", "Yellow"],
    ["Yellow", "next", "Red"],
  ],
};

export const coffeeMachine: FsmStateConfig = {
  key: "CoffeeMachine",
  transitions: [
    ["", "*", "WaitForSelection"],
    ["WaitForSelection", "select", "CheckAvailability"],
    ["CheckAvailability", "ok", "PrepareDrink"],
    ["CheckAvailability", "error", "ShowError"],
    ["PrepareDrink", "done", "DispenseDrink"],
    ["DispenseDrink", "taken", "WaitForSelection"],
    ["ShowError", "acknowledge", "WaitForSelection"],
  ],
  states: [
    {
      key: "WaitForSelection",
      transitions: [
        ["", "*", "DisplayWelcomeScreen"],
        ["DisplayWelcomeScreen", "touch", "DisplayOptions"],
        ["DisplayOptions", "select", ""],
        ["DisplayOptions", "timeout", "DisplayWelcomeScreen"],
      ],
      states: [{ key: "DisplayWelcomeScreen" }],
    },
    { key: "CheckAvailability" },
    {
      key: "PrepareDrink",
      transitions: [
        ["", "*", "HeatWater"],
        ["HeatWater", "done", "BrewCoffee"],
      ],
      states: [
        {
          key: "HeatWater",
          transitions: [
            ["", "*", "CheckTimer"],
            ["CheckTimer", "timeout", "CheckTimer"],
            ["CheckTimer", "done", ""],
          ],
        },
      ],
    },
    {
      key: "DispenseDrink",
      description: "State where the machine is dispensing the prepared drink.",
      transitions: [
        ["", "*", "WaitForPickup"],
        ["WaitForPickup", "taken", ""],
      ],
    },
    {
      key: "ShowError",
      description: "State where the machine is showing an error message.",
      transitions: [
        ["", "*", "DisplayErrorMessage"],
        ["DisplayErrorMessage", "acknowledge", ""],
      ],
    },
  ],
};

export const loadRepository: FsmStateConfig = {
  key: "LoadRepositoryContent",
  name: "Load Repository Content",
  transitions: [
    ["", "*", "DownloadContent"],
    ["DownloadContent", "ok", "ShowRepository"],
    ["DownloadContent", "error", "HandleError"],
    ["ShowRepository", "reload", "DownloadContent"],
    ["HandleError", "retry", "DownloadContent"],
  ],
  states: [
    {
      key: "DownloadContent",
      transitions: [
        ["", "*", "ConnectToRepository"],
        ["ConnectToRepository", "ok", "FetchContent"],
        ["FetchContent", "ok", ""],
      ],
    },
  ],
};

/** The configuration builder's largest example. */
export const smartCoffeeMachine: FsmStateConfig = {
  key: "CoffeeMachine",
  name: "Smart Coffee Machine",
  description: "Full-featured coffee machine with multiple drink options and maintenance cycles",
  transitions: [
    ["", "*", "Initializing"],
    ["Initializing", "ready", "Idle"],
    ["Initializing", "error", "MaintenanceRequired"],
    ["Idle", "userApproach", "WelcomeScreen"],
    ["WelcomeScreen", "timeout", "Idle"],
    ["WelcomeScreen", "selectDrink", "DrinkSelection"],
    ["DrinkSelection", "cancel", "WelcomeScreen"],
    ["DrinkSelection", "drinkSelected", "PreparingDrink"],
    ["PreparingDrink", "drinkReady", "ServeDrink"],
    ["PreparingDrink", "cancel", "WelcomeScreen"],
    ["PreparingDrink", "outOfIngredients", "MaintenanceRequired"],
    ["ServeDrink", "drinkTaken", "WelcomeScreen"],
    ["ServeDrink", "timeout", "Idle"],
    ["*", "maintenanceMode", "MaintenanceRequired"],
    ["MaintenanceRequired", "maintenanceComplete", "Initializing"],
  ],
  states: [
    {
      key: "WelcomeScreen",
      name: "Welcome User Interface",
      description: "Initial user interaction screen with basic options",
      transitions: [
        ["", "*", "DisplayWelcome"],
        ["DisplayWelcome", "touch", "ShowMainMenu"],
        ["ShowMainMenu", "selectCategory", "ShowDrinkCategories"],
        ["ShowMainMenu", "maintenance", ""],
        ["ShowDrinkCategories", "back", "ShowMainMenu"],
        ["ShowDrinkCategories", "selectDrink", ""],
      ],
    },
    {
      key: "DrinkSelection",
      name: "Drink Customization Process",
      description: "Allows users to customize their drink selection",
      transitions: [
        ["", "*", "ShowDrinkOptions"],
        ["ShowDrinkOptions", "customize", "CustomizeDrink"],
        ["ShowDrinkOptions", "confirm", ""],
        ["CustomizeDrink", "adjustSize", "AdjustSize"],
        ["CustomizeDrink", "adjustStrength", "AdjustStrength"],
        ["CustomizeDrink", "adjustTemperature", "AdjustTemperature"],
        ["CustomizeDrink", "confirm", ""],
        ["AdjustSize", "sizeSelected", "CustomizeDrink"],
        ["AdjustStrength", "strengthSelected", "CustomizeDrink"],
        ["AdjustTemperature", "temperatureSelected", "CustomizeDrink"],
      ],
    },
    {
      key: "PreparingDrink",
      name: "Drink Preparation Workflow",
      description: "Multi-step process for preparing the selected beverage",
      transitions: [
        ["", "*", "CheckIngredients"],
        ["CheckIngredients", "ingredientsAvailable", "GrindBeans"],
        ["CheckIngredients", "insufficientIngredients", ""],
        ["GrindBeans", "beansGround", "HeatWater"],
        ["HeatWater", "waterHeated", "BrewCoffee"],
        ["BrewCoffee", "brewingComplete", "AddMilkFoam"],
        ["AddMilkFoam", "milkAdded", "FinalizePreparation"],
        ["AddMilkFoam", "skipMilk", "FinalizePreparation"],
        ["FinalizePreparation", "preparationComplete", ""],
        ["*", "cancel", "CleanupAfterCancel"],
        ["CleanupAfterCancel", "cleanupComplete", ""],
      ],
    },
    {
      key: "MaintenanceRequired",
      name: "Maintenance and Cleaning Procedures",
      description: "Handles various maintenance tasks and system diagnostics",
      transitions: [
        ["", "*", "DiagnosticCheck"],
        ["DiagnosticCheck", "needsCleaning", "CleaningCycle"],
        ["DiagnosticCheck", "needsRefill", "RefillSupplies"],
        ["DiagnosticCheck", "systemError", "ErrorDiagnostics"],
        ["DiagnosticCheck", "allGood", ""],
        ["CleaningCycle", "cleaningComplete", "DiagnosticCheck"],
        ["RefillSupplies", "suppliesRefilled", "DiagnosticCheck"],
        ["ErrorDiagnostics", "errorResolved", "DiagnosticCheck"],
        ["ErrorDiagnostics", "serviceRequired", "ServiceMode"],
      ],
    },
  ],
};
