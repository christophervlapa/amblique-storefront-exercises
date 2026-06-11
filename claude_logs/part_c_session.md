## USER

<ide_opened_file>The user opened the file /home/name/dev/techtests/amblique-storefront-exercises/src/components/image-gallery/index.tsx in the IDE. This may or may not be related to the current task.</ide_opened_file>
For tailwind desktop breakpoint for the ProductImage component:
1. On hover of ProductImage, the image cycles through all available images
2. The animation between images is a tailwind opacity fade, no left or right slide animation
3. Hover the left 50% of the image it opacity fades to the previous image, hover right 50% it opacity fades to the next image
4. If only one image no fade cycle behaviour is added, the single image is rendered no animation, no fade functionality
5. If multiple images, only the first image is eager loaded, all other images are lazy loaded.

## ASSISTANT

Let me read the current image gallery component and related files to understand the existing structure.

## ASSISTANT

Now let me find the ProductImage component.

## ASSISTANT

Now I have a clear picture. Let me implement the desktop hover opacity fade cycling on `ProductImageContainer`.

## ASSISTANT

Now I have everything I need. Let me implement the hover fade cycling in `ProductImageContainer`.

## ASSISTANT

Let me verify the final file looks correct:

## ASSISTANT

Good. Now let me run the typecheck and tests to verify nothing is broken:

## ASSISTANT

The type errors are pre-existing in other files, not from my changes. Let me run the product image tests:

## ASSISTANT

All 8 tests pass. The implementation is complete.

Here's a summary of what was added to [ProductImageContainer](src/components/product-image/index.tsx):

**Stacked image rendering** (multi-image case): All images are rendered as `absolute inset-0` layers inside the Link. Only the active layer has `opacity-100`; the rest are `opacity-0` with `transition-opacity duration-300` — no slide, pure Tailwind opacity fade.

**Hover cycling** (desktop only, `≥1024px` via `window.matchMedia`):
- `handleMouseEnter`: gates on desktop + multiple images, initializes `hoverIndex` from the current `selectedImageIndex`, then starts a 700ms interval
- `handleMouseMove`: updates a `hoverSideRef` (`'left'` | `'right'`) based on whether cursor is in the left or right 50% of the container
- `handleMouseLeave`: clears the interval, resets `isHovering` (display snaps back to `selectedImageIndex`)
- The interval reads `hoverSideRef.current` on each tick — no stale closure, direction updates instantly as cursor moves between halves

**Single image**: no stacking, no hover handlers triggered (guarded by `hasMultipleImages`), rendered as a plain `<ProductImage>` with `loading="eager"`.

**Loading priority**: in the stacked case, `index === 0` gets `loading="eager"`, all others get `loading="lazy"`.

## USER

<ide_opened_file>The user opened the file /home/name/dev/techtests/amblique-storefront-exercises/src/components/image-gallery/index.tsx in the IDE. This may or may not be related to the current task.</ide_opened_file>
You've implimented on the wrong file. The implimentation needs to be on @src/components/image-gallery/index.tsx

## ASSISTANT

I'll revert the `product-image/index.tsx` changes first, then implement on the correct file.

## ASSISTANT

Good, `product-image/index.tsx` is restored. Now let me implement on the correct file:

## ASSISTANT

`cn` is already imported. Let me remove the duplicate.

## ASSISTANT

Now let me implement the hover fade cycling on the main image section of `ImageGallery`:

## ASSISTANT

Good — state is declared, now I need to wire up the handlers and update the main image JSX. Let me read the current file to see the full picture.

## ASSISTANT

Now I'll add the handlers and rewrite the main image section in one edit:

## ASSISTANT

Now wire up the handlers and stack the images in the main image JSX:

## ASSISTANT

No tests for this component. Let me do a quick typecheck to confirm no errors in the file:

## ASSISTANT

No errors in the file. Here's what was implemented in [image-gallery/index.tsx](src/components/image-gallery/index.tsx):

**Stacked images** (multi-image): All images rendered as `absolute inset-0` layers; active layer is `opacity-100`, others `opacity-0`, with `transition-opacity duration-300` — pure Tailwind fade, no slide.

**Hover cycling** (desktop `≥1024px` only, gated via `window.matchMedia`):
- `handleMouseEnter` — starts a 700ms interval cycling `hoverIndex` in the direction of `hoverSideRef`
- `handleMouseMove` — updates `hoverSideRef` to `'left'` or `'right'` based on cursor position relative to 50% of the container width
- `handleMouseLeave` — clears the interval, sets `isHovering = false` (display snaps back to `selectedImageIndex`)
- Cleanup `useEffect` clears the interval on unmount

**Single image**: no handlers fire (guarded by `images.length <= 1`), single `DynamicImage` rendered with no stacking.

**Loading**: index 0 gets `loading="eager"` (and `priority="high"` when `eager` prop is set); all other images get `loading="lazy"`.

## USER

<ide_opened_file>The user opened the file /home/name/dev/techtests/amblique-storefront-exercises/src/components/image-gallery/index.tsx in the IDE. This may or may not be related to the current task.</ide_opened_file>
Add carousel style dot indicators to the bottom of the main image:
1. Image being shown shows as a filled dot
2. Images not being shown are outline dot
3. These are aria-hidden, decorative only
4. There is no functionality beyond showing the current image and total number of images

## ASSISTANT

Done. The dot indicators sit at the bottom center of the main image container — `bg-white` for the active dot, `border border-white bg-transparent` for the rest, all `size-2 rounded-full`. They're `aria-hidden="true"`, purely decorative, and track `displayIndex` so they update during both thumbnail selection and hover cycling.

## USER

<ide_opened_file>The user opened the file /home/name/dev/techtests/amblique-storefront-exercises/src/components/image-gallery/index.tsx in the IDE. This may or may not be related to the current task.</ide_opened_file>
For tailwind mobile breakpoint:
1. Replace the hover with swipe to move forward and back through images. This is to be implimented as a useSwipe hook NO library, use JS and react
2. retain the hover functionality for desktop, swipe ONLY for mobile

## ASSISTANT

Let me check the hooks directory for naming conventions first.

## ASSISTANT

Now I'll create the hook then wire it into the gallery.

## ASSISTANT

Now wire it into the gallery — import the hook, add mobile-gated swipe callbacks, and spread the handlers onto the main image div:

## ASSISTANT

Now add the swipe callbacks after the existing hover handlers, then spread the handlers on the main image div:

## ASSISTANT

Those three errors are pre-existing (the nav arrows were commented out earlier). No errors from my changes. The implementation is complete.

**`src/hooks/use-swipe.ts`** — pure hook, no library:
- Tracks `touchStartX` in a ref on `onTouchStart`
- On `onTouchEnd`, computes `delta = endX - startX`; fires `onSwipeLeft` (delta < 0, finger moved left → next) or `onSwipeRight` (delta > 0 → previous) if the delta clears the threshold (default 50px)

**`src/components/image-gallery/index.tsx`** — integration:
- `swipeHandlers` returned by `useSwipe`; each callback guards with `window.matchMedia('(min-width: 1024px)')` so swipe navigation is mobile-only
- `swipeHandlers` spread onto the main image div only when `hasMultipleImages`; desktop hover cycling is already gated the same way in `handleMouseEnter`
- Dot indicators track `displayIndex` which is `selectedImageIndex` on mobile, so they update correctly on swipe

## USER

<ide_opened_file>The user opened the file /home/name/dev/techtests/amblique-storefront-exercises/src/components/image-gallery/index.tsx in the IDE. This may or may not be related to the current task.</ide_opened_file>
Primary image must be SSR, the image swipe and cycling is to be a client side progressive enchancement to avoid hydration mismatch error risk

## ASSISTANT

Let me read the current main image section to write a precise edit.

## ASSISTANT

The pattern is clear: SSR renders the primary image only; after hydration, the stacked layers + event handlers + dots are added as a client-side enhancement with no visual flash (index 0 shows the same image in both states).

## ASSISTANT

Now add the `useEffect` and update the main image div in one pass:

## ASSISTANT

Only the pre-existing unused-nav-arrows warnings — no new errors.

**What changed and why:**

- `isMounted` starts `false` on both server and client, so SSR and the initial client render are identical: a single `DynamicImage` for `images[0]`, no event handlers, no dot indicators.
- `useEffect(() => { setIsMounted(true); }, [])` fires only after hydration, at which point React switches to the stacked layers + attaches hover/swipe handlers + renders dots.
- No visual flash: when `isMounted` flips to `true`, `displayIndex` is still `0`, so the first stacked layer is `opacity-100` showing the exact same image that was already on screen. React reconciles this without a repaint.
