import { useTranslations } from "next-intl";
import { cardSpecs } from "@/config/catalog";
import { Link } from "@/i18n/navigation";
import { discountPercent } from "@/lib/catalog/query";
import type { ProductView } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { Price } from "./price";
import { ProductImage } from "./product-image";
import { RatingSummary, StockStatus } from "./product-meta";

export function ProductCard({ product, eager, className }: { product: ProductView; eager?: boolean; className?: string }) {
  const t = useTranslations("product");
  const percent = discountPercent(product);
  const soldOut = product.stock <= 0;
  const keySpecs = cardSpecs[product.category]
    .map((key) => product.specs[key])
    .filter(Boolean)
    .join(" · ");

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-lg border bg-card transition-colors",
        "hover:border-foreground/25 focus-within:border-ring",
        className,
      )}
    >
      <div className="relative">
        <ProductImage
          product={product}
          decorative
          eager={eager}
          sizes="(min-width: 1280px) 280px, (min-width: 768px) 30vw, 50vw"
          className={cn("transition-opacity", soldOut && "opacity-60")}
        />
        {percent > 0 && (
          <span className="tabular absolute top-2.5 left-2.5 rounded-sm bg-sale px-1.5 py-0.5 text-xs font-semibold text-white dark:text-background">
            −{percent}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{product.brandName}</p>
        <h3 className="line-clamp-2 min-h-10 text-sm leading-5 font-medium">
          {/* Stretched link: the whole card is clickable, but only one link is announced. */}
          <Link
            href={`/p/${product.slug}`}
            className="outline-none after:absolute after:inset-0 after:content-['']"
            aria-label={t("viewDetails", { name: product.name })}
          >
            {product.name}
          </Link>
        </h3>
        {keySpecs && (
          <p className="line-clamp-1 font-mono text-[11px] text-muted-foreground" title={keySpecs}>
            {keySpecs}
          </p>
        )}
        <div className="mt-auto flex flex-col gap-1.5 pt-1">
          <Price price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
          <RatingSummary rating={product.rating} sold={product.sold} className="whitespace-nowrap" />
          <StockStatus stock={product.stock} compact />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ProductView[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product, i) => (
        <li key={product.id}>
          <ProductCard product={product} eager={i < 4} />
        </li>
      ))}
    </ul>
  );
}
