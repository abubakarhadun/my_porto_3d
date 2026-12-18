/* Abubakar Hadun — 3D portfolio interactions (no dependencies). */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------------------------------------------------------------------
     1. Topbar that appears after the hero
     --------------------------------------------------------------------- */
  const autoBar = $('.topbar--auto');
  if (autoBar) {
    const hero = $('.hero');
    const updateBar = () => {
      const threshold = hero ? Math.min(hero.offsetHeight * 0.72, 620) : 520;
      const show = window.scrollY > threshold;
      autoBar.classList.toggle('is-visible', show);
      autoBar.toggleAttribute('inert', !show);
    };
    window.addEventListener('scroll', updateBar, { passive: true });
    window.addEventListener('resize', updateBar);
    updateBar();
  }

  /* ---------------------------------------------------------------------
     2. Work dialog (shared by cards, tiles, cube faces, archive grid)
     --------------------------------------------------------------------- */
  const dialog = $('#work-modal');
  const isTrigger = (el) => el instanceof HTMLElement && el.matches('[data-work]') && !el.matches('[data-switch]');
  let lastTrigger = null;

  const visibleTriggers = () => {
    const seen = new Set();
    const list = [];
    for (const el of $$('[data-work]')) {
      if (!isTrigger(el)) continue;
      if (el.closest('[hidden]')) continue;
      if (!el.getClientRects().length) continue;
      const id = el.dataset.work;
      if (seen.has(id)) continue;
      seen.add(id);
      list.push(el);
    }
    return list;
  };

  const fillDialog = (trigger) => {
    if (!dialog) return;
    const d = trigger.dataset;
    $('[data-wm-group]', dialog).textContent = [d.project, d.group].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ') || 'Karya 3D';
    $('#wm-title', dialog).textContent = d.title || 'Karya 3D';
    $('#wm-desc', dialog).textContent = d.desc || '';
    const tags = $('#wm-tags', dialog);
    tags.replaceChildren(...(d.tags || '').split(',').map((t) => t.trim()).filter(Boolean).map((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      return li;
    }));
    const media = $('[data-wm-media]', dialog);
    media.replaceChildren();
    if (d.type === 'video') {
      const video = document.createElement('video');
      video.controls = true;
      video.autoplay = true;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      if (d.poster) video.poster = d.poster;
      const source = document.createElement('source');
      source.src = d.src;
      source.type = 'video/mp4';
      video.append(source);
      video.play().catch(() => {});
      media.append(video);
    } else {
      const img = document.createElement('img');
      img.src = d.src;
      img.alt = d.alt || d.title || '';
      img.width = 1280;
      img.height = 720;
      media.append(img);
    }
    lastTrigger = trigger;
  };

  const openWork = (trigger) => {
    if (!dialog) return;
    fillDialog(trigger);
    if (!dialog.open) {
      document.documentElement.classList.add('modal-open');
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
  };

  const cleanupDialog = () => {
    document.documentElement.classList.remove('modal-open');
    if (!dialog) return;
    const video = $('video', dialog);
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    const media = $('[data-wm-media]', dialog);
    if (media) media.replaceChildren();
  };

  if (dialog) {
    dialog.addEventListener('close', cleanupDialog);
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });
    $('.wm__close', dialog)?.addEventListener('click', () => dialog.close());
    $('[data-wm-prev]', dialog)?.addEventListener('click', () => {
      const list = visibleTriggers();
      if (!list.length || !lastTrigger) return;
      const i = Math.max(0, list.findIndex((el) => el.dataset.work === lastTrigger.dataset.work));
      openWork(list[(i - 1 + list.length) % list.length]);
    });
    $('[data-wm-next]', dialog)?.addEventListener('click', () => {
      const list = visibleTriggers();
      if (!list.length || !lastTrigger) return;
      const i = Math.max(0, list.findIndex((el) => el.dataset.work === lastTrigger.dataset.work));
      openWork(list[(i + 1) % list.length]);
    });
  }

  document.addEventListener('click', (e) => {
    const opener = e.target instanceof Element ? e.target.closest('[data-open-work]') : null;
    if (opener) {
      e.preventDefault();
      const target = $(`[data-work="${CSS.escape(opener.dataset.openWork)}"]:not([data-switch])`);
      if (target && isTrigger(target)) openWork(target);
      return;
    }
    const trigger = e.target instanceof Element ? e.target.closest('[data-work]') : null;
    if (trigger && isTrigger(trigger)) {
      e.preventDefault();
      openWork(trigger);
    }
  });

  /* ---------------------------------------------------------------------
     3. 3D tilt cards (pointer fine only)
     --------------------------------------------------------------------- */
  const tiltCards = $$('[data-tilt]');
  if (tiltCards.length && finePointer()) {
    tiltCards.forEach((card) => {
      let frame = 0;
      let next = null;
      const max = Number(card.dataset.tilt) || 6;
      const apply = () => {
        frame = 0;
        if (!next) return;
        const r = card.getBoundingClientRect();
        const nx = (next.x - r.left) / r.width - 0.5;
        const ny = (next.y - r.top) / r.height - 0.5;
        const strength = reduceMotion() ? 0 : max;
        card.style.setProperty('--ry', `${(nx * 2 * strength).toFixed(2)}deg`);
        card.style.setProperty('--rx', `${(-ny * 2 * strength).toFixed(2)}deg`);
        card.style.setProperty('--mx', `${((nx + 0.5) * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${((ny + 0.5) * 100).toFixed(1)}%`);
      };
      card.addEventListener('pointerenter', () => card.classList.add('is-tilting'));
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        next = { x: e.clientX, y: e.clientY };
        if (!frame) frame = requestAnimationFrame(apply);
      });
      const reset = () => {
        card.classList.remove('is-tilting');
        next = null;
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--mx', '50%');
        card.style.setProperty('--my', '50%');
      };
      card.addEventListener('pointerleave', reset);
      card.addEventListener('pointercancel', reset);
    });
  }

  /* ---------------------------------------------------------------------
     4. Hero fan caption
     --------------------------------------------------------------------- */
  const fan = $('taste-fan');
  if (fan) {
    const buttons = $$('.ts-sampler > .other button');
    const title = $('#hero-now-title');
    const link = $('#hero-now-link');
    const sync = (index) => {
      const b = buttons[index];
      if (!b || !title || !link) return;
      title.textContent = b.textContent.trim();
      link.href = `3d.html#w-${b.dataset.id || ''}`;
    };
    fan.addEventListener('fanchange', (e) => sync(e.detail.index));
    const initial = buttons.findIndex((b) => b.getAttribute('aria-pressed') === 'true');
    sync(initial >= 0 ? initial : buttons.length - 1);
  }

  /* ---------------------------------------------------------------------
     5. Draggable 3D cube
     --------------------------------------------------------------------- */
  const stage = $('.cube-stage');
  if (stage) {
    const cube = $('.cube', stage);
    const faces = $$('.cube__face', stage);
    let rx = -18;
    let ry = -28;
    let vx = 0;
    let vy = 0;
    let dragging = false;
    let pointerId = null;
    let lastX = 0;
    let lastY = 0;
    let downX = 0;
    let downY = 0;
    let moved = 0;
    let lastInteract = performance.now();
    let blockClick = false;

    const clampX = (v) => Math.max(-78, Math.min(78, v));
    const apply = () => {
      cube.style.setProperty('--cx', `${rx.toFixed(2)}deg`);
      cube.style.setProperty('--cy', `${ry.toFixed(2)}deg`);
    };

    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      pointerId = e.pointerId;
      lastX = downX = e.clientX;
      lastY = downY = e.clientY;
      moved = 0;
      vx = 0;
      vy = 0;
      lastInteract = performance.now();
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
    });

    stage.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
      ry += dx * 0.45;
      rx = clampX(rx - dy * 0.45);
      vy = dx * 0.09;
      vx = -dy * 0.09;
      lastInteract = performance.now();
      apply();
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      if (pointerId !== null) {
        try { stage.releasePointerCapture(pointerId); } catch (_) {}
      }
      pointerId = null;
      lastInteract = performance.now();
      if (moved > 6) {
        blockClick = true;
      }
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('click', (e) => {
      if (blockClick) {
        blockClick = false;
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    stage.addEventListener('keydown', (e) => {
      const step = 14;
      let handled = true;
      if (e.key === 'ArrowLeft') ry -= step;
      else if (e.key === 'ArrowRight') ry += step;
      else if (e.key === 'ArrowUp') rx = clampX(rx - step);
      else if (e.key === 'ArrowDown') rx = clampX(rx + step);
      else if (e.key === 'Home') { rx = -18; ry = -28; }
      else handled = false;
      if (handled) {
        e.preventDefault();
        lastInteract = performance.now();
        apply();
      }
    });

    faces.forEach((face) => {
      face.addEventListener('focus', () => {
        if (face.matches(':focus-visible')) stage.classList.add('cube-stage--keys');
      });
    });

    $$('[data-cube-turn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ry += Number(btn.dataset.cubeTurn) || 35;
        lastInteract = performance.now();
        apply();
      });
    });

    const tick = (now) => {
      if (!dragging) {
        if (Math.abs(vy) > 0.02 || Math.abs(vx) > 0.02) {
          ry += vy;
          rx = clampX(rx + vx);
          vx *= 0.94;
          vy *= 0.94;
          apply();
        } else if (!reduceMotion() && now - lastInteract > 2600) {
          ry += 0.16;
          lastInteract = now - 2000;
          apply();
        }
      }
      requestAnimationFrame(tick);
    };
    apply();
    requestAnimationFrame(tick);
  }

  /* ---------------------------------------------------------------------
     6. Render style switcher
     --------------------------------------------------------------------- */
  $$('[data-switcher]').forEach((switcher) => {
    const tabs = $$('.switch', switcher);
    const view = $('[data-switch-view]', switcher);
    const metaTitle = $('[data-switch-title]', switcher);
    const metaDesc = $('[data-switch-desc]', switcher);
    if (!tabs.length || !view) return;
    const keys = ['work', 'title', 'desc', 'group', 'project', 'type', 'src', 'poster', 'alt', 'tags'];
    const select = (tab) => {
      tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
      keys.forEach((k) => {
        const camel = 'data' + k.charAt(0).toUpperCase() + k.slice(1);
        const val = tab.dataset[k];
        if (val === undefined) delete view.dataset[k];
        else view.dataset[k] = val;
      });
      const img = $('img', view);
      if (img && tab.dataset.src) {
        img.src = tab.dataset.src;
        img.alt = tab.dataset.alt || '';
      }
      if (metaTitle) metaTitle.textContent = tab.dataset.title || '';
      if (metaDesc) metaDesc.textContent = tab.dataset.desc || '';
      view.setAttribute('aria-label', `Buka detail: ${tab.dataset.title || 'karya'}`);
    };
    tabs.forEach((tab) => tab.addEventListener('click', () => select(tab)));
  });

  /* ---------------------------------------------------------------------
     7. Asset filter (home)
     --------------------------------------------------------------------- */
  $$('[data-asset-filters]').forEach((group) => {
    const buttons = $$('.filter', group);
    const scope = group.closest('.section') || document;
    const items = $$('.asset', scope);
    const status = $('[data-asset-status]', scope);
    const apply = (value) => {
      let shown = 0;
      items.forEach((item) => {
        const show = value === 'semua' || item.dataset.group === value;
        item.hidden = !show;
        if (show) shown += 1;
      });
      if (status) status.textContent = `Menampilkan ${shown} dari ${items.length} aset.`;
    };
    buttons.forEach((btn) => btn.addEventListener('click', () => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      apply(btn.dataset.filter || 'semua');
    }));
  });

  /* ---------------------------------------------------------------------
     8. Archive filter (3d.html)
     --------------------------------------------------------------------- */
  $$('[data-archive-filters]').forEach((bar) => {
    const buttons = $$('.filter', bar);
    const cards = $$('.workcard');
    const status = $('[data-archive-status]');
    const empty = $('.archive-empty');
    const apply = (value) => {
      let shown = 0;
      cards.forEach((card) => {
        const show = value === 'semua' || card.dataset.filter === value;
        card.hidden = !show;
        if (show) shown += 1;
      });
      if (status) {
        const label = buttons.find((b) => (b.dataset.filter || 'semua') === value)?.dataset.label || 'karya';
        status.innerHTML = `Menampilkan <b>${shown}</b> dari ${cards.length} karya${value === 'semua' ? '' : ` · ${label}`}.`;
      }
      if (empty) empty.hidden = shown !== 0;
    };
    buttons.forEach((btn) => btn.addEventListener('click', () => {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      apply(btn.dataset.filter || 'semua');
    }));
  });

  /* ---------------------------------------------------------------------
     9. Compare slider (architecture)
     --------------------------------------------------------------------- */
  $$('.compare__range').forEach((range) => {
    const figure = range.closest('.compare');
    if (!figure) return;
    const sync = () => figure.style.setProperty('--pos', `${range.value}%`);
    range.addEventListener('input', sync);
    sync();
  });

  /* ---------------------------------------------------------------------
     10. Save, share, and copy feedback
     --------------------------------------------------------------------- */
  const store = {
    read() {
      try { return JSON.parse(localStorage.getItem('ah-saved') || '[]'); } catch (_) { return []; }
    },
    write(list) {
      try { localStorage.setItem('ah-saved', JSON.stringify(list)); } catch (_) {}
    },
  };
  const saved = new Set(store.read());
  const paintSave = (btn) => {
    const on = saved.has(btn.dataset.save);
    btn.setAttribute('aria-pressed', String(on));
    const label = $('span', btn);
    if (label) label.textContent = on ? 'Tersimpan' : 'Simpan';
  };
  $$('.save[data-save]').forEach(paintSave);
  document.addEventListener('click', (e) => {
    const save = e.target instanceof Element ? e.target.closest('.save[data-save]') : null;
    if (save) {
      const id = save.dataset.save;
      if (saved.has(id)) saved.delete(id); else saved.add(id);
      store.write([...saved]);
      $$(`.save[data-save="${id}"]`).forEach(paintSave);
      return;
    }
    const copy = e.target instanceof Element ? e.target.closest('[data-copy]') : null;
    if (copy) {
      const original = copy.dataset.label || copy.textContent.trim();
      copy.dataset.label = original;
      const done = (ok) => {
        copy.textContent = ok ? (copy.dataset.done || 'Tersalin') : 'Gagal menyalin';
        clearTimeout(copy._t);
        copy._t = setTimeout(() => { copy.textContent = original; }, 1800);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(copy.dataset.copy).then(() => done(true), () => done(false));
      } else {
        done(false);
      }
    }
  });

  const shareUrl = (id) => {
    try { return new URL(`3d.html#w-${id}`, location.href).href; } catch (_) { return `3d.html#w-${id}`; }
  };
  $$('.share[data-share]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const original = btn.dataset.label || btn.textContent.trim();
      btn.dataset.label = original;
      const done = (ok) => {
        const label = $('span', btn);
        const text = ok ? 'Tersalin' : 'Gagal menyalin';
        if (label) {
          const prev = label.textContent;
          label.textContent = text;
          clearTimeout(btn._t);
          btn._t = setTimeout(() => { label.textContent = prev; }, 1800);
        }
      };
      const url = shareUrl(btn.dataset.share);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(() => done(true), () => done(false));
      } else {
        done(false);
      }
    });
  });

  /* ---------------------------------------------------------------------
     11. Deep link: 3d.html#w-<id> opens that work once
     --------------------------------------------------------------------- */
  const openFromHash = () => {
    const id = decodeURIComponent(location.hash.replace(/^#w-/, ''));
    if (!location.hash.startsWith('#w-') || !id) return;
    const target = $(`.workcard[data-work="${CSS.escape(id)}"]`) || $(`[data-work="${CSS.escape(id)}"]:not([data-switch])`);
    if (target) {
      if (target.closest('.archive-grid')) {
        // make sure the card is not hidden by the active filter
        if (target.hidden) {
          const btn = $('[data-archive-filters] .filter[data-filter="semua"]');
          btn?.click();
        }
      }
      target.scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });
      openWork(target);
    }
  };
  window.addEventListener('hashchange', () => { if (location.hash.startsWith('#w-')) openFromHash(); });
  if (location.hash.startsWith('#w-')) setTimeout(openFromHash, 120);
})();
