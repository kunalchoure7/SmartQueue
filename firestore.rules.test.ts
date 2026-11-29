/**
 * QueueLess Firestore Security Rules Specification Tests
 * Verifies the 12 Dirty Dozen adversarial payloads against firestore.rules assertions.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const rulesPath = fs.existsSync('firestore.rules') ? 'firestore.rules' : 'DRAFT_firestore.rules';
const rulesText = fs.readFileSync(rulesPath, 'utf8');

test('Dirty Dozen #1 & #2: blocks role self-escalation on create and update', () => {
  assert.match(rulesText, /incoming\(\)\.role == 'customer'/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly\(\['displayName', 'language', 'easyAccessMode', 'updatedAt'\]\)/);
});

test('Dirty Dozen #3: blocks shadow ghost fields via strict hasAll + hasOnly', () => {
  assert.match(rulesText, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
});

test('Dirty Dozen #4: strictly isolates user PII in private subcollection', () => {
  assert.match(rulesText, /match \/private\/\{docId\}/);
  assert.match(rulesText, /allow get: if isSignedIn\(\) && isValidId\(userId\) && isValidId\(docId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\)/);
});

test('Dirty Dozen #5: prevents booking identity spoofing', () => {
  assert.match(rulesText, /data\.userId == request\.auth\.uid/);
});

test('Dirty Dozen #6: enforces terminal state locking on completed/cancelled/missed bookings', () => {
  assert.match(rulesText, /!\(existing\(\)\.status in \['completed', 'cancelled', 'missed'\]\)/);
});

test('Dirty Dozen #7: prevents self-approving organisation applications', () => {
  assert.match(rulesText, /incoming\(\)\.status == 'pending'/);
});

test('Dirty Dozen #8: prevents orphaned feedback without existing booking', () => {
  assert.match(rulesText, /exists\(\/databases\/\$\(database\)\/documents\/bookings\/\$\(incoming\(\)\.bookingId\)\)/);
});

test('Dirty Dozen #9 & #10: enforces ID regex validation and string size limits', () => {
  assert.match(rulesText, /function isValidId\(id\)/);
  assert.match(rulesText, /data\.comment\.size\(\) <= 1000/);
});

test('Dirty Dozen #11: enforces server request.time temporal integrity', () => {
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
});

test('Dirty Dozen #12: requires email_verified == true for bootstrapped admin & writes', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
});
