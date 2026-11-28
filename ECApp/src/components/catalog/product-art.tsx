import { getCategoryByKey, type CategoryKey } from "@/config/categories";
import { cn } from "@/lib/utils";

/**
 * Stand-in until product photos exist (admin uploads, ROADMAP phase 7).
 * Decorative: the product name is always rendered as text next to it.
 */
export function ProductArt({
  category,
  brandName,
  className,
  size = "md",
}: {
  category: CategoryKey;
  brandName: string;
  className?: string;
  size?: "md" | "lg";
}) {
  const Icon = getCategoryByKey(category).icon;

  return (
    <div
      aria-hidden
      className={cn(
        "relative flex aspect-square items-center justify-center overflow-hidden bg-muted",
        "bg-[radial-gradient(circle_at_center,var(--color-background)_0%,transparent_70%)]",
        className,
      )}
    >
      <Icon
        className={cn("text-muted-foreground/45", size === "lg" ? "size-28" : "size-14")}
        strokeWidth={1}
      />
      {/* Cards already print the brand; only the large detail image carries it. */}
      {size === "lg" && (
        <span className="absolute bottom-4 left-4 font-mono text-sm tracking-wider text-muted-foreground/70 uppercase">
          {brandName}
        </span>
      )}
    </div>
  );
}
