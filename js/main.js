/**
 * Sets up Justified Gallery.
 */
if (!!$.prototype.justifiedGallery) {
  var options = {
    rowHeight: 140,
    margins: 4,
    lastRow: "justify"
  };
  $(".article-gallery").justifiedGallery(options);
}

$(document).ready(function() {

  /**
   * Shows the responsive navigation menu on mobile.
   */
  $("#header > #nav > ul > .icon a").click(function(event) {
    event.preventDefault();
    const menu = $("#header > #nav > ul").toggleClass("responsive");
    this.setAttribute("aria-expanded", menu.hasClass("responsive"));
  });
});

// The same outline stays beside the article on wide screens and opens from the toolbar on small ones.
(function () {
  const tools = document.querySelector('.reading-tools');
  if (!tools) return;

  const desktop = matchMedia('(min-width: 66rem)');
  const toc = tools.querySelector('#toc');
  const scroller = tools.querySelector('.toc-scroll');
  let opened;
  let current;

  function revealCurrent() {
    if (!current || !scroller.clientHeight) return;
    const nav = scroller.getBoundingClientRect();
    const item = current.getBoundingClientRect();
    if (item.top < nav.top || item.bottom > nav.bottom) {
      scroller.scrollTop += item.top - nav.top - nav.height / 3;
    }
  }

  function showPanel(button) {
    if (opened) {
      const pane = document.getElementById(opened.getAttribute('aria-controls'));
      if (pane === toc) pane.classList.remove('is-open');
      else pane.hidden = true;
      opened.setAttribute('aria-expanded', 'false');
    }
    opened = button;
    if (!button) return;
    const pane = document.getElementById(button.getAttribute('aria-controls'));
    button.setAttribute('aria-expanded', 'true');
    if (pane === toc) {
      toc.classList.add('is-open');
      revealCurrent();
    } else {
      pane.hidden = false;
    }
  }

  tools.querySelectorAll('.reading-actions button').forEach(button => {
    button.addEventListener('click', () => showPanel(opened === button ? null : button));
  });
  document.addEventListener('click', event => {
    if (opened && (!tools.contains(event.target) || event.target.closest('a'))) showPanel(null);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && opened) {
      opened.focus({ preventScroll: true });
      showPanel(null);
    }
  });
  desktop.addEventListener('change', () => showPanel(null));
  if (!toc) return;

  // H1 and H2 are always visible. Deeper branches follow the active section.
  const branches = new Map();
  toc.querySelectorAll('.toc-child').forEach((list, index) => {
    if (list.firstElementChild.matches('.toc-level-1, .toc-level-2')) return;
    const link = list.previousElementSibling;
    const toggle = document.createElement('button');
    toggle.className = 'toc-toggle';
    toggle.type = 'button';
    list.id = 'toc-branch-' + index;
    toggle.setAttribute('aria-controls', list.id);
    toggle.setAttribute('aria-label', link.textContent.trim() + ' 子目录');
    link.after(toggle);
    const expand = value => {
      list.hidden = !value;
      toggle.setAttribute('aria-expanded', String(value));
    };
    expand(false);
    toggle.addEventListener('click', () => expand(list.hidden));
    branches.set(list, expand);
  });

  const sections = Array.from(toc.querySelectorAll('a[href^="#"]'), link => ({
    link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1)))
  })).filter(entry => entry.heading);
  if (!sections.length) return;

  function update() {
    const bottom = window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    let active = sections[0];
    if (bottom) {
      // A short last section cannot always reach the top edge.
      active = sections.find(s => s.link.hash === location.hash && s.heading.getBoundingClientRect().top >= 0)
        || sections[sections.length - 1];
    } else {
      // Allow for the 28px anchor offset without skipping adjacent headings.
      for (const section of sections) {
        if (section.heading.getBoundingClientRect().top > 48) break;
        active = section;
      }
    }
    if (current === active.link) return;
    if (current) current.removeAttribute('aria-current');
    current = active.link;
    current.setAttribute('aria-current', 'location');
    branches.forEach((expand, list) => {
      if (!list.parentElement.contains(document.activeElement)) expand(list.parentElement.contains(current));
    });
    revealCurrent();
  }
  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      update();
    });
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  window.addEventListener('load', schedule);
  update();
})();
