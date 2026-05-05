<script setup lang="ts">
import { Badge, Button } from "@/components";
import { MAIN_SECTION_ITEMS, type MainSection } from "@/lib/main-sections";
import {
  Cog,
  Crosshair,
  FolderOpen,
  Sword,
  type LucideIcon,
} from "lucide-vue-next";

const props = defineProps<{
  activeSection: MainSection;
  hasUnsavedChanges: boolean;
  modifiedEntryCount: number;
  loadedSaveFolder: string;
}>();

const emit = defineEmits<{
  "update:active-section": [value: MainSection];
}>();

function setActiveSection(value: MainSection) {
  emit("update:active-section", value);
}

const sectionIcons: Record<MainSection, LucideIcon> = {
  missions: Crosshair,
  weapons: Sword,
  settings: Cog,
};
</script>

<template>
  <aside
    class="flex h-full w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
  >
    <div class="flex h-full flex-col p-4">
      <div class="m-4 mb-6">
        <img
          draggable="false"
          src="/misc/logo.png"
          alt="ULTRAKILL"
          class="mb-4 h-12 w-auto object-contain drop-shadow"
        />

        <div class="mb-3 min-h-6">
          <Badge v-if="props.hasUnsavedChanges" variant="edited">
            {{ props.modifiedEntryCount }} unsaved
          </Badge>
        </div>

        <div class="h-px bg-sidebar-border" />
      </div>

      <nav class="space-y-2">
        <Button
          v-for="section in MAIN_SECTION_ITEMS"
          :key="section.id"
          :variant="props.activeSection === section.id ? 'secondary' : 'ghost'"
          class="h-10 w-full justify-start"
          :class="
            props.activeSection === section.id
              ? 'border-primary/50 bg-primary/15 text-foreground'
              : ''
          "
          @click="setActiveSection(section.id)"
        >
          <component :is="sectionIcons[section.id]" class="h-4 w-4" />
          {{ section.label }}
        </Button>
      </nav>

      <div
        class="mt-6 rounded-lg border border-sidebar-border bg-white/[0.03] p-3"
      >
        <p
          class="text-xs font-medium uppercase tracking-wide text-muted-foreground"
        >
          <FolderOpen class="mr-1 inline h-3.5 w-3.5 align-text-bottom" />
          Loaded Save folder
        </p>

        <p class="mt-2 break-all text-sm leading-5 text-sidebar-foreground">
          {{ props.loadedSaveFolder }}
        </p>
      </div>

      <div
        class="mt-auto space-y-2 rounded-lg border border-sidebar-border bg-white/[0.03] p-3"
      >
        <p
          class="text-xs font-medium uppercase tracking-wide text-muted-foreground"
        >
          Project Links
        </p>
        <p class="text-xs text-muted-foreground">Temporarily disabled.</p>

        <Button variant="outline" class="w-full justify-start" disabled>
          GitHub Repository
        </Button>

        <Button variant="outline" class="w-full justify-start" disabled>
          Report Issue
        </Button>

        <Button variant="outline" class="w-full justify-start" disabled>
          Releases
        </Button>
      </div>
    </div>
  </aside>
</template>
