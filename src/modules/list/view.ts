// How the list screen shows the list: search and optimistic changes. Pure functions on a
// ListSnapshot, used in the browser.

import { normalizeName } from "@/lib/names";
import type { ListCategory, ListSnapshot } from "./snapshot";

/**
 * A change shown before the server confirms it, so checking and +/- feel instant (spec
 * 19). Absolute values, not deltas: applying one twice (once on the old list, once on the
 * server's answer) gives the same result.
 */
export type OptimisticChange =
  | { kind: "checked"; productId: string; isChecked: boolean }
  | { kind: "quantity"; productId: string; quantity: number | null };

/**
 * The list to show when the server sends one: the newer of the two. An answer or a
 * reload that arrives late never replaces a newer list (spec 12.2).
 */
export function newerList(shown: ListSnapshot, received: ListSnapshot): ListSnapshot {
  return received.revision >= shown.revision ? received : shown;
}

export function applyOptimistic(list: ListSnapshot, change: OptimisticChange): ListSnapshot {
  return {
    ...list,
    categories: list.categories.map((category) => ({
      ...category,
      products: category.products.map((product) => {
        if (product.id !== change.productId) return product;
        return change.kind === "checked"
          ? { ...product, isChecked: change.isChecked }
          : { ...product, quantity: change.quantity };
      }),
    })),
  };
}

/**
 * The categories to show: only those with products, and while searching, only the
 * products whose name contains the search (spec 8.8), in every category, open or closed.
 */
export function visibleCategories(list: ListSnapshot, search: string): ListCategory[] {
  const query = normalizeName(search);
  return list.categories
    .map((category) =>
      query
        ? {
            ...category,
            products: category.products.filter((product) =>
              normalizeName(product.name).includes(query),
            ),
          }
        : category,
    )
    .filter((category) => category.products.length > 0);
}
