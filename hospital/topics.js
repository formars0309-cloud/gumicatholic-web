// consult.js가 유입 경로를 판별한 뒤 실행한다. 다른 쿼리나 검색어는 옮기지 않는다.
(() => {
  const home = document.querySelector('.mobile');
  const mobile = matchMedia('not all and (min-width:900px)');
  const menu = document.querySelector('.menu');
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });

  // 두 화면에서 기존 주소를 같은 주제별 안내로 연결한다.
  const destinations = {
    'admission-guide': ['admission','admission-title','about','summary-title','tour','tour-title',
                        'q-general','q-care','q-dementia','q-which'],
    'dialysis-guide': ['q-dialysis'],
    'isolation-guide': ['q-isolation'],
    'medical-team': ['doctors','doctors-title'],
    cost: ['cost','cost-support','q-cost'],
    visit: ['contact','contact-title','visit','visit-title']
  };
  const routes = new Map([
    ['dialysis','dialysis-guide/'], ['extra-title','cost/'], ['notice-rehab','rehab/'],
    ['notice-rehab-title','rehab/']
  ]);
  for (const [page, ids] of Object.entries(destinations)) {
    for (const id of ids) routes.set(id, page + '/#' + id);
  }
  // 문답과 제목은 현재 화면에서 실제로 보이는 요소를 가리킨다.
  const compact = new Map([['faq','#questions'], ['faq-title','#questions'],
    ['pick-title','#guide'], ['guide-title','#guide'], ['hero-title','#headline'], ['message','#headline']]);
  const desktop = new Map([['questions','#faq'], ['guide','#guide-title'],
    ['pick-title','#guide-title'], ['hero-title','#message'], ['headline','#message']]);
  function follow() {
    const id = location.hash.slice(1);
    const faq = home && !mobile.matches && ['faq', 'faq-title', 'questions'].includes(id);
    if (home) document.querySelector('.more').classList.toggle('show-faq', faq);
    if (!id) return;
    const route = routes.get(id) || (mobile.matches ? compact : desktop).get(id);
    if (home && route) {
      const destination = new URL(route, location.href);
      if (destination.pathname !== location.pathname) {
        const params = new URLSearchParams(location.search);
        const src = params.get('src');
        if (params.getAll('src').length === 1 &&
            /^(powerlink(_[ab]|-choice|-img)?|place|place_news|blog|care-blog|naver|google|daum|kakao|threads|channel-portal|qr-hospital|qr-nursing|qr-home-care|direct|other)$/.test(src)) {
          destination.searchParams.set('src', src);
        }
        location.replace(destination.href);
        return;
      }
      history.replaceState(history.state, '', destination);
    }
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    if (faq) document.querySelector('#faq .faq-all').open = true;
    const disclosure = target.closest('details');
    if (disclosure) disclosure.open = true;
    target.scrollIntoView();
  }
  window.addEventListener('hashchange', follow);
  follow();
  if (!home && !document.querySelector(".reading .contact")) return;
  if (home) mobile.addEventListener('change', follow);
  // 한국천문연구원 월력요항. 임시공휴일이 지정되거나 해가 바뀌면 갱신한다.
  const holidays = {
    2026: '0101 0216 0217 0218 0301 0302 0501 0505 0524 0525 0603 0606 0717 0815 0817 0924 0925 0926 1003 1005 1009 1225'.split(' '),
    2027: '0101 0206 0207 0208 0209 0301 0501 0503 0505 0513 0606 0717 0719 0815 0816 0914 0915 0916 1003 1004 1009 1011 1225 1227'.split(' ')
  }
  const seoul = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
    weekday: 'short', hour: '2-digit', hourCycle: 'h23'
  })
  function phoneHours(now) {
    const {year, month, day, weekday, hour} = Object.fromEntries(
      seoul.formatToParts(now).map(({type, value}) => [type, value]))
    return hour >= 9 && hour < 18 && weekday !== 'Sat' && weekday !== 'Sun'
      && holidays[year]?.includes(month + day) === false
  }

  let timer;
  function refreshContact() {
    clearTimeout(timer);
    const now = new Date();
    const phone = phoneHours(now);
    for (const link of document.querySelectorAll('.mobile .contact .call, .pc .action .call, .reading .contact .call')) {
      link.hidden = phone === link.classList.contains('online');
      const note = link.nextElementSibling;
      if (note?.matches('p')) note.hidden = link.hidden;
    }
    timer = setTimeout(refreshContact, 60000 - now.getTime() % 60000);
  }
  refreshContact();
  window.addEventListener('pageshow', refreshContact);
  document.addEventListener('visibilitychange', refreshContact);
})();
