import test from 'node:test';
import assert from 'node:assert/strict';
import { detectIntent } from './agent.js';
test('detects opt-out intent',()=>assert.equal(detectIntent('Please stop messaging me'),'opt_out'));
test('detects unauthorised discount requests',()=>assert.equal(detectIntent('Can you give me a discount?'),'discount_objection'));
test('detects competitor comparisons',()=>assert.equal(detectIntent('How does this compare to another brand?'),'competitor_comparison'));
test('detects explicit human handoff',()=>assert.equal(detectIntent('I want to talk to a human'),'human_handoff'));
test('detects product pricing',()=>assert.equal(detectIntent('How much do chia seeds cost?'),'pricing'));
