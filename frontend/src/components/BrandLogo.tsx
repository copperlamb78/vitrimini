import logoVitriMini from '../assets/logo-vitrimini.png';
import logoVitriMiniDark from '../assets/logo-vitrimini-dark.png';

interface BrandLogoProps {
  alt?: string;
  className?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function BrandLogo({
  alt = 'Logo do VitriMini',
  className = 'h-8 w-auto object-contain',
  fetchPriority,
}: BrandLogoProps) {
  return (
    <>
      <img
        src={logoVitriMini}
        alt={alt}
        decoding="async"
        fetchPriority={fetchPriority}
        className={`dark:hidden ${className}`}
      />
      <img
        src={logoVitriMiniDark}
        alt={alt}
        decoding="async"
        fetchPriority={fetchPriority}
        className={`hidden dark:block ${className}`}
      />
    </>
  );
}
