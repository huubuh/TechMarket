import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";

interface CategoryIconProps {
  iconUrl?: string;
  fallbackIcon: LucideIcon;
  className?: string;
  fallbackClassName?: string;
}

export default function CategoryIcon({
  iconUrl,
  fallbackIcon: FallbackIcon,
  className,
  fallbackClassName,
}: CategoryIconProps) {
  const [imageError, setImageError] = useState(false);
  const normalizedIconUrl = iconUrl?.trim();

  useEffect(() => {
    setImageError(false);
  }, [normalizedIconUrl]);

  if (normalizedIconUrl && !imageError) {
    return (
      <img
        src={normalizedIconUrl}
        alt=""
        aria-hidden="true"
        className={className}
        loading="lazy"
        onError={() => setImageError(true)}
      />
    );
  }

  return <FallbackIcon className={fallbackClassName ?? className} aria-hidden="true" />;
}
