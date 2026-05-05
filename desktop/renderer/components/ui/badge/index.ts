import type { VariantProps } from "class-variance-authority";
import { cva } from "class-variance-authority";

export { default as Badge } from "./Badge.vue";

export const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-xs font-semibold w-fit whitespace-nowrap shrink-0 [&>svg]:size-3.5 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow,background-color,border-color] overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "border-red-400/50 bg-red-500/20 text-red-100 [a&]:hover:bg-red-500/30",
        secondary:
          "border-sky-400/45 bg-sky-500/15 text-sky-100 [a&]:hover:bg-sky-500/25",
        success:
          "border-emerald-400/45 bg-emerald-500/15 text-emerald-100 [a&]:hover:bg-emerald-500/25",
        warning:
          "border-amber-400/55 bg-amber-500/15 text-amber-100 [a&]:hover:bg-amber-500/25",
        edited:
          "border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-100 [a&]:hover:bg-fuchsia-500/25",
        destructive:
          "border-red-400/60 bg-red-500/25 text-red-50 [a&]:hover:bg-red-500/35 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        outline:
          "border-border/80 bg-background/35 text-muted-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);
export type BadgeVariants = VariantProps<typeof badgeVariants>;
