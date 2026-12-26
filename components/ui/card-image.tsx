'use client'

import Image from 'next/image'
import { cn } from '@/lib/utils'

interface CardImageProps {
  src: string
  mobileSrc?: string
  alt: string
  className?: string
}

export function CardImage({ src, mobileSrc, alt, className }: CardImageProps) {
  const image = (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
      className="object-cover"
    />
  )

  return (
    <div className={cn('relative aspect-[16/9] w-full overflow-hidden rounded-t-lg', className)}>
      {mobileSrc ? (
        <picture>
          <source media="screen and (max-width: 767px)" srcSet={mobileSrc} />
          {image}
        </picture>
      ) : image}
    </div>
  )
}
