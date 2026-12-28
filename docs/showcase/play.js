'use strict';
const films = [...document.querySelectorAll('video')];
for (const film of films) {
  film.addEventListener('play', () => films.forEach(other => {
    if (other !== film) other.pause();
  }));
}
document.querySelector('.cta').addEventListener('click', event => {
  event.preventDefault();
  const first = films[0];
  first.scrollIntoView({block:'center'});
  first.play().catch(() => first.focus());
});
document.querySelector('#film details').addEventListener('toggle', event => {
  if (!event.target.open) films[1].pause();
});

// Keep the worksheet link usable without the optional native dialog.
(() => {
  const get = id => document.getElementById(id);
  const dialog = get('reader');
  if (!dialog) return;
  const anchor = get('zoom'), preview = get('preview');
  const paper = dialog.querySelector('.paper'), original = get('original');
  const sheets = {
    board: [1179, 897, '本期 349 单，净销售额 $7,283.57，贡献利润 $1,483.68。'],
    stock: [1401, 460, '迷你款现货 24 件、在途 15 件，建议补 201 件。'],
    handover: [1373, 739, '逐项核对待办、跟进岗位、截止时间和处理回执。'],
    pivot: [942, 550, '双层款两期均为 48 单，广告费增加了 $324.69。']
  };
  get('previews').addEventListener('click', event => {
    const button = event.target.closest('[data-sheet]');
    if (!button) return;
    const [width, height, summary] = sheets[button.dataset.sheet];
    preview.width = width;
    preview.height = height;
    get('sheetNote').textContent = summary;
  });
  get('roles').addEventListener('click', event => {
    const button = event.target.closest('[data-tab]');
    if (!button) return;
    const count = document.querySelectorAll('.samples article:not([hidden])').length;
    get('filtered').textContent = button.textContent + '，共 ' + count + ' 个样例';
  });
  if (typeof dialog.showModal !== 'function') return;
  get('expand').hidden = false;
  const fit = () => Math.min(1, paper.clientWidth / Number(preview.getAttribute('width')));
  let scale = 1;
  function resize(value, reset = false) {
    const ratio = value / scale;
    const x = (paper.scrollLeft + paper.clientWidth / 2) * ratio - paper.clientWidth / 2;
    const y = (paper.scrollTop + paper.clientHeight / 2) * ratio - paper.clientHeight / 2;
    scale = value;
    original.style.width = Math.round(scale * Number(preview.getAttribute('width'))) + 'px';
    get('scale').textContent = Math.round(scale * 100) + '%';
    get('enlarge').disabled = scale >= 3;
    get('shrink').disabled = scale <= fit();
    paper.scrollTo(reset ? 0 : x, reset ? 0 : y);
  }
  function openSheet() {
    get('readerTitle').textContent = get('previews').querySelector('[aria-pressed=true]').textContent;
    original.src = anchor.href;
    original.alt = get('readerTitle').textContent + '。' + get('sheetNote').textContent;
    dialog.showModal();
    resize(1, true);
  }
  anchor.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openSheet();
  });
  get('expand').addEventListener('click', openSheet);
  get('fit').addEventListener('click', () => resize(fit(), true));
  get('shrink').addEventListener('click', () => resize(Math.max(fit(), scale - 0.25)));
  get('enlarge').addEventListener('click', () => resize(Math.min(3, scale + 0.25)));
  get('dismiss').addEventListener('click', () => dialog.close());
})();
