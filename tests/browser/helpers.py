"""Open the menu, tab or fold that holds a control before the test uses it, like a user would."""
from playwright.sync_api import Browser, Page

_REVEAL = """sel => {
  const node = document.querySelector(sel);
  if (!node) return;
  if (node.closest('#filterPanel[hidden]')) document.querySelector('#filterToggle').click();
  const tools = node.closest('#tools');
  if (tools && !node.checkVisibility()) document.querySelector('#toolBtn').click();
  const drop = node.closest('.dropdown');
  if (drop && node.closest('.drop-panel') && !node.checkVisibility()) drop.querySelector('.drop-btn').click();
  const tab = node.closest('#right section[data-tab]');
  if (tab && !tab.checkVisibility()) document.querySelector(`[data-panel=${tab.dataset.tab}]`)?.click();
  const fold = node.closest('details:not([open])');
  if (fold && !node.matches('summary')) fold.open = true;
}"""

def _wrap(name):
    original = getattr(Page, name)
    def method(self, selector, *args, **kwargs):
        if selector.startswith(('#', '.', 'button[data-tool', '[data-')):
            try:
                self.evaluate(_REVEAL, selector)
            except Exception:
                pass
        return original(self, selector, *args, **kwargs)
    setattr(Page, name, method)

def _english(name):
    """The tests read English texts, whatever language the machine is set to."""
    original = getattr(Browser, name)
    def method(self, *args, **kwargs):
        kwargs.setdefault('locale', 'en-US')
        return original(self, *args, **kwargs)
    setattr(Browser, name, method)

for _name in ('new_page', 'new_context'):
    _english(_name)

for _name in ('click', 'tap', 'fill', 'select_option', 'check', 'uncheck'):
    _wrap(_name)
