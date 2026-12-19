import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

describe('Firestore security rules & blueprint invariants', () => {
  const rulesText = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
    firestore: Record<string, unknown>;
  };

  it('includes global default-deny catch-all at root', () => {
    expect(rulesText).toContain('match /{document=**}');
    expect(rulesText).toContain('allow read, write: if false;');
  });

  it('secures every collection path declared in firebase-blueprint.json', () => {
    const paths = Object.keys(blueprint.firestore);
    expect(paths.length).toBeGreaterThanOrEqual(18);

    const expectedMatchers = [
      'match /users/{userId}',
      'match /favorites/{favoriteId}',
      'match /cities/{cityId}',
      'match /equipment/{equipmentId}',
      'match /photos/{photoId}',
      'match /bookings/{bookingId}',
      'match /chats/{bookingId}/messages/{messageId}',
      'match /reviews/{reviewId}',
      'match /notifications/{notificationId}',
      'match /verifications/{userId}',
      'match /kycRequests/{userId}',
      'match /verifiedOwners/{userId}',
      'match /reports/{reportId}',
      'match /disputes/{disputeId}',
      'match /contactMessages/{messageId}',
      'match /auditLogs/{logId}',
      'match /aiUsage/{usageId}',
      'match /aiFeedback/{feedbackId}',
      'match /meta/{docId}',
    ];

    for (const matcher of expectedMatchers) {
      expect(rulesText).toContain(matcher);
    }
  });

  it('enforces PII isolation on users and immutable auditLogs', () => {
    const usersSection = rulesText.slice(
      rulesText.indexOf('match /users/{userId}'),
      rulesText.indexOf('match /favorites/{favoriteId}')
    );
    expect(usersSection).not.toMatch(/allow\s+(read|get)\s*:\s*if\s+isSignedIn\(\)\s*;/);
    expect(usersSection).toContain('allow get: if isSignedIn() && (request.auth.uid == userId || isAdmin() || isFounder());');
    expect(rulesText).toContain('match /auditLogs/{logId}');
    expect(rulesText).toContain('allow update, delete: if false;');
  });

  it('enforces Spark PhotoStore size limits and max 5 photos per listing', () => {
    expect(rulesText).toContain('incoming().dataUrl.size() <= 450000');
    expect(rulesText).toContain('incoming().order < 5');
  });

  it('enforces verified email bootstrap founder rule and blocks arbitrary self-escalation', () => {
    expect(rulesText).toContain('function isBootstrapFounder()');
    expect(rulesText).toContain('request.auth.token.email_verified == true');
    const usersSection = rulesText.slice(
      rulesText.indexOf('match /users/{userId}'),
      rulesText.indexOf('match /favorites/{favoriteId}')
    );
    expect(usersSection).toContain("incoming().role == 'founder' && isBootstrapFounder()");
    expect(usersSection).toContain("existing().role == 'user'");
    expect(usersSection).toContain("incoming().role in ['user', 'admin']");
  });
});
