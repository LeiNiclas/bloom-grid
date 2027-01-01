import './styles/app.css';
import { fillBlendSelects, initOrganiser } from './ui/organiser.js';
import { initToolbar, renderAll, setTool, zoomToFit } from './ui/toolbar.js';
import { arrangeControls, initLayout } from './ui/layout.js';
import { $ } from './core/dom.js';
import { initRenderer } from './grid/renderer.js';
import { initBreeding } from './ui/breeding.js';
import { initToolOptions } from './ui/tool-options.js';
import { initPlantPanel } from './ui/plant-panel.js';
import { initShell } from './ui/shell.js';
import { firstVisit, initState, loadProblem, storageWorks } from './core/state.js';
import { initTour, startTour } from './ui/tour.js';
import { initAppearance } from './ui/appearance.js';
import { initResources } from './ui/resources.js';
import { initShortcuts } from './ui/shortcuts.js';
import { prefs } from './ui/shell.js';
import { initDialogs, toast } from './ui/dialogs.js';
import { initSvgIcons } from './ui/svg.js';
import { initInput } from './features/input.js';
import { initIo } from './features/io.js';
import { initBackup } from './ui/backup.js';
import { initSampler } from './features/sampler.js';


initSvgIcons();
initState();
initRenderer();
initInput();
initOrganiser();
initToolbar();
initLayout();
initShell();
initAppearance();
initResources();
initShortcuts();
initToolOptions();
initPlantPanel();
initBreeding();
initIo();
initBackup();
initSampler();
initDialogs();
fillBlendSelects();
renderAll();
setTool('paint');
arrangeControls();
initTour();
requestAnimationFrame(() => {
  zoomToFit(false);
  /* Not in the test build, where it would cover the app in every test. */
  if (import.meta.env.MODE !== 'test' && firstVisit && !prefs.tourSeen) startTour();
});
if (!storageWorks) Object.assign($('saveState'), { textContent: 'No storage!', style: 'color: var(--danger)' });
if (!storageWorks) toast('This browser blocks local storage. Use Export JSON to keep your work.');
else if (loadProblem) toast(loadProblem);

if (import.meta.env.MODE === 'test') import('./test-hooks.js');
