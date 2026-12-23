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
  const hasWorkout = times.includes(url.searchParams.get('t')) &&
    plans.some(p => p.id === url.searchParams.get('s'));
  const isShared = hasWorkout && url.searchParams.get('via') !== 'menu';
  const fromCard = isShared && url.searchParams.get('via') === 'card';
  let copied;
  if (hasWorkout) {
    duration.value = url.searchParams.get('t');
    mode.value = url.searchParams.get('s');
  }
  if (isShared) {
    document.querySelectorAll('[data-store]').forEach(a => {
      const store = new URL(a.href);
      store.searchParams.set('ct', (fromCard ? 'tonus_card_' : 'tonus_share_') + locale.replace('-', '_'));
      a.href = store.toString();
    });
  }
  const switcher = qs('.translations');
  const languages = [...switcher.querySelectorAll('a[hreflang]')];
  // People opening a friend's link should see the actual workout before the editor.
  const sampler = qs('#sample');
  const card = qs('.round');
  const heading = document.createElement('h2');
  if (isShared) {
    const header = document.createElement('div');
    header.className = 'plan-header';
    const brand = qs('.brand');
    header.append(brand.querySelector('img').cloneNode(), brand.textContent.trim());
    heading.className = 'plan-name';
    card.prepend(header, heading);
    sampler.prepend(card);
    sampler.classList.add('shared-workout');
  }
  const preferred = (navigator.language || '').toLowerCase().split('-')[0];
  const suggested = languages.find(a => a.hreflang.toLowerCase().split('-')[0] === preferred);
  // Offer the browser language on the default page or a shared plan. Never redirect.
  if ((locale === 'en' || isShared) && suggested && !suggested.hasAttribute('aria-current')) {
    const shortcut = suggested.cloneNode(true);
    shortcut.className = 'language-shortcut';
    const row = qs(isShared ? '.plan-header' : '.platform');
    row.classList.add('with-language');
    row.append(shortcut);
    languages.push(shortcut);
  }
  const destinations = languages.map(link => [link, link.getAttribute('href')]);
  function planLink(base) {
    const target = new URL(base, location.href);
    target.searchParams.set('t', duration.value);
    target.searchParams.set('s', mode.value);
    target.hash = 'sample';
    return target;
  }
  let selected = hasWorkout;
  function updateLanguages() {
    // Only copy validated workout options and anchors present in all six languages.
    const section = ['#sample', '#app-screens', '#guides', '#support'].includes(location.hash)
      ? location.hash : '';
    for (const [link, base] of destinations) {
      if (!selected) {
        link.setAttribute('href', base + section);
        continue;
      }
      const target = planLink(base);
      if (!isShared) target.searchParams.set('via', 'menu');
      if (fromCard) target.searchParams.set('via', 'card');
      if (section) target.hash = section;
      link.href = target.href;
    }
  }
  function preview() {
    const alert = qs('.share-notice');
    if (alert) alert.hidden = true;
    const plan = plans.find(p => p.id === mode.value) || plans[0];
    const choice = Math.max(0, times.indexOf(duration.value));
    if (isShared) heading.textContent = plan.label;
    rounds.textContent = rounds.dataset.values.split('|')[choice];
    qs('#total').textContent = times[choice] + (locale === 'ja' ? '' : ' ') + label;
    document.querySelectorAll('.round li span').forEach((el, i) => el.textContent = plan.items[i]);
    actionLabel.textContent = idleText;
    fallback.hidden = true;
    updateLanguages();
  }
  form.addEventListener('change', () => {
    selected = true;
    preview();
  });
  window.addEventListener('hashchange', updateLanguages);
  window.addEventListener('pageshow', e => {
    if (e.persisted) preview();
  });
  preview();
  form.hidden = false;
  action.addEventListener('click', async () => {
    const target = planLink(qs('link[rel="canonical"]').href);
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
  document.addEventListener('click', e => {
    if (!switcher.contains(e.target)) switcher.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && switcher.open) {
      switcher.open = false;
      switcher.querySelector('summary').focus();
    }
  });
  if (qs('#workout-poster')) {
    // Only share the validated public plan. Omit incoming query parameters and personal data.
    const shareTools = qs('.share-tools');
    const nativePlan = qs('.share-url');
    const openCard = qs('.card-open');
    const posterDialog = qs('#workout-poster');
    const imageArea = qs('.poster-image');
    const download = qs('.poster-save');
    const sendCard = qs('.poster-send');
    const note = qs('.share-notice');
    const cardNote = qs('.poster-notice');
    const canonical = qs('link[rel="canonical"]').href;
    const brandName = qs('.brand').textContent.trim();
    const names = new Map([['quiet','quiet'], ['standing','standing'], ['noEquipment','bodyweight']]);
    let cycle = 0;
    let fileToSend;
    const capability = value => {
      try { return typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(value)); }
      catch { return false; }
    };
    const makeShare = () => {
      const plan = plans.find(p => p.id === mode.value) || plans[0];
      const total = qs('#total').textContent;
      return {
        title: [brandName, total, plan.label].join(' · '),
        text: [brandName, shareTools.dataset.subject, plan.label, total, rounds.textContent].join(' · '),
        url: planLink(canonical).href
      };
    };
    nativePlan.hidden = !capability(makeShare());
    openCard.hidden = typeof posterDialog.showModal !== 'function';
    nativePlan.addEventListener('click', async () => {
      const current = makeShare();
      try {
        nativePlan.disabled = true;
        await navigator.share(current);
      } catch (error) {
        if (error.name !== 'AbortError' && makeShare().url === current.url) note.hidden = false;
      } finally { nativePlan.disabled = false; }
    });
    async function loadCard() {
      const selected = names.get(mode.value);
      const time = duration.value;
      if (!selected || !times.includes(time)) return;
      const generation = ++cycle;
      fileToSend = null;
      const title = makeShare().title;
      const name = ['Tonus',locale,time,selected].join('-') + '.jpg';
      const src = new URL('assets/workouts/' + name, location.href);
      const img = new Image(1080, 1350);
      img.alt = title + '. ' + [...card.querySelectorAll('li span')].map(e => e.textContent).join(', ');
      imageArea.replaceChildren(img);
      download.download = name;
      download.href = src.href;
      sendCard.hidden = download.hidden = cardNote.hidden = true;
      imageArea.setAttribute('aria-busy','true');
      posterDialog.showModal();
      try {
        img.src = src.href;
        await img.decode();
        if (generation !== cycle || !posterDialog.open) return;
        if (img.naturalWidth !== 1080 || img.naturalHeight !== 1350) throw new Error('card size');
        imageArea.setAttribute('aria-busy','false');
        download.hidden = false;
      } catch {
        if (generation !== cycle || !posterDialog.open) return;
        imageArea.setAttribute('aria-busy','false');
        imageArea.replaceChildren();
        cardNote.textContent = cardNote.dataset.missing;
        cardNote.hidden = false;
        return;
      }
      // Prepare the selected file on demand. Share only inside a subsequent user gesture.
      if (!navigator.canShare || !navigator.share || typeof File !== 'function' || src.protocol === 'file:') return;
      try {
        const result = await fetch(src, {mode:'same-origin', cache:'force-cache'});
        if (!result.ok || result.redirected) return;
        const data = await result.blob();
        if (data.type !== 'image/jpeg' || !data.size || generation !== cycle || !posterDialog.open) return;
        const file = new File([data],name,{type:'image/jpeg'});
        if (capability({files:[file]})) {
          fileToSend = file;
          sendCard.hidden = false;
        }
      } catch { /* Saving the original JPEG is still available. */ }
    }
    openCard.addEventListener('click',loadCard);
    sendCard.addEventListener('click', async () => {
      if (!fileToSend || !posterDialog.open) return;
      const generation = cycle;
      try {
        sendCard.disabled = true;
        await navigator.share({files:[fileToSend]});
      } catch (error) {
        if (generation === cycle && error.name !== 'AbortError') {
          cardNote.textContent = note.textContent;
          cardNote.hidden = false;
        }
      } finally { sendCard.disabled = false; }
    });
    posterDialog.addEventListener('close', () => {
      if (posterDialog.open) return;
      ++cycle;
      fileToSend = null;
      imageArea.replaceChildren();
      download.removeAttribute('href');
    });
    posterDialog.addEventListener('click', e => {
      if (e.target !== posterDialog) return;
      const r = posterDialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) posterDialog.close();
    });
  }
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
