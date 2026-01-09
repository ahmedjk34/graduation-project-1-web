//This fill will literaly be the simplest and straight forward way of testing the digital simulator functionalities as we build it
// Yes, tests will be written with AI ;)

import { AndGate, NotGate, OrGate, Pin } from "@/simulator/digital/typeClasses";
function AndGateTest() {
  console.log("Testing AND Gate with all input combinations:\n");

  // Create two input pins once
  const inputPin1 = new Pin([0, 0, 0, 0], "input");
  const inputPin2 = new Pin([0, 0, 0, 0], "input");

  // Create an AND gate with the two input pins
  const andGate = new AndGate(
    "AND Gate",
    [inputPin1, inputPin2],
    [],
    "Logic Gates",
    { x: 50, y: 50, width: 60, height: 40 }
  );

  // Test all 4 combinations: [0,0], [0,1], [1,0], [1,1]
  for (let input1 = 0; input1 <= 1; input1++) {
    for (let input2 = 0; input2 <= 1; input2++) {
      // Set their logic values
      inputPin1.setLogicValue(input1 as any);
      inputPin2.setLogicValue(input2 as any);

      // Evaluate the AND gate
      const output = andGate.evaluate();

      console.log(`AND Gate: ${input1} AND ${input2} = ${output[0]}`);
    }
  }
}

function OrGateTest() {
  console.log("\nTesting OR Gate with all input combinations:\n");

  // Create two input pins
  const inputPin1 = new Pin([0, 0, 0, 0], "input");
  const inputPin2 = new Pin([0, 0, 0, 0], "input");

  // Create an OR gate with the two input pins
  const orGate = new OrGate(
    "OR Gate",
    [inputPin1, inputPin2],
    [],
    "Logic Gates",
    { x: 50, y: 50, width: 60, height: 40 }
  );

  // Test all 4 combinations: [0,0], [0,1], [1,0], [1,1]
  for (let input1 = 0; input1 <= 1; input1++) {
    for (let input2 = 0; input2 <= 1; input2++) {
      // Set their logic values
      inputPin1.setLogicValue(input1 as any);
      inputPin2.setLogicValue(input2 as any);

      // Evaluate the OR gate
      const output = orGate.evaluate();

      console.log(`OR Gate: ${input1} OR ${input2} = ${output[0]}`);
    }
  }
}

function NotGateTest() {
  console.log("\nTesting NOT Gate with both input values:\n");

  // Create one input pin
  const inputPin = new Pin([0, 0, 0, 0], "input");

  // Create a NOT gate with the input pin
  const notGate = new NotGate("NOT Gate", [inputPin], [], "Logic Gates", {
    x: 50,
    y: 50,
    width: 60,
    height: 40,
  });

  // Test both input values: 0 and 1
  for (let input = 0; input <= 1; input++) {
    inputPin.setLogicValue(input as any);

    const output = notGate.evaluate();

    console.log(`NOT Gate: NOT ${input} = ${output[0]}`);
  }
}

//run the tests on file with npx tsx src/smoke-test/digitalSim.ts
(function () {
  AndGateTest();
  OrGateTest();
  NotGateTest();
})();

// TESTS FOR INPUTS

import {
  ToggleSwitch,
  PushButton,
  Clock,
} from "@/simulator/digital/typeClasses";

function ToggleSwitchTest() {
  console.log("\nTesting ToggleSwitch:\n");
  const inputPin = new Pin([0, 0, 0, 0], "input");
  inputPin.setLogicValue(1);
  const outputPin = new Pin([0, 0, 0, 0], "output");
  const toggle = new ToggleSwitch(
    "Toggle Switch",
    [inputPin],
    [outputPin],
    "Inputs",
    { x: 0, y: 0, width: 40, height: 20 }
  );

  // Initially off
  let out = toggle.evaluate();
  console.log(`Toggle OFF, input 1: output = ${out[0]}`); // expect 'x'

  // Turn ON
  toggle.toggleValue();
  out = toggle.evaluate();
  console.log(`Toggle ON, input 1: output = ${out[0]}`); // expect 1

  // Change input to 0 while ON
  inputPin.setLogicValue(0);
  out = toggle.evaluate();
  console.log(`Toggle ON, input 0: output = ${out[0]}`); // expect 0

  // Turn OFF
  toggle.toggleValue();
  out = toggle.evaluate();
  console.log(`Toggle OFF, input 0: output = ${out[0]}`); // expect 'x'
}

function PushButtonTest() {
  console.log("\nTesting PushButton:\n");
  const inputPin = new Pin([0, 0, 0, 0], "input");
  inputPin.setLogicValue(1);
  const outputPin = new Pin([0, 0, 0, 0], "output");
  const button = new PushButton(
    "Push Button",
    [inputPin],
    [outputPin],
    "Inputs",
    { x: 0, y: 0, width: 40, height: 20 }
  );

  // Not pressed
  let out = button.evaluate();
  console.log(`Button NOT pressed, input 1: output = ${out[0]}`); // expect 'x'

  // Pressed
  button.pressButton();
  out = button.evaluate();
  console.log(`Button PRESSED, input 1: output = ${out[0]}`); // expect 1

  // Change input to 0 while pressed
  inputPin.setLogicValue(0);
  out = button.evaluate();
  console.log(`Button PRESSED, input 0: output = ${out[0]}`); // expect 0

  // Release
  button.releaseButton();
  out = button.evaluate();
  console.log(`Button NOT pressed, input 0: output = ${out[0]}`); // expect 'x'
}

function ClockTest() {
  console.log("\nTesting Clock:\n");
  const outputPin = new Pin([0, 0, 0, 0], "output");
  const clock = new Clock(
    "Clock",
    [],
    [outputPin],
    "Inputs",
    2, // 2 Hz for test
    { x: 0, y: 0, width: 40, height: 20 }
  );

  // Initial state
  let out = clock.evaluate();
  console.log(`Clock initial: output = ${out[0]}`); // expect 0

  // Start clock, check output at intervals to see both 0 and 1
  clock.start();
  setTimeout(() => {
    out = clock.evaluate();
    console.log(`Clock after 300ms: output = ${out[0]}`); // should be 1
  }, 300);
  setTimeout(() => {
    out = clock.evaluate();
    console.log(`Clock after 600ms: output = ${out[0]}`); // should be 0
  }, 600);
  setTimeout(() => {
    out = clock.evaluate();
    console.log(`Clock after 900ms: output = ${out[0]}`); // should be 1
    clock.stop();
    clock.reset();
    out = clock.evaluate();
    console.log(`Clock after reset: output = ${out[0]}`); // expect 0
  }, 900);
}

(function () {
  // Run input tests
  ToggleSwitchTest();
  PushButtonTest();
})();

// OUTPUT TESTS
import { LEDIndicator } from "@/simulator/digital/typeClasses";

function LEDIndicatorTest() {
  console.log("\nTesting LEDIndicator:\n");
  const inputPin = new Pin([0, 0, 0, 0], "input");
  const led = new LEDIndicator(
    "LED Indicator",
    [inputPin],
    [],
    "Outputs & Probes",
    { x: 0, y: 0, width: 40, height: 20 }
  );

  // Test input 0
  inputPin.setLogicValue(0);
  let out = led.evaluate();
  console.log(`LED with input 0: output = ${out[0]}`); // expect 0

  // Test input 1
  inputPin.setLogicValue(1);
  out = led.evaluate();
  console.log(`LED with input 1: output = ${out[0]}`); // expect 1
}

(function () {
  LEDIndicatorTest();
})();

// TEST FOR CONSTANTS AND POWER
import { VCC, GND } from "@/simulator/digital/typeClasses";

function VCCGNDTest() {
  console.log("\nTesting VCC and GND:\n");

  // Test VCC
  const vccOutputPin = new Pin([0, 0, 0, 0], "output");
  const vcc = new VCC("VCC", [], [vccOutputPin], "Constants & Power", {
    x: 0,
    y: 0,
    width: 40,
    height: 20,
  });
  let out = vcc.evaluate();
  console.log(`VCC output: ${out[0]}`); // expect 1

  // Test GND
  const gndOutputPin = new Pin([0, 0, 0, 0], "output");
  const gnd = new GND("GND", [], [gndOutputPin], "Constants & Power", {
    x: 0,
    y: 0,
    width: 40,
    height: 20,
  });
  out = gnd.evaluate();
  console.log(`GND output: ${out[0]}`); // expect 0
}

(function () {
  VCCGNDTest();
})();

// CLOCK TEST LAST BCZ IT USES ASYNC TIMEOUTS
(function () {
  ClockTest();
})();
