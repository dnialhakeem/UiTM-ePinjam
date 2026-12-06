import React, { useState } from 'react';

interface EquipmentImageProps {
  src: string;
  alt: string;
  icon: string;
  className?: string;
}

export const EquipmentImage: React.FC<EquipmentImageProps> = ({
  src,
  alt,
  icon,
  className = 'w-20 h-20 rounded-xl',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        aria-label={alt}
        className={`${className} bg-gradient-to-br from-primary-fixed via-surface-container to-secondary-fixed/70 flex items-center justify-center text-primary border border-outline-variant/30 shrink-0`}
      >
        <span className="material-symbols-outlined text-[32px]">{icon}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover bg-surface-container shrink-0`}
    />
  );
};
