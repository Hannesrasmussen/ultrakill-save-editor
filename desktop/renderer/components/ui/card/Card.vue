<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { cn } from "@/lib/utils";

const props = defineProps<{
  class?: HTMLAttributes["class"];
}>();
</script>

<template>
  <div
    data-slot="card"
    :class="
      cn(
        'bg-card/95 text-card-foreground flex flex-col gap-6 rounded-lg border border-border/80 py-6 shadow-sm shadow-black/20',
        props.class,
      )
    "
  >
    <slot />
  </div>
</template>
