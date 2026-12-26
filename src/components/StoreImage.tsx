import { useEffect, useState } from 'react';

interface StoreImageProps {
  src: string;
  alt: string;
  className?: string;
  label?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function StoreImage({
  src,
  alt,
  className = '',
  label,
  loading = 'lazy',
  fetchPriority = 'auto',
}: StoreImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#ECECE8] via-[#E5ECEB] to-[#E9E6E1] text-espresso-muted px-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="mb-2 opacity-50 text-teal-brand"
        >
          <path
            d="M18 5C12.5 5 9 11.5 9 18.5C9 25 13 30 18 30C23 30 27 25 27 18.5C27 11.5 23.5 5 18 5Z"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path d="M18 9V29" stroke="currentColor" strokeWidth="1.25" />
          <path d="M18 17L23 13" stroke="currentColor" strokeWidth="1.25" />
          <path d="M18 22L13 18" stroke="currentColor" strokeWidth="1.25" />
        </svg>
        {label && <span className="text-xs font-medium tracking-wide">{label}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
