(function () {
  const colsInput = document.getElementById('cols');
  const rowsInput = document.getElementById('rows');
  const maleCountInput = document.getElementById('maleCount');
  const femaleCountInput = document.getElementById('femaleCount');
  const maleInput = document.getElementById('maleNames');
  const femaleInput = document.getElementById('femaleNames');
  const grid = document.getElementById('grid');
  const warn = document.getElementById('warn');
  const status = document.getElementById('status');

  // ── 다국어 문자열 ──
  const I18N = {
    ko: {
      title: '교실 자리배치',
      heading: '🪑 교실 자리배치',
      colsLabel: '가로 (분단/열)',
      rowsLabel: '세로 (줄)',
      applyBtn: '자리 설정',
      personUnit: '명',
      maleLabel: '👦 남학생 명단 (한 줄에 한 명)',
      femaleLabel: '👧 여학생 명단 (한 줄에 한 명)',
      malePlaceholder: '김민준\n박도윤\n정하준\n...',
      femalePlaceholder: '이서연\n최지우\n강서윤\n...',
      randomBtn: '🎲 랜덤 배치',
      resetBtn: '초기화',
      hint: '책상을 클릭하면 사용/빈자리를 전환할 수 있어요. 남·여 인원수만 정해도 되고, 명단을 입력하면 같은 성별이 옆·앞뒤로 붙지 않게 배치됩니다.',
      legendMale: '남학생',
      legendFemale: '여학생',
      board: '칠판',
      teacher: '🖥️ 선생님 책상',
      frontDoor: '앞문',
      backDoor: '뒷문',
      emptyDesk: '빈 책상',
      emptySeat: '빈자리',
      warnMin: '⚠️ 학생 수는 1명 이상이어야 합니다.',
      warnMax: '⚠️ 학생 수는 최대 50명까지 입력할 수 있습니다.',
      warnNoSeat: '⚠️ 사용할 책상을 최소 1개 이상 선택하세요.',
      warnTooMany: (seats, count) => `⚠️ 선택된 책상(${seats}개)보다 학생(${count}명)이 많습니다. 책상을 더 선택하세요.`,
      warnGenderImperfect: (v) => `⚠️ 인원 비율상 완벽 분리가 어려워 같은 성별 ${v}쌍이 이웃했어요.`,
      status: (total, active, empty) => `전체 책상 ${total}개 · 사용 책상 ${active}개 · 빈자리 ${empty}개`,
      statusAssigned: (n, m, f) => (m + f > 0)
        ? ` · 배치 ${n}명 (남 ${m} · 여 ${f})`
        : ` · 배치된 학생 ${n}명`
    },
    en: {
      title: 'Classroom Seating',
      heading: '🪑 Classroom Seating',
      colsLabel: 'Columns',
      rowsLabel: 'Rows',
      applyBtn: 'Set Desks',
      personUnit: '',
      maleLabel: '👦 Boys (one per line)',
      femaleLabel: '👧 Girls (one per line)',
      malePlaceholder: 'Liam Smith\nNoah Williams\nEthan Davis\n...',
      femalePlaceholder: 'Emma Johnson\nOlivia Brown\nAva Jones\n...',
      randomBtn: '🎲 Shuffle Seats',
      resetBtn: 'Reset',
      hint: 'Click a desk to toggle used/empty. Just set boy/girl counts, or enter names to seat them so the same gender is not next to each other (side or front/back).',
      legendMale: 'Boys',
      legendFemale: 'Girls',
      board: 'Blackboard',
      teacher: "🖥️ Teacher's Desk",
      frontDoor: 'Front Door',
      backDoor: 'Back Door',
      emptyDesk: 'Empty desk',
      emptySeat: 'No seat',
      warnMin: '⚠️ There must be at least 1 student.',
      warnMax: '⚠️ You can enter up to 50 students.',
      warnNoSeat: '⚠️ Please select at least one desk to use.',
      warnTooMany: (seats, count) => `⚠️ There are more students (${count}) than selected desks (${seats}). Please select more desks.`,
      warnGenderImperfect: (v) => `⚠️ With this ratio, perfect separation isn't possible — ${v} same-gender pair(s) are adjacent.`,
      status: (total, active, empty) => `Total desks: ${total} · In use: ${active} · Empty: ${empty}`,
      statusAssigned: (n, m, f) => (m + f > 0)
        ? ` · Seated: ${n} (Boys ${m} · Girls ${f})`
        : ` · Students seated: ${n}`
    }
  };

  let lang = 'ko';
  const t = () => I18N[lang];

  // 각 책상의 상태: true = 사용(선택), false = 빈자리(해제)
  let deskActive = [];
  let cols = 5, rows = 4;
  // 마지막 배치 결과 (언어 전환 시 다시 그리기 위함)
  let lastAssignment = null;      // idx -> { name, gender }
  let lastCount = { total: 0, male: 0, female: 0 };
  let hasResult = false;

  function showWarn(key, ...args) {
    if (!key) { warn.textContent = ''; warn.dataset.key = ''; return; }
    warn.dataset.key = key;
    warn.dataset.args = JSON.stringify(args);
    const val = t()[key];
    warn.textContent = typeof val === 'function' ? val(...args) : val;
  }

  // 언어 적용
  function applyLang(next) {
    lang = next;
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (t()[key] !== undefined) el.textContent = t()[key];
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => {
      const key = el.getAttribute('data-i18n-ph');
      if (t()[key] !== undefined) el.setAttribute('placeholder', t()[key]);
    });
    document.title = t().title;

    const toggle = document.getElementById('langToggle');
    if (toggle) toggle.textContent = lang === 'ko' ? '🌐 EN' : '🌐 한글';

    if (warn.dataset.key) {
      const args = warn.dataset.args ? JSON.parse(warn.dataset.args) : [];
      showWarn(warn.dataset.key, ...args);
    }

    if (hasResult && lastAssignment) {
      paintAssignment(lastAssignment, false);
      updateStatus(lastCount);
    } else {
      renderGrid();
      updateStatus();
    }
  }

  // 격자 생성
  function buildGrid() {
    cols = clamp(parseInt(colsInput.value) || 1, 1, 12);
    rows = clamp(parseInt(rowsInput.value) || 1, 1, 12);
    colsInput.value = cols;
    rowsInput.value = rows;

    deskActive = new Array(cols * rows).fill(true);
    clearResult();

    grid.style.gridTemplateColumns = `repeat(${cols}, minmax(60px, 1fr))`;
    renderGrid();
    updateStatus();
    showWarn('');
  }

  function clearResult() {
    lastAssignment = null;
    lastCount = { total: 0, male: 0, female: 0 };
    hasResult = false;
  }

  // 화면 그리기 (배정 없이 빈 책상)
  function renderGrid() {
    grid.innerHTML = '';
    const total = cols * rows;
    for (let i = 0; i < total; i++) {
      const desk = document.createElement('div');
      desk.className = 'desk ' + (deskActive[i] ? 'active' : 'disabled');
      desk.dataset.index = i;

      if (deskActive[i]) {
        desk.innerHTML = `<div class="top"><span class="num">${i + 1}</span><span class="empty-label">${t().emptyDesk}</span></div>`;
      } else {
        desk.innerHTML = `<div class="top"><span class="empty-label">${t().emptySeat}</span></div>`;
      }

      desk.addEventListener('click', () => toggleDesk(i));
      grid.appendChild(desk);
    }
  }

  // 책상 사용/해제 전환
  function toggleDesk(i) {
    deskActive[i] = !deskActive[i];
    clearResult();
    renderGrid();
    updateStatus();
  }

  // 텍스트영역 → 이름 배열
  function parseList(el) {
    return el.value.split('\n').map(s => s.trim()).filter(s => s.length > 0);
  }

  // 성별 번호 이름 자동 생성 (명단 미입력 시)
  function autoNames(gender, n) {
    const list = [];
    const prefix = lang === 'ko'
      ? (gender === 'male' ? '남' : '여')
      : (gender === 'male' ? 'B' : 'G');
    for (let i = 1; i <= n; i++) list.push(prefix + i);
    return list;
  }

  // Fisher-Yates 셔플
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 사용 중 책상들 사이의 이웃 쌍 (오른쪽/아래만 → 중복 방지)
  function neighborPairs(active) {
    const set = new Set(active);
    const pairs = [];
    for (const idx of active) {
      const r = Math.floor(idx / cols), c = idx % cols;
      if (c < cols - 1 && set.has(idx + 1)) pairs.push([idx, idx + 1]);      // 오른쪽
      if (r < rows - 1 && set.has(idx + cols)) pairs.push([idx, idx + cols]); // 아래
    }
    return pairs;
  }

  // 같은 성별이 이웃한 쌍 수
  function countViolations(genderMap, pairs) {
    let v = 0;
    for (const [a, b] of pairs) {
      if (genderMap[a] && genderMap[b] && genderMap[a] === genderMap[b]) v++;
    }
    return v;
  }

  // 성별 분리 배치 (체스판 방식 → 실패 시 지역 탐색)
  function assignSeparated(active, males, females) {
    // 1) 체스판(격자 2색) 방식: 인접한 두 책상은 항상 다른 색 → 성별별로 색을 나누면 위반 0
    const classA = [], classB = [];
    for (const idx of active) {
      const r = Math.floor(idx / cols), c = idx % cols;
      ((r + c) % 2 === 0 ? classA : classB).push(idx);
    }
    const M = males.length, F = females.length;
    const options = [];
    if (M <= classA.length && F <= classB.length) options.push(['A', 'B']);
    if (M <= classB.length && F <= classA.length) options.push(['B', 'A']);

    if (options.length > 0) {
      const pick = options[Math.floor(Math.random() * options.length)];
      const maleSeats = shuffle(pick[0] === 'A' ? classA : classB);
      const femaleSeats = shuffle(pick[1] === 'A' ? classA : classB);
      const assignment = {};
      placeNames(assignment, maleSeats, shuffle(males), 'male');
      placeNames(assignment, femaleSeats, shuffle(females), 'female');
      return { assignment, violations: 0 };
    }

    // 2) 체스판이 불가능한 인원 비율 → 무작위 재시작 + 스왑 지역탐색으로 위반 최소화
    const pairs = neighborPairs(active);
    const total = active.length;
    let best = null, bestV = Infinity;

    for (let restart = 0; restart < 25 && bestV > 0; restart++) {
      const genders = shuffle(
        Array(M).fill('male').concat(Array(F).fill('female'),
        Array(total - M - F).fill(null))
      );
      const map = {};
      active.forEach((idx, i) => (map[idx] = genders[i]));

      let improved = true, guard = 0;
      while (improved && guard++ < 300) {
        improved = false;
        let v = countViolations(map, pairs);
        if (v === 0) break;
        for (let i = 0; i < total && !improved; i++) {
          for (let j = i + 1; j < total; j++) {
            const a = active[i], b = active[j];
            if (map[a] === map[b]) continue;
            [map[a], map[b]] = [map[b], map[a]];
            if (countViolations(map, pairs) < v) { improved = true; break; }
            [map[a], map[b]] = [map[b], map[a]];
          }
        }
      }
      const v = countViolations(map, pairs);
      if (v < bestV) { bestV = v; best = Object.assign({}, map); }
    }

    const maleSeats = [], femaleSeats = [];
    for (const idx of active) {
      if (best[idx] === 'male') maleSeats.push(idx);
      else if (best[idx] === 'female') femaleSeats.push(idx);
    }
    const assignment = {};
    placeNames(assignment, shuffle(maleSeats), shuffle(males), 'male');
    placeNames(assignment, shuffle(femaleSeats), shuffle(females), 'female');
    return { assignment, violations: bestV };
  }

  function placeNames(assignment, seats, names, gender) {
    for (let k = 0; k < names.length; k++) {
      assignment[seats[k]] = { name: names[k], gender: gender };
    }
  }

  // 성별 구분 없는 단순 무작위 배치
  function assignSimple(active, students) {
    const seats = shuffle(active);
    const shuffled = shuffle(students);
    const assignment = {};
    for (let k = 0; k < shuffled.length; k++) assignment[seats[k]] = shuffled[k];
    return assignment;
  }

  // 랜덤 배치
  function randomAssign() {
    // 성별별: 명단이 있으면 명단 사용, 없으면 입력한 인원수만큼 번호 자동 생성
    const maleNames = parseList(maleInput);
    const femaleNames = parseList(femaleInput);
    const maleCount = clamp(parseInt(maleCountInput.value) || 0, 0, 50);
    const femaleCount = clamp(parseInt(femaleCountInput.value) || 0, 0, 50);

    const males = maleNames.length > 0 ? maleNames : autoNames('male', maleCount);
    const females = femaleNames.length > 0 ? femaleNames : autoNames('female', femaleCount);
    const count = males.length + females.length;

    if (count < 1) { showWarn('warnMin'); return; }
    if (count > 50) { showWarn('warnMax'); return; }

    const activeIndexes = deskActive
      .map((v, i) => (v ? i : -1))
      .filter(i => i !== -1);

    if (activeIndexes.length === 0) { showWarn('warnNoSeat'); return; }
    if (count > activeIndexes.length) {
      showWarn('warnTooMany', activeIndexes.length, count);
      return;
    }

    let assignment, violations = 0;
    if (males.length > 0 && females.length > 0) {
      // 두 성별 모두 있으면 같은 성별이 이웃하지 않게 분리 배치
      const res = assignSeparated(activeIndexes, males, females);
      assignment = res.assignment;
      violations = res.violations;
    } else {
      // 한 성별만 있으면 단순 무작위 배치 (성별 색상 유지)
      const only = males.length > 0
        ? males.map(n => ({ name: n, gender: 'male' }))
        : females.map(n => ({ name: n, gender: 'female' }));
      assignment = assignSimple(activeIndexes, only);
    }

    lastAssignment = assignment;
    lastCount = { total: count, male: males.length, female: females.length };
    hasResult = true;

    paintAssignment(assignment, true);
    updateStatus(lastCount);

    if (violations > 0) showWarn('warnGenderImperfect', violations);
    else showWarn('');
  }

  // 배정 결과를 화면에 렌더 (animate=true면 애니메이션)
  function paintAssignment(assignment, animate) {
    renderGrid();
    grid.querySelectorAll('.desk').forEach(desk => {
      const idx = parseInt(desk.dataset.index);
      if (!deskActive[idx]) return;

      const a = assignment[idx];
      if (a) {
        const g = a.gender === 'male' ? ' male' : a.gender === 'female' ? ' female' : '';
        desk.className = 'desk filled' + g + (animate ? ' animate' : '');
        desk.innerHTML = `<div class="top"><span class="num">${idx + 1}</span>${escapeHtml(a.name)}</div>`;
        if (animate) desk.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
      } else {
        desk.className = 'desk active';
        desk.innerHTML = `<div class="top"><span class="num">${idx + 1}</span><span class="empty-label">${t().emptyDesk}</span></div>`;
      }
    });
  }

  // 초기화: 배치만 리셋 (격자/선택 상태 유지)
  function reset() {
    clearResult();
    renderGrid();
    updateStatus();
    showWarn('');
  }

  function updateStatus(countObj) {
    const total = cols * rows;
    const activeCount = deskActive.filter(Boolean).length;
    let msg = t().status(total, activeCount, total - activeCount);
    if (countObj && countObj.total > 0) {
      msg += t().statusAssigned(countObj.total, countObj.male, countObj.female);
    }
    status.textContent = msg;
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // 남·여 인원수 합계 실시간 경고 (명단 입력 시 명단 우선)
  function checkTotal() {
    const m = parseList(maleInput).length || (parseInt(maleCountInput.value) || 0);
    const f = parseList(femaleInput).length || (parseInt(femaleCountInput.value) || 0);
    if (m + f > 50) showWarn('warnMax');
    else showWarn('');
  }
  [maleCountInput, femaleCountInput, maleInput, femaleInput].forEach(el => {
    el.addEventListener('input', checkTotal);
  });

  document.getElementById('applyBtn').addEventListener('click', buildGrid);
  document.getElementById('randomBtn').addEventListener('click', randomAssign);
  document.getElementById('resetBtn').addEventListener('click', reset);

  document.getElementById('langToggle').addEventListener('click', () => {
    applyLang(lang === 'ko' ? 'en' : 'ko');
  });

  // 초기 실행
  applyLang('ko');
  buildGrid();
})();
