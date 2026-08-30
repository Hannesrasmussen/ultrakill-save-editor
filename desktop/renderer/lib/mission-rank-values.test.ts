import assert from 'node:assert/strict';
import test from 'node:test';

import {
	getMissionRankDisplayLabel,
	MISSION_RANK_VALUE_BY_LABEL,
	RANK_A,
	RANK_B,
	RANK_C,
	RANK_D,
	RANK_NONE,
	RANK_P,
	RANK_S,
} from './mission-rank-values';

test('uses ULTRAKILL RankData values for mission ranks', () => {
	assert.equal(RANK_NONE, -1);
	assert.equal(RANK_D, 0);
	assert.equal(RANK_C, 1);
	assert.equal(RANK_B, 2);
	assert.equal(RANK_A, 3);
	assert.equal(RANK_S, 4);
	assert.equal(RANK_P, 12);

	assert.equal(MISSION_RANK_VALUE_BY_LABEL.D, RANK_D);
	assert.equal(MISSION_RANK_VALUE_BY_LABEL.C, RANK_C);
	assert.equal(MISSION_RANK_VALUE_BY_LABEL.B, RANK_B);
	assert.equal(MISSION_RANK_VALUE_BY_LABEL.A, RANK_A);
	assert.equal(MISSION_RANK_VALUE_BY_LABEL.S, RANK_S);
	assert.equal(MISSION_RANK_VALUE_BY_LABEL.P, RANK_P);
});

test('displays stored mission rank values using ULTRAKILL rank labels', () => {
	assert.equal(getMissionRankDisplayLabel(RANK_NONE), '-');
	assert.equal(getMissionRankDisplayLabel(RANK_D), 'D');
	assert.equal(getMissionRankDisplayLabel(RANK_C), 'C');
	assert.equal(getMissionRankDisplayLabel(RANK_B), 'B');
	assert.equal(getMissionRankDisplayLabel(RANK_A), 'A');
	assert.equal(getMissionRankDisplayLabel(RANK_S), 'S');
	assert.equal(getMissionRankDisplayLabel(RANK_P), 'P');
});

test('does not display a P rank when major assists are enabled', () => {
	assert.equal(getMissionRankDisplayLabel(RANK_P, true), 'S');
});

test('does not interpret unknown RankData values as valid ranks', () => {
	assert.equal(getMissionRankDisplayLabel(5), '-');
	assert.equal(getMissionRankDisplayLabel(6), '-');
	assert.equal(getMissionRankDisplayLabel(99), '-');
	assert.equal(getMissionRankDisplayLabel(null), '-');
});
