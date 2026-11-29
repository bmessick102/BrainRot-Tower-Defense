// The game's own Vite config, plus one change for the capture: no file watcher. Other tools write temp files in the
// repo while the dev server runs, and watching locked files crashes Vite on Windows (EBUSY); the capture needs no hot
// reload. Run from the repo root:
//   npx vite --config trailer/scripts/capture/vite.capture.config.mjs --port 5350 --strictPort
import gameConfig from '../../../vite.config.js';

export default {
  ...gameConfig,
  server: { ...(gameConfig.server || {}), watch: null }
};
