/* The "Resources" dialog: fan project notice, sources and licences. */
import { $ } from '../core/dom.js';
import { closeSheet } from './layout.js';

export function initResources() {
  $('resourcesBtn').onclick = () => {
    closeSheet();
    $('resources').showModal();
  };
}
