/*
 * AfriTaboo Grid configuration
 * ----------------------------
 * ENDPOINT: paste the Google Apps Script "Web app" URL here after deploying
 *           backend/Code.gs (see README.md). Leave empty to run in
 *           "local test mode": answers are kept on the device and can be
 *           downloaded as JSON, nothing is sent anywhere.
 *           This must be the GRID deployment, not the one in ../taboo/config.js.
 */
window.AFRITABOO_GRID_CONFIG = {
  ENDPOINT: "",

  // Shown in the study information. Leave empty to hide the contact line.
  CONTACT_EMAIL: "",

  // Bump when you change questions, so rows can be traced to a form version.
  FORM_VERSION: "grid-2026.12.02",

  // How many taboos to show per round. 0 = show every taboo not yet answered.
  // People can do another round after submitting.
  BATCH_SIZE: 25,

  // Show the "N answers so far" counter on the welcome screen.
  SHOW_PUBLIC_COUNT: true
};
