
import * as smokeScenario from './scenarios/smoke.test.js';
import * as loadScenario from './scenarios/load.test.js';
import { cfg } from './config.js';

// Selecciona el escenario según ENV/JSON
const scenario = cfg.scenario === 'load' ? loadScenario : smokeScenario;
// Re-exporta las opciones del escenario elegido (vus, duration o stages)
export const options = scenario.options;
// Exporta la función default del escenario elegido
export default scenario.default;

