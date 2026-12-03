import { escHtml, isFilled, formatClientBibtex } from './cms-sync';

export interface AreaPublication {
  title: string;
  authors?: string;
  conference?: string;
  year?: number | string;
  paperUrl?: string;
  githubUrl?: string;
  slidesUrl?: string;
  posterUrl?: string;
  image?: string;
  bibtex?: string;
}

const linkButton = (href: string, label: string) =>
  `<a href="${escHtml(href)}" target="_blank" rel="noopener noreferrer" class="area-resource-btn">${label}</a>`;

/** One publication card on a research area page (thumbnail, title, authors, venue, links, BibTeX). */
export function renderAreaRecord(pub: AreaPublication, bibId: string): string {
  const hasImg = isFilled(pub.image);
  const bib = formatClientBibtex(pub);
  const actions = [
    isFilled(pub.paperUrl) ? linkButton(pub.paperUrl as string, 'Paper ↗') : '',
    isFilled(pub.githubUrl) ? linkButton(pub.githubUrl as string, 'GitHub ↗') : '',
    isFilled(pub.slidesUrl) ? linkButton(pub.slidesUrl as string, 'Slides ↗') : '',
    isFilled(pub.posterUrl) ? linkButton(pub.posterUrl as string, 'Poster ↗') : '',
    `<button type="button" class="area-resource-btn bibtex-copy-btn" data-bibtex="${escHtml(bib)}">Copy BibTeX</button>`,
    `<button type="button" class="area-resource-btn" data-area-bib-toggle="${escHtml(bibId)}" aria-expanded="false">View BibTeX</button>`,
  ]
    .filter(Boolean)
    .join('');

  const thumb = hasImg
    ? `<div class="area-record__thumb"><img src="${escHtml(pub.image)}" alt="${escHtml(pub.title)}" loading="lazy" onerror="var a=this.closest('.area-record');if(a)a.classList.remove('area-record--with-img');this.parentElement.remove()" /></div>`
    : '';

  return `
    <article class="area-record${hasImg ? ' area-record--with-img' : ''}">
      ${thumb}
      <div>
        <h3 class="area-record__title">${escHtml(pub.title)}</h3>
        ${isFilled(pub.authors) ? `<p class="area-record__authors">${escHtml(pub.authors)}</p>` : ''}
        ${isFilled(pub.conference) ? `<p class="area-record__venue">${escHtml(pub.conference)}</p>` : ''}
        <div class="area-record__actions">${actions}</div>
        <div class="area-bibtex-drawer" id="${escHtml(bibId)}"><pre>${escHtml(bib)}</pre></div>
      </div>
    </article>`;
}
