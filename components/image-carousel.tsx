'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, IdCard } from 'lucide-react'
import { imageTypeLabel, toImageType } from '@/lib/images'
import { cn } from '@/lib/utils'

export interface CarouselImage {
  image_url: string
  image_type?: string | null
  caption?: string | null
  investigator?: { id: string; name: string } | null
  investigator_status?: string | null
}

interface ImageCarouselProps {
  images: CarouselImage[]
  className?: string
}

export function ImageCarousel({ images, className }: ImageCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0)

  if (images.length === 0) {
    return null
  }

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1))
  }

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1))
  }

  const goToIndex = (index: number) => {
    setCurrentIndex(index)
  }

  const current = images[currentIndex]
  const typeLabel = toImageType(current.image_type) === 'other' ? null : imageTypeLabel(current.image_type)
  // 探索者の持ち主が断った紐付けは、記録でも出さない
  const investigator = current.investigator_status === 'rejected' ? null : current.investigator

  return (
    <div className={cn('space-y-3', className)}>
      {/* Main Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted/30 border border-border/50">
        <Image
          src={current.image_url}
          alt={current.caption || `画像 ${currentIndex + 1}`}
          fill
          className="object-contain"
          sizes="(max-width: 768px) 100vw, 768px"
        />
        
        {/* Navigation Arrows - only show if multiple images */}
        {images.length > 1 && (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="absolute left-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background"
              onClick={goToPrevious}
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background"
              onClick={goToNext}
            >
              <ChevronRight className="h-6 w-6" />
            </Button>
          </>
        )}

        {/* Image Counter */}
        {images.length > 1 && (
          <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-background/80 backdrop-blur-sm text-xs font-medium">
            {currentIndex + 1} / {images.length}
          </div>
        )}
      </div>

      {(typeLabel || investigator || current.caption) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-sm">
          {typeLabel && (
            <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium">{typeLabel}</span>
          )}
          {investigator && (
            <Link
              href={`/investigators/${investigator.id}`}
              className="flex items-center gap-1 font-medium underline-offset-4 hover:underline"
            >
              <IdCard className="h-4 w-4 text-primary" />
              {investigator.name}
            </Link>
          )}
          {current.caption && <p className="min-w-0 break-words text-muted-foreground">{current.caption}</p>}
        </div>
      )}

      {/* Thumbnail Navigation - only show if multiple images */}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {images.map((image, index) => (
            <button
              key={`${image.image_url}-${index}`}
              type="button"
              onClick={() => goToIndex(index)}
              className={cn(
                'relative w-16 h-16 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all',
                index === currentIndex
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-border/50 hover:border-border opacity-70 hover:opacity-100'
              )}
            >
              <Image
                src={image.image_url}
                alt={image.caption || `画像 ${index + 1}`}
                fill
                className="object-cover"
                sizes="64px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
