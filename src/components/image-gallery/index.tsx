/**
 * Copyright 2026 Salesforce, Inc.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { useState, useEffect, useRef, useCallback, type MouseEvent, type ReactElement } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DynamicImage } from '@/components/dynamic-image';
import ImageNavArrows from '@/components/image-nav-arrows';
import { useTranslation } from 'react-i18next';
import { useSwipe } from '@/hooks/use-swipe';
import { cn } from '@/lib/utils';
import { UITarget } from '@/targets/ui-target';

export interface GalleryImage {
    src: string;
    alt?: string;
    thumbSrc?: string;
}

interface ImageGalleryProps {
    images: GalleryImage[];
    eager?: boolean;
    /** Show prev/next arrows on the main image (e.g. in modal) */
    showNavigationArrows?: boolean;
    /** Size of navigation arrows: "sm" (default) or "lg" for PDP */
    navigationArrowSize?: 'sm' | 'lg';
    /** Use horizontal scrollable thumbnail strip with arrows instead of grid */
    horizontalThumbnails?: boolean;
    productName?: string;
}

const THUMBNAIL_SCROLL_OFFSET = 200;
const HOVER_CYCLE_INTERVAL_MS = 1500;

export default function ImageGallery({
    images,
    eager = false,
    showNavigationArrows = false,
    navigationArrowSize = 'sm',
    horizontalThumbnails = false,
    productName,
}: ImageGalleryProps): ReactElement {
    const [isMounted, setIsMounted] = useState(false);
    const [selectedImageIndex, setSelectedImageIndex] = useState(0);
    const [hoverIndex, setHoverIndex] = useState(0);
    const [isHovering, setIsHovering] = useState(false);
    const hoverSideRef = useRef<'left' | 'right'>('right');
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const thumbStripRef = useRef<HTMLDivElement>(null);
    const handleScrollThumbnailsLeft = useCallback(() => {
        thumbStripRef.current?.scrollBy({ left: -THUMBNAIL_SCROLL_OFFSET, behavior: 'smooth' });
    }, []);
    const handleScrollThumbnailsRight = useCallback(() => {
        thumbStripRef.current?.scrollBy({ left: THUMBNAIL_SCROLL_OFFSET, behavior: 'smooth' });
    }, []);
    const handleThumbnailClick = useCallback((event: MouseEvent<HTMLButtonElement>) => {
        const nextIndex = Number(event.currentTarget.dataset.index);
        if (!Number.isNaN(nextIndex)) {
            setSelectedImageIndex(nextIndex);
        }
    }, []);

    const stopCycle = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
    }, []);

    const handleMouseEnter = useCallback(() => {
        if (images.length <= 1 || !window.matchMedia('(min-width: 1024px)').matches) return;
        setHoverIndex(selectedImageIndex);
        setIsHovering(true);
        intervalRef.current = setInterval(() => {
            setHoverIndex((prev) =>
                hoverSideRef.current === 'right'
                    ? (prev + 1) % images.length
                    : (prev - 1 + images.length) % images.length
            );
        }, HOVER_CYCLE_INTERVAL_MS);
    }, [images.length, selectedImageIndex]);

    const handleMouseLeave = useCallback(() => {
        setIsHovering(false);
        stopCycle();
    }, [stopCycle]);

    const handleMouseMove = useCallback((e: MouseEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        hoverSideRef.current = e.clientX - rect.left < rect.width / 2 ? 'left' : 'right';
    }, []);

    const swipeHandlers = useSwipe({
        onSwipeLeft: useCallback(() => {
            if (window.matchMedia('(min-width: 1024px)').matches) return;
            setSelectedImageIndex((prev) => (prev + 1) % images.length);
        }, [images.length]),
        onSwipeRight: useCallback(() => {
            if (window.matchMedia('(min-width: 1024px)').matches) return;
            setSelectedImageIndex((prev) => (prev - 1 + images.length) % images.length);
        }, [images.length]),
    });

    useEffect(() => {
        // When images change (e.g., color variant changes), try to preserve the selected index
        // Only reset to 0 if the current index is out of bounds for the new images array
        // The key prop ensures each product has independent state, so this only affects the current product
        setSelectedImageIndex((currentIndex) => {
            // If current index is still valid for the new images array, keep it
            // Otherwise reset to 0
            return currentIndex < images.length ? currentIndex : 0;
        });
    }, [images]);

    useEffect(() => () => stopCycle(), [stopCycle]);
    useEffect(() => { setIsMounted(true); }, []);

    const { t: tCommon } = useTranslation('common');
    const { t: tProduct } = useTranslation('product');

    const hasMultipleImages = images.length > 1;
    const displayIndex = isHovering && hasMultipleImages ? hoverIndex : selectedImageIndex;
    // The first image is the fallback image. It's needed for when `images` are just updated, and the `selectedImageIndex` goes out of bound and is soon to be reset.
    const selectedImage = images[displayIndex] ?? images[0];

    if (!images || images.length === 0) {
        return (
            <div className="aspect-square bg-muted rounded-none flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                    <div className="text-4xl mb-2">📷</div>
                    <p>{tCommon('noImageAvailable')}</p>
                </div>
            </div>
        );
    }

    const imageAltFallback = productName || tProduct('imageAlt') || 'Product Image';

    return (
        <UITarget targetId="sfcc.pdp.products.gallery">
            <div className="space-y-4">
                {/* Main Image */}
                <div
                    className="relative aspect-square overflow-hidden rounded-none bg-muted"
                    {...(isMounted && hasMultipleImages
                        ? {
                              onMouseEnter: handleMouseEnter,
                              onMouseLeave: handleMouseLeave,
                              onMouseMove: handleMouseMove,
                              ...swipeHandlers,
                          }
                        : {})}>
                    {isMounted && hasMultipleImages ? (
                        images.map((image, index) => (
                            <div
                                key={image.src}
                                className={cn(
                                    'absolute inset-0 transition-opacity duration-300',
                                    displayIndex === index ? 'opacity-100' : 'opacity-0'
                                )}>
                                <DynamicImage
                                    src={`${image.src}[?sw={width}]`}
                                    alt={image.alt || imageAltFallback}
                                    widths={['100vw', '680px']}
                                    className="w-full h-full object-cover object-center [&_img]:object-contain! [&_img]:h-full! [&_img]:max-w-full! [&_img]:mx-auto!"
                                    loading={index === 0 ? 'eager' : 'lazy'}
                                    priority={index === 0 && eager ? 'high' : undefined}
                                />
                            </div>
                        ))
                    ) : (
                        <DynamicImage
                            src={`${selectedImage.src}[?sw={width}]`}
                            alt={selectedImage.alt || imageAltFallback}
                            widths={['100vw', '680px']}
                            className="w-full h-full object-cover object-center [&_img]:object-contain! [&_img]:h-full! [&_img]:max-w-full! [&_img]:mx-auto!"
                            loading={eager ? 'eager' : 'lazy'}
                            priority={eager ? 'high' : undefined}
                        />
                    )}
                    {isMounted && hasMultipleImages && (
                        <div
                            aria-hidden="true"
                            className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
                            {images.map((_, index) => (
                                <span
                                    key={index}
                                    className={cn(
                                        'block size-6 rounded-full opacity-60',
                                        displayIndex === index
                                            ? 'bg-black'
                                            : 'border border-black bg-transparent'
                                    )}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* Thumbnail Navigation */}
                {images.length > 1 && !horizontalThumbnails && (
                    <div className="grid grid-cols-4 gap-2 sm:gap-3">
                        {images.map((image, index) => (
                            <button
                                key={image.src + (image.thumbSrc || '')}
                                onClick={handleThumbnailClick}
                                data-index={index}
                                className={`
                                aspect-square overflow-hidden rounded-none bg-muted
                                border-2 transition-colors cursor-pointer
                                ${
                                    selectedImageIndex === index
                                        ? 'border-primary'
                                        : 'border-transparent hover:border-border'
                                }
                            `}>
                                <img
                                    src={image.thumbSrc || image.src}
                                    alt={image.alt || imageAltFallback}
                                    className="w-full h-full object-cover object-center"
                                    loading="lazy"
                                />
                            </button>
                        ))}
                    </div>
                )}

                {/* Horizontal Scrollable Thumbnail Strip */}
                {images.length > 1 && horizontalThumbnails && (
                    <div className="relative flex items-center gap-2">
                        {images.length > 4 && (
                            <button
                                type="button"
                                onClick={handleScrollThumbnailsLeft}
                                className={cn(
                                    'hidden sm:flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-none border border-border bg-background shadow-md',
                                    'hover:bg-muted transition-colors',
                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                                )}
                                aria-label={tCommon('previousImage')}>
                                <ChevronLeft className="size-4" />
                            </button>
                        )}
                        <div
                            ref={thumbStripRef}
                            className="flex flex-1 gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                            {images.map((image, index) => (
                                <button
                                    key={image.src + (image.thumbSrc || '')}
                                    onClick={handleThumbnailClick}
                                    data-index={index}
                                    className={cn(
                                        'flex-shrink-0 h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-none bg-muted',
                                        'border-2 transition-colors cursor-pointer',
                                        selectedImageIndex === index
                                            ? 'border-primary'
                                            : 'border-transparent hover:border-border'
                                    )}>
                                    <img
                                        src={image.thumbSrc || image.src}
                                        alt={image.alt}
                                        className="w-full h-full object-cover object-center"
                                        loading="lazy"
                                    />
                                </button>
                            ))}
                        </div>
                        {images.length > 4 && (
                            <button
                                type="button"
                                onClick={handleScrollThumbnailsRight}
                                className={cn(
                                    'hidden sm:flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-none border border-border bg-background shadow-md',
                                    'hover:bg-muted transition-colors',
                                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                                )}
                                aria-label={tCommon('nextImage')}>
                                <ChevronRight className="size-4" />
                            </button>
                        )}
                    </div>
                )}
            </div>
        </UITarget>
    );
}
