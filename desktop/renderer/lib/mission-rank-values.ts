import type { MissionFinalRankLabel } from '@/lib/mission-rank-requirements';

/** Integer codes serialized by ULTRAKILL in RankData.ranks. */
export const RANK_NONE = -1;
export const RANK_D = 0;
export const RANK_C = 1;
export const RANK_B = 2;
export const RANK_A = 3;
export const RANK_S = 4;
export const RANK_P = 12;

export type MissionRankValue =
	| typeof RANK_NONE
	| typeof RANK_D
	| typeof RANK_C
	| typeof RANK_B
	| typeof RANK_A
	| typeof RANK_S
	| typeof RANK_P;
export type MissionRankDisplayLabel = MissionFinalRankLabel | '-';

export const MISSION_RANK_VALUE_BY_LABEL: Readonly<
	Record<MissionFinalRankLabel, MissionRankValue>
> = {
	D: RANK_D,
	C: RANK_C,
	B: RANK_B,
	A: RANK_A,
	S: RANK_S,
	P: RANK_P,
};

export function getMissionRankDisplayLabel(
	rank: number | null | undefined,
	majorAssistsEnabled = false,
): MissionRankDisplayLabel {
	if (rank === RANK_P) {
		return majorAssistsEnabled ? 'S' : 'P';
	}

	switch (rank) {
		case RANK_S:
			return 'S';
		case RANK_A:
			return 'A';
		case RANK_B:
			return 'B';
		case RANK_C:
			return 'C';
		case RANK_D:
			return 'D';
		case RANK_NONE:
		default:
			return '-';
	}
}
