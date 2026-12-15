interface BrandMarkProps {
  variant?: "header" | "footer";
  className?: string;
}

export function BrandMark({ variant = "header", className = "" }: BrandMarkProps) {
  if (variant === "footer") {
    return (
      <span className={`inline-flex items-baseline font-display font-bold tracking-tight ${className}`}>
        <span className="text-[#F72585]">2</span>
        <span className="text-[#D7FF43]">/</span>
        <span className="text-[#A8E8ED]">GO</span>
        <sup className="ml-0.5 text-[0.42em] text-[#D7FF43]">TM</sup>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-baseline font-display font-bold tracking-tight ${className}`}>
      <span className="text-[#F72585] drop-shadow-[1.5px_1.5px_0px_#111111]">2</span>
      <span className="text-[#111111]">/</span>
      <span className="text-[#7026F5] drop-shadow-[1.5px_1.5px_0px_#111111]">GO</span>
      <sup className="ml-0.5 text-[0.42em] text-[#111111]">TM</sup>
    </span>
  );
}
