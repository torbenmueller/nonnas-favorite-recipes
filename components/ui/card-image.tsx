'use client'

import Image from 'next/image'
import { useCallback, useState } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface CardImageProps {
  src: string
  mobileSrc?: string
  alt: string
  className?: string
  showLoadingSkeleton?: boolean
}

export function CardImage({ src, mobileSrc, alt, className, showLoadingSkeleton = false }: CardImageProps) {
  const [settledSource, setSettledSource] = useState<string | null>(null)
  const sourceKey = JSON.stringify([src, mobileSrc])
  const handleLoad = useCallback(() => setSettledSource(sourceKey), [sourceKey])
  const handleError = useCallback(() => {
    console.error('Could not load recipe image.')
    setSettledSource(sourceKey)
  }, [sourceKey])
  const image = (
    <Image
      key={sourceKey}
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
      className="object-cover"
      onLoad={showLoadingSkeleton ? handleLoad : undefined}
      onError={showLoadingSkeleton ? handleError : undefined}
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
      {showLoadingSkeleton && settledSource !== sourceKey && (
        <Skeleton aria-hidden="true" className="bg-gray-200 pointer-events-none absolute inset-0 rounded-none motion-reduce:animate-none print:hidden" />
      )}
    </div>
  )
}
