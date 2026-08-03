# Mobile-First Home Screen Redesign

Give the home page a proper native food-app feel on phones, while the desktop home page stays exactly as it is today. No data, routing, or business logic changes — only presentation.

## Mobile home (new)

A scrolling feed, top to bottom:

1. **Header row** — greeting ("Hi there" / user's first name when signed in), current delivery area or preferred store name, and a sign in / account action on the right.
2. **Search bar** — tapping it navigates to the menu page (no new search backend).
3. **Promo banner** — a compact card with the hero image (vendor hero when the user has a preferred store, otherwise the default kota hero) and the "Order Now" action.
4. **Category chips** — horizontally scrollable row built from the existing menu categories; tapping navigates to the menu.
5. **Featured stores** — horizontal cards using the already-approved vendors data (logo, name, rating, area, delivery fee, load-shedding badge), matching the styling already used by the preferred-store picker.
6. **Why Kota Kings** — the three existing feature points ("Made with Love", "Fresh & Fast", "Local Favorite") condensed into a compact row.
7. **Bottom CTA** — the existing "Start Your Order" animated button, above the tab bar.

## Bottom tab bar (mobile only)

Fixed bottom navigation with Home, Menu, Orders, Account. Active tab highlighted with the brand colour. The existing top navbar and hamburger menu stay for everything else. Pages get bottom padding so the bar never covers content.

## Desktop

Unchanged: same hero, features grid, and CTA section as today. The new mobile layout renders only below the `md` breakpoint.

## Technical notes

- New components: `src/components/home/MobileHome.tsx` (plus small sub-parts for the search bar, category rail, and store rail) and `src/components/MobileTabBar.tsx`.
- `src/pages/Index.tsx` keeps its existing data fetching (vendor hero lookup, auth state) and renders `MobileHome` on small screens, the current sections on `md+`.
- Store data comes from the existing `useApprovedVendors` hook; categories come from the same `menu_items` query shape already used by the menu page (distinct categories, with a safe fallback list if the query returns nothing).
- The tab bar mounts in `src/App.tsx` so it appears across app routes on mobile; it is hidden on `md+`.
- All colours use existing semantic tokens (`kota-red`, `kota-yellow`, `primary`, `muted`, etc.) — no hardcoded colour classes, dark mode preserved.
