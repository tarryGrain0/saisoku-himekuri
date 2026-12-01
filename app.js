(() => {
  "use strict";

  const TOTAL_DAYS = 31;
  const YEAR = 2026;
  const STORAGE_KEY = `haya-mekuri-${YEAR}-best`;
  const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
  const WEEKDAYS_EN = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const ROKUYO = ["大安", "赤口", "先勝", "友引", "先負", "仏滅"];
  const STEMS = "甲乙丙丁戊己庚辛壬癸";
  const BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
  // Rokuyo comes from the lunisolar date; months start at the JST new moons of 2026-11-09 and 2026-12-09 (winter solstice falls in month 11).
  const LUNAR_MONTHS = [
    { month: 11, start: new Date(2026, 11, 9) },
    { month: 10, start: new Date(2026, 10, 9) }
  ];
  const EVENTS = {
    1: "映画の日", 7: "大雪", 8: "針供養", 12: "漢字の日", 13: "正月事始め", 14: "赤穂義士祭",
    15: "年賀状受付開始", 17: "羽子板市", 22: "冬至・ゆず湯", 24: "クリスマス・イブ", 25: "クリスマス",
    28: "仕事納め", 31: "大晦日・除夜の鐘"
  };
  const MOTTOS = [
    "光陰矢の如し", "善は急げ", "早起きは三文の徳", "塵も積もれば山となる", "急がば回れ", "継続は力なり",
    "石の上にも三年", "七転び八起き", "笑う門には福来たる", "時は金なり", "思い立ったが吉日", "千里の道も一歩から",
    "備えあれば憂いなし", "初心忘るべからず", "一日一善", "好きこそ物の上手なれ", "腹八分目に医者いらず",
    "案ずるより産むが易し", "習うより慣れよ", "残り物には福がある", "果報は寝て待て", "雨降って地固まる",
    "情けは人の為ならず", "一期一会", "二兎を追う者は一兎をも得ず", "来年のことを言えば鬼が笑う",
    "立つ鳥跡を濁さず", "縁の下の力持ち", "灯台下暗し", "終わり良ければすべて良し", "一年の計は元旦にあり"
  ];
  const MAX_STUBS = 12;
  // Let the New Year scene settle before the result card covers it.
  const RESULT_DELAY_MS = 1400;
  // Keeps a still-tapping thumb from hitting the buttons that appear where the calendar was.
  const BUTTON_LOCK_MS = 900;
  const state = { phase: "idle", day: 1, startAt: 0, elapsed: 0, raf: 0, best: loadBest(), sound: true, resultTimer: 0, unlockTimer: 0 };

  const $ = (selector) => document.querySelector(selector);
  const els = {
    playArea: $("#playArea"), stage: $("#calendarStage"), pad: $("#calendarPad"), card: $("#calendarCard"),
    stubs: $("#tearStubs"), shell: $(".app-shell"), festival: $("#festival"),
    date: $("#dateNumber"), weekdayKanji: $("#weekdayKanji"), weekdayEn: $("#weekdayEn"),
    rokuyo: $("#rokuyo"), kanshi: $("#kanshi"), event: $("#pageEvent"), motto: $("#pageMotto"),
    timer: $("#timer"), best: $("#bestTime"),
    progress: $("#progressBar"), progressText: $("#progressText"), remaining: $("#remainingText"),
    startScreen: $("#startScreen"), startButton: $("#startButton"), startBest: $("#startBest"),
    countdown: $("#countdown"), resultScreen: $("#resultScreen"), resultTime: $("#resultTime"),
    resultBest: $("#resultBest"), average: $("#averageTime"), recordMessage: $("#recordMessage"),
    resultKicker: $("#resultKicker"), retryButton: $("#retryButton"), shareButton: $("#shareButton"), tweetLink: $("#tweetLink"),
    soundButton: $("#soundButton"), toast: $("#toast"), confetti: $("#confetti")
  };

  let touchStartY = 0;
  let touchStartX = 0;
  let audioContext = null;
  let ripBuffers = null;

  function loadBest() {
    const value = Number(localStorage.getItem(STORAGE_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  }

  function formatTime(ms) { return (ms / 1000).toFixed(3); }

  function dateFor(day) { return new Date(YEAR, 11, day); }

  function lunarDate(date) {
    const { month, start } = LUNAR_MONTHS.find((entry) => date >= entry.start);
    return { month, day: Math.round((date - start) / 86400000) + 1 };
  }

  function dayKanshi(day) {
    const julianDay = Math.floor(Date.UTC(YEAR, 11, day) / 86400000) + 2440588;
    const index = (julianDay + 49) % 60;
    return STEMS[index % 10] + BRANCHES[index % 12];
  }

  function renderDay() {
    const day = Math.min(state.day, TOTAL_DAYS);
    const date = dateFor(day);
    const weekdayIndex = date.getDay();
    const lunar = lunarDate(date);
    els.date.textContent = String(day);
    els.weekdayKanji.textContent = WEEKDAYS[weekdayIndex];
    els.weekdayEn.textContent = WEEKDAYS_EN[weekdayIndex];
    els.rokuyo.textContent = ROKUYO[(lunar.month + lunar.day) % 6];
    els.kanshi.textContent = dayKanshi(day);
    els.event.textContent = EVENTS[day] || "";
    els.motto.textContent = MOTTOS[day - 1];
    els.card.classList.toggle("is-saturday", weekdayIndex === 6);
    els.card.classList.toggle("is-sunday", weekdayIndex === 0);
    const completed = Math.max(0, day - 1);
    els.pad.style.setProperty("--remaining", String((TOTAL_DAYS - completed) / TOTAL_DAYS));
    els.progress.style.width = `${(completed / TOTAL_DAYS) * 100}%`;
    els.progressText.textContent = `${day} / ${TOTAL_DAYS}`;
    els.remaining.textContent = `残り${TOTAL_DAYS - completed}枚`;
    Festival.show(day);
  }

  function renderBest() {
    const label = state.best ? formatTime(state.best) : "--.---";
    els.best.textContent = label;
    els.startBest.textContent = state.best ? `現在のベスト　${label}秒` : "ベスト記録はまだありません";
  }

  function resetGame() {
    cancelAnimationFrame(state.raf);
    window.clearTimeout(state.resultTimer);
    window.clearTimeout(state.unlockTimer);
    els.resultScreen.inert = false;
    els.stage.classList.remove("is-finished");
    els.shell.classList.remove("is-new-year");
    state.phase = "idle";
    state.day = 1;
    state.elapsed = 0;
    els.timer.textContent = "0.000";
    els.playArea.classList.remove("is-active");
    els.resultScreen.classList.remove("is-visible");
    els.startScreen.classList.add("is-visible");
    els.confetti.replaceChildren();
    els.stubs.replaceChildren();
    document.querySelectorAll(".flying-page").forEach((page) => page.remove());
    renderDay();
    Festival.show(1, { instant: true });
    renderBest();
  }

  async function beginCountdown() {
    if (state.phase !== "idle") return;
    state.phase = "countdown";
    els.startScreen.classList.remove("is-visible");
    els.playArea.classList.add("is-active");
    els.countdown.classList.add("is-visible");
    els.countdown.setAttribute("aria-hidden", "false");
    ensureAudio();

    for (const value of [3, 2, 1]) {
      els.countdown.classList.remove("go");
      els.countdown.innerHTML = `<span>${value}</span>`;
      playTone(340 + value * 45, .055);
      await delay(650);
    }
    els.countdown.classList.add("go");
    els.countdown.innerHTML = "<span>GO!</span>";
    playTone(720, .1);
    await delay(360);
    els.countdown.classList.remove("is-visible", "go");
    els.countdown.setAttribute("aria-hidden", "true");
    state.phase = "playing";
    state.startAt = performance.now();
    state.raf = requestAnimationFrame(tick);
  }

  function tick(now) {
    if (state.phase !== "playing") return;
    state.elapsed = now - state.startAt;
    els.timer.textContent = formatTime(state.elapsed);
    state.raf = requestAnimationFrame(tick);
  }

  // A slanted, ragged rip line just under the staples, in px from the page top.
  function tornEdge() {
    const steps = 14 + Math.floor(Math.random() * 9);
    const from = 3 + Math.random() * 12;
    const to = 3 + Math.random() * 12;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const y = Math.max(2, from + (to - from) * t + (Math.random() - .5) * 7);
      return `${(t * 100).toFixed(1)}% ${y.toFixed(1)}px`;
    });
  }

  function leaveStub(edge) {
    const stub = document.createElement("div");
    stub.className = "tear-stub";
    stub.style.clipPath = `polygon(0% 0px, 100% 0px, ${[...edge].reverse().join(", ")})`;
    stub.style.setProperty("--tone", `${92 + Math.random() * 5}%`);
    els.stubs.appendChild(stub);
    if (els.stubs.children.length > MAX_STUBS) els.stubs.firstElementChild.remove();
  }

  function tearPage() {
    if (state.phase !== "playing") return;
    const padRect = els.pad.getBoundingClientRect();
    const shellRect = els.shell.getBoundingClientRect();
    const edge = tornEdge();
    const clone = els.card.cloneNode(true);
    clone.removeAttribute("id");
    clone.removeAttribute("aria-live");
    clone.setAttribute("aria-hidden", "true");
    clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
    clone.className = `${els.card.className} flying-page`;
    clone.classList.remove("is-pinched");
    clone.style.inset = "auto";
    clone.style.left = `${padRect.left - shellRect.left}px`;
    clone.style.top = `${padRect.top - shellRect.top}px`;
    clone.style.width = `${els.card.offsetWidth}px`;
    clone.style.height = `${els.card.offsetHeight}px`;
    clone.style.clipPath = `polygon(${edge.join(", ")}, 100% 100%, 0% 100%)`;
    clone.style.setProperty("--dir", Math.random() < .5 ? "-1" : "1");
    els.shell.appendChild(clone);
    clone.addEventListener("animationend", (event) => { if (event.target === clone) clone.remove(); });
    leaveStub(edge);
    playTear();

    if (state.day >= TOTAL_DAYS) {
      finishGame();
      return;
    }
    state.day += 1;
    renderDay();
  }

  function finishGame() {
    const finishedAt = performance.now();
    state.elapsed = finishedAt - state.startAt;
    state.phase = "finished";
    cancelAnimationFrame(state.raf);
    els.timer.textContent = formatTime(state.elapsed);
    els.progress.style.width = "100%";
    els.progressText.textContent = `${TOTAL_DAYS} / ${TOTAL_DAYS}`;
    els.remaining.textContent = "完走！";
    els.pad.style.setProperty("--remaining", "0");
    els.stage.classList.add("is-finished");
    els.shell.classList.add("is-new-year");
    Festival.show(TOTAL_DAYS + 1, { slow: true });

    const isNewRecord = !state.best || state.elapsed < state.best;
    if (isNewRecord) {
      state.best = state.elapsed;
      localStorage.setItem(STORAGE_KEY, String(state.best));
    }
    renderBest();
    els.resultTime.textContent = formatTime(state.elapsed);
    els.resultBest.textContent = `${formatTime(state.best)}秒`;
    els.average.textContent = `${formatTime(state.elapsed / TOTAL_DAYS)}秒`;
    els.resultKicker.textContent = isNewRecord ? "NEW RECORD!" : "FINISH!";
    els.recordMessage.textContent = isNewRecord ? "自己ベスト更新！" : recordMessage(state.elapsed, state.best);
    els.tweetLink.href = tweetHref(isNewRecord);
    state.resultTimer = window.setTimeout(() => {
      els.resultScreen.inert = true;
      els.resultScreen.classList.add("is-visible");
      if (isNewRecord) launchConfetti();
      state.unlockTimer = window.setTimeout(() => { els.resultScreen.inert = false; }, BUTTON_LOCK_MS);
    }, RESULT_DELAY_MS);
  }

  function recordMessage(elapsed, best) {
    const gap = elapsed - best;
    if (gap < 300) return `ベストまであと${formatTime(gap)}秒！`;
    if (elapsed < 5000) return "驚異的なスピード！";
    if (elapsed < 8000) return "すばらしい指さばき！";
    return "ナイスチャレンジ！";
  }

  function launchConfetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["#f04c3e", "#ffd45c", "#4d91e1", "#ffffff"];
    for (let i = 0; i < 52; i += 1) {
      const piece = document.createElement("i");
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty("--x", `${(Math.random() - .5) * 180}px`);
      piece.style.setProperty("--fall", `${1.5 + Math.random() * 1.2}s`);
      piece.style.setProperty("--delay", `${Math.random() * .35}s`);
      els.confetti.appendChild(piece);
    }
    window.setTimeout(() => els.confetti.replaceChildren(), 3100);
  }

  function shareMessage() {
    return `「最速日めくり ${YEAR}」で12月31枚を${formatTime(state.elapsed)}秒でめくり切りました！`;
  }

  function tweetHref(isNewRecord) {
    const params = new URLSearchParams({
      text: `${shareMessage()}${isNewRecord ? "（自己ベスト更新！）" : ""}`,
      hashtags: "最速日めくり"
    });
    // A file:// path would only leak the player's local folder name.
    if (/^https?:$/.test(location.protocol)) params.set("url", location.href);
    return `https://twitter.com/intent/tweet?${params}`;
  }

  async function shareResult() {
    const text = `${shareMessage()} #最速日めくり`;
    try {
      if (navigator.share) await navigator.share({ title: `最速日めくり ${YEAR}`, text, url: location.href });
      else {
        await navigator.clipboard.writeText(`${text}\n${location.href}`);
        showToast("結果をコピーしました");
      }
    } catch (error) {
      if (error.name !== "AbortError") showToast("シェアできませんでした");
    }
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    window.setTimeout(() => els.toast.classList.remove("is-visible"), 1800);
  }

  function delay(ms) { return new Promise((resolve) => window.setTimeout(resolve, ms)); }

  function ensureAudio() {
    if (!state.sound || audioContext) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (Context) audioContext = new Context();
  }

  function playTone(frequency, duration) {
    if (!state.sound) return;
    ensureAudio();
    if (!audioContext) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.05, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  // Paper rip: hiss whose loudness jumps each time a fibre snaps.
  function createRipBuffer() {
    const rate = audioContext.sampleRate;
    const frames = Math.floor(rate * .17);
    const buffer = audioContext.createBuffer(1, frames, rate);
    const data = buffer.getChannelData(0);
    let fibre = 0;
    for (let i = 0; i < frames; i += 1) {
      const t = i / rate;
      const envelope = Math.min(1, t / .006) * Math.exp(-t / .055);
      if (Math.random() < .012) fibre = .6 + Math.random() * .8;
      fibre *= .985;
      data[i] = (Math.random() * 2 - 1) * envelope * (.25 + fibre);
    }
    return buffer;
  }

  function playTear() {
    if (!state.sound) return;
    ensureAudio();
    if (!audioContext) return;
    if (!ripBuffers) ripBuffers = [createRipBuffer(), createRipBuffer(), createRipBuffer()];
    const source = audioContext.createBufferSource();
    const highpass = audioContext.createBiquadFilter();
    const body = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = ripBuffers[Math.floor(Math.random() * ripBuffers.length)];
    source.playbackRate.value = .85 + Math.random() * .35;
    highpass.type = "highpass";
    highpass.frequency.value = 900;
    body.type = "peaking";
    body.frequency.value = 2600;
    body.Q.value = .9;
    body.gain.value = 6;
    gain.gain.value = .11;
    source.connect(highpass).connect(body).connect(gain).connect(audioContext.destination);
    source.start();
  }

  els.startButton.addEventListener("click", beginCountdown);
  els.retryButton.addEventListener("click", resetGame);
  els.shareButton.addEventListener("click", shareResult);
  els.soundButton.addEventListener("click", () => {
    state.sound = !state.sound;
    els.soundButton.setAttribute("aria-pressed", String(state.sound));
    els.soundButton.setAttribute("aria-label", state.sound ? "効果音をオフにする" : "効果音をオンにする");
    if (state.sound) playTone(520, .06);
  });

  els.stage.addEventListener("pointerdown", (event) => {
    touchStartY = event.clientY;
    touchStartX = event.clientX;
    if (state.phase === "playing") els.card.classList.add("is-pinched");
  });
  els.stage.addEventListener("pointerup", (event) => {
    els.card.classList.remove("is-pinched");
    const dy = event.clientY - touchStartY;
    const dx = event.clientX - touchStartX;
    if (dy < -22 || (Math.abs(dy) < 10 && Math.abs(dx) < 10)) tearPage();
  });
  els.stage.addEventListener("pointercancel", () => els.card.classList.remove("is-pinched"));
  window.addEventListener("keydown", (event) => {
    if ((event.code === "Space" || event.code === "ArrowUp") && state.phase === "playing") {
      event.preventDefault();
      tearPage();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.phase === "playing") {
      state.phase = "idle";
      resetGame();
      showToast("画面を離れたため、挑戦をリセットしました");
    }
  });

  Festival.init(els.festival, els.stage);
  renderDay();
  renderBest();
})();
