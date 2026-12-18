// 원클릭 상담: [data-consult] 버튼을 누르면 입력 창을 띄우고, 제출 내용을 중계 서버(Cloudflare Worker)로 보낸다.
// data-consult 값(hospital·nursing·homecare)이 있으면 해당 서비스를 미리 선택한다.
(() => {
  const ENDPOINT = 'https://gumicatholic-consult.formars0309.workers.dev/submit';
  const PRIVACY = new URL('../privacy/', document.querySelector('script[src*="consult.js"]').src).href;
  const SERVICES = [['hospital', '요양병원 입원·투석 상담'], ['nursing', '요양원 입소 상담'], ['homecare', '재가 서비스 상담']];
  const PHONES = { hospital: '054-455-8883', nursing: '054-443-0303', homecare: '054-443-0303' };

  const dlg = document.createElement('dialog');
  dlg.className = 'consult';
  dlg.setAttribute('aria-labelledby', 'consult-title');
  dlg.innerHTML = `
    <form method="dialog" novalidate>
      <button type="button" class="c-close" aria-label="닫기">×</button>
      <p class="c-eyebrow">365일 24시간 접수</p>
      <h2 id="consult-title">원클릭 상담 신청</h2>
      <p class="c-lead">신청은 주말·공휴일에도 받으며, 담당자가 24시간 안에 연락드립니다.</p>
      <label>연락받을 분의 이름<input name="contact" autocomplete="name" maxlength="40" required></label>
      <label>전화번호<input name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="010-0000-0000" maxlength="20" required></label>
      <fieldset><legend>희망하는 상담</legend>
        ${SERVICES.map(([v, t]) => `<label class="c-radio"><input type="radio" name="service" value="${v}" required><span>${t}</span></label>`).join('')}
      </fieldset>
      <label class="c-hp" aria-hidden="true">웹사이트<input name="website" tabindex="-1" autocomplete="off"></label>
      <div class="c-consent">
        <label class="c-check"><input type="checkbox" name="consent" required><span>개인정보 수집·이용에 동의합니다. (필수)</span></label>
        <details><summary>자세히 보기</summary>
          <p>수집 항목: 연락받을 분의 이름, 전화번호, 희망 상담, 방문 경로(채널 구분)<br>
          이용 목적: 상담 신청 확인과 연락, 방문 경로는 채널별 건수 집계<br>
          보유 기간: 상담 완료 시 삭제, 미완료 건도 접수 후 최대 7일<br>
          신청 내용은 선택하신 기관의 상담 담당자와 운영 관리자가 참여한 텔레그램 상담방에 전달되며, 이 과정에서 국외 서버를 거칩니다.<br>
          동의하지 않으시면 신청할 수 없으며, 전화로 상담하실 수 있습니다. <a href="${PRIVACY}" target="_blank" rel="noopener">개인정보 처리방침</a></p>
        </details>
      </div>
      <p class="c-msg" role="status" aria-live="polite"></p>
      <button type="submit" class="c-submit">상담 신청하기</button>
    </form>
    <div class="c-done" hidden>
      <h2>신청이 접수되었습니다.</h2>
      <p>담당자가 24시간 안에 남겨 주신 연락처로 연락드리겠습니다.</p>
      <button type="button" class="c-submit c-ok">확인</button>
    </div>`;
  document.body.appendChild(dlg);

  const form = dlg.querySelector('form'), msg = dlg.querySelector('.c-msg'), done = dlg.querySelector('.c-done');
  const submit = dlg.querySelector('button[type=submit]');
  let openedAt = 0, preset = '';

  function open(service) {
    form.reset(); msg.textContent = ''; form.hidden = false; done.hidden = true; submit.disabled = false;
    preset = service || '';
    if (preset) form.querySelector(`input[name=service][value=${preset}]`).checked = true;
    openedAt = Date.now();
    dlg.showModal();
    form.querySelector('input[name=contact]').focus();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-consult]');
    if (!b) return;
    e.preventDefault(); open(b.dataset.consult);
  });
  dlg.querySelector('.c-close').addEventListener('click', () => dlg.close());
  dlg.querySelector('.c-ok').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  const ERR = { outdated: '상담창이 변경되었습니다. 페이지를 새로고침한 후 다시 신청해 주세요.', name: '연락받을 분의 이름을 입력해 주세요.', phone: '연락처를 숫자로 정확히 입력해 주세요.', service: '희망하는 상담을 골라 주세요.',
    consent: '개인정보 수집·이용에 동의해 주세요.', wait: '잠시 후 다시 신청해 주세요.', too_fast: '잠시 후 다시 신청해 주세요.' };

  // 유입 경로: ?src= 부호, 없으면 이전 페이지 주소의 종류만 판단해 탭을 닫을 때까지 기억한다. 주소 원문은 보내지 않는다.
  // 병원 광고를 다시 클릭하면 새 그룹을 우선한다. 검색어·소재·클릭 ID는 보관하지 않는다.
  const hospitalPage = location.pathname.startsWith('/hospital/');
  // 키워드 연결 URL에는 고정 출처만 넣는다. 자동 추적을 켜면 첫 요청에 검색어가 붙을 수 있다.
  const params = new URLSearchParams(location.search);
  const source = params.getAll('src').length === 1 ? params.get('src') : '';
  const group = source === 'powerlink_a' || source === 'powerlink_b';
  const ad = hospitalPage && group ? source : '';
  const tracking = hospitalPage && [...params.keys()].some(key => key.startsWith('n_'));
  if (tracking) {
    const clean = new URL(location.href);
    for (const key of [...clean.searchParams.keys()]) {
      if (key.startsWith('n_')) clean.searchParams.delete(key);
    }
    try { history.replaceState(history.state, '', clean); } catch {}
  }
  const SRC = (() => {
    try {
      if (ad) {
        sessionStorage.setItem('gc-src', ad);
        return ad;
      }
      const saved = sessionStorage.getItem('gc-src');
      // 표식 없는 내부 이동은 유지하고, 별도 출처나 알 수 없는 광고는 이전 그룹에서 분리한다.
      const wasAd = saved === 'powerlink_a' || saved === 'powerlink_b';
      if (saved && !tracking && !(wasAd && params.has('src'))) return saved;
      let v = group ? '' : source;
      if (!/^[a-z0-9][a-z0-9_-]{0,39}$/i.test(v)) {
        const r = document.referrer;
        const host = r ? new URL(r).hostname : '';
        v = !host || host.endsWith('gumicatholic.kr') ? 'direct'
          : /(^|\.)(map|place|pcmap\.place|m\.place)\.naver\.com$/.test(host) ? 'place'
          : /(^|\.)blog\.naver\.com$/.test(host) ? 'blog'
          : /(^|\.)search\.naver\.com$/.test(host) ? 'naver'
          : /(^|\.)google\./.test(host) ? 'google' : /(^|\.)daum\.net$/.test(host) ? 'daum'
          : /kakao/.test(host) ? 'kakao' : 'other';
      }
      sessionStorage.setItem('gc-src', v);
      return v;
    } catch { return ad || ''; }
  })();

  // 전화 앱 전환을 기다리게 하지 않는다. 번호나 페이지 주소 없이 출처 부호만 보낸다.
  if (hospitalPage && (SRC === 'powerlink_a' || SRC === 'powerlink_b')) {
    document.addEventListener('click', e => {
      if (!e.isTrusted || !e.target.closest('a[href^="tel:"]')) return;
      fetch(new URL('/call', ENDPOINT), {
        method: 'POST', body: JSON.stringify({ src: SRC }), keepalive: true,
        credentials: 'omit', referrerPolicy: 'no-referrer',
      }).catch(() => {});
    }, true);
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(form);
    const data = { formVersion: '2026-09-22', contact: f.get('contact').trim(), phone: f.get('phone').trim(),
      service: f.get('service'), consent: !!f.get('consent'), website: f.get('website'),
      elapsed: Date.now() - openedAt, src: SRC };
    const digits = data.phone.replace(/\D/g, '');
    const local = !data.contact ? 'name' : !/^0\d{8,10}$/.test(digits) ? 'phone'
      : !data.service ? 'service' : !data.consent ? 'consent' : '';
    if (local) { msg.textContent = ERR[local]; return; }
    submit.disabled = true; msg.textContent = '보내는 중입니다…';
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) { form.hidden = true; done.hidden = false; done.querySelector('.c-ok').focus(); return; }
      msg.textContent = ERR[j.error] || `전송하지 못했습니다. 전화(${PHONES[data.service] || PHONES.hospital})로 문의해 주세요.`;
    } catch {
      msg.textContent = `전송하지 못했습니다. 전화(${PHONES[data.service] || PHONES.hospital})로 문의해 주세요.`;
    }
    submit.disabled = false;
  });

  // 자동 열기: 이 스크립트 태그에 data-auto(미리 고를 상담)가 붙은 페이지에서만 동작한다.
  // 블로그 메뉴 "원클릭 상담"(?src=blog-menu)이나 #consult 주소로 들어오면 창을 바로 연다.
  // 열면서 주소의 표시를 지워 새로고침·뒤로가기로 다시 열리지 않게 한다. 유입 경로는 위 SRC가 이미 기억했다.
  const auto = document.querySelector('script[src*="consult.js"]').dataset.auto;
  if (auto && SERVICES.some(([v]) => v === auto)) {
    const autoOpen = () => {
      const u = new URL(location.href);
      const fromMenu = u.searchParams.get('src') === 'blog-menu', byHash = u.hash === '#consult';
      if (!(fromMenu || byHash) || dlg.open) return;
      if (fromMenu) u.searchParams.delete('src');
      if (byHash) u.hash = '';
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
      open(auto);
    };
    autoOpen();
    window.addEventListener('hashchange', autoOpen);
  }
})();
