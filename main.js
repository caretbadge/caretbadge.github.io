(() => {
  const $ = id => document.getElementById(id);
  const box = $('type'), input = $('t'), mirror = $('mirror'), badge = $('badge'), caret = $('caret');
  const stateText = $('state'), demoButton = $('demo'), keyHan = $('keyHan'), keyCaps = $('keyCaps');
  const mark = document.createElement('span');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const names = { ko: '한글', en: '영문', caps: '영문, Caps Lock 켜짐' };

  // Windows에서는 설치 파일을 바로 내려받고, 다른 기기에서는 스토어 페이지를 연다.
  if (navigator.userAgent.includes('Windows NT')) {
    for (const link of document.querySelectorAll('[data-get]')) link.href = 'https://get.microsoft.com/installer/download/9P3W7KSWB28F';
  }

  let demo = false, demoText = '';
  let hangul = true, caps = false;
  let x = 0, y = 0, toX = 0, toY = 0, last = 0, frame = 0;

  // 커서 앞뒤 글자를 똑같은 모양으로 그려 커서 자리를 잰다.
  function measure() {
    const text = demo ? demoText : input.value;
    const at = demo ? text.length : input.selectionEnd;
    mark.textContent = '\u200b';
    mirror.replaceChildren(text.slice(0, at), mark, text.slice(at) + '\u200b');
    const m = mark.getClientRects()[0], b = box.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(input).fontSize);
    const left = m.left - b.left, middle = m.top - b.top + m.height / 2;
    caret.style.transform = `translate(${left}px,${middle - size * .58}px)`;
    // 앱처럼 커서의 오른쪽 아래에 둔다. 오른쪽 끝에서는 창 밖으로 나가지 않게 한다.
    toX = Math.min(left + size * .06, b.width - badge.offsetWidth);
    toY = middle + size * .56;
  }

  function draw() { badge.style.transform = `translate(${x}px,${y}px)`; }

  // 앱의 부드러운 이동과 같은 32ms 지수 감쇠
  function step(now) {
    const k = 1 - Math.exp(-Math.min(now - last, 50) / 32);
    last = now;
    x += (toX - x) * k;
    y += (toY - y) * k;
    if (Math.abs(toX - x) + Math.abs(toY - y) < .3) { x = toX; y = toY; frame = 0; }
    else frame = requestAnimationFrame(step);
    draw();
  }

  function move(jump) {
    measure();
    if (jump || still.matches) {
      cancelAnimationFrame(frame);
      frame = 0; x = toX; y = toY; draw();
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
  }

  function show() {
    const s = hangul ? 'ko' : caps ? 'caps' : 'en';
    const was = badge.dataset.s;
    stateText.textContent = names[s];
    keyCaps.classList.toggle('lit', caps);
    if (was === s) return;
    badge.dataset.s = s;
    badge.classList.remove('pop', 'shake');
    void badge.offsetWidth;
    // 앱처럼 영문 안에서 Caps Lock만 바뀌면 흔들리고, 한/영이 바뀌면 커졌다 돌아온다.
    badge.classList.add(was !== 'ko' && s !== 'ko' ? 'shake' : 'pop');
  }

  // 창 옆에 그린 키를 눌렀다 뗀다.
  function press(key) {
    key.classList.add('down');
    clearTimeout(key.up);
    key.up = setTimeout(() => key.classList.remove('down'), 140);
  }

  // 자동 시연: 두벌식으로 칠 때 화면에 보이는 순서대로 적었다.
  const words = [
    { hangul: true, caps: false, frames: ['ㄱ', '가', '강', '강ㄹ', '강르', '강릉', '강릉 ', '강릉 ㅇ', '강릉 여', '강릉 옇', '강릉 여해', '강릉 여행'] },
    { hangul: false, caps: false, frames: [...'coffee'].map((_, i, a) => a.slice(0, i + 1).join('')) },
    { hangul: false, caps: true, frames: [...'COFFEE'].map((_, i, a) => a.slice(0, i + 1).join('')) },
  ];
  let word = 0, at = -1, erasing = false, timer = 0, stopped = false, seen = true;

  function next() {
    const w = words[word];
    let wait;
    if (erasing) {
      demoText = demoText.slice(0, -1);
      wait = 45;
      if (!demoText) { erasing = false; word = (word + 1) % words.length; at = -1; wait = 220; }
    } else if (at < 0) {
      // 글자를 치기 전에 입력 상태부터 바꾼다.
      // 실제 키보드처럼 한 번에 키 하나만 누르므로 대문자에서 한글로 갈 때는 두 단계다.
      if (caps !== w.caps) { caps = w.caps; press(keyCaps); }
      else if (hangul !== w.hangul) { hangul = w.hangul; press(keyHan); }
      show();
      wait = 320;
      if (caps === w.caps && hangul === w.hangul) at = 0;
    } else {
      demoText = w.frames[at++];
      wait = w.hangul ? 80 : 95;
      if (at === w.frames.length) { erasing = true; wait = 1100; }
    }
    move();
    timer = setTimeout(next, wait);
  }

  function run() {
    clearTimeout(timer);
    if (demo && !stopped && seen && !document.hidden && !still.matches) timer = setTimeout(next, 120);
  }

  function setDemo(on) {
    demo = on;
    clearTimeout(timer);
    // 처음에는 기다리지 않고 바로 첫 글자를 친다.
    word = 0; at = 0; erasing = false; demoText = '';
    hangul = true; caps = false;
    if (on && (still.matches || stopped)) { demoText = '강릉 여행'; at = words[0].frames.length; erasing = true; }
    box.classList.toggle('demo', on);
    caret.hidden = !on;
    demoButton.hidden = !on || still.matches;
    show();
    move(true);
    run();
  }

  demoButton.addEventListener('click', () => {
    stopped = !stopped;
    demoButton.textContent = stopped ? '재생' : '정지';
    run();
  });
  document.addEventListener('visibilitychange', run);
  still.addEventListener('change', () => { if (demo) setDemo(true); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(box);

  // 직접 입력
  $('try').addEventListener('click', () => {
    input.focus({ preventScroll: true });
    box.scrollIntoView({ block: 'center' });
  });
  box.addEventListener('click', () => input.focus());
  input.addEventListener('focus', () => { demo ? setDemo(false) : move(); });
  input.addEventListener('blur', () => {
    // 다른 창으로 잠깐 옮긴 경우에는 activeElement가 그대로다.
    if (!input.value && document.activeElement !== input) setDemo(true);
  });

  input.addEventListener('keydown', e => {
    caps = e.getModifierState('CapsLock');
    if (e.key === 'CapsLock' && !e.repeat) press(keyCaps);
    if (e.code === 'Lang1' || e.key === 'HangulMode') { if (!e.repeat) { hangul = !hangul; press(keyHan); } }
    else if (/^Key/.test(e.code) && !e.ctrlKey && !e.altKey && !e.metaKey) {
      if (e.key === 'Process' || e.isComposing || /[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(e.key)) hangul = true;
      else if (/^[a-z]$/i.test(e.key)) hangul = false;
    }
    show();
  });
  // Caps Lock은 누를 때와 뗄 때의 값이 달라 뗄 때 한 번 더 확인한다.
  input.addEventListener('keyup', e => { caps = e.getModifierState('CapsLock'); show(); });

  input.addEventListener('input', e => {
    if (demo) setDemo(false);
    // 휴대폰 키보드는 어떤 키인지 알려 주지 않으므로 들어온 글자로 정한다.
    if (e.data && e.inputType !== 'insertFromPaste') {
      const c = e.data.slice(-1);
      if (/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(c)) hangul = true;
      else if (/[a-z]/i.test(c)) hangul = false;
      show();
    }
    move();
  });
  document.addEventListener('selectionchange', () => { if (document.activeElement === input && !demo) move(); });
  input.addEventListener('selectionchange', () => { if (!demo) move(); });
  new ResizeObserver(() => move(true)).observe(box);

  badge.hidden = false;
  setDemo(!input.value && document.activeElement !== input);
  document.fonts.ready.then(() => move(true));

  // 녹화 영상: 파일 하나에 세 프로그램이 이어져 있어 구간을 나눠 반복한다.
  const video = $('video'), toggle = $('toggle'), list = $('list');
  const parts = [[0, 6.55], [6.68, 12.28], [12.42, 17.95]];
  const items = [...list.children];
  let part = 0, held = still.matches, inView = false;

  const sync = () => { toggle.textContent = video.paused ? '재생' : '정지'; };
  const play = () => { if (!held && inView) video.play().catch(sync); };
  function choose(i) {
    part = i;
    items.forEach((el, n) => {
      el.classList.toggle('on', n === i);
      el.querySelector('button').setAttribute('aria-expanded', n === i);
    });
  }
  items.forEach((el, i) => el.querySelector('button').addEventListener('click', () => {
    list.classList.add('moved');
    choose(i);
    // 멈춘 상태에서는 배지가 보이는 장면을 보여 준다.
    video.currentTime = held ? parts[i][1] - .3 : parts[i][0];
    play();
  }));
  list.classList.add('ready');
  choose(0);

  function loop() {
    if (!video.paused && (video.currentTime >= parts[part][1] || video.currentTime < parts[part][0] - .2)) video.currentTime = parts[part][0];
    if (!video.paused) requestAnimationFrame(loop);
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    held = !video.paused;
    held ? video.pause() : video.play().catch(sync);
  });
  video.addEventListener('play', () => { sync(); loop(); });
  video.addEventListener('pause', sync);
  video.addEventListener('ended', () => { video.currentTime = parts[part][0]; play(); });
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    inView ? play() : video.pause();
  }, { threshold: .4 }).observe(video);

  // 설정 카드
  const cards = $('cards'), arrows = $('arrows'), [prev, after] = arrows.children;
  const slide = d => cards.scrollBy({ left: d * (cards.children[1].offsetLeft - cards.children[0].offsetLeft), behavior: still.matches ? 'auto' : 'smooth' });
  const ends = () => {
    prev.setAttribute('aria-disabled', cards.scrollLeft < 4);
    after.setAttribute('aria-disabled', cards.scrollLeft > cards.scrollWidth - cards.clientWidth - 4);
  };
  arrows.hidden = false;
  prev.addEventListener('click', () => slide(-1));
  after.addEventListener('click', () => slide(1));
  cards.addEventListener('scroll', ends, { passive: true });
  new ResizeObserver(ends).observe(cards);
})();
