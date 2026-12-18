// Load with defer. One picture and one .other button per choice, in order.
// Keep focus on the labels. The prints can move without reordering the DOM.
(() => {
  if (customElements.get('taste-fan')) return;

  class TasteFan extends HTMLElement {
    connectedCallback() {
      const root = this.parentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)');
      const abort = new AbortController(), options = {signal:abort.signal};
      const flight = new Map(), css = el => getComputedStyle(el);
      let cards, buttons, slots, index, pointer = null, swiped = false, skipClick = false;
      function settle() {
        for (const a of flight.values()) a.cancel();
        flight.clear();
      }
      const readSlots = () => {
        const next = cards.map(p => css(p).getPropertyValue('--ts-slot').trim() || 'none');
        next[cards.length - 1] = next[index];
        next[index] = 'none';
        return next;
      };
      const paint = () => {
        cards.forEach((card,i) => {
          const front = i === index;
          card.style.setProperty('--ts-at',slots[i]);
          card.style.zIndex = front ? 1 : 0;
          buttons[i].ariaPressed = String(front);
        });
      };
      const sync = () => {
        const prints = [...this.children];
        const keys = [...root.querySelectorAll(':scope > .other button')];
        if (cards && cards.length === prints.length && buttons.length === keys.length &&
            prints.every((p,i) => p === cards[i] && keys[i] === buttons[i])) return;
        settle();
        cards = prints;
        buttons = keys;
        slots = null;
        if (cards.length < 2 || cards.length > 6 || buttons.length !== cards.length) return;
        index = buttons.findIndex(b => b.ariaPressed === 'true');
        if (index < 0) index = cards.length - 1;
        slots = readSlots();
        paint();
      };
      this.choose = (next, immediate = false) => {
        if (!slots || !Number.isInteger(next) || !buttons[next] || buttons[next].matches(':disabled,[aria-disabled=true]') || next === index) return;
        const previous = index, side = slots[next].includes('(-') ? -1 : 1;
        const animate = !immediate && !reduce.matches && cards[next].animate;
        // Read the whole exchange before cancelling it. A fast third choice
        // sends the first print home, behind both prints still in play.
        const interrupted = animate && [...flight.values()].some(a => a.playState !== 'finished');
        const from = animate && cards.map((card,i) => {
          if (i !== next && i !== previous && !(interrupted && flight.has(card))) return;
          return css(card).transform;
        });
        settle();
        slots[previous] = slots[next];
        slots[next] = 'none';
        index = next;
        for (const i of [next,previous]) {
          const card = cards[i], front = i === next;
          card.style.setProperty('--ts-at',slots[i]);
          card.style.zIndex = front ? 1 : 0;
          buttons[i].ariaPressed = String(front);
        }
        if (animate) {
          const ease = 'cubic-bezier(.23,1,.32,1)';
          const to = from.map((point,i) => point && css(cards[i]).transform);
          // If the prints are already apart, settle directly instead of
          // throwing them across the stack a second time.
          from.forEach((point,i) => {
            if (!point) return;
            const card = cards[i], front = i === next;
            if (interrupted) {
              if (point !== to[i]) flight.set(card,card.animate(
                [{transform:point},{transform:to[i]}],{duration:160,easing:ease}
              ));
              return;
            }
            // Separate the two prints before exchanging their depth.
            const sign = front ? side : -side;
            const out = 'translateX('+sign*24+'cqi) rotateY('+sign*42+'deg) scale(.8)';
            const start = front ? 2 : 3;
            flight.set(card,card.animate([
              {transform:point,zIndex:start,easing:ease},
              {transform:out,zIndex:start,offset:.34},
              {transform:out,zIndex:front?3:2,offset:.35,easing:ease},
              {transform:to[i],zIndex:front?3:2}
            ],280));
          });
        }
        this.dispatchEvent(new CustomEvent('fanchange',{bubbles:true,detail:{index}}));
      };
      const step = (from, direction) => {
        if (!slots) return;
        this.choose((from + direction + cards.length) % cards.length);
      };
      root.addEventListener('click',e => {
        if (skipClick) { skipClick = false; return; }
        const button = buttons.findIndex(b => b.contains(e.target));
        if (button >= 0) this.choose(button,e.isTrusted && !e.detail);
        else if (slots) {
          const i = cards.findIndex(c => c.contains(e.target));
          if (i < 0) return;
          if (i !== index) buttons[i].click();
          else step(index,1);
        }
      },options);
      root.addEventListener('keydown',e => {
        if (!slots || e.altKey || e.ctrlKey || e.metaKey) return;
        const i = buttons.indexOf(e.target);
        if (i < 0) return;
        const next = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % cards.length
          : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (i - 1 + cards.length) % cards.length
          : e.key === 'Home' ? 0 : e.key === 'End' ? cards.length - 1 : -1;
        if (next < 0) return;
        e.preventDefault();
        buttons[next].focus();
        this.choose(next);
      },options);
      this.addEventListener('pointerdown',e => {
        if (!slots || (e.pointerType === 'mouse' && e.button !== 0)) return;
        pointer = {id:e.pointerId,x:e.clientX,y:e.clientY};
        swiped = false;
        skipClick = false;
      },options);
      this.addEventListener('pointermove',e => {
        if (!pointer || e.pointerId !== pointer.id || !slots) return;
        const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
        if (swiped || Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
        swiped = true;
        skipClick = true;
        step(index,dx < 0 ? 1 : -1);
      },options);
      this.addEventListener('pointerup',e => {
        if (!pointer || e.pointerId !== pointer.id) return;
        const wasSwipe = swiped;
        pointer = null;
        if (wasSwipe) setTimeout(() => { skipClick = false; },0);
      },options);
      this.addEventListener('pointercancel',e => {
        if (!pointer || e.pointerId !== pointer.id) return;
        pointer = null;
        skipClick = false;
      },options);
      this.addEventListener('dragstart',e => e.preventDefault(),options);
      reduce.addEventListener('change',settle,options);
      const observer = new MutationObserver(sync);
      observer.observe(root,{childList:true,subtree:true});
      const size = new ResizeObserver(() => {
        if (!slots) return;
        const fresh = readSlots();
        if (fresh.every((value,i) => value === slots[i])) return;
        settle();
        slots = fresh;
        paint();
      });
      size.observe(this);
      this.release = () => { settle(); observer.disconnect(); size.disconnect(); abort.abort(); };
      sync();
    }
    disconnectedCallback() { this.release(); this.release = this.choose = null; }
    select(i) { this.choose?.(i); }
  }

  customElements.define('taste-fan',TasteFan);
})();
