/*
 * AfriTaboo Grid configuration
 * ----------------------------
 * ENDPOINT: the same Apps Script relay as the Taboo form (../taboo/config.js).
 *           It saves Grid answers to the same private repo, under grid/submissions/.
 *           The relay must be running the current ../taboo/backend/Code.gs, which
 *           understands Grid submissions (see README.md).
 *           Leave empty to run in "local test mode": answers stay on the device.
 */
window.AFRITABOO_GRID_CONFIG = {
  ENDPOINT: "https://script.google.com/macros/s/AKfycbxm6VntiogWBRUg3Xfz_T44ZgSlnVmnszCuO-qJ-8ninJJlqRdWrMk9PvzhGHTB0Mv-/exec",

  // Shown in the study information. Leave empty to hide the contact line.
  CONTACT_EMAIL: "",

  // Bump when you change questions, so rows can be traced to a form version.
  FORM_VERSION: "grid-2026.12.10",

  // Taboos per set. 88 taboos = 3 sets of 30, 30 and 28, plus one attention check shown a second time in
  // each set (so 31, 31, 29 cards). Each person gets their own random order. Each set is sent when it's finished; people then choose
  // "Keep going" or "Finish here". 0 = one set with every taboo.
  BATCH_SIZE: 30,

  // Show the "N answers so far" counter on the welcome screen.
  SHOW_PUBLIC_COUNT: true
};
