import { Product } from "../types";

interface ProductBottleArtProps {
  product: Product;
  variant?: "full-card" | "studio";
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function ProductBottleArt({
  product,
  variant = "full-card",
  className = "",
  size = "md",
}: ProductBottleArtProps) {
  if (variant === "full-card") {
    return (
      <div className={`relative h-full w-full select-none overflow-hidden ${className}`}>
        <img
          src={product.cardImagePath}
          alt={`${product.name} — ${product.pairingLabel} 2/GO dual-ended perfume`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const sizeClass =
    size === "sm"
      ? "h-full w-full"
      : size === "lg"
      ? "h-full w-full"
      : "h-full max-h-[300px] w-auto";

  return (
    <div className={`relative flex items-center justify-center select-none overflow-hidden ${sizeClass} ${className}`}>
      <img
        src={product.cardImagePath}
        alt={`${product.name} — ${product.pairingLabel} 2/GO dual-ended perfume`}
        referrerPolicy="no-referrer"
        className={`h-full w-full ${size === "sm" ? "object-cover object-center" : "object-cover object-center"}`}
      />
    </div>
  );
}
