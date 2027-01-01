/* Only in the test build: make every module export reachable from the browser tests. */
import * as m0 from './colour/colour.js';
import * as m1 from './colour/gradient.js';
import * as m2 from './core/dom.js';
import * as m3 from './core/history.js';
import * as m4 from './core/state.js';
import * as m5 from './core/ui.js';
import * as m6 from './data/flowers.js';
import * as m7 from './features/clipboard.js';
import * as m8 from './features/editing.js';
import * as m9 from './features/input.js';
import * as m10 from './features/inspect.js';
import * as m11 from './features/io.js';
import * as m12 from './features/paths.js';
import * as m13 from './features/planting.js';
import * as m14 from './features/sampler.js';
import * as m15 from './grid/draw.js';
import * as m16 from './grid/renderer.js';
import * as m17 from './ui/collection.js';
import * as m18 from './ui/dialogs.js';
import * as m19 from './ui/layout.js';
import * as m20 from './ui/organiser.js';
import * as m21 from './ui/toolbar.js';
import * as m22 from './ui/shell.js';
import * as m23 from './ui/breeding.js';
import * as m24 from './core/breeding-path.js';
import * as m25 from './core/shapes.js';
import * as m26 from './ui/icons.js';
import * as m27 from './ui/recipe.js';
import * as m28 from './ui/tool-options.js';
import * as m29 from './ui/plant-panel.js';
import * as m30 from './ui/svg.js';
import * as m31 from './ui/tour.js';
import * as m32 from './core/sort.js';
import * as m33 from './ui/appearance.js';
import * as m34 from './colour/theme.js';
for (const mod of [m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m15, m16, m17, m18, m19, m20, m21, m22, m23, m24, m25, m26, m27, m28, m29, m30, m31, m32, m33, m34]) {
  for (const name of Object.keys(mod)) Object.defineProperty(window, name, { get: () => mod[name], configurable: true });
}
