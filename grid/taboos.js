/*
 * The taboos shown in the grid.
 * -----------------------------
 * Each item needs a stable `id` that never changes or gets reused (answers are
 * stored against it), plus the text in at least one language. The page shows
 * the participant's interface language (en / fr / ar) and falls back to
 * English, then French, then Arabic when a translation is missing.
 *
 *   { id: "g0001", en: "Giving something with the left hand.",
 *                  fr: "Donner quelque chose de la main gauche.",
 *                  ar: "إعطاء شيء باليد اليسرى." }
 *
 * Rules of thumb:
 *   - Never change the meaning of an item once people have answered it.
 *     Fix a typo in place; for a real change, retire the item and add a new id.
 *   - To retire an item, add `retired: true` (keeps old answers interpretable).
 *   - Bump SET_VERSION whenever the list changes; it is saved with every answer.
 */
window.AFRITABOO_GRID_TABOOS = {
  SET_VERSION: "empty",
  items: [
    // Taboos go here.
  ]
};
