import test from 'node:test';
import assert from 'node:assert/strict';
import { isIsoDate, parseMoney, validateBudget, validateGoal, validateTransaction } from '../src/utils/validation.ts';

test('parses Brazilian decimal input without accepting malformed precision', () => {
  assert.equal(parseMoney('1.234,56'), null);
  assert.equal(parseMoney('1234,56'), 1234.56);
  assert.equal(parseMoney('10.00'), 10);
  assert.equal(parseMoney('10,999'), null);
  assert.equal(parseMoney('0'), null);
});

test('validates dates and goal, budget and transaction forms', () => {
  assert.equal(isIsoDate('2026-02-28'), true);
  assert.equal(isIsoDate('2026-02-30'), false);
  assert.equal(validateGoal('Viagem', '5000,00', ''), null);
  assert.notEqual(validateGoal('X', '5000,00', ''), null);
  assert.equal(validateBudget(7, '250,50'), null);
  assert.notEqual(validateBudget(null, '250,50'), null);
  assert.equal(validateTransaction('Mercado', '98,90', '2026-05-10', 3), null);
  assert.notEqual(validateTransaction('Mercado', '98,90', '2026-02-30', 3), null);
});
