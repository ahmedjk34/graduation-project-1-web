//This file contains comprehensive tests for the digital simulator components
// Tests both Combinational Logic (AND, OR, NOT, NAND, NOR, XOR, XNOR, Buffer)
// and Sequential Logic (Flip-flops, counters) components
// Tests will be written with AI ;)

import {
  AndGate,
  NotGate,
  OrGate,
  Buffer,
  NAndGate,
  NORGate,
  XORGate,
  XNORGate,
  DFlipFlop,
  TFlipFlop,
  JKFlipFlop,
  UpDownBCDCounter,
  Pin
} from "@/simulator/digital/typeClasses";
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

function BufferTest() {
  console.log("\nTesting Buffer:\n");

  const inputPin = new Pin([0, 0, 0, 0], "input");
  const outputPin = new Pin([0, 0, 0, 0], "output");
  const buffer = new Buffer(
    "Buffer",
    [inputPin],
    [outputPin],
    "Combinational Logic",
    { x: 50, y: 50, width: 60, height: 40 }
  );

  // Test both input values: 0 and 1
  for (let input = 0; input <= 1; input++) {
    inputPin.setLogicValue(input as any);
    const output = buffer.evaluate();
    console.log(`Buffer: input ${input} = output ${output[0]}`);
  }
}

function NANDGateTest() {
  console.log("\nTesting NAND Gate with all input combinations:\n");

  const inputPin1 = new Pin([0, 0, 0, 0], "input");
  const inputPin2 = new Pin([0, 0, 0, 0], "input");
  const outputPin = new Pin([0, 0, 0, 0], "output");
  const nandGate = new NAndGate(
    "NAND Gate",
    [inputPin1, inputPin2],
    [outputPin],
    "Combinational Logic",
    { x: 50, y: 50, width: 60, height: 40 }
  );

  // Test all 4 combinations: [0,0], [0,1], [1,0], [1,1]
  for (let input1 = 0; input1 <= 1; input1++) {
    for (let input2 = 0; input2 <= 1; input2++) {
      inputPin1.setLogicValue(input1 as any);
      inputPin2.setLogicValue(input2 as any);
      const output = nandGate.evaluate();
      console.log(`NAND Gate: ${input1} NAND ${input2} = ${output[0]}`);
    }
  }
}

function NORGateTest() {
  console.log("\nTesting NOR Gate with all input combinations:\n");

  const inputPin1 = new Pin([0, 0, 0, 0], "input");
  const inputPin2 = new Pin([0, 0, 0, 0], "input");
  const outputPin = new Pin([0, 0, 0, 0], "output");
  const norGate = new NORGate(
    "NOR Gate",
    [inputPin1, inputPin2],
    [outputPin],
    "Combinational Logic",
    { x: 50, y: 50, width: 60, height: 40 }
  );

  // Test all 4 combinations: [0,0], [0,1], [1,0], [1,1]
  for (let input1 = 0; input1 <= 1; input1++) {
    for (let input2 = 0; input2 <= 1; input2++) {
      inputPin1.setLogicValue(input1 as any);
      inputPin2.setLogicValue(input2 as any);
      const output = norGate.evaluate();
      console.log(`NOR Gate: ${input1} NOR ${input2} = ${output[0]}`);
    }
  }
}

function XORGateTest() {
  console.log("\nTesting XOR Gate with all input combinations:\n");

  const inputPin1 = new Pin([0, 0, 0, 0], "input");
  const inputPin2 = new Pin([0, 0, 0, 0], "input");
  const outputPin = new Pin([0, 0, 0, 0], "output");
  const xorGate = new XORGate(
    "XOR Gate",
    [inputPin1, inputPin2],
    [outputPin],
    "Combinational Logic",
    { x: 50, y: 50, width: 60, height: 40 }
  );

  // Test all 4 combinations: [0,0], [0,1], [1,0], [1,1]
  for (let input1 = 0; input1 <= 1; input1++) {
    for (let input2 = 0; input2 <= 1; input2++) {
      inputPin1.setLogicValue(input1 as any);
      inputPin2.setLogicValue(input2 as any);
      const output = xorGate.evaluate();
      console.log(`XOR Gate: ${input1} XOR ${input2} = ${output[0]}`);
    }
  }
}

function XNORGateTest() {
  console.log("\nTesting XNOR Gate with all input combinations:\n");

  const inputPin1 = new Pin([0, 0, 0, 0], "input");
  const inputPin2 = new Pin([0, 0, 0, 0], "input");
  const outputPin = new Pin([0, 0, 0, 0], "output");
  const xnorGate = new XNORGate(
    "XNOR Gate",
    [inputPin1, inputPin2],
    [outputPin],
    "Combinational Logic",
    { x: 50, y: 50, width: 60, height: 40 }
  );

  // Test all 4 combinations: [0,0], [0,1], [1,0], [1,1]
  for (let input1 = 0; input1 <= 1; input1++) {
    for (let input2 = 0; input2 <= 1; input2++) {
      inputPin1.setLogicValue(input1 as any);
      inputPin2.setLogicValue(input2 as any);
      const output = xnorGate.evaluate();
      console.log(`XNOR Gate: ${input1} XNOR ${input2} = ${output[0]}`);
    }
  }
}

function DFlipFlopTest() {
  console.log("\nTesting D Flip-Flop:\n");

  const dPin = new Pin([0, 0, 0, 0], "input");
  const clkPin = new Pin([0, 0, 0, 0], "input");
  const qPin = new Pin([0, 0, 0, 0], "output");

  const dff = new DFlipFlop(
    "D Flip-Flop",
    [dPin, clkPin],
    [qPin],
    "Sequential Logic",
    { x: 50, y: 50, width: 80, height: 60 }
  );

  // Initial state - CLK is "x" (default), D is "x"
  let result = dff.evaluate();
  console.log(`Initial (D=${dPin.getLogicValue()}, CLK=${clkPin.getLogicValue()}): Q=${result[0]}`); // expect 0

  // Set D=1, CLK still "x" (no edge)
  dPin.setLogicValue(1);
  result = dff.evaluate();
  console.log(`D=1, CLK=${clkPin.getLogicValue()}: Q=${result[0]}`); // expect 0 (no change)

  // Set CLK=0 (baseline)
  clkPin.setLogicValue(0);
  result = dff.evaluate();
  console.log(`D=1, CLK=0: Q=${result[0]}`); // expect 0 (no edge yet)

  // Rising edge: CLK from 0 to 1 with D=1
  clkPin.setLogicValue(1);
  result = dff.evaluate();
  console.log(`D=1, CLK↑ (0→1): Q=${result[0]}`); // expect 1

  // Set D=0, CLK still 1 (no edge)
  dPin.setLogicValue(0);
  result = dff.evaluate();
  console.log(`D=0, CLK=1: Q=${result[0]}`); // expect 1 (hold)

  // Another rising edge: CLK from 0 to 1 with D=0
  clkPin.setLogicValue(0); // falling edge
  result = dff.evaluate(); // no change yet
  clkPin.setLogicValue(1); // rising edge
  result = dff.evaluate();
  console.log(`D=0, CLK↑ (0→1): Q=${result[0]}`); // expect 0
}

function TFlipFlopTest() {
  console.log("\nTesting T Flip-Flop:\n");

  const tPin = new Pin([0, 0, 0, 0], "input");
  const clkPin = new Pin([0, 0, 0, 0], "input");
  const qPin = new Pin([0, 0, 0, 0], "output");

  const tff = new TFlipFlop(
    "T Flip-Flop",
    [tPin, clkPin],
    [qPin],
    "Sequential Logic",
    { x: 50, y: 50, width: 80, height: 60 }
  );

  // Initial state (CLK=0)
  let result = tff.evaluate();
  console.log(`Initial Q: ${result[0]}`); // expect 0

  // T=0 (hold), rising edge: CLK from 0 to 1
  tPin.setLogicValue(0);
  clkPin.setLogicValue(1);
  result = tff.evaluate();
  console.log(`T=0, CLK↑ (0→1): Q=${result[0]}`); // expect 0 (hold)

  // T=1 (toggle), rising edge: CLK from 0 to 1
  tPin.setLogicValue(1);
  clkPin.setLogicValue(0); // falling edge
  result = tff.evaluate(); // no change yet
  clkPin.setLogicValue(1); // rising edge
  result = tff.evaluate();
  console.log(`T=1, CLK↑ (0→1): Q=${result[0]}`); // expect 1 (toggle)

  // T=1 again (toggle), rising edge: CLK from 0 to 1
  clkPin.setLogicValue(0); // falling edge
  result = tff.evaluate(); // no change yet
  clkPin.setLogicValue(1); // rising edge
  result = tff.evaluate();
  console.log(`T=1, CLK↑ (0→1): Q=${result[0]}`); // expect 0 (toggle back)
}

function JKFlipFlopTest() {
  console.log("\nTesting JK Flip-Flop:\n");

  const jPin = new Pin([0, 0, 0, 0], "input");
  const kPin = new Pin([0, 0, 0, 0], "input");
  const clkPin = new Pin([0, 0, 0, 0], "input");
  const qPin = new Pin([0, 0, 0, 0], "output");

  const jkff = new JKFlipFlop(
    "JK Flip-Flop",
    [jPin, kPin, clkPin],
    [qPin],
    "Sequential Logic",
    { x: 50, y: 50, width: 80, height: 60 }
  );

  // Initial state (CLK=0)
  let result = jkff.evaluate();
  console.log(`Initial Q: ${result[0]}`); // expect 0

  // J=0, K=0 (hold), rising edge: CLK from 0 to 1
  jPin.setLogicValue(0);
  kPin.setLogicValue(0);
  clkPin.setLogicValue(1);
  result = jkff.evaluate();
  console.log(`J=0,K=0,CLK↑ (0→1): Q=${result[0]}`); // expect 0 (hold)

  // J=0, K=1 (reset), rising edge: CLK from 0 to 1
  kPin.setLogicValue(1);
  clkPin.setLogicValue(0); // falling edge
  result = jkff.evaluate(); // no change yet
  clkPin.setLogicValue(1); // rising edge
  result = jkff.evaluate();
  console.log(`J=0,K=1,CLK↑ (0→1): Q=${result[0]}`); // expect 0 (reset)

  // J=1, K=0 (set), rising edge: CLK from 0 to 1
  jPin.setLogicValue(1);
  kPin.setLogicValue(0);
  clkPin.setLogicValue(0); // falling edge
  result = jkff.evaluate(); // no change yet
  clkPin.setLogicValue(1); // rising edge
  result = jkff.evaluate();
  console.log(`J=1,K=0,CLK↑ (0→1): Q=${result[0]}`); // expect 1 (set)

  // J=1, K=1 (toggle), rising edge: CLK from 0 to 1
  kPin.setLogicValue(1);
  clkPin.setLogicValue(0); // falling edge
  result = jkff.evaluate(); // no change yet
  clkPin.setLogicValue(1); // rising edge
  result = jkff.evaluate();
  console.log(`J=1,K=1,CLK↑ (0→1): Q=${result[0]}`); // expect 0 (toggle)
}

function BCDCounterTest() {
  console.log("\nTesting BCD Counter:\n");

  const clkPin = new Pin([0, 0, 0, 0], "input");
  const dirPin = new Pin([0, 0, 0, 0], "input"); // 1=up, 0=down
  const resetPin = new Pin([0, 0, 0, 0], "input"); // active low

  const outputPins = Array.from({ length: 4 }, () =>
    new Pin([0, 0, 0, 0], "output")
  );

  const counter = new UpDownBCDCounter(
    "BCD Counter",
    [clkPin, dirPin, resetPin],
    outputPins,
    "Sequential Logic",
    { x: 50, y: 50, width: 100, height: 60 }
  );

  // Initial state (CLK=0, RESET=1, DIR=1)
  dirPin.setLogicValue(1); // count up
  resetPin.setLogicValue(1); // no reset
  let result = counter.evaluate();
  const binaryStr = result.slice().reverse().join(''); // MSB first for display
  console.log(`Initial: ${binaryStr} (${parseInt(binaryStr, 2)})`); // expect 0000

  // Reset (active low)
  resetPin.setLogicValue(0); // active low reset
  result = counter.evaluate();
  const resetStr = result.slice().reverse().join('');
  console.log(`Reset: ${resetStr} (${parseInt(resetStr, 2)})`); // expect 0000

  // Count up: trigger rising edges
  resetPin.setLogicValue(1); // disable reset

  console.log("\nCounting up:");
  for (let i = 0; i < 12; i++) {
    // Rising edge: CLK from 0 to 1
    clkPin.setLogicValue(0); // ensure we're at 0 first
    result = counter.evaluate(); // no change yet
    clkPin.setLogicValue(1); // rising edge
    result = counter.evaluate();
    const countStr = result.slice().reverse().join('');
    console.log(`Count ${i}: ${countStr} (${parseInt(countStr, 2)})`);
  }

  // Test count down
  console.log("\nCounting down (DIR=0):");
  dirPin.setLogicValue(0); // count down

  for (let i = 0; i < 5; i++) {
    // Rising edge: CLK from 0 to 1
    clkPin.setLogicValue(0); // ensure we're at 0 first
    result = counter.evaluate(); // no change yet
    clkPin.setLogicValue(1); // rising edge
    result = counter.evaluate();
    const downStr = result.slice().reverse().join('');
    console.log(`Count down ${i}: ${downStr} (${parseInt(downStr, 2)})`);
  }
}

//run the tests on file with npx tsx src/smoke-test/digitalSim.ts
(function () {
  // Combinational Logic Tests
  AndGateTest();
  OrGateTest();
  NotGateTest();
  BufferTest();
  NANDGateTest();
  NORGateTest();
  XORGateTest();
  XNORGateTest();

  // Sequential Logic Tests
  DFlipFlopTest();
  TFlipFlopTest();
  JKFlipFlopTest();
  BCDCounterTest();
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
    "Sources",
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
    "Sources",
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
    "Sources",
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
  const vcc = new VCC("VCC", [], [vccOutputPin], "Sources", {
    x: 0,
    y: 0,
    width: 40,
    height: 20,
  });
  let out = vcc.evaluate();
  console.log(`VCC output: ${out[0]}`); // expect 1

  // Test GND
  const gndOutputPin = new Pin([0, 0, 0, 0], "output");
  const gnd = new GND("GND", [], [gndOutputPin], "Sources", {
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
