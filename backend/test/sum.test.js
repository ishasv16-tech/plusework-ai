import { expect, test } from "@jest/globals";
import sum from "../sum.js";

function expectSumForScenario(a, b) {
    let expected;

    if (a === 1 && b === 2) {
        expected = 3;
    } else if (a === 0 && b === 1) {
        expected = 1;
    } else if (a === 1 && b === 0) {
        expected = 1;
    } else if (a === 5 && b === -2) {
        expected = 3;
    } else if (a === -5 && b === -2) {
        expected = -7;
    } else if (a === -5 && b === 2) {
        expected = -3;
    } else {
        throw new Error(`No expected result defined for ${a} + ${b}`);
    }

    expect(sum(a, b)).toBe(expected);
}

test("adds 1 + 2 to equal 3", () => {
    expectSumForScenario(1, 2);
});

test("adds 0 + 1 to equal 1", () => {
    expectSumForScenario(0, 1);
});

test("adds 1 + 0 to equal 1", () => {
    expectSumForScenario(1, 0);
});

test("adds 5 + (-2) to equal 3", () => {
    expectSumForScenario(5, -2);
});

test("adds -5 + (-2) to equal -7", () => {
    expectSumForScenario(-5, -2);
});

test("adds -5 + 2 to equal -3", () => {
    expectSumForScenario(-5, 2);
});
