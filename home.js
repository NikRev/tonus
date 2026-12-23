(() => {
  'use strict';
  const qs = selector => document.querySelector(selector);
  const form = qs('#choices');
  const plans = JSON.parse(qs('#moves').textContent);
  const url = new URL(location.href);
  const times = ['5', '10', '20'];
  const duration = form.elements.t;
  const mode = form.elements.s;
  const rounds = qs('#rounds');
  const label = qs('#total').textContent.replace(/^5\s*/, '');
  const action = qs('.copy-plan');
  const actionLabel = action.querySelector('span');
  const idleText = actionLabel.textContent;
  const fallback = qs('.fallback');
  const locale = document.body.dataset.locale;
  const isShared = times.includes(url.searchParams.get('t')) &&
    plans.some(p => p.id === url.searchParams.get('s'));
  let copied;
  if (isShared) {
    duration.value = url.searchParams.get('t');
    mode.value = url.searchParams.get('s');
    document.querySelectorAll('[data-store]').forEach(a => {
      const store = new URL(a.href);
      store.searchParams.set('ct', 'tonus_share_' + locale.replace('-', '_'));
      a.href = store.toString();
    });
  }
  function preview() {
    const plan = plans.find(p => p.id === mode.value) || plans[0];
    const choice = Math.max(0, times.indexOf(duration.value));
    rounds.textContent = rounds.dataset.values.split('|')[choice];
    qs('#total').textContent = times[choice] + (locale === 'ja' ? '' : ' ') + label;
    document.querySelectorAll('.round li span').forEach((el, i) => el.textContent = plan.items[i]);
    actionLabel.textContent = idleText;
    fallback.hidden = true;
  }
  form.addEventListener('change', preview);
  preview();
  form.hidden = false;
  action.addEventListener('click', async () => {
    const target = new URL(qs('link[rel="canonical"]').href);
    target.searchParams.set('t', duration.value);
    target.searchParams.set('s', mode.value);
    target.hash = 'sample';
    try {
      await navigator.clipboard.writeText(target.toString());
      actionLabel.textContent = action.dataset.done;
      clearTimeout(copied);
      copied = setTimeout(() => {actionLabel.textContent = idleText;}, 2700);
    } catch {
      fallback.hidden = false;
      fallback.value = target.toString();
      fallback.select();
    }
  });
  const switcher = qs('.translations');
  document.addEventListener('click', e => {
    if (!switcher.contains(e.target)) switcher.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && switcher.open) {
      switcher.open = false;
      switcher.querySelector('summary').focus();
    }
  });
  const scan = qs('#scan');
  if (typeof scan.showModal === 'function') {
    qs('.qr-open').hidden = false;
    qs('.qr-open').addEventListener('click', () => scan.showModal());
    scan.addEventListener('click', e => {
      if (e.target === scan) {
        const box = scan.getBoundingClientRect();
        if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) scan.close();
      }
    });
  }
})();
