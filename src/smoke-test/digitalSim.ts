//This fill will literaly be the simplest and straight forward way of testing the digital simulator functionalities as we build it
// Yes, tests will be written with AI ;)

import { AndGate, NotGate, OrGate, Pin } from "@/simulator/typeClasses";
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
