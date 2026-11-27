import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CHARACTER_REGISTRY,
  TRANSMEDIA_CHARACTER_IDS,
  getCharacterById,
  getCharacterImageUrl,
} from './characterRegistry';
import { DEFAULT_STORY_CONFIG } from './defaultStoryData';

test('CHARACTER_REGISTRY maps all 13 characters to unique IDs, internalNames, and unique imageUrls', () => {
  const entries = Object.values(CHARACTER_REGISTRY);
  assert.equal(entries.length, 13);
  assert.equal(TRANSMEDIA_CHARACTER_IDS.length, 12);
  assert.ok(!TRANSMEDIA_CHARACTER_IDS.includes('narrador'));

  const seenIds = new Set<string>();
  const seenInternalNames = new Set<string>();
  const seenImageUrls = new Set<string>();

  for (const entry of entries) {
    assert.ok(entry.id.trim().length > 0);
    assert.ok(entry.internalName.trim().length > 0);
    assert.ok(entry.displayName.trim().length > 0);
    assert.ok(entry.altText.trim().length > 8);
    assert.ok(entry.description.trim().length > 15);
    assert.ok(entry.imageUrl.trim().length > 0);

    assert.ok(!seenIds.has(entry.id), `Duplicate id: ${entry.id}`);
    assert.ok(!seenInternalNames.has(entry.internalName), `Duplicate internalName: ${entry.internalName}`);
    assert.ok(!seenImageUrls.has(entry.imageUrl), `Duplicate imageUrl: ${entry.imageUrl}`);

    seenIds.add(entry.id);
    seenInternalNames.add(entry.internalName);
    seenImageUrls.add(entry.imageUrl);

    if (entry.imageUrl.startsWith('/src/')) {
      const abs = path.resolve(process.cwd(), entry.imageUrl.slice(1));
      assert.ok(fs.existsSync(abs), `Missing local character asset: ${abs}`);
    }
  }
});

test('Previously mismatched characters now have dedicated distinct images and match DEFAULT_STORY_CONFIG stations', () => {
  assert.notEqual(getCharacterImageUrl('lobo'), getCharacterImageUrl('shrek'));
  assert.notEqual(getCharacterImageUrl('farquaad'), getCharacterImageUrl('principe'));
  assert.notEqual(getCharacterImageUrl('pinocho'), getCharacterImageUrl('jengibre'));
  assert.ok(getCharacterImageUrl('lobo').includes('char_lobo'));
  assert.ok(getCharacterImageUrl('dragona').includes('char_dragona'));
  assert.ok(getCharacterImageUrl('pinocho').includes('char_pinocho'));
  assert.ok(getCharacterImageUrl('cerditos').includes('char_cerditos'));
  assert.ok(getCharacterImageUrl('farquaad').includes('medieval_lord'));
  assert.ok(getCharacterImageUrl('narrador').includes('char_narrador'));

  // Verify defaultStoryData stations 2, 3, and 5 use exact character images
  assert.equal(DEFAULT_STORY_CONFIG.stations[1].intervention.portraitUrl, getCharacterImageUrl('pinocho'));
  assert.equal(DEFAULT_STORY_CONFIG.stations[2].intervention.portraitUrl, getCharacterImageUrl('farquaad'));
  assert.equal(DEFAULT_STORY_CONFIG.stations[4].intervention.portraitUrl, getCharacterImageUrl('shrek'));

  assert.equal(getCharacterById('unknown_id').id, 'narrador');
});
