"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { CategoryKey } from "@/config/categories";
import { cn } from "@/lib/utils";
import { ProductArt } from "./product-art";

type GalleryProps = {
  name: string;
  images: string[];
  category: CategoryKey;
  brandName: string;
};

/** Main image plus thumbnail buttons. Arrow keys move between thumbnails. */
export function ProductGallery({ name, images, category, brandName }: GalleryProps) {
  const t = useTranslations("product");
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return <ProductArt category={category} brandName={brandName} size="lg" className="rounded-lg border" />;
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-square overflow-hidden rounded-lg border bg-white">
        {images.map((src, i) => (
          <Image
            key={src}
            src={src}
            alt={t("imageAlt", { name, index: String(i + 1), total: String(images.length) })}
            fill
            sizes="(min-width: 1024px) 600px, 100vw"
            preload={i === 0}
            loading={i === 0 ? "eager" : undefined}
            className={cn("object-contain p-[6%] transition-opacity duration-200", i === active ? "opacity-100" : "opacity-0")}
            aria-hidden={i !== active}
          />
        ))}
      </div>

      {images.length > 1 && (
        <div
          role="group"
          aria-label={t("gallery")}
          className="grid grid-cols-4 gap-2 sm:grid-cols-5"
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            const next = (active + (e.key === "ArrowRight" ? 1 : -1) + images.length) % images.length;
            setActive(next);
            (e.currentTarget.children[next] as HTMLElement | undefined)?.focus();
          }}
        >
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={i === active}
              aria-label={t("showImage", { index: String(i + 1), total: String(images.length) })}
              className={cn(
                "relative aspect-square overflow-hidden rounded-md border bg-white transition-shadow",
                // A ring outside the white tile stays visible in both themes.
                i === active ? "ring-2 ring-brand ring-offset-2 ring-offset-background" : "hover:ring-2 hover:ring-border hover:ring-offset-2 hover:ring-offset-background",
              )}
            >
              <Image src={src} alt="" fill sizes="96px" className="object-contain p-1.5" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
