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
import { type ReactElement, Suspense, lazy, startTransition, useState, useEffect, useRef } from 'react';
import type { ShopperProducts } from '@salesforce/storefront-next-runtime/scapi';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useProductView } from '@/providers/product-view';
import { useCurrentVariant } from '@/hooks/product/use-current-variant';
import { useSelectedVariations } from '@/hooks/product/use-selected-variations';
import { isProductSet, isProductBundle, getDisplayVariationValues } from '@/lib/product-utils';
import { useCheckAndExecutePendingAction } from '@/hooks/check-and-execute-pending-action';
import { useTranslation } from 'react-i18next';
import { UITarget } from '@/targets/ui-target';
import BuyNowPayLater from '@/components/buy-now-pay-later';

const ExpressPayments = lazy(() => import('@/components/checkout/components/express-payments'));

interface ProductCartActionsProps {
    product: ShopperProducts.schemas['Product'];
    /** Called immediately before cart action starts (add or update) - useful for optimistic UI like closing modal */
    onBeforeCartAction?: () => void;
    /** Called after successful cart operation completes (add or update) */
    onCartSuccess?: () => void;
    /** Called if cart operation fails (add or update) */
    onCartError?: (error: unknown) => void;
    /** Called immediately before add to wishlist action starts */
    onBeforeAddToWishlist?: () => void;
    /** Called after successful add to wishlist action completes */
    onAddToWishlistSuccess?: () => void;
    /** Called if add to wishlist operation fails */
    onAddToWishlistError?: (error: unknown) => void;
    /**
     * When provided in add mode, renders a compact two-button layout:
     * "Add to Cart" + "Buy it Now" side by side. Express payments, BNPL,
     * wishlist, and share buttons are hidden in this layout.
     * Typically navigates to the PDP for the full purchase flow.
     */
    onBuyNow?: () => void;
}

export default function ProductCartActions({
    product,
    onBeforeCartAction,
    onCartSuccess,
    onCartError,
    onBeforeAddToWishlist,
    onAddToWishlistSuccess,
    onAddToWishlistError,
    onBuyNow,
}: ProductCartActionsProps): ReactElement {
    const { t } = useTranslation('product');
    const isProductASet = isProductSet(product);
    const isProductABundle = isProductBundle(product);

    const currentVariant = useCurrentVariant({ product });
    const selectedAttributes = useSelectedVariations({ product });

    // Get shared state from context
    const {
        mode,
        isAddingToOrUpdatingCart,
        canAddToCart,
        isMasterOrVariantProduct,
        handleAddToCart,
        handleUpdateCart,
        handleAddToWishlist,
    } = useProductView();

    const isEditMode = mode === 'edit';
    // Compact layout: shown in add mode when a "Buy it Now" handler is provided (e.g. Quick Add modal).
    // Hides express payments, BNPL, wishlist, and share — shopper goes to PDP for those.
    const isCompactAddMode = !isEditMode && !!onBuyNow;

    // Get product ID for pending action matching
    const productToCheck = isMasterOrVariantProduct ? currentVariant : product;
    const currentProductId = productToCheck?.productId || product.id;

    // Check for pending actions and execute if they match this product
    // This handles actions that were initiated before authentication (e.g., addToWishlist)
    useCheckAndExecutePendingAction({
        actionName: 'addToWishlist',
        shouldExecute: (params) => params.productId === currentProductId,
        onMatch: async () => {
            const productToAdd = isMasterOrVariantProduct ? currentVariant : product;
            // Call before callback
            onBeforeAddToWishlist?.();
            try {
                await handleAddToWishlist(productToAdd as ShopperProducts.schemas['Variant']);
                // Call success callback after API completes
                onAddToWishlistSuccess?.();
            } catch (error) {
                onAddToWishlistError?.(error);
                throw error;
            }
        },
    });

    const onAddOrUpdateToCart = async () => {
        // Keep edit-mode optimistic close behavior, but for add-mode quick-add we
        // wait for success so the mounted hook can emit toast + open mini-cart.
        if (isEditMode) {
            onBeforeCartAction?.();
        }

        try {
            // Use handleUpdateCart in edit mode, handleAddToCart in add mode
            if (isEditMode) {
                await handleUpdateCart();
            } else {
                await handleAddToCart();
            }
            // Call success callback after API completes
            onCartSuccess?.();
        } catch (error) {
            onCartError?.(error);
        }
    };

    // Defer ExpressPayments loading until after initial render to improve Lighthouse performance
    const [isMounted, setIsMounted] = useState(false);
    const [shouldLoadExpressPayments, setShouldLoadExpressPayments] = useState(false);

    // Sticky ATC
    const [isSticky, setIsSticky] = useState(false);
    const defaultATCButtonRef = useRef(null);

    useEffect(() => {
        setIsMounted(true);
        // Use startTransition to mark this as non-urgent, allowing initial render to complete first
        startTransition(() => {
            setShouldLoadExpressPayments(true);
        });

        const observer = new IntersectionObserver(
            ([entry]) => {

                // If the trigger el is NOT visible, the button should stick
                setIsSticky(!entry.isIntersecting);
            },
            {
                root: null, // default to browser viewport
                threshold: 0, // trigger as 1px enters or leaves viewport
            }
            );

            // 2. Start tracking the sentinel element
            const currentATC = defaultATCButtonRef.current;

            if (currentATC) {
                observer.observe(currentATC);
            }

            // 3. Clean up the observer on unmount
            return () => {
            if (currentATC) {
                observer.unobserve(currentATC);
            }
        };

    }, []);


    const renderAtcButton = (label: string) => (
        <Button
            data-testid="add-to-cart"
            onClick={() => void onAddOrUpdateToCart()}
            disabled={!canAddToCart || isAddingToOrUpdatingCart}
            className="w-full"
            size="lg">
            {label}
        </Button>
    );

    const defaultLabel = isEditMode
        ? t('updateCart')
        : isAddingToOrUpdatingCart ? t('addingToCart') : t('addToCart');

    const stickyLabel = isMasterOrVariantProduct && !currentVariant && !isProductASet && !isProductABundle
        ? t('selectOptions')
        : defaultLabel;

    const hasPartialSelection = Object.keys(selectedAttributes).length > 0;

    return (
        <div className="mt-6">
            {/* Options Selection Message */}
            {isMasterOrVariantProduct && !currentVariant && !isProductASet && !isProductABundle && (
                <div className="text-destructive font-medium">{t('selectAllOptions')}</div>
            )}
            <UITarget targetId="sfcc.pdp.tax.productMessage" />

            {/* Action Buttons */}
            <div className="flex flex-col gap-3">
                {/* Compact layout (Quick Add modal): Add to Cart + Buy it Now side by side */}
                {isCompactAddMode && !isProductASet && !isProductABundle && (
                    <div className="grid grid-cols-2 gap-3">
                        <Button
                            onClick={() => void onAddOrUpdateToCart()}
                            disabled={!canAddToCart || isAddingToOrUpdatingCart}
                            className="w-full"
                            size="lg">
                            {isAddingToOrUpdatingCart ? t('addingToCart') : t('addToCart')}
                        </Button>
                        <UITarget targetId="sfcc.quickAdd.payments.expressCheckout">
                            <Button
                                onClick={onBuyNow}
                                disabled={!canAddToCart}
                                variant="outline"
                                className="w-full absolute top-0"
                                size="lg">
                                {t('buyItNow')}
                            </Button>
                        </UITarget>
                    </div>
                )}

                {/* Standard layout: single Add to Cart / Update button */}
                {/* [!] CVL - I'm not testing the CTA as it broke the API last time I think... */}
                {!isCompactAddMode && !isProductASet && !isProductABundle && (
                    <>
                        {/* Sentinel for IntersectionObserver */}
                        <div ref={defaultATCButtonRef} />

                        {/* Default in-flow button */}
                        {renderAtcButton(defaultLabel)}

                        {/* Sticky overlay — mobile only, slides up from bottom */}
                        {isMounted && <div
                            data-cvl="sticky"
                            className={cn(
                                'fixed bottom-0 left-0 right-0 z-50 md:hidden',
                                'bg-background border-t border-border p-4',
                                'transform transition-transform duration-300 ease-out',
                                isSticky ? 'translate-y-0' : 'translate-y-full'
                            )}
                        >
                            <div className="mb-3 flex flex-col gap-1">
                                <p className="text-sm font-medium">{product.name}</p>
                                {isMasterOrVariantProduct && !isProductASet && !isProductABundle && (
                                    hasPartialSelection ? (
                                        <p className="text-xs text-muted-foreground">
                                            {Object.entries(
                                                getDisplayVariationValues(product.variationAttributes ?? [], selectedAttributes)
                                            )
                                            .map(([attr, val]) => `${attr}: ${val}`)
                                            .join(' / ')}
                                        </p>
                                    ) : (
                                        <p className="text-destructive text-xs">{t('selectOptions')}</p>
                                    )
                                )}
                            </div>
                            {renderAtcButton(stickyLabel)}
                        </div>}
                    </>
                )}

                {/* Express Payments — standard layout only, vertical for PDP */}
                {!isCompactAddMode &&
                    !isProductASet &&
                    !isProductABundle &&
                    !isEditMode &&
                    shouldLoadExpressPayments && (
                        <UITarget targetId="sfcc.pdp.payments.expressCheckout">
                            <Suspense fallback={null}>
                                <ExpressPayments
                                    layout="vertical"
                                    separatorPosition="top"
                                    separatorText={t('expressPayments.separatorBuyWith')}
                                    disabled={!canAddToCart}
                                />
                            </Suspense>
                        </UITarget>
                    )}

                <UITarget targetId="sfcc.pdp.after.addToCart">
                    {!isCompactAddMode && !isEditMode && currentProductId && (
                        <BuyNowPayLater productId={String(currentProductId)} />
                    )}
                </UITarget>
                <UITarget targetId="sfcc.pdp.bnpl.message" />
            </div>
        </div>
    );
}
