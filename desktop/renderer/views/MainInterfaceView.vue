<script setup lang="ts">
import { computed, ref, toRaw } from "vue";

import { loadedSave, saveFolderPath } from "@/lib/app-state";
import {
  ALL_DIFFICULTIES_ID,
  ALL_DIFFICULTIES_LABEL,
  getAllDifficulties,
} from "@/lib/difficulty-registry";
import { editorSettings } from "@/lib/editor-settings";
import {
  MAIN_SECTION_ITEMS,
  getMainSectionDescription,
  type MainSection,
} from "@/lib/main-sections";
import { useMissionTabEditor } from "@/lib/use-mission-tab-editor";
import { useWeaponTabEditor } from "@/lib/use-weapon-tab-editor";

import { Badge, Button } from "@/components";
import Sidebar from "@/components/layout/Sidebar.vue";
import MissionTab from "@/components/tabs/MissionTab.vue";
import SettingsTab from "@/components/tabs/SettingsTab.vue";
import WeaponTab from "@/components/tabs/WeaponTab.vue";
import { Rocket, Save } from "lucide-vue-next";

const activeSection = ref<MainSection>("missions");
const saveStatusExpanded = ref(true);
const selectedDifficultyId = ref<number>(2);
const isExporting = ref(false);
const isLaunching = ref(false);
const exportStatusMessage = ref<string | null>(null);
const exportErrorMessage = ref<string | null>(null);

const difficulties = getAllDifficulties();

const loadedSaveFolder = computed(
  () => saveFolderPath.value ?? "No Save folder loaded",
);

const selectedDifficultyName = computed(() => {
  if (selectedDifficultyId.value === ALL_DIFFICULTIES_ID) {
    return ALL_DIFFICULTIES_LABEL;
  }

  return (
    difficulties.find(
      (difficulty) => difficulty.id === selectedDifficultyId.value,
    )?.name ?? "Unknown"
  );
});

const sectionTitle = computed(() => {
  return (
    MAIN_SECTION_ITEMS.find((section) => section.id === activeSection.value)
      ?.title ?? "Editor"
  );
});

const sectionDescription = computed(() => {
  return getMainSectionDescription(
    activeSection.value,
    editorSettings.value.noJargon,
  );
});

const {
  missionEntries,
  secretMissionEntries,
  modifiedEntryCount,
  hasUnsavedMissionChanges,
  onMissionRankChanged,
  onMissionStatRankChanged,
  onMissionChallengeChanged,
  onMissionMajorAssistChanged,
  onMissionSecretChanged,
  onFillMissionSecrets,
  onClearMissionSecrets,
  onSecretMissionUnlockedChanged,
  onSecretMissionCompletedChanged,
  onCompleteAllMissions,
  onSetAllMissionRanks,
  onSetAllMissionSecrets,
  onSetAllMissionChallenges,
  applyMissionChangesToLoadedSave,
} = useMissionTabEditor({
  selectedDifficultyId,
});

const {
  points,
  weaponFamilyEntries,
  extraWeaponEntries,
  onWeaponFlagUpdate,
  onPointsUpdated,
  updateEquippedWeapon,
  updateWeaponAlt,
  unlockEverything,
  equipEverything,
} = useWeaponTabEditor();

function onWeaponEquippedChanged(payload: { prefKey: string; value: boolean }) {
  void updateEquippedWeapon(payload.prefKey, payload.value);
}

function onWeaponAltChanged(payload: { prefKey: string; value: boolean }) {
  void updateWeaponAlt(payload.prefKey, payload.value);
}

function onUnlockAllWeapons() {
  unlockEverything();
}

function onEquipAllWeapons() {
  void equipEverything();
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  if (typeof error === "string" && error.trim()) {
    return error.trim();
  }

  return "Unknown error.";
}

function createExportPayload() {
  if (!loadedSave.value) {
    return null;
  }

  return JSON.parse(
    JSON.stringify(toRaw(loadedSave.value)),
  ) as typeof loadedSave.value;
}

async function exportCurrentSave() {
  if (!loadedSave.value) {
    exportErrorMessage.value = "No Save loaded.";
    return false;
  }

  if (typeof window.api.exportSave !== "function") {
    exportErrorMessage.value =
      "Export API is not loaded yet. Restart the desktop app so Electron reloads preload.js.";
    return false;
  }

  exportStatusMessage.value = null;
  exportErrorMessage.value = null;
  isExporting.value = true;

  try {
    applyMissionChangesToLoadedSave();
    const exportPayload = createExportPayload();
    if (!exportPayload) {
      exportErrorMessage.value = "No Save loaded.";
      return false;
    }

    const result = await window.api.exportSave(exportPayload);
    const skippedMessage = result.skipped.length
      ? ` Skipped ${result.skipped.length} unsupported files.`
      : "";
    exportStatusMessage.value = `Exported ${result.written.length} files to ${result.directory}.${skippedMessage}`;
    return true;
  } catch (error) {
    console.error(error);
    exportErrorMessage.value = `Export failed: ${getErrorMessage(error)}`;
    return false;
  } finally {
    isExporting.value = false;
  }
}

async function onExportSave() {
  await exportCurrentSave();
}

async function onExportAndLaunch() {
  const exported = await exportCurrentSave();
  if (!exported) {
    return;
  }

  isLaunching.value = true;
  exportErrorMessage.value = null;

  try {
    if (typeof window.api.launchUltrakill !== "function") {
      exportErrorMessage.value =
        "Launch API is not loaded yet. Restart the desktop app so Electron reloads preload.js.";
      return;
    }

    const result = await window.api.launchUltrakill();
    exportStatusMessage.value = result.running
      ? "Exported, launched ULTRAKILL, and verified the game is running."
      : "Exported and asked Steam to launch ULTRAKILL, but the process was not detected yet.";
  } catch (error) {
    console.error(error);
    exportErrorMessage.value =
      "Export finished, but launching ULTRAKILL through Steam failed.";
  } finally {
    isLaunching.value = false;
  }
}
</script>

<template>
  <div class="flex h-full bg-background text-foreground">
    <Sidebar
      :active-section="activeSection"
      :has-unsaved-changes="hasUnsavedMissionChanges"
      :modified-entry-count="modifiedEntryCount"
      :loaded-save-folder="loadedSaveFolder"
      @update:active-section="activeSection = $event"
    />

    <section class="flex min-w-0 flex-1 flex-col bg-background">
      <div
        class="border-b border-border/80 bg-card/60 px-6 py-4 shadow-sm shadow-black/20"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="max-w-3xl">
            <h2 class="text-2xl font-bold tracking-tight text-foreground">
              {{ sectionTitle }}
            </h2>

            <p class="mt-1 text-sm leading-6 text-muted-foreground">
              {{ sectionDescription }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <Badge
              v-if="activeSection === 'missions' && hasUnsavedMissionChanges"
              variant="edited"
            >
              {{ modifiedEntryCount }} modified
            </Badge>

            <Button
              variant="outline"
              class="gap-2"
              :disabled="isExporting || isLaunching || !loadedSave"
              @click="onExportSave"
            >
              <Save class="h-4 w-4" />
              {{ isExporting ? "Exporting..." : "Export Save" }}
            </Button>

            <Button
              class="gap-2"
              :disabled="isExporting || isLaunching || !loadedSave"
              @click="onExportAndLaunch"
            >
              <Rocket class="h-4 w-4" />
              {{ isLaunching ? "Launching..." : "Export & Launch" }}
            </Button>
          </div>
        </div>

        <p
          v-if="exportStatusMessage || exportErrorMessage"
          class="mt-3 rounded-md border px-3 py-2 text-sm"
          :class="
            exportErrorMessage
              ? 'border-red-400/50 bg-red-500/15 text-red-100'
              : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-100'
          "
        >
          {{ exportErrorMessage ?? exportStatusMessage }}
        </p>
      </div>

      <div class="flex-1 overflow-auto bg-muted/20 p-6">
        <MissionTab
          v-if="activeSection === 'missions'"
          :show-save-status="editorSettings.showSaveStatus"
          :save-status-expanded="saveStatusExpanded"
          :selected-difficulty-name="selectedDifficultyName"
          :no-jargon="editorSettings.noJargon"
          :difficulties="difficulties"
          :selected-difficulty-id="selectedDifficultyId"
          :mission-entries="missionEntries"
          :secret-mission-entries="secretMissionEntries"
          @update:save-status-expanded="saveStatusExpanded = $event"
          @update:selected-difficulty-id="selectedDifficultyId = $event"
          @update:rank="onMissionRankChanged"
          @update:stat-rank="onMissionStatRankChanged"
          @update:challenge-completed="onMissionChallengeChanged"
          @update:major-assist="onMissionMajorAssistChanged"
          @update:secret-found="onMissionSecretChanged"
          @fill:secrets="onFillMissionSecrets"
          @clear:secrets="onClearMissionSecrets"
          @update:secret-mission-unlocked="onSecretMissionUnlockedChanged"
          @update:secret-mission-completed="onSecretMissionCompletedChanged"
          @quick-action:complete-all-missions="onCompleteAllMissions"
          @quick-action:set-all-ranks="onSetAllMissionRanks"
          @quick-action:set-all-secrets="onSetAllMissionSecrets"
          @quick-action:set-all-challenges="onSetAllMissionChallenges"
        />

        <WeaponTab
          v-else-if="activeSection === 'weapons'"
          :show-save-status="editorSettings.showSaveStatus"
          :save-status-expanded="saveStatusExpanded"
          :selected-difficulty-name="selectedDifficultyName"
          :no-jargon="editorSettings.noJargon"
          :points="points"
          :weapon-family-entries="weaponFamilyEntries"
          :extra-weapon-entries="extraWeaponEntries"
          @update:save-status-expanded="saveStatusExpanded = $event"
          @update:points="onPointsUpdated"
          @update:weapon-flag="onWeaponFlagUpdate"
          @update:item-equipped="onWeaponEquippedChanged"
          @update:item-alt="onWeaponAltChanged"
          @quick-action:unlock-all="onUnlockAllWeapons"
          @quick-action:equip-all="onEquipAllWeapons"
        />

        <SettingsTab v-else />
      </div>
    </section>
  </div>
</template>
