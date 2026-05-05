import { computed, ref, watch } from 'vue';

import { loadedSave } from '@/lib/app-state';
import {
	type MissionFinalRankLabel,
	getMissionRankFromStatRanks,
	getMissionStatRank,
	getMissionStatValueForRank,
	getMissionStatsForRank,
	type MissionStatCategory,
	type MissionStatRankLabel,
} from '@/lib/mission-rank-requirements';
import {
	getKnownEncoreMissions,
	getKnownPrimaryMissions,
	getKnownPrimeMissions,
	getKnownSecretMissions,
	getMissionByFileName,
	type SecretMissionDefinition,
	type UltrakillMissionDefinition,
} from '@/lib/mission-registry';
import { ALL_DIFFICULTIES_ID } from '@/lib/difficulty-registry';
import type { QuickMissionRank } from '@/components/save/mission-panel-types';
import type {
	DecodedMissionProgress,
	MissionStat,
	SecretMissionEntry,
	MissionEntry,
} from '@/lib/mission-editor-types';

type GeneralProgress = Record<string, unknown>;
const DIFFICULTY_SLOT_COUNT = 6;
const RANK_VALUE_BY_QUICK_LABEL: Record<QuickMissionRank, number> = {
	D: 0,
	C: 1,
	B: 2,
	A: 3,
	P: 12,
};
const RANK_VALUE_BY_FINAL_LABEL: Record<MissionFinalRankLabel, number> = {
	D: 0,
	C: 1,
	B: 2,
	A: 3,
	S: 4,
	P: 12,
};

export function useMissionEditor(selectedDifficultyId: { value: number }) {
	const editableMissionData = ref<Record<string, DecodedMissionProgress>>({});
	const originalMissionData = ref<Record<string, DecodedMissionProgress>>({});

	const editableSecretMissionValues = ref<number[]>([]);
	const originalSecretMissionValues = ref<number[]>([]);

	function createDefaultMissionProgress(
		levelId: number,
	): DecodedMissionProgress {
		return {
			ranks: [-1, -1, -1, -1, -1, -1],
			secretsAmount: 0,
			secretsFound: [],
			challenge: false,
			levelNumber: levelId,
			majorAssists: [false, false, false, false, false, false],
			stats: [null, null, null, null, null, null],
		};
	}

	function cloneMissionProgress(
		data: DecodedMissionProgress,
	): DecodedMissionProgress {
		return {
			...data,
			ranks: data.ranks ? [...data.ranks] : undefined,
			secretsAmount: data.secretsAmount ?? 0,
			secretsFound: data.secretsFound ? [...data.secretsFound] : [],
			challenge: data.challenge ?? false,
			levelNumber: data.levelNumber,
			majorAssists: data.majorAssists ? [...data.majorAssists] : undefined,
			stats: data.stats
				? data.stats.map((stat) => (stat ? { ...stat } : null))
				: undefined,
		};
	}

	function normalizeRanks(ranks: number[] | undefined): number[] {
		const normalized = ranks ? [...ranks] : [];

		while (normalized.length < DIFFICULTY_SLOT_COUNT) {
			normalized.push(-1);
		}

		return normalized;
	}

	function normalizeMajorAssists(
		majorAssists: boolean[] | undefined,
	): boolean[] {
		const normalized = majorAssists ? [...majorAssists] : [];

		while (normalized.length < DIFFICULTY_SLOT_COUNT) {
			normalized.push(false);
		}

		return normalized;
	}

	function normalizeStats(
		stats: Array<MissionStat | null> | undefined,
	): Array<MissionStat | null> {
		const normalized = stats
			? stats.map((stat) => (stat ? { ...stat } : null))
			: [];

		while (normalized.length < DIFFICULTY_SLOT_COUNT) {
			normalized.push(null);
		}

		return normalized;
	}

	function isValidDifficultySlot(value: number): boolean {
		return value >= 0 && value < DIFFICULTY_SLOT_COUNT;
	}

	function getTargetDifficultySlots(): number[] {
		if (selectedDifficultyId.value === ALL_DIFFICULTIES_ID) {
			return Array.from({ length: DIFFICULTY_SLOT_COUNT }, (_, index) => index);
		}

		return isValidDifficultySlot(selectedDifficultyId.value)
			? [selectedDifficultyId.value]
			: [0];
	}

	function areMissionStatsEqual(
		left: MissionStat | null,
		right: MissionStat | null,
	): boolean {
		if (left === right) {
			return true;
		}

		if (!left || !right) {
			return false;
		}

		return (
			left.time === right.time &&
			left.kills === right.kills &&
			left.style === right.style
		);
	}

	function getDisplayedRank(data: DecodedMissionProgress): number | null {
		const slots = getTargetDifficultySlots();
		const ranks = normalizeRanks(data.ranks);
		const firstValue = ranks[slots[0]] ?? -1;

		return slots.every((slot) => (ranks[slot] ?? -1) === firstValue)
			? firstValue
			: null;
	}

	function getDisplayedStats(data: DecodedMissionProgress): MissionStat | null {
		const slots = getTargetDifficultySlots();
		const stats = normalizeStats(data.stats);
		const firstValue = stats[slots[0]] ?? null;

		return slots.every((slot) =>
			areMissionStatsEqual(stats[slot] ?? null, firstValue),
		)
			? firstValue
			: null;
	}

	function getDisplayedMajorAssist(data: DecodedMissionProgress): boolean {
		const slots = getTargetDifficultySlots();
		const majorAssists = normalizeMajorAssists(data.majorAssists);
		const firstValue = Boolean(majorAssists[slots[0]]);

		return slots.every((slot) => Boolean(majorAssists[slot]) === firstValue)
			? firstValue
			: false;
	}

	function readDifficultyNumericField(
		source: DecodedMissionProgress,
		keys: string[],
		difficultyIndex: number,
	): number {
		const record = source as Record<string, unknown>;

		for (const key of keys) {
			const value = record[key];

			if (typeof value === 'number' && Number.isFinite(value)) {
				return Math.max(0, Math.floor(value));
			}

			if (Array.isArray(value)) {
				const slot = value[difficultyIndex];
				if (typeof slot === 'number' && Number.isFinite(slot)) {
					return Math.max(0, Math.floor(slot));
				}
			}
		}

		return 0;
	}

	function readDifficultyBooleanField(
		source: DecodedMissionProgress,
		keys: string[],
		difficultyIndex: number,
	): boolean {
		const record = source as Record<string, unknown>;

		for (const key of keys) {
			const value = record[key];

			if (typeof value === 'boolean') {
				return value;
			}

			if (typeof value === 'number') {
				return value > 0;
			}

			if (Array.isArray(value)) {
				const slot = value[difficultyIndex];

				if (typeof slot === 'boolean') {
					return slot;
				}

				if (typeof slot === 'number') {
					return slot > 0;
				}
			}
		}

		return false;
	}

	function getCheckpointRestartPenalty(
		source: DecodedMissionProgress,
		difficultyIndex: number,
	): number {
		return readDifficultyNumericField(
			source,
			[
				'checkpointRestarts',
				'checkpointRestartCount',
				'restarts',
				'restartCount',
			],
			difficultyIndex,
		);
	}

	function hasCheatsEnabled(
		source: DecodedMissionProgress,
		difficultyIndex: number,
	): boolean {
		return readDifficultyBooleanField(
			source,
			['cheats', 'cheated', 'cheatsUsed', 'usedCheats', 'isCheated'],
			difficultyIndex,
		);
	}

	function applyMissionRank(
		missionData: DecodedMissionProgress,
		fileName: string,
		rank: QuickMissionRank,
	): DecodedMissionProgress {
		const targetSlots = getTargetDifficultySlots();
		const nextData: DecodedMissionProgress = {
			...missionData,
		};

		const mission = getMissionByFileName(fileName);
		const statRank: MissionStatRankLabel = rank === 'P' ? 'S' : rank;
		const rankStats =
			mission?.isKnown === true
				? getMissionStatsForRank(mission.code, statRank)
				: null;

		if (rankStats) {
			const stats = normalizeStats(missionData.stats);
			for (const slot of targetSlots) {
				stats[slot] = { ...rankStats };
			}
			nextData.stats = stats;
		}

		if (rank === 'P') {
			const majorAssists = normalizeMajorAssists(missionData.majorAssists);
			for (const slot of targetSlots) {
				majorAssists[slot] = false;
			}
			nextData.majorAssists = majorAssists;
		}

		const ranks = normalizeRanks(missionData.ranks);

		if (mission?.isKnown) {
			for (const slot of targetSlots) {
				const derived = getMissionRankFromStats(mission.code, nextData, slot);
				ranks[slot] =
					derived === null ? -1 : RANK_VALUE_BY_FINAL_LABEL[derived];
			}
		} else {
			for (const slot of targetSlots) {
				ranks[slot] = RANK_VALUE_BY_QUICK_LABEL[rank];
			}
		}

		nextData.ranks = ranks;

		return nextData;
	}

	function getMissionRankFromStats(
		code: string,
		missionData: DecodedMissionProgress,
		difficultyIndex: number,
	): MissionFinalRankLabel | null {
		const stats = missionData.stats?.[difficultyIndex] ?? null;

		if (!stats) {
			return null;
		}

		const timeRank = getMissionStatRank(code, 'time', stats.time);
		const killsRank = getMissionStatRank(code, 'kills', stats.kills);
		const styleRank = getMissionStatRank(code, 'style', stats.style);

		if (!timeRank || !killsRank || !styleRank) {
			return null;
		}

		return getMissionRankFromStatRanks(
			{
				time: timeRank,
				kills: killsRank,
				style: styleRank,
			},
			{
				checkpointRestarts: getCheckpointRestartPenalty(
					missionData,
					difficultyIndex,
				),
				majorAssistsEnabled:
					missionData.majorAssists?.[difficultyIndex] ?? false,
				cheatsEnabled: hasCheatsEnabled(missionData, difficultyIndex),
			},
		);
	}

	function serializeMissionProgress(data: DecodedMissionProgress): string {
		return JSON.stringify({
			ranks: data.ranks ?? [],
			secretsAmount: data.secretsAmount ?? 0,
			secretsFound: data.secretsFound ?? [],
			challenge: data.challenge ?? false,
			levelNumber: data.levelNumber ?? null,
			majorAssists: data.majorAssists ?? [],
			stats: data.stats ?? [],
		});
	}

	function getExpectedSecretsAmount(
		fileName: string,
		data: DecodedMissionProgress,
	): number {
		const savedAmount = Math.max(0, data.secretsAmount ?? 0);
		const savedFoundLength = Math.max(0, data.secretsFound?.length ?? 0);
		const knownAmount = getMissionByFileName(fileName)?.secretCount;

		return Math.max(savedAmount, savedFoundLength, knownAmount ?? 0);
	}

	function createSecretsFoundArray(
		fileName: string,
		data: DecodedMissionProgress,
		value: boolean,
	): boolean[] {
		const secretsAmount = getExpectedSecretsAmount(fileName, data);
		return Array.from({ length: secretsAmount }, () => value);
	}

	function getLevelIdFromFileName(fileName: string): number | null {
		const match = /^lvl(\d+)progress\.bepis$/i.exec(fileName);
		if (!match) {
			return null;
		}

		const parsed = Number.parseInt(match[1], 10);
		return Number.isFinite(parsed) ? parsed : null;
	}

	function getDifficultyProgressFileName(difficultyId: number): string {
		return `difficulty${difficultyId}progress.bepis`;
	}

	function markPrimaryMissionUnlocked(
		other: Record<string, unknown>,
		levelId: number,
	): Record<string, unknown> {
		const targetLevelNum = levelId + 1;
		const nextOther = { ...other };

		for (const difficultyId of getTargetDifficultySlots()) {
			const fileName = getDifficultyProgressFileName(difficultyId);
			const current = nextOther[fileName];
			const currentRecord =
				current && typeof current === 'object' && !Array.isArray(current)
					? (current as Record<string, unknown>)
					: {};
			const currentLevelNum =
				typeof currentRecord.levelNum === 'number' ? currentRecord.levelNum : 0;

			nextOther[fileName] = {
				...currentRecord,
				levelNum: Math.max(currentLevelNum, targetLevelNum),
				difficulty:
					typeof currentRecord.difficulty === 'number'
						? currentRecord.difficulty
						: difficultyId,
				primeLevels: Array.isArray(currentRecord.primeLevels)
					? currentRecord.primeLevels
					: [0, 0, 0],
				encores:
					typeof currentRecord.encores === 'number' ? currentRecord.encores : 0,
			};
		}

		return nextOther;
	}

	function decodeSecretMissionState(value: number) {
		if (value >= 2) {
			return {
				unlocked: true,
				completed: true,
			};
		}

		if (value >= 1) {
			return {
				unlocked: true,
				completed: false,
			};
		}

		return {
			unlocked: false,
			completed: false,
		};
	}

	function encodeSecretMissionState(
		unlocked: boolean,
		completed: boolean,
	): number {
		if (completed) {
			return 2;
		}

		if (unlocked) {
			return 1;
		}

		return 0;
	}

	function mutateAllMissionProgress(
		mutator: (
			missionData: DecodedMissionProgress,
			fileName: string,
		) => DecodedMissionProgress,
	) {
		const nextState: Record<string, DecodedMissionProgress> = {};

		for (const [fileName, data] of Object.entries(editableMissionData.value)) {
			nextState[fileName] = mutator(cloneMissionProgress(data), fileName);
		}

		editableMissionData.value = nextState;
	}

	watch(
		loadedSave,
		(save) => {
			if (!save) {
				editableMissionData.value = {};
				originalMissionData.value = {};
				editableSecretMissionValues.value = [];
				originalSecretMissionValues.value = [];
				return;
			}

			const knownMissions = [
				...getKnownPrimaryMissions(),
				...getKnownEncoreMissions(),
				...getKnownPrimeMissions(),
			];

			const loadedMissionFiles = {
				...save.levels,
				...save.special,
			};

			const nextEditableState: Record<string, DecodedMissionProgress> = {};
			const nextOriginalState: Record<string, DecodedMissionProgress> = {};

			for (const mission of knownMissions) {
				const existingData = loadedMissionFiles[mission.fileName] as
					| DecodedMissionProgress
					| undefined;

				const baseData =
					existingData ?? createDefaultMissionProgress(mission.id);

				nextEditableState[mission.fileName] = cloneMissionProgress(baseData);
				nextOriginalState[mission.fileName] = cloneMissionProgress(baseData);
			}

			for (const [fileName, rawData] of Object.entries(loadedMissionFiles)) {
				if (!nextEditableState[fileName]) {
					const cloned = cloneMissionProgress(
						rawData as DecodedMissionProgress,
					);
					nextEditableState[fileName] = cloned;
					nextOriginalState[fileName] = cloneMissionProgress(cloned);
				}
			}

			const general = (save.other['generalprogress.bepis'] ??
				null) as GeneralProgress | null;

			const secretMissionValues = Array.isArray(general?.secretMissions)
				? general.secretMissions.map((value) =>
						typeof value === 'number' ? value : 0,
					)
				: [];

			editableMissionData.value = nextEditableState;
			originalMissionData.value = nextOriginalState;
			editableSecretMissionValues.value = [...secretMissionValues];
			originalSecretMissionValues.value = [...secretMissionValues];
		},
		{ immediate: true },
	);

	const missionEntries = computed<MissionEntry[]>(() => {
		if (!loadedSave.value) {
			return [];
		}

		const knownMissions = [
			...getKnownPrimaryMissions(),
			...getKnownEncoreMissions(),
			...getKnownPrimeMissions(),
		];

		const knownMissionMap = new Map<number, UltrakillMissionDefinition>(
			knownMissions.map((mission) => [mission.id, mission]),
		);

		const loadedMissionFiles = {
			...loadedSave.value.levels,
			...loadedSave.value.special,
		};

		const entriesFromKnownMissions = knownMissions.map((mission) => {
			const existsInSave = Object.hasOwn(loadedMissionFiles, mission.fileName);

			const data =
				editableMissionData.value[mission.fileName] ??
				createDefaultMissionProgress(mission.id);

			const originalData =
				originalMissionData.value[mission.fileName] ??
				createDefaultMissionProgress(mission.id);

			const rank = getDisplayedRank(data);
			const stats = getDisplayedStats(data);
			const majorAssist = getDisplayedMajorAssist(data);
			const secretsFoundCount = data.secretsFound?.filter(Boolean).length ?? 0;
			const secretsAmount = getExpectedSecretsAmount(mission.fileName, data);
			const challengeCompleted = data.challenge ?? false;
			const isModified =
				serializeMissionProgress(data) !==
				serializeMissionProgress(originalData);

			return {
				fileName: mission.fileName,
				mission,
				existsInSave,
				isModified,
				data,
				rank,
				stats,
				majorAssist,
				secretsFoundCount,
				secretsAmount,
				challengeCompleted,
			};
		});

		const unknownExistingEntries = Object.entries(editableMissionData.value)
			.map(([fileName, data]) => {
				const mission = getMissionByFileName(fileName);

				if (!mission || knownMissionMap.has(mission.id)) {
					return null;
				}

				const originalData = originalMissionData.value[fileName] ?? data;
				const rank = getDisplayedRank(data);
				const stats = getDisplayedStats(data);
				const majorAssist = getDisplayedMajorAssist(data);
				const secretsFoundCount =
					data.secretsFound?.filter(Boolean).length ?? 0;
				const secretsAmount = getExpectedSecretsAmount(fileName, data);
				const challengeCompleted = data.challenge ?? false;
				const isModified =
					serializeMissionProgress(data) !==
					serializeMissionProgress(originalData);

				return {
					fileName,
					mission,
					existsInSave: true,
					isModified,
					data,
					rank,
					stats,
					majorAssist,
					secretsFoundCount,
					secretsAmount,
					challengeCompleted,
				};
			})
			.filter((entry): entry is NonNullable<typeof entry> => entry !== null);

		return [...entriesFromKnownMissions, ...unknownExistingEntries].sort(
			(a, b) => {
				const aId = a.mission?.id ?? Number.MAX_SAFE_INTEGER;
				const bId = b.mission?.id ?? Number.MAX_SAFE_INTEGER;
				return aId - bId;
			},
		);
	});

	const secretMissionEntries = computed<SecretMissionEntry[]>(() => {
		const definitions = getKnownSecretMissions();

		return definitions.map((definition: SecretMissionDefinition) => {
			const currentValue =
				editableSecretMissionValues.value[definition.secretIndex] ?? 0;
			const originalValue =
				originalSecretMissionValues.value[definition.secretIndex] ?? 0;

			const state = decodeSecretMissionState(currentValue);

			return {
				code: definition.code,
				name: definition.name,
				group: definition.group,
				groupLabel: definition.groupLabel,
				secretIndex: definition.secretIndex,
				screenshotCandidates: definition.screenshotCandidates,
				stateValue: currentValue,
				unlocked: state.unlocked,
				completed: state.completed,
				isModified: currentValue !== originalValue,
			};
		});
	});

	const modifiedMissionCount = computed(
		() => missionEntries.value.filter((entry) => entry.isModified).length,
	);

	const modifiedSecretMissionCount = computed(
		() => secretMissionEntries.value.filter((entry) => entry.isModified).length,
	);

	const modifiedEntryCount = computed(
		() => modifiedMissionCount.value + modifiedSecretMissionCount.value,
	);

	const hasUnsavedMissionChanges = computed(() => modifiedEntryCount.value > 0);

	function updateChallengeCompleted(fileName: string, value: boolean) {
		const current = editableMissionData.value[fileName];
		if (!current) {
			return;
		}

		editableMissionData.value[fileName] = {
			...current,
			challenge: value,
		};
	}

	function updateMajorAssist(fileName: string, value: boolean) {
		const current = editableMissionData.value[fileName];
		if (!current) {
			return;
		}

		const targetSlots = getTargetDifficultySlots();
		const majorAssists = current.majorAssists
			? [...current.majorAssists]
			: [false, false, false, false, false, false];

		for (const slot of targetSlots) {
			majorAssists[slot] = value;
		}

		const nextData: DecodedMissionProgress = {
			...current,
			majorAssists,
		};

		const mission = getMissionByFileName(fileName);
		if (mission?.isKnown) {
			const ranks = normalizeRanks(nextData.ranks);
			for (const slot of targetSlots) {
				const derived = getMissionRankFromStats(mission.code, nextData, slot);
				ranks[slot] =
					derived === null ? -1 : RANK_VALUE_BY_FINAL_LABEL[derived];
			}
			nextData.ranks = ranks;
		}

		editableMissionData.value[fileName] = nextData;
	}

	function updateSecretFound(fileName: string, index: number, value: boolean) {
		const current = editableMissionData.value[fileName];
		if (!current) {
			return;
		}

		const secretsAmount = getExpectedSecretsAmount(fileName, current);
		const secretsFound = current.secretsFound
			? [...current.secretsFound]
			: Array.from({ length: secretsAmount }, () => false);

		while (secretsFound.length < secretsAmount) {
			secretsFound.push(false);
		}

		secretsFound[index] = value;

		editableMissionData.value[fileName] = {
			...current,
			secretsAmount,
			secretsFound,
		};
	}

	function fillSecrets(fileName: string) {
		const current = editableMissionData.value[fileName];
		if (!current) {
			return;
		}

		const secretsAmount = getExpectedSecretsAmount(fileName, current);

		editableMissionData.value[fileName] = {
			...current,
			secretsAmount,
			secretsFound: Array.from({ length: secretsAmount }, () => true),
		};
	}

	function clearSecrets(fileName: string) {
		const current = editableMissionData.value[fileName];
		if (!current) {
			return;
		}

		const secretsAmount = getExpectedSecretsAmount(fileName, current);

		editableMissionData.value[fileName] = {
			...current,
			secretsAmount,
			secretsFound: Array.from({ length: secretsAmount }, () => false),
		};
	}

	function updateSecretMissionUnlocked(secretIndex: number, value: boolean) {
		const currentValue = editableSecretMissionValues.value[secretIndex] ?? 0;
		const currentState = decodeSecretMissionState(currentValue);

		const nextValue = encodeSecretMissionState(
			value,
			value ? currentState.completed : false,
		);

		editableSecretMissionValues.value = [
			...editableSecretMissionValues.value.slice(0, secretIndex),
			nextValue,
			...editableSecretMissionValues.value.slice(secretIndex + 1),
		];
	}

	function updateSecretMissionCompleted(secretIndex: number, value: boolean) {
		const currentValue = editableSecretMissionValues.value[secretIndex] ?? 0;
		const currentState = decodeSecretMissionState(currentValue);

		const nextUnlocked = value ? true : currentState.unlocked;
		const nextValue = encodeSecretMissionState(nextUnlocked, value);

		editableSecretMissionValues.value = [
			...editableSecretMissionValues.value.slice(0, secretIndex),
			nextValue,
			...editableSecretMissionValues.value.slice(secretIndex + 1),
		];
	}

	function updateMissionRank(fileName: string, rank: QuickMissionRank) {
		const current = editableMissionData.value[fileName];
		if (!current) {
			return;
		}

		editableMissionData.value[fileName] = applyMissionRank(
			cloneMissionProgress(current),
			fileName,
			rank,
		);
	}

	function updateMissionStatRank(
		fileName: string,
		category: MissionStatCategory,
		rank: MissionStatRankLabel,
	) {
		const current = editableMissionData.value[fileName];
		if (!current) {
			return;
		}

		const mission = getMissionByFileName(fileName);
		if (!mission?.isKnown) {
			return;
		}

		const statValue = getMissionStatValueForRank(mission.code, category, rank);
		if (statValue === null) {
			return;
		}

		const targetSlots = getTargetDifficultySlots();
		const stats = normalizeStats(current.stats);
		for (const slot of targetSlots) {
			const currentStat = stats[slot] ?? {};
			const nextStat: MissionStat = {
				...currentStat,
				[category]: statValue,
			};

			stats[slot] = nextStat;
		}

		const nextRanks = normalizeRanks(current.ranks);
		const nextData: DecodedMissionProgress = {
			...cloneMissionProgress(current),
			stats,
			ranks: nextRanks,
		};

		const majorAssists = normalizeMajorAssists(current.majorAssists);
		let touchedMajorAssists = false;

		for (const slot of targetSlots) {
			const nextMissionRank = getMissionRankFromStats(
				mission.code,
				nextData,
				slot,
			);
			nextRanks[slot] =
				nextMissionRank === null
					? -1
					: RANK_VALUE_BY_FINAL_LABEL[nextMissionRank];

			if (nextMissionRank === 'P') {
				majorAssists[slot] = false;
				touchedMajorAssists = true;
			}
		}

		if (touchedMajorAssists) {
			nextData.majorAssists = majorAssists;
		}

		editableMissionData.value[fileName] = nextData;
	}

	function setAllMissionRanks(rank: QuickMissionRank) {
		mutateAllMissionProgress((missionData, fileName) => {
			return applyMissionRank(missionData, fileName, rank);
		});
	}

	function setAllMissionSecrets(value: boolean) {
		mutateAllMissionProgress((missionData, fileName) => {
			const secretsAmount = getExpectedSecretsAmount(fileName, missionData);

			return {
				...missionData,
				secretsAmount,
				secretsFound: createSecretsFoundArray(fileName, missionData, value),
			};
		});
	}

	function setAllMissionChallenges(value: boolean) {
		mutateAllMissionProgress((missionData) => ({
			...missionData,
			challenge: value,
		}));
	}

	function completeAllMissions() {
		mutateAllMissionProgress((missionData, fileName) => {
			const secretsAmount = getExpectedSecretsAmount(fileName, missionData);

			return {
				...missionData,
				challenge: true,
				secretsAmount,
				secretsFound: createSecretsFoundArray(fileName, missionData, true),
			};
		});

		const secretDefinitions = getKnownSecretMissions();
		const maxSecretIndex = secretDefinitions.reduce(
			(max, definition) => Math.max(max, definition.secretIndex),
			-1,
		);
		const targetLength = Math.max(
			editableSecretMissionValues.value.length,
			maxSecretIndex + 1,
		);

		editableSecretMissionValues.value = Array.from(
			{ length: targetLength },
			() => 2,
		);
	}

	function applyMissionChangesToLoadedSave(): boolean {
		const save = loadedSave.value;
		if (!save) {
			return false;
		}

		const nextLevels = { ...save.levels };
		const nextSpecial = { ...save.special };
		let nextOther = { ...save.other };
		const loadedMissionFiles = {
			...save.levels,
			...save.special,
		};

		for (const [fileName, data] of Object.entries(editableMissionData.value)) {
			const originalData = originalMissionData.value[fileName];
			const isModified =
				!originalData ||
				serializeMissionProgress(data) !==
					serializeMissionProgress(originalData);
			const existsInSave = Object.hasOwn(loadedMissionFiles, fileName);

			if (!existsInSave && !isModified) {
				continue;
			}

			const levelId = getLevelIdFromFileName(fileName);
			const targetGroup =
				levelId !== null && levelId >= 100 ? nextSpecial : nextLevels;
			targetGroup[fileName] = cloneMissionProgress(data);

			if (levelId !== null && levelId > 0 && levelId < 100) {
				nextOther = markPrimaryMissionUnlocked(nextOther, levelId);
			}
		}

		const currentGeneral = (save.other['generalprogress.bepis'] ??
			{}) as GeneralProgress;
		const hasSecretMissionChanges =
			JSON.stringify(editableSecretMissionValues.value) !==
			JSON.stringify(originalSecretMissionValues.value);

		if (hasSecretMissionChanges) {
			nextOther['generalprogress.bepis'] = {
				...currentGeneral,
				secretMissions: [...editableSecretMissionValues.value],
			};
		}

		loadedSave.value = {
			...save,
			levels: nextLevels,
			special: nextSpecial,
			other: nextOther,
		};

		originalMissionData.value = Object.fromEntries(
			Object.entries(editableMissionData.value).map(([fileName, data]) => [
				fileName,
				cloneMissionProgress(data),
			]),
		);
		originalSecretMissionValues.value = [...editableSecretMissionValues.value];

		return true;
	}

	return {
		missionEntries,
		secretMissionEntries,
		modifiedMissionCount,
		modifiedSecretMissionCount,
		modifiedEntryCount,
		hasUnsavedMissionChanges,
		updateChallengeCompleted,
		updateMajorAssist,
		updateSecretFound,
		fillSecrets,
		clearSecrets,
		updateSecretMissionUnlocked,
		updateSecretMissionCompleted,
		updateMissionRank,
		updateMissionStatRank,
		completeAllMissions,
		setAllMissionRanks,
		setAllMissionSecrets,
		setAllMissionChallenges,
		applyMissionChangesToLoadedSave,
	};
}
