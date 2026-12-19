import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from '@/components/storefront-image';
import { ChevronLeft, ChevronRight, Maximize2, Play, X, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    PRODUCT_HERO_SIZES,
    PRODUCT_THUMBNAIL_SIZES,
    productDetailImageUrl,
    productHeroSrcSet,
    productThumbnailSrcSet,
} from '@/features/products/product-image';

interface ProductImageCarouselProps {
    images: Array<{
        id: string;
        preview: string;
    }>;
    runwayVideoUrl?: string | null;
}

export function ProductImageCarousel({ images, runwayVideoUrl }: ProductImageCarouselProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [showVideo, setShowVideo] = useState(false);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [isZoomed, setIsZoomed] = useState(false);
    const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
    const touchStartRef = useRef<{ x: number; y: number } | null>(null);
    const didSwipeRef = useRef(false);
    const SWIPE_THRESHOLD = 40;

    const handleTouchStart = (e: React.TouchEvent) => {
        if (e.touches.length !== 1) return;
        touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        didSwipeRef.current = false;
    };

    const handleTouchEnd = (e: React.TouchEvent, disableWhenZoomed = false) => {
        if (!touchStartRef.current || images.length <= 1) {
            touchStartRef.current = null;
            return;
        }
        if (disableWhenZoomed && isZoomed) {
            touchStartRef.current = null;
            return;
        }
        const touch = e.changedTouches[0];
        const dx = touch.clientX - touchStartRef.current.x;
        const dy = touch.clientY - touchStartRef.current.y;
        touchStartRef.current = null;

        // Only trigger slide change on a predominantly horizontal swipe
        if (Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.2) {
            didSwipeRef.current = true;
            if (dx < 0) {
                goToNext();
            } else {
                goToPrevious();
            }
        }
    };

    useEffect(() => {
        if (!lightboxOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setLightboxOpen(false);
                setIsZoomed(false);
            } else if (e.key === 'ArrowLeft') {
                setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
            } else if (e.key === 'ArrowRight') {
                setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
            }
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKey);
        };
    }, [lightboxOpen, images.length]);

    if (!images || images.length === 0) {
        return (
            <div className="aspect-square bg-muted rounded-xl flex items-center justify-center">
                <span className="text-muted-foreground">No images available</span>
            </div>
        );
    }

    const goToPrevious = () => {
        setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    };

    const goToNext = () => {
        setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    };

    return (
        <div className="space-y-4">
            {/* Main Image or Runway Film */}
            <div className="relative aspect-[3/4] bg-muted rounded-xl overflow-hidden group cursor-crosshair">
                {showVideo && runwayVideoUrl ? (
                    <video
                        src={runwayVideoUrl}
                        autoPlay
                        muted
                        loop
                        playsInline
                        controls
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <button
                        type="button"
                        onTouchStart={handleTouchStart}
                        onTouchEnd={(e) => handleTouchEnd(e)}
                        onClick={() => {
                            if (didSwipeRef.current) {
                                didSwipeRef.current = false;
                                return;
                            }
                            setIsZoomed(false);
                            setLightboxOpen(true);
                        }}
                        aria-label="Open high-resolution zoom view"
                        className="relative block w-full h-full cursor-zoom-in touch-pan-y select-none"
                    >
                        <Image
                            src={productDetailImageUrl(images[currentIndex].preview, 1024)}
                            srcSet={productHeroSrcSet(images[currentIndex].preview)}
                            alt={`Product image ${currentIndex + 1}`}
                            fill
                            className="object-cover hover:scale-105 transition-transform duration-500"
                            sizes={PRODUCT_HERO_SIZES}
                            priority={currentIndex === 0}
                        />
                        <span className="absolute top-3 right-3 size-9 rounded-full bg-background/80 backdrop-blur-sm border border-border/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                            <Maximize2 className="size-4" />
                        </span>
                    </button>
                )}

                {/* Navigation Arrows */}
                {!showVideo && images.length > 1 && (
                    <>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="absolute left-3 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background shadow-sm opacity-80 md:opacity-0 md:group-hover:opacity-100 transition-opacity rounded-full"
                            onClick={goToPrevious}
                            aria-label="Previous image"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="absolute right-3 top-1/2 -translate-y-1/2 bg-background/80 hover:bg-background shadow-sm opacity-80 md:opacity-0 md:group-hover:opacity-100 transition-opacity rounded-full"
                            onClick={goToNext}
                            aria-label="Next image"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </Button>
                    </>
                )}

                {/* Image Counter */}
                {!showVideo && images.length > 1 && (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-background/80 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-medium">
                        {currentIndex + 1} / {images.length}
                    </div>
                )}
            </div>

            {/* Thumbnail Grid */}
            {(images.length > 1 || Boolean(runwayVideoUrl)) && (
                <div className="grid grid-cols-4 gap-3">
                    {images.map((image, index) => (
                        <button
                            type="button"
                            key={image.id}
                            onClick={() => {
                                setShowVideo(false);
                                setCurrentIndex(index);
                            }}
                            className={`aspect-[3/4] relative rounded-lg overflow-hidden transition-all duration-200 ${
                                !showVideo && index === currentIndex
                                    ? 'ring-2 ring-primary ring-offset-2 scale-105'
                                    : 'ring-1 ring-border hover:ring-muted-foreground opacity-70 hover:opacity-100'
                            }`}
                        >
                            <Image
                                src={productDetailImageUrl(image.preview, 176)}
                                srcSet={productThumbnailSrcSet(image.preview)}
                                alt={`Thumbnail ${index + 1}`}
                                fill
                                className="object-cover"
                                sizes={PRODUCT_THUMBNAIL_SIZES}
                            />
                        </button>
                    ))}
                    {runwayVideoUrl && (
                        <button
                            type="button"
                            onClick={() => setShowVideo(true)}
                            className={`aspect-[3/4] relative rounded-lg overflow-hidden bg-neutral-950 text-white flex flex-col items-center justify-center gap-1.5 transition-all duration-200 ${
                                showVideo
                                    ? 'ring-2 ring-primary ring-offset-2 scale-105'
                                    : 'ring-1 ring-border hover:ring-muted-foreground opacity-85 hover:opacity-100'
                            }`}
                        >
                            <Play className="size-5 fill-current" />
                            <span className="text-[9px] font-mono uppercase tracking-widest">
                                Runway Film
                            </span>
                        </button>
                    )}
                </div>
            )}

            {lightboxOpen && typeof document !== 'undefined' && createPortal(
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="High-resolution weave inspection"
                    onClick={() => {
                        setLightboxOpen(false);
                        setIsZoomed(false);
                    }}
                    className="fixed inset-0 z-[100] bg-black text-white flex flex-col justify-between p-2 sm:p-4"
                >
                    <div
                        className="flex items-center justify-between relative z-10"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <span className="text-xs font-mono uppercase tracking-[0.25em] text-white/75">
                            {currentIndex + 1} / {images.length} · Click image to {isZoomed ? 'reset' : 'inspect weave'}
                        </span>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => setIsZoomed((z) => !z)}
                                className="text-white hover:bg-white/10 rounded-full"
                                aria-label={isZoomed ? 'Zoom out' : 'Zoom in'}
                            >
                                {isZoomed ? <ZoomOut className="size-5" /> : <ZoomIn className="size-5" />}
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                    setLightboxOpen(false);
                                    setIsZoomed(false);
                                }}
                                className="text-white hover:bg-white/10 rounded-full"
                                aria-label="Close zoom view"
                            >
                                <X className="size-5" />
                            </Button>
                        </div>
                    </div>

                    <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden my-2">
                        <div
                            className="relative w-full h-full flex items-center justify-center overflow-hidden touch-pan-y select-none"
                            onTouchStart={handleTouchStart}
                            onTouchEnd={(e) => handleTouchEnd(e, true)}
                        >
                            <img
                                src={productDetailImageUrl(images[currentIndex].preview, 1920)}
                                alt={`High resolution view ${currentIndex + 1}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (didSwipeRef.current) {
                                        didSwipeRef.current = false;
                                        return;
                                    }
                                    setIsZoomed((z) => !z);
                                }}
                                onMouseMove={(e) => {
                                    if (!isZoomed) return;
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    setZoomOrigin({
                                        x: ((e.clientX - rect.left) / rect.width) * 100,
                                        y: ((e.clientY - rect.top) / rect.height) * 100,
                                    });
                                }}
                                style={
                                    isZoomed
                                        ? {
                                              transform: 'scale(2.2)',
                                              transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                                          }
                                        : undefined
                                }
                                className={`max-h-full max-w-full w-auto h-auto object-contain transition-transform duration-200 ${isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
                            />
                        </div>

                        {images.length > 1 && (
                            <>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        goToPrevious();
                                    }}
                                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-black/70 hover:bg-black/90 text-white rounded-full"
                                    aria-label="Previous image"
                                >
                                    <ChevronLeft className="size-6" />
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        goToNext();
                                    }}
                                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-black/70 hover:bg-black/90 text-white rounded-full"
                                    aria-label="Next image"
                                >
                                    <ChevronRight className="size-6" />
                                </Button>
                            </>
                        )}
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
