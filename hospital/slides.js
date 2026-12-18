// 병원 홈의 PC 전경에만 적용한다. 첫 장과 위치 표시는 자바스크립트 없이도 보인다.
(() => {
  const hero = document.querySelector('.pc.b .hero');
  if (!hero) return;
  const room = hero.querySelector('.room');
  const caption = room.querySelector('figcaption span');
  const first = room.querySelector('img');
  const slides = [
    [first.currentSrc, caption.textContent, first.alt],
    ['rehab-center.jpg?v=20261219', '2층 재활 운동치료실', '창가에 운동기구가 놓인 재활 운동치료실'],
    ['tour/lobby-1f.jpg?v=20261219', '1층 로비', '진료실과 이어지는 1층 로비'],
    ['exterior.jpg?v=20261219', '병원 전경', '옥상 간판과 정문이 보이는 구미가톨릭요양병원']
  ];
  const motion = matchMedia('(min-width:900px) and (prefers-reduced-motion:no-preference)');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'slide-toggle';
  button.setAttribute('aria-label', '사진 자동 전환 멈추기');
  hero.querySelector('.stage').append(button);

  let index = 0;
  let timer;
  let hovered = false;
  const images = [first];

  function show(i) {
    images[index].classList.remove('current');
    images[index].setAttribute('aria-hidden', 'true');
    images[i].classList.add('current');
    images[i].removeAttribute('aria-hidden');
    caption.textContent = slides[i][1];
    index = i;
  }

  function schedule() {
    clearTimeout(timer);
    button.hidden = !motion.matches;
    if (!motion.matches) return show(0);
    if (hovered || button.hasAttribute('data-paused') || document.hidden) return;
    timer = setTimeout(() => {
      const next = (index + 1) % slides.length;
      const [src, , alt] = slides[next];
      if (!images[next]) {
        const img = new Image();
        img.alt = alt;
        img.setAttribute('aria-hidden', 'true');
        img.fetchPriority = 'low';
        img.src = src;
        room.insertBefore(img, room.querySelector('figcaption'));
        images[next] = img;
      }
      timer = setTimeout(() => {
        if (images[next].naturalWidth) show(next);
        schedule();
      }, 2000);
    }, 4500);
  }

  hero.addEventListener('mouseenter', () => { hovered = true; schedule(); });
  hero.addEventListener('mouseleave', () => { hovered = false; schedule(); });
  button.addEventListener('click', () => {
    const paused = button.toggleAttribute('data-paused');
    button.setAttribute('aria-label', paused ? '사진 자동 전환 재생' : '사진 자동 전환 멈추기');
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', schedule);
  schedule();
})();
