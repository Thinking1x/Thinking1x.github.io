import Image from "next/image";
import type { CategoryKey } from "@/config/categories";
import { cn } from "@/lib/utils";
import { ProductArt } from "./product-art";

type ProductImageProps = {
  product: { images: string[]; category: CategoryKey; brandName: string; name: string };
  /** `sizes` hint for responsive loading, e.g. "(min-width: 1280px) 280px, 50vw". */
  sizes: string;
  /** Decorative when the product name is already rendered next to it (cards). */
  decorative?: boolean;
  preload?: boolean;
  /** Above-the-fold images (first grid row) load eagerly for a fast LCP. */
  eager?: boolean;
  className?: string;
};

/**
 * Main product photo on a white tile — retailer photos are cut-outs on white,
 * so a white surface reads cleanly in light and dark themes. Falls back to the
 * category placeholder when there is no photo.
 */
export function ProductImage({ product, sizes, decorative, preload, eager, className }: ProductImageProps) {
  const src = product.images[0];
  if (!src) {
    return <ProductArt category={product.category} brandName={product.brandName} className={className} />;
  }
  return (
    <div className={cn("relative aspect-square overflow-hidden bg-white", className)}>
      <Image
        src={src}
        alt={decorative ? "" : product.name}
        fill
        sizes={sizes}
        preload={preload}
        loading={eager || preload ? "eager" : undefined}
        className="object-contain p-[8%]"
      />
    </div>
  );
}
