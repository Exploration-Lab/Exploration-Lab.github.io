/**
 * Click-to-enlarge for photo links. A link written as
 *   <a href="big-picture-url" data-lightbox data-caption="Caption"><img ...></a>
 * opens the big picture in a viewer on top of the page: arrow keys or the side buttons move between the photos that are
 * on screen, Esc or a click outside the picture closes it. In a browser without <dialog> (or with JavaScript off) the
 * link simply opens the picture, so nothing is lost.
 *
 * Call initLightbox() once with the element that holds the photos; links added to it later work as well.
 */

const STYLE_ID = 'el-lightbox-css';

const CSS = `
.el-lightbox{border:0;padding:0;margin:0;max-width:none;max-height:none;width:100%;height:100%;background:transparent;color:#f8fafc;overflow:hidden}
.el-lightbox::backdrop{background:rgba(8,15,30,.93)}
.el-lightbox[open]{display:grid;grid-template-columns:3.25rem minmax(0,1fr) 3.25rem;align-items:center;padding:3.25rem .5rem 1rem}
.el-lightbox__figure{margin:0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.el-lightbox__img{display:block;max-width:100%;max-height:calc(100vh - 9rem);max-height:calc(100dvh - 9rem);width:auto;height:auto;object-fit:contain;border-radius:4px;background:#0d172b;transition:opacity .15s ease}
.el-lightbox__img.is-loading{opacity:.35}
.el-lightbox__cap{margin-top:.75rem;max-width:70ch;text-align:center;font-size:.9375rem;line-height:1.5;color:#e2e8f0}
.el-lightbox__btn{appearance:none;border:1px solid rgba(248,250,252,.35);background:rgba(15,23,42,.6);color:#f8fafc;width:2.75rem;height:2.75rem;border-radius:999px;font-size:1.75rem;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0}
.el-lightbox__btn:hover,.el-lightbox__btn:focus-visible{background:rgba(29,78,216,.85);border-color:#fff;outline:none}
.el-lightbox__close{position:absolute;top:.6rem;right:.75rem}
.el-lightbox.is-single .el-lightbox__nav{visibility:hidden}
@media (max-width:600px){
  .el-lightbox[open]{grid-template-columns:minmax(0,1fr);padding:3.25rem .5rem 4.5rem}
  .el-lightbox__nav{position:absolute;bottom:.9rem}
  .el-lightbox__nav--prev{left:calc(50% - 3.4rem)}
  .el-lightbox__nav--next{right:calc(50% - 3.4rem)}
}
`;

interface Slide {
  src: string;
  alt: string;
  caption: string;
}

let dialog: HTMLDialogElement | null = null;
let slides: Slide[] = [];
let current = 0;
let pageOverflow = '';

function supportsDialog(): boolean {
  return typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function';
}

function show(position: number): void {
  if (!dialog || !slides.length) return;
  current = (position + slides.length) % slides.length;
  const slide = slides[current];
  const img = dialog.querySelector<HTMLImageElement>('.el-lightbox__img');
  const cap = dialog.querySelector<HTMLElement>('.el-lightbox__cap');
  if (img) {
    img.classList.add('is-loading');
    img.onload = img.onerror = () => img.classList.remove('is-loading');
    img.alt = slide.alt;
    img.src = slide.src;
  }
  if (cap) {
    const where = slides.length > 1 ? `${current + 1} / ${slides.length}` : '';
    cap.textContent = [slide.caption, where].filter(Boolean).join('  ·  ');
  }
  dialog.classList.toggle('is-single', slides.length < 2);
}

function ensureDialog(): HTMLDialogElement {
  if (dialog) return dialog;
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }
  const d = document.createElement('dialog');
  d.className = 'el-lightbox';
  d.setAttribute('aria-label', 'Photo viewer');
  d.innerHTML = `
    <button type="button" class="el-lightbox__btn el-lightbox__close" aria-label="Close">×</button>
    <button type="button" class="el-lightbox__btn el-lightbox__nav el-lightbox__nav--prev" aria-label="Previous photo">‹</button>
    <figure class="el-lightbox__figure">
      <img class="el-lightbox__img" alt="" />
      <figcaption class="el-lightbox__cap"></figcaption>
    </figure>
    <button type="button" class="el-lightbox__btn el-lightbox__nav el-lightbox__nav--next" aria-label="Next photo">›</button>`;

  d.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('.el-lightbox__close')) d.close();
    else if (target.closest('.el-lightbox__nav--prev')) show(current - 1);
    else if (target.closest('.el-lightbox__nav--next')) show(current + 1);
    else if (!target.closest('.el-lightbox__img, .el-lightbox__cap')) d.close(); // a click on the dark area
  });
  d.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      show(current - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      show(current + 1);
    }
  });
  // A swipe to the left or right moves between photos on a touch screen.
  let touchX = 0;
  let touchY = 0;
  d.addEventListener(
    'touchstart',
    (e) => {
      touchX = e.changedTouches[0].clientX;
      touchY = e.changedTouches[0].clientY;
    },
    { passive: true }
  );
  d.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
    },
    { passive: true }
  );
  d.addEventListener('close', () => {
    document.documentElement.style.overflow = pageOverflow;
    const img = d.querySelector<HTMLImageElement>('.el-lightbox__img');
    if (img) img.removeAttribute('src');
    slides = [];
  });
  document.body.appendChild(d);
  dialog = d;
  return d;
}

function slideOf(link: HTMLAnchorElement): Slide {
  const img = link.querySelector('img');
  return {
    src: link.href,
    alt: img?.getAttribute('alt') || link.dataset.caption || '',
    caption: link.dataset.caption || '',
  };
}

export function initLightbox(root: HTMLElement | null): void {
  if (!root) return;
  root.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-lightbox]');
    if (!link || !root.contains(link) || !supportsDialog()) return;
    e.preventDefault();
    // The photos the visitor can currently see (a section hidden by the filter is left out).
    const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('a[data-lightbox]')).filter(
      (a) => a === link || a.getClientRects().length > 0
    );
    slides = links.map(slideOf);
    const d = ensureDialog();
    if (!d.open) {
      pageOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      d.showModal();
    }
    show(Math.max(0, links.indexOf(link)));
  });
}
