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
