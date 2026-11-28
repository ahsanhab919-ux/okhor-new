import React, { useState } from 'react';
import { IMAGES } from '../data/mockArchiveData';

interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallbackSrc?: string;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  fallbackSrc = IMAGES.heroWorkspace,
  className = '',
  ...rest
}) => {
  const [imgSrc, setImgSrc] = useState(src);
  const [errored, setErrored] = useState(false);

  return (
    <img
      {...rest}
      src={errored ? fallbackSrc : imgSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!errored) {
          setErrored(true);
          setImgSrc(fallbackSrc);
        }
      }}
      className={className}
    />
  );
};
