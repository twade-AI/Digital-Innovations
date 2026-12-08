function escapeHtml(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
/* ── App Logic ── AI and Digital Innovation Course Portal ─────── */

const STORAGE_KEY      = 'di_progress';
const STREAK_KEY       = 'di_streak';
const COMPLETION_DATES_KEY = 'di_completion_dates';

/* Safe JSON parser for localStorage.
   If a stored value is corrupt or missing, return the fallback
   AND quietly remove the bad key so we don't hit the same error
   every time the app loads. */
function safeParse(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    if (raw == null || raw === '') return fallback;
    var parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch(e) {
    try { localStorage.removeItem(key); } catch(_) {}
    console.warn('[di] Corrupt localStorage at', key, '— reset to default.');
    return fallback;
  }
}

/* ── Sequential display numbering ──────────────── */
// Maps lesson.id → 1-based position in course order (for display only)
var LESSON_NUM_MAP = (function() {
  var m = {}, n = 0;
  UNITS.forEach(function(u) { u.lessons.forEach(function(l) { m[l.id] = ++n; }); });
  return m;
})();
function lessonNum(id) { return LESSON_NUM_MAP[id] || id; }

/* ── State ─────────────────────────────────────── */
let completedLessons = loadProgress();
let currentFilter = 'all';
let currentTagFilter = null;
var openUnits = new Set([0]); // first unit open by default
let bookmarkedLessons = loadBookmarks();
let quizScores = loadQuizScores();
var lessonRatings = loadRatings();
function loadRatings() {
  try { return JSON.parse(localStorage.getItem('di_ratings')) || {}; }
  catch { return {}; }
}
function saveRating(lessonId, value) {
  lessonRatings[lessonId] = value; // 'up' or 'down'
  localStorage.setItem('di_ratings', JSON.stringify(lessonRatings));
  // Sync to Supabase if available
  if (typeof isSupabaseReady === 'function' && isSupabaseReady() && typeof getCurrentUser === 'function') {
    var user = getCurrentUser();
    if (user) {
      _sb.from('lesson_ratings').upsert({
        user_id: user.id,
        lesson_id: lessonId,
        rating: value,
        rated_at: new Date().toISOString()
      }, { onConflict: 'user_id,lesson_id' }).then(function(res) {
        if (res.error) console.warn('[ratings] sync error:', res.error.message);
      });
    }
  }
}

/* ── Persistence ───────────────────────────────── */
function loadProgress() {
  try { var raw=JSON.parse(localStorage.getItem(STORAGE_KEY))||[];var allowed=new Set(UNITS.flatMap(u=>u.lessons.map(l=>l.id)));return new Set((Array.isArray(raw)?raw:[]).map(id=>(window.AEP_SLOT_REDIRECTS||{})[id]||id).filter(id=>allowed.has(id))); }
  catch { return new Set(); }
}
function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...completedLessons]));
  updateStreak();
  if (typeof scheduleSync === 'function') scheduleSync();
}

/* ── Completion Dates (for spaced repetition) ── */
function loadCompletionDates() {
  try { return JSON.parse(localStorage.getItem(COMPLETION_DATES_KEY)) || {}; }
  catch { return {}; }
}
function recordCompletionDate(lessonId) {
  var dates = loadCompletionDates();
  if (!dates[lessonId]) {  // only record first completion
    dates[lessonId] = new Date().toISOString();
    localStorage.setItem(COMPLETION_DATES_KEY, JSON.stringify(dates));
  }
}
// Spaced intervals (days): review after 1d, 7d, 30d since completion
var SRS_INTERVALS = [1, 7, 30];
function getSpacedReviewDue() {
  var dates = loadCompletionDates();
  var now = Date.now();
  var due = [];
  completedLessons.forEach(function(id) {
    if (!dates[id]) return;
    var daysSince = (now - new Date(dates[id]).getTime()) / 86400000;
    // Find which interval we're in
    var nextInterval = SRS_INTERVALS.find(function(d) { return daysSince >= d; });
    if (!nextInterval) return;
    // Check if they've reviewed it recently enough
    var lastReview = getLastReviewDate(id);
    var daysSinceReview = lastReview ? (now - new Date(lastReview).getTime()) / 86400000 : daysSince;
    if (daysSinceReview >= nextInterval) {
      var found = findLesson(id);
      if (found) due.push({ id: id, title: found.lesson.title, unit: found.unit.title, daysSince: Math.floor(daysSince) });
    }
  });
  return due.sort(function(a, b) { return b.daysSince - a.daysSince; });
}
function getLastReviewDate(lessonId) {
  var reviews = safeParse('di_reviews', {});
  return reviews[lessonId] || null;
}
function recordReview(lessonId) {
  var reviews = safeParse('di_reviews', {});
  reviews[lessonId] = new Date().toISOString();
  try { localStorage.setItem('di_reviews', JSON.stringify(reviews)); } catch(e) {}
}
function updateStreak() {
  var data = safeParse(STREAK_KEY, { last: '', count: 0, days: [] });
  var today = new Date().toISOString().slice(0, 10);
  var yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (!data.days) data.days = [];
  if (!data.days.includes(today)) data.days.push(today);
  if (data.days.length > 90) data.days = data.days.slice(-90);
  if (data.last === today) { try { localStorage.setItem(STREAK_KEY, JSON.stringify(data)); } catch(e){} return; }
  data.count = data.last === yesterday ? data.count + 1 : 1;
  data.last = today;
  try { localStorage.setItem(STREAK_KEY, JSON.stringify(data)); } catch(e){}
}
function getStreak() {
  const data = safeParse(STREAK_KEY, { last: '', count: 0 });
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  return (data.last === today || data.last === yesterday) ? data.count : 0;
}

/* ── Theme Toggle ─────────────────────────────── */
function initTheme() {
  // First visit honours the OS colour-scheme preference
  var saved = localStorage.getItem('di_theme') ||
    (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}
function toggleTheme() {
  var current = document.documentElement.getAttribute('data-theme');
  var next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('di_theme', next);
  updateThemeIcon(next);
  updateSettingsIcons();
}
function updateThemeIcon(theme) {
  var icon = document.getElementById('themeIcon');
  if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
}
initTheme();

/* ── Accessibility Toggles ────────────────────── */
function toggleContrast() {
  var on = document.documentElement.getAttribute('data-contrast') === 'high';
  var next = on ? 'normal' : 'high';
  document.documentElement.setAttribute('data-contrast', next);
  localStorage.setItem('di_contrast', next);
  var btn = document.getElementById('contrastBtn');
  if (btn) btn.classList.toggle('a11y-active', !on);
}
function toggleDyslexiaFont() {
  var on = document.documentElement.getAttribute('data-font') === 'dyslexic';
  var next = on ? 'normal' : 'dyslexic';
  document.documentElement.setAttribute('data-font', next);
  localStorage.setItem('di_font', next);
  var btn = document.getElementById('dyslexiaBtn');
  if (btn) btn.classList.toggle('a11y-active', !on);
}
function initA11y() {
  var contrast = localStorage.getItem('di_contrast');
  if (contrast === 'high') document.documentElement.setAttribute('data-contrast', 'high');
  var font = localStorage.getItem('di_font');
  if (font === 'dyslexic') document.documentElement.setAttribute('data-font', 'dyslexic');
  updateSettingsIcons();
}
initA11y();

/* ── Settings Dropdown ────────────────────────── */
function toggleSettingsMenu() {
  var menu = document.getElementById('settingsMenu');
  var btn  = document.getElementById('settingsBtn');
  if (!menu) return;
  var open = menu.classList.toggle('open');
  menu.setAttribute('aria-hidden', String(!open));
  if (btn) {btn.classList.toggle('active', open);btn.setAttribute('aria-expanded',String(open));}
  if (open) updateSettingsIcons();
}
function updateSettingsIcons() {
  var isDark     = document.documentElement.getAttribute('data-theme') !== 'light';
  var isContrast = document.documentElement.getAttribute('data-contrast') === 'high';
  var isDyslexic = document.documentElement.getAttribute('data-font') === 'dyslexic';
  var ti = document.getElementById('smThemeIcon');
  if (ti) ti.textContent = isDark ? '☀️' : '🌙';
  var cb = document.getElementById('smContrastBadge');
  if (cb) cb.style.display = isContrast ? 'inline' : 'none';
  var db = document.getElementById('smDyslexiaBadge');
  if (db) db.style.display = isDyslexic ? 'inline' : 'none';
}
// Close menu when clicking outside
document.addEventListener('click', function(e) {
  var wrap = document.getElementById('settingsWrap');
  if (wrap && !wrap.contains(e.target)) {
    var menu = document.getElementById('settingsMenu');
    var btn  = document.getElementById('settingsBtn');
    if (menu) { menu.classList.remove('open'); menu.setAttribute('aria-hidden','true'); }
    if (btn) {btn.classList.remove('active');btn.setAttribute('aria-expanded','false');}
  }
});

/* ── Bookmarks ────────────────────────────────── */
function loadBookmarks() {
  try { return new Set(JSON.parse(localStorage.getItem('di_bookmarks')) || []); }
  catch(e) { return new Set(); }
}
function saveBookmarks() {
  localStorage.setItem('di_bookmarks', JSON.stringify([...bookmarkedLessons]));
  if (typeof scheduleSync === 'function') scheduleSync();
}
function toggleBookmark(id) {
  if (bookmarkedLessons.has(id)) bookmarkedLessons.delete(id);
  else bookmarkedLessons.add(id);
  saveBookmarks();
  renderUnits();
}

/* ── Quiz Scores ──────────────────────────────── */
function loadQuizScores() {
  try { return JSON.parse(localStorage.getItem('di_quiz_scores')) || {}; }
  catch(e) { return {}; }
}
function saveQuizScore(lessonId, correct) {
  quizScores[lessonId] = { correct: correct, date: new Date().toISOString().slice(0, 10), revision: 'aep-2026-10' };
  localStorage.setItem('di_quiz_scores', JSON.stringify(quizScores));
  if (typeof scheduleSync === 'function') scheduleSync();
}

/* ── Navigation ────────────────────────────────── */
function showSection(name, fromHistory) {
  if(window.DI_SITE&&(name==='units'||name==='progress'))DI_SITE.remember('aep');
  if(!document.getElementById("section-"+name))return;
  if(!fromHistory){var address=new URL(location.href);address.searchParams.delete("lesson");address.searchParams.delete("evidence");if(name==='home')address.searchParams.delete("section");else address.searchParams.set("section",name);if(address.href!==location.href)history.pushState(null,'',address);}
  document.querySelectorAll(".section").forEach(function(section){section.removeAttribute("role");});
  document.getElementById("section-"+name).setAttribute("role","main");
  var sectionHeading=document.querySelector('#section-'+name+' .section-header h1,#section-'+name+' .section-header h2');if(sectionHeading)sectionHeading.setAttribute('aria-level','1');
  var skip=document.querySelector(".skip-link");if(skip)skip.href="#section-"+name;
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById('section-' + name)?.classList.add('active');
  var exploreSections = ['exemplars','timeline','news','glossary'];
  document.querySelectorAll('.nav-link').forEach(l => {
    l.classList.toggle('active', l.dataset.section === name);
  });
  var exploreBtn = document.getElementById('navExploreBtn');
  if (exploreBtn) exploreBtn.classList.toggle('active', exploreSections.includes(name));
  // Highlight active item inside the explore menu
  document.querySelectorAll('.nav-explore-item').forEach(function(a) {
    a.classList.toggle('active', a.dataset.section === name);
  });
  document.querySelectorAll('.mob-tab[data-section]').forEach(t => {
    t.classList.toggle('active', t.dataset.section === name);
  });
  document.querySelector('.nav-links')?.classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (name === 'progress') { renderProgress(); renderLeaderboard(); }
  if (name === 'map') renderCourseMap();
  if (name === 'home') { renderRecentlyViewed(); updateTimeEstimate(); renderSpacedReviewQueue(); }
  if (name === 'exemplars') renderExemplars();
  if (name === 'timeline') renderTimeline();
  if (name === 'news') renderFullNewsGrid();
}

function toggleMobileNav() {
  document.querySelector('.nav-links')?.classList.toggle('open');
}

/* ── Explore Dropdown ─────────────────────────── */
var _exploreOpen = false;
function toggleExploreMenu() {
  _exploreOpen = !_exploreOpen;
  var menu = document.getElementById('navExploreMenu');
  var btn  = document.getElementById('navExploreBtn');
  if (menu) { menu.classList.toggle('open', _exploreOpen); menu.setAttribute('aria-hidden', !_exploreOpen); }
  if (btn)  { btn.setAttribute('aria-expanded', _exploreOpen); btn.classList.toggle('active', _exploreOpen); }
}
function closeExploreMenu() {
  _exploreOpen = false;
  var menu = document.getElementById('navExploreMenu');
  var btn  = document.getElementById('navExploreBtn');
  if (menu) { menu.classList.remove('open'); menu.setAttribute('aria-hidden', 'true'); }
  if (btn)  { btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('active'); }
}
document.addEventListener('click', function(e) {
  if (!e.target.closest('#navExploreWrap')) closeExploreMenu();
});

/* ── Units Rendering ───────────────────────────── */
function renderUnits() {
  const container = document.getElementById('unitsContainer');
  container.innerHTML = UNITS.map((unit, idx) => {
    const isOpen = openUnits.has(idx);
    return `
    <div class="unit-block" id="unit-${idx}" style="--unit-colour:${UNIT_COLOURS[idx] || '#9b1844'}">
      <div class="unit-header" onclick="toggleUnit(${idx})">
        <span class="unit-icon">${unit.icon}</span>
        <div class="unit-meta">
          <h2>Unit ${idx + 1}: ${unit.title}</h2>
          <p>${unit.lessons.length} lessons &bull; ${unitProgress(unit)} complete</p>
        </div>
        <div class="unit-progress">
          <div class="unit-progress-fill" style="width:${unitProgressPct(unit)}%"></div>
        </div>
        <button class="unit-toggle${isOpen ? ' open' : ''}" aria-label="Toggle">▼</button>
      </div>
      <div class="lesson-list${isOpen ? ' open' : ''}" id="lessons-${idx}">
        ${unit.lessons.map(l => lessonRow(l, unit)).join('')}
      </div>
    </div>`;
  }).join('');
}

function diffBadge(d) {
  if (!d) return '';
  var labels = {beginner:'Beginner', intermediate:'Intermediate', advanced:'Advanced'};
  return '<span class="diff-badge diff-' + d + '">' + (labels[d] || d) + '</span>';
}

function lessonRow(lesson, unit) {
  const done = completedLessons.has(lesson.id);
  const slides = getLessonSlides(lesson.id, lesson, unit);
  const mins = slides.length * 5;
  const tagHidden = currentTagFilter && lesson.tags.indexOf(currentTagFilter) === -1;
  const diffHidden = currentDiffFilter && lesson.difficulty !== currentDiffFilter;
  const hidden = tagHidden || diffHidden;
  return `
    <div class="lesson-item${hidden ? ' tag-hidden' : ''}" data-id="${lesson.id}" data-tags="${lesson.tags.join(' ')}">
      <button type="button" class="lesson-check ${done ? 'done' : ''}" aria-pressed="${done}" aria-label="${done ? 'Completed — click to mark incomplete' : 'Mark as complete'}" onclick="event.stopPropagation();toggleLesson(${lesson.id})">✓</button>
      <div class="lesson-info" onclick="openLesson(${lesson.id})">
        <div class="lesson-num">Lesson ${lessonNum(lesson.id)} <span class="lesson-time">~${mins} min</span>${diffBadge(lesson.difficulty)}${quizScores[lesson.id] ? '<span class="lesson-quiz-score ' + (quizScores[lesson.id].correct ? 'lqs-pass' : 'lqs-fail') + '" title="Quiz: ' + (quizScores[lesson.id].correct ? 'Passed' : 'Attempted') + '">' + (quizScores[lesson.id].revision !== 'aep-2026-10' ? 'Earlier quiz' : quizScores[lesson.id].correct ? '✓ Quiz' : '✗ Quiz') + '</span>' : ''}</div>
        <div class="lesson-title">${lesson.title}</div>
        ${lesson.desc ? `<div class="lesson-desc">${lesson.desc}</div>` : ''}
        ${lesson.objectives && lesson.objectives.length ? `<div class="lesson-objectives"><span class="lo-label">You'll learn:</span>${lesson.objectives.slice(0,2).map(o => `<span class="lo-item">▸ ${o}</span>`).join('')}${lesson.objectives.length > 2 ? `<span class="lo-more">+${lesson.objectives.length - 2} more</span>` : ''}</div>` : ''}
      </div>
      <button class="bookmark-btn${bookmarkedLessons.has(lesson.id) ? ' bookmarked' : ''}" onclick="event.stopPropagation();toggleBookmark(${lesson.id})" title="${bookmarkedLessons.has(lesson.id) ? 'Remove bookmark' : 'Bookmark'}" aria-label="Bookmark lesson">${bookmarkedLessons.has(lesson.id) ? '★' : '☆'}</button>
      <button class="lesson-expand" onclick="openLesson(${lesson.id})" title="View details">→</button>
    </div>`;
}

function unitProgress(unit) {
  const done = unit.lessons.filter(l => completedLessons.has(l.id)).length;
  return `${done}/${unit.lessons.length}`;
}
function unitProgressPct(unit) {
  const done = unit.lessons.filter(l => completedLessons.has(l.id)).length;
  return Math.round((done / unit.lessons.length) * 100);
}

function toggleUnit(idx) {
  const list = document.getElementById('lessons-' + idx);
  const btn = list.previousElementSibling.querySelector('.unit-toggle');
  const nowOpen = !list.classList.contains('open');
  list.classList.toggle('open', nowOpen);
  btn.classList.toggle('open', nowOpen);
  if (nowOpen) openUnits.add(idx); else openUnits.delete(idx);
}

function scrollToUnit(idx) {
  setTimeout(() => {
    const el = document.getElementById('unit-' + idx);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const list = document.getElementById('lessons-' + idx);
      if (!list.classList.contains('open')) toggleUnit(idx);
    }
  }, 100);
}

/* ── Lesson Toggle & Modal ─────────────────────── */
function toggleLesson(id) {
  if(AEP_SHARED_LESSONS[id]&&!completedLessons.has(id)){location.href=aepLessonURL(id,true);return false;}
  var wasComplete = completedLessons.has(id);
  if (wasComplete) completedLessons.delete(id);
  else completedLessons.add(id);
  saveProgress();
  renderUnits();
  updateHomeStats();
  if (!wasComplete) {
    recordCompletionDate(id);
    launchConfetti();
    addXP(20, 'Lesson completed');
    setTimeout(checkAndAwardBadges, 600);
    setTimeout(checkMilestone, 900);
    setTimeout(updateReviewDueBadge, 200);
    setTimeout(renderSpacedReviewQueue, 300);
    updateFirstLessonBanner();
    updateContinueButton();
    // Nudge toward quiz if not yet attempted
    if (!quizScores[id]) {
      var found = findLesson(id);
      if (found) {
        var slides = getLessonSlides(id, found.lesson, found.unit);
        var hasQuiz = slides.some(function(s) { return s.type === 'quiz'; }) ||
                      (typeof QUIZ_BANK !== 'undefined' && QUIZ_BANK[id] && QUIZ_BANK[id].length > 0);
        if (hasQuiz) showQuizNudgeToast(id);
      }
    }
  }
}

function showQuizNudgeToast(lessonId) {
  var existing = document.getElementById('quizNudgeToast');
  if (existing) existing.remove();
  var toast = document.createElement('div');
  toast.id = 'quizNudgeToast';
  toast.className = 'quiz-nudge-toast';
  toast.innerHTML =
    '<span class="qnt-icon">⚡</span>' +
    '<span class="qnt-text">Test yourself — this lesson has a quiz!</span>' +
    '<button class="qnt-btn" onclick="navigateToLessonQuiz(' + lessonId + ')">Take Quiz</button>' +
    '<button class="qnt-close" onclick="this.closest(\'.quiz-nudge-toast\').remove()" aria-label="Dismiss">✕</button>';
  document.body.appendChild(toast);
  // Auto-dismiss after 6s
  setTimeout(function() { if (toast.parentNode) toast.remove(); }, 6000);
}

function navigateToLessonQuiz(lessonId) {
  var toast = document.getElementById('quizNudgeToast');
  if (toast) toast.remove();
  // Open the lesson and jump to the quiz slide
  var found = findLesson(lessonId);
  if (!found) return;
  var slides = getLessonSlides(lessonId, found.lesson, found.unit);
  var quizIdx = slides.findIndex(function(s) { return s.type === 'quiz'; });
  openLesson(lessonId);
  if (quizIdx >= 0) setTimeout(function() { navigateSlide(quizIdx - 0); }, 400);
}

function findLesson(id) {
  for (const u of UNITS) for (const l of u.lessons) if (l.id === id) return { lesson: l, unit: u };
  return null;
}

let currentSlideIndex = 0;
let currentSlides = [];
let currentLessonId = null;

var UNIT_COLOURS = ['#4F8EF7','#9B59B6','#E74C3C','#F39C12','#2ECC71','#1ABC9C'];

function getNextLessonId(currentId) {
  var allLessons = [];
  UNITS.forEach(function(u) { u.lessons.forEach(function(l) { allLessons.push(l.id); }); });
  var idx = allLessons.indexOf(currentId);
  return idx >= 0 && idx < allLessons.length - 1 ? allLessons[idx + 1] : null;
}

function saveReflection(lessonId, slideIdx, text) {
  var key = 'di_reflection_' + lessonId + '_' + slideIdx;
  localStorage.setItem(key, text);
  // Sync to Supabase if signed in
  syncReflectionToCloud(lessonId, slideIdx, text);
}

function syncReflectionToCloud(lessonId, slideIdx, text) {
  if (typeof isSupabaseReady !== 'function' || !isSupabaseReady()) return;
  if (typeof getCurrentUser !== 'function') return;
  var user = getCurrentUser();
  if (!user) return;
  var found = findLesson(lessonId);
  var lessonTitle = found ? found.lesson.title : 'Lesson ' + lessonId;
  // Fire-and-forget upsert — don't block the UI
  _sb.from('reflections').upsert({
    user_id:      user.id,
    lesson_id:    lessonId,
    slide_idx:    slideIdx,
    lesson_title: lessonTitle,
    text:         text,
    updated_at:   new Date().toISOString()
  }, { onConflict: 'user_id,lesson_id,slide_idx' }).then(function(res) {
    if (res.error) console.warn('[reflections] sync error:', res.error.message);
  });
}

function loadReflection(lessonId, slideIdx) {
  var key = 'di_reflection_' + lessonId + '_' + slideIdx;
  return localStorage.getItem(key) || '';
}

function getLessonSlides(id, lesson, unit) {
  var shared=AEP_SHARED_LESSONS[id];
  if(shared)return DI_LABS_INJECT(shared,SLIDES_GCSE[shared]);
  // Try curated slides first, then fallback to generated
  var all = Object.assign({}, (typeof SLIDES_U1U2 !== 'undefined' ? SLIDES_U1U2 : {}),
                               (typeof SLIDES_U3U4 !== 'undefined' ? SLIDES_U3U4 : {}),
                               (typeof SLIDES_U5U6 !== 'undefined' ? SLIDES_U5U6 : {}),
                               (typeof SLIDES_CRITICAL !== 'undefined' ? SLIDES_CRITICAL : {}),
                               (typeof SLIDES_ADVANCED !== 'undefined' ? SLIDES_ADVANCED : {}),
                               (typeof SLIDES_COMPANIONS !== 'undefined' ? SLIDES_COMPANIONS : {}));
  var slides = all[id] || generateSlides(lesson, unit);
  return injectLabSlides(id, slides);
}

/* Splice in interactive-lab slides (from js/labs.js) before the
   summary slide, without mutating the original deck arrays. */
function injectLabSlides(id, slides) {
  if (typeof DI_LAB_SLIDES === 'undefined' || !DI_LAB_SLIDES[id] || typeof DI_LABS === 'undefined') return slides;
  var extras = DI_LAB_SLIDES[id].filter(function (s) {
    return s.type !== 'widget' || DI_LABS[s.widget];
  });
  if (!extras.length) return slides;
  var evidence=slides.filter(function(s){return s.type==='evidence';});
  var out=slides.filter(function(s){return s.type!=='evidence';});
  var at = (out.length && out[out.length - 1].type === 'summary') ? out.length - 1 : out.length;
  extras.forEach(function (s, i) { out.splice(at + i, 0, s); });
  return out.concat(evidence);
}

function renderResourceLinks(lesson) {
  if (!lesson.resources || lesson.resources.length === 0) return '';
  var cards = lesson.resources.map(function(rid) {
    var r = RESOURCES.find(function(x) { return x.id === rid; });
    if (!r) return '';
    return '<div class="disc-q" onclick="closeModal();setTimeout(function(){openResource(\'' + r.id + '\')},200)" style="cursor:pointer">' +
      '<span class="disc-q-num" style="font-size:.9rem">📎</span>' +
      '<span class="disc-q-text"><strong>' + r.title + '</strong><br><span style="font-size:.8rem;color:var(--text-dim)">' + r.desc + '</span></span>' +
    '</div>';
  }).join('');
  return '<div class="interactive-wrapper" style="margin-top:24px">' +
    '<div class="interactive-label">📚 Linked Resources</div>' +
    '<div class="disc-questions">' + cards + '</div>' +
  '</div>';
}

function openLesson(id) {
  if(window.DI_SITE)DI_SITE.remember("aep",id);
  if(window.AEP_SLOT_REDIRECTS&&AEP_SLOT_REDIRECTS[id]){location.href=aepLessonURL(AEP_SLOT_REDIRECTS[id]);return;}
  if(AEP_SHARED_LESSONS[id]){location.href=aepLessonURL(id,new URLSearchParams(location.search).get("evidence")==="1");return;}
  var found = findLesson(id);
  if (!found) return;
  // Record as reviewed if it was previously completed
  if (completedLessons.has(id)) {
    recordReview(id);
    setTimeout(renderSpacedReviewQueue, 200);
  }
  var lesson = found.lesson;
  var unit = found.unit;
  var slides = getLessonSlides(id, lesson, unit);
  currentSlides = slides;
  currentLessonId = id;
  currentSlideIndex = 0;
  lvSession = { quizRight: 0, quizTotal: 0, streak: 0 };

  // Track in recently viewed
  addToRecentlyViewed(id);

  var modal = document.getElementById('lessonModal');
  modal.classList.add('modal--lesson');
  var unitColour = UNIT_COLOURS[unit.id] || '#4F8EF7';
  var doneClass = completedLessons.has(id) ? ' lv-lesson-done' : '';

  // Build slide-type dots
  var dotsHtml = slides.map(function(s, i) {
    var label = ('Slide ' + (i + 1) + ': ' + (s.title || s.question || s.type)).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
    return '<button type="button" class="lv-dot lv-dot-' + s.type + (i === 0 ? ' active' : '') + '" data-idx="' + i + '" onclick="jumpToSlide(' + i + ')" aria-current="' + (i === 0 ? 'step' : 'false') + '" aria-label="' + label + '" title="' + label + '"></button>';
  }).join('');

  document.getElementById('modalBody').innerHTML =
    '<div class="lv-header' + doneClass + '" data-colour="' + unitColour + '" style="--unit-colour:' + unitColour + '">' +
      '<div class="lv-current-lesson" id="aepLessonTitle">' + lesson.title + '</div>' +
      '<div class="lv-meta">' +
        '<span class="lv-unit-label">Unit ' + (unit.id + 1) + ': ' + unit.title + '</span>' +
        '<span class="lv-slide-count">Slide <span id="lvSlideNum">1</span> of ' + slides.length + '</span>' +
        '<button class="lv-fs-btn" id="lvFsBtn" onclick="toggleLessonFullscreen()" aria-pressed="false" aria-label="Toggle fullscreen" title="Toggle fullscreen">&#9974;</button>' +
        '<button class="lv-print-btn" onclick="window.print()" title="Print lesson">&#128424;</button>' +
      '</div>' +
      '<div class="lv-progress-track">' +
        '<div class="lv-progress-fill" id="lvProgressFill" style="width:' + (100/slides.length) + '%"></div>' +
      '</div>' +
    '</div>' +
    '<div class="lv-dots" id="lvDots" role="navigation" aria-label="Lesson slides">' + dotsHtml + '</div>' +
    '<div class="lv-slide-area" id="lvSlideArea"></div>' +
    '<div class="lv-footer">' +
      '<button class="btn btn-secondary" id="lvPrev" onclick="navigateSlide(-1)">&#8592; Back</button>' +
      '<button class="btn btn-primary" id="lvNext" onclick="navigateSlide(1)">Next &#8594;</button>' +
    '</div>';

  modal.setAttribute('aria-labelledby', 'aepLessonTitle');
  renderSlide(0);
  modal.classList.add('open');
    if (window.diSlide) window.diSlide.fullscreen.request(modal);
  initSlideSwipe('lvSlideArea', function(dir) { navigateSlide(dir); });
}

/* Per-lesson session stats (quiz score, correct streak) — reset each
   time a lesson opens, surfaced on the end-of-lesson results screen. */
var lvSession = { quizRight: 0, quizTotal: 0, streak: 0 };

function renderSlide(index) {
  var slide = currentSlides[index];
  var area = document.getElementById('lvSlideArea');
  var done = completedLessons.has(currentLessonId);
  var found = findLesson(currentLessonId);
  var lesson = found ? found.lesson : null;

  var html = '';

  if (slide.type === 'evidence') { html = DI_EVIDENCE.render(slide); }

  else if (slide.type === 'hook') {
    var tagHtml = lesson ? lesson.tags.map(function(t) { return '<span class="modal-tag">' + t + '</span>'; }).join('') : '';
    var diffHtml = (lesson && lesson.difficulty) ? diffBadge(lesson.difficulty) : '';
    // Prerequisite nudge
    var prereqHtml = '';
    if (lesson && lesson.prereqs && lesson.prereqs.length > 0) {
      var unmet = lesson.prereqs.filter(function(pid) { return !completedLessons.has(pid); });
      if (unmet.length > 0) {
        var prereqLinks = unmet.map(function(pid) {
          var pf = findLesson(pid);
          return pf ? '<span onclick="closeModal();setTimeout(function(){openLesson(' + pid + ')},200)" style="cursor:pointer;color:var(--primary-light)">Lesson ' + lessonNum(pid) + ': ' + pf.lesson.title + '</span>' : '';
        }).filter(Boolean).join(', ');
        prereqHtml = '<div class="prereq-nudge">' +
          '💡 <strong>Suggested preparation:</strong> You may find this lesson easier after completing ' + prereqLinks + '.</div>';
      }
    }
    html = '<div class="slide-hook">' +
      '<span class="slide-badge badge-hook">Opening</span>' +
      '<div class="slide-title">' + slide.title + (diffHtml ? '<span style="margin-left:8px">' + diffHtml + '</span>' : '') + '</div>' +
      prereqHtml +
      '<div class="hook-body">' + slide.body + '</div>' +
      '<div class="interactive-wrapper" style="margin-top:24px">' +
        '<div class="interactive-label">&#127991;&#65039; Tags</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' + tagHtml + '</div>' +
      '</div>' +
    '</div>';
  }

  else if (slide.type === 'concept') {
    var bulletsHtml = '';
    if (slide.bullets && slide.bullets.length > 0) {
      bulletsHtml = '<ul class="concept-bullets">' +
        slide.bullets.map(function(b) { return '<li>' + b + '</li>'; }).join('') +
      '</ul>';
    }
    var calloutHtml = '';
    if (slide.callout) {
      calloutHtml = '<div class="concept-callout"><strong>Key insight:</strong> ' + slide.callout + '</div>';
    }
    var indexLabel = slide.index ? 'Concept ' + slide.index + '/' + slide.total : 'Concept';
    html = '<div class="slide-concept">' +
      '<span class="slide-badge badge-concept">' + indexLabel + '</span>' +
      '<div class="slide-title">' + slide.title + '</div>' +
      '<div class="concept-body">' + slide.body + '</div>' +
      bulletsHtml +
      calloutHtml +
    '</div>';
  }

  else if (slide.type === 'video') {
    var isLast = index === currentSlides.length - 1;
    html = '<div class="slide-video">' +
      '<span class="slide-badge badge-video">Video</span>' +
      '<div class="slide-title">' + slide.title + '</div>' +
      '<div class="concept-body">' + slide.intro + '</div>' +
      '<div class="video-wrapper">' +
        '<iframe src="https://www.youtube-nocookie.com/embed/' + slide.videoId + '?rel=0" ' +
          'frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" ' +
          'allowfullscreen title="' + slide.title + '"></iframe>' +
      '</div>' +
      '<div class="video-credit">' + slide.credit + '</div>' +
      '<button class="video-next-btn" onclick="navigateSlide(1)">' +
        (isLast ? '✓ Finish lesson' : 'Continue to next slide →') +
      '</button>' +
    '</div>';
  }

  else if (slide.type === 'activity') {
    var stepsHtml = '';
    if (slide.steps && slide.steps.length > 0) {
      stepsHtml = '<ol class="act-steps">' +
        slide.steps.map(function(s, idx) {
          return '<li class="act-step">' +
            '<span class="act-step-num">' + (idx + 1) + '</span>' +
            s +
          '</li>';
        }).join('') +
      '</ol>';
    }
    html = '<div class="slide-concept">' +
      '<span class="slide-badge badge-activity">Activity</span>' +
      '<div class="slide-title">' + slide.title + '</div>' +
      '<div class="concept-body">' + slide.instructions + '</div>' +
      stepsHtml +
    '</div>';
  }

  else if (slide.type === 'discussion') {
    var qHtml = slide.questions.map(function(q) {
      return '<div class="disc-q" onclick="this.classList.toggle(\'discussed\')">' +
        '<span class="disc-q-num">' + q.num + '</span>' +
        '<span class="disc-q-text">' + q.text + '</span>' +
      '</div>';
    }).join('');
    var voteKey = 'di_vote_' + currentLessonId + '_' + index;
    var savedVote = localStorage.getItem(voteKey);
    var voteHtml = '<div class="debate-vote-row">' +
      '<button class="debate-vote-btn' + (savedVote === 'agree' ? ' voted' : '') + '" data-stance="agree" onclick="voteDebate(' + currentLessonId + ',' + index + ',\'agree\')">✅ Agree</button>' +
      '<button class="debate-vote-btn' + (savedVote === 'disagree' ? ' voted' : '') + '" data-stance="disagree" onclick="voteDebate(' + currentLessonId + ',' + index + ',\'disagree\')">❌ Disagree</button>' +
      '<button class="debate-vote-btn' + (savedVote === 'unsure' ? ' voted' : '') + '" data-stance="unsure" onclick="voteDebate(' + currentLessonId + ',' + index + ',\'unsure\')">🤔 Not sure yet</button>' +
      '<div id="debateVoteResult" style="' + (savedVote ? '' : 'display:none;') + 'font-size:.82rem;color:var(--text-dim);width:100%;margin-top:4px">' +
        (savedVote ? getVoteMessage(savedVote) : '') +
      '</div>' +
    '</div>';
    html = '<div class="slide-discussion">' +
      '<span class="slide-badge badge-discussion">Discussion</span>' +
      '<div class="slide-title">' + slide.title + '</div>' +
      '<div class="disc-intro">Write your own response first. Challenge it with another reasonable view, then explain whether your judgement changes.</div>' +
      voteHtml +
      '<div class="disc-questions">' + qHtml + '</div>' +
      '<div class="interactive-wrapper" style="margin-top:24px">' +
        '<div class="interactive-label">&#9998;&#65039; Reflection</div>' +
        '<div class="reflection-prompt">Write your thoughts on the questions above.</div>' +
        '<div class="reflection-save-bar"><textarea class="reflection-textarea" id="reflectionText" placeholder="Type your reflection here...">' + loadReflection(currentLessonId, index).replace(/</g, '&lt;') + '</textarea>' +
        '<span class="saved-indicator" id="reflectionSaved" style="display:none">&#10003; Saved</span></div>' +
      '</div>' +
    '</div>';
  }

  else if (slide.type === 'scenario') {
    var choicesHtml = slide.choices.map(function(c, i) {
      var esc = c.outcome.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
      return '<div class="scenario-choice" data-outcome="' + esc + '" onclick="revealScenarioOutcome(this)">' +
        '<span class="scenario-choice-letter">' + String.fromCharCode(65 + i) + '</span>' +
        '<span class="scenario-choice-text">' + c.text + '</span>' +
      '</div>';
    }).join('');
    html = '<div class="slide-scenario">' +
      '<span class="slide-badge badge-scenario">Scenario</span>' +
      '<div class="slide-title">' + slide.title + '</div>' +
      '<div class="scenario-situation">' + slide.situation + '</div>' +
      '<div class="scenario-question">' + slide.question + '</div>' +
      '<div class="scenario-choices" id="scenarioChoices"' +
        ' data-lesson-id="' + currentLessonId + '"' +
        ' data-slide-idx="' + index + '"' +
        ' data-choice-count="' + slide.choices.length + '">' +
        choicesHtml +
      '</div>' +
      '<div class="scenario-outcome" id="scenarioOutcome" style="display:none"></div>' +
    '</div>';
  }

  else if (slide.type === 'quiz') {
    var optionsHtml = slide.options.map(function(opt, i) {
      return '<button class="quiz-option" data-idx="' + i + '" onclick="checkQuiz(this,' + slide.correct + ',' + index + ')">' +
        '<span class="quiz-option-letter">' + String.fromCharCode(65 + i) + '</span>' +
        '<span class="quiz-option-text">' + opt + '</span>' +
      '</button>';
    }).join('');
    // Build "Learn More" section from linked resources or slide.learnMore
    var learnMoreHtml = '';
    if (slide.learnMore) {
      learnMoreHtml = '<div id="quizLearnMore" class="quiz-learn-more" style="display:none">' +
        '<div class="interactive-label">&#128161; Learn More</div>' +
        '<div style="font-size:.88rem;color:var(--text-muted);margin-top:8px">' + slide.learnMore + '</div>' +
      '</div>';
    } else if (lesson && lesson.resources && lesson.resources.length > 0) {
      var resLinks = lesson.resources.map(function(rid) {
        var r = RESOURCES.find(function(x) { return x.id === rid; });
        if (!r) return '';
        return '<span class="learn-more-link" onclick="closeModal();setTimeout(function(){openResource(\'' + r.id + '\')},200)">' + r.title + ' &#8594;</span>';
      }).filter(Boolean).join('');
      if (resLinks) {
        learnMoreHtml = '<div id="quizLearnMore" class="quiz-learn-more" style="display:none">' +
          '<div class="interactive-label">&#128218; Dig Deeper</div>' +
          '<div class="learn-more-links">' + resLinks + '</div>' +
        '</div>';
      }
    }
    html = '<div class="slide-quiz">' +
      '<span class="slide-badge badge-quiz">Knowledge Check</span>' +
      '<div class="slide-title">' + slide.question + '</div>' +
      '<div class="quiz-options" id="quizOptions">' + optionsHtml + '</div>' +
      '<div class="quiz-explanation" id="quizExplanation" style="display:none">' +
        '<strong>Explanation:</strong> ' + slide.explanation +
      '</div>' +
      learnMoreHtml +
    '</div>';
  }

  else if (slide.type === 'builder' && slide.widget === 'ptfc') {
    html = '<div class="slide-concept">' +
      '<span class="slide-badge badge-activity">Interactive Tool</span>' +
      '<div class="slide-title">' + slide.title + '</div>' +
      '<div class="concept-body">' + (slide.hint || '') + '</div>' +
      '<div class="ptfc-builder">' +
        '<div class="ptfc-row"><label class="ptfc-label ptfc-p"><span>P</span>Persona</label>' +
        '<textarea class="ptfc-input" id="ptfc_p" placeholder="e.g. You are an experienced AQA A-Level Biology examiner who marks at distinction level." oninput="assemblePTFC()"></textarea></div>' +
        '<div class="ptfc-row"><label class="ptfc-label ptfc-t"><span>T</span>Task</label>' +
        '<textarea class="ptfc-input" id="ptfc_t" placeholder="e.g. Explain the light-dependent reactions of photosynthesis, focusing on what happens to electrons in the thylakoid membrane." oninput="assemblePTFC()"></textarea></div>' +
        '<div class="ptfc-row"><label class="ptfc-label ptfc-f"><span>F</span>Format</label>' +
        '<textarea class="ptfc-input" id="ptfc_f" placeholder="e.g. Brief overview (2 sentences), then numbered step-by-step (max 2 sentences each), then 3 self-test questions with answers." oninput="assemblePTFC()"></textarea></div>' +
        '<div class="ptfc-row"><label class="ptfc-label ptfc-c"><span>C</span>Context</label>' +
        '<textarea class="ptfc-input" id="ptfc_c" placeholder="e.g. I understand basic redox reactions but always confuse Photosystem I and II. Year 13 OCR. Exam in 4 weeks. Need to understand the mechanism, not just memorise." oninput="assemblePTFC()"></textarea></div>' +
        '<div class="ptfc-output-section">' +
          '<div class="interactive-label">Assembled Prompt</div>' +
          '<div class="ptfc-output" id="ptfcOutput"><span style="color:var(--text-dim);font-style:italic">Fill in the fields above to see your prompt...</span></div>' +
          '<div class="ptfc-actions">' +
            '<button class="btn btn-primary" onclick="copyPTFC()" id="ptfcCopyBtn">Copy to Clipboard</button>' +
            '<button class="btn btn-secondary" onclick="loadPTFCExample()">Load Example</button>' +
            '<button class="btn btn-secondary" onclick="clearPTFC()">Clear</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  else if (slide.type === 'chat') {
    var msgs = (slide.messages || []).map(function(m) {
      return '<div class="chat-msg chat-msg-' + m.role + '">' +
        '<div class="chat-msg-avatar">' + (m.role === 'user' ? '👤' : '🤖') + '</div>' +
        '<div class="chat-msg-bubble">' + m.content + '</div>' +
      '</div>';
    }).join('');
    html = '<div class="slide-concept">' +
      '<span class="slide-badge badge-activity">Chat Simulator</span>' +
      '<div class="slide-title">' + slide.title + '</div>' +
      (slide.intro ? '<div class="concept-body">' + slide.intro + '</div>' : '') +
      '<div class="chat-sim">' +
        '<div class="chat-sim-header"><span class="chat-sim-tool">' + (slide.tool || 'Claude') + '</span><span class="chat-sim-subtitle">AI Conversation Example</span></div>' +
        '<div class="chat-sim-messages">' + msgs + '</div>' +
      '</div>' +
      (slide.annotation ? '<div class="chat-annotation"><strong>What to notice:</strong> ' + slide.annotation + '</div>' : '') +
    '</div>';
  }

  else if (slide.type === 'widget' && typeof DI_LABS !== 'undefined' && DI_LABS[slide.widget]) {
    var lab = DI_LABS[slide.widget];
    html = '<div class="slide-concept slide-lab">' +
      '<span class="slide-badge badge-activity">🧪 Interactive Lab</span>' +
      '<div class="slide-title">' + (slide.title || lab.title) + '</div>' +
      (slide.intro ? '<div class="concept-body">' + slide.intro + '</div>' : '') +
      lab.html('lv-lab-' + slide.widget, slide.labData) +
      (slide.debrief ? '<div class="concept-callout"><strong>Think about it:</strong> ' + slide.debrief + '</div>' : '') +
      (function () {
        var beats = (window.DI_LAB_TEACH || {})[slide.widget];
        if (!beats) return '';
        return '<div class="lab-teach"><div class="lab-teach-head">📺 Run as a class demo</div><ol>' +
          beats.map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ol></div>';
      })() +
    '</div>';
  }

  else if (slide.type === 'summary') {
    var pointsHtml = slide.points.map(function(p) {
      var label = p.label ? '<strong>' + p.label + '</strong> — ' + p.text : '<strong>' + p.text + '</strong>';
      return '<div class="summary-point">' +
        '<span class="sp-icon">' + p.icon + '</span>' +
        '<span class="sp-text">' + label + '</span>' +
      '</div>';
    }).join('');
    var resourceHtml = lesson ? renderResourceLinks(lesson) : '';
    html = '<div class="slide-summary">' +
      '<span class="slide-badge badge-summary">Summary</span>' +
      '<div class="slide-title">' + slide.title + '</div>' +
      '<div class="summary-intro">Here\'s what you should take away from this lesson:</div>' +
      '<div class="summary-points">' + pointsHtml + '</div>' +
      resourceHtml +
      '<div style="margin-top:24px;display:flex;gap:10px;flex-wrap:wrap;justify-content:center">' +
        '<button class="btn ' + (done ? 'btn-secondary' : 'btn-primary') + '" onclick="toggleLesson(' + currentLessonId + ');renderSlide(' + index + ')">' +
          (done ? '&#10003; Completed — Undo' : '&#10003; Mark as Complete') +
        '</button>' +
        '<button class="btn btn-secondary" onclick="printRevisionCard(' + currentLessonId + ')" title="Print a revision card for this lesson">🖨 Revision Card</button>' +
      '</div>' +
      (function() {
        var nextId = getNextLessonId(currentLessonId);
        if (!nextId) return '';
        var nextFound = findLesson(nextId);
        if (!nextFound) return '';
        return '<div class="lv-next-lesson" onclick="closeModal();setTimeout(function(){openLesson(' + nextId + ')},200)">' +
          '<span style="font-size:.85rem;color:var(--text-dim)">Up next</span>' +
          '<span style="font-size:1rem;font-weight:600">Lesson ' + lessonNum(nextId) + ': ' + nextFound.lesson.title + ' &#8594;</span>' +
        '</div>';
      })() +
    '</div>';
  }

  if (window.diSlide) {
    html += diSlide.revealHTML(slide, 'aepReveal_' + currentLessonId + '_' + index, 'diSlide.toggleReveal');
    html += diSlide.sourcesHTML(slide);
  }
  area.innerHTML = html;
  if(window.DI_TEACHING)DI_TEACHING.decorate(area,slide,currentLessonId,index);
  if (window.diSlide && diSlide.resetScroll) diSlide.resetScroll(area); else area.scrollTop = 0;

  // Interactive lab widgets wire their events after DOM insertion
  if (slide.type === 'widget' && typeof DI_LABS !== 'undefined' && DI_LABS[slide.widget]) {
    try { DI_LABS[slide.widget].init('lv-lab-' + slide.widget, slide.labData); }
    catch (e) { console.error('Lab init failed:', slide.widget, e); }
  }

  // Inject SVG visual if one exists for this lesson+slide
  if (typeof SLIDE_VISUALS !== 'undefined') {
    var visualKey = currentLessonId + ':' + index;
    var svgContent = SLIDE_VISUALS[visualKey];
    if (svgContent) {
      var visualEl = document.createElement('div');
      visualEl.className = 'slide-visual';
      visualEl.innerHTML = svgContent;
      var slideEl = area.firstElementChild;
      if (slideEl) {
        var insertBefore = slideEl.querySelector('.slide-callout, .slide-bullets, .concept-bullets, ul');
        if (insertBefore) slideEl.insertBefore(visualEl, insertBefore);
        else slideEl.appendChild(visualEl);
      }
    }
  }

  // Add "Confused?" flag button
  var confusedFlagged = isSlideConfused(currentLessonId, index);
  var confBtn = document.createElement('button');
  confBtn.id = 'confusedBtn';
  confBtn.className = 'confused-btn' + (confusedFlagged ? ' flagged' : '');
  confBtn.title = confusedFlagged ? 'Remove flag' : 'Flag this slide for review';
  confBtn.innerHTML = confusedFlagged ? '🔖 Flagged' : '? Flag for review';
  confBtn.onclick = function() { toggleConfused(currentLessonId, index); };
  area.style.position = 'relative';
  area.appendChild(confBtn);

  // Per-slide pupil notes. Guarded as a unit: if a stale cached
  // slide-utils.js lacks notesHTML, skip the notes box rather than
  // throwing and killing the rest of the slide wiring below.
  if (window.diSlide && diSlide.notesHTML) {
  var noteKey = 'di_note_' + currentLessonId + '_' + index;
  var savedNote = localStorage.getItem(noteKey) || '';
  var notesWrap = document.createElement('div');
  notesWrap.className = 'slide-notes';
  notesWrap.innerHTML = diSlide.notesHTML('slideNotesTa', 'slideNotesSaved');
  area.appendChild(notesWrap);
  var notesTa = document.getElementById('slideNotesTa');
  if (notesTa) {
    notesTa.value = savedNote;
    if (diSlide.notesListSupport) diSlide.notesListSupport(notesTa);
    var noteTimer = null;
    var savedIndicator = document.getElementById('slideNotesSaved');
    notesTa.addEventListener('input', function() {
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function() {
        localStorage.setItem(noteKey, notesTa.value);
        if (savedIndicator) {
          savedIndicator.classList.add('visible');
          setTimeout(function() { savedIndicator.classList.remove('visible'); }, 1500);
        }
      }, 500);
    });
  }
  }

  // Rating widget — only on last slide
  if (index === currentSlides.length - 1) {
    var existingRating = lessonRatings[currentLessonId];
    var ratingWrap = document.createElement('div');
    ratingWrap.className = 'lesson-rating';
    ratingWrap.innerHTML =
      '<span class="lesson-rating-label">Was this lesson useful?</span>' +
      '<button class="rating-btn' + (existingRating === 'up' ? ' rated-up' : '') + '" id="ratingUp" onclick="rateLesson(' + currentLessonId + ',\'up\')" aria-label="Thumbs up">👍</button>' +
      '<button class="rating-btn' + (existingRating === 'down' ? ' rated-down' : '') + '" id="ratingDown" onclick="rateLesson(' + currentLessonId + ',\'down\')" aria-label="Thumbs down">👎</button>' +
      '<span class="rating-thanks' + (existingRating ? ' visible' : '') + '" id="ratingThanks">Thanks!</span>';
    area.appendChild(ratingWrap);
  }

  // Inject glossary tooltips
  injectGlossaryTooltips(area);

  // Animate hook stats counting up
  if (window.diSlide && diSlide.countUp) diSlide.countUp(area);

  // Update dot active state
  var dots = document.querySelectorAll('.lv-dot');
  dots.forEach(function(d) { var active = parseInt(d.dataset.idx) === index; d.classList.toggle('active', active); d.setAttribute('aria-current', active ? 'step' : 'false'); });

  // Wire up reflection auto-save
  var reflField = document.getElementById('reflectionText');
  if (reflField) {
    var saveTimer = null;
    reflField.addEventListener('input', function() {
      clearTimeout(saveTimer);
      var indicator = document.getElementById('reflectionSaved');
      saveTimer = setTimeout(function() {
        saveReflection(currentLessonId, index, reflField.value);
        if (indicator) { indicator.style.display = 'inline'; setTimeout(function() { indicator.style.display = 'none'; }, 1500); }
      }, 500);
    });
  }

  // Update footer nav
  document.getElementById('lvSlideNum').textContent = index + 1;
  document.getElementById('lvProgressFill').style.width = ((index + 1) / currentSlides.length * 100) + '%';
  document.getElementById('lvPrev').style.visibility = index === 0 ? 'hidden' : 'visible';

  var nextBtn = document.getElementById('lvNext');
  nextBtn.style.visibility = 'visible';
  if (index === currentSlides.length - 1) {
    nextBtn.innerHTML = 'Finish lesson &#10003;';
    nextBtn.onclick = function() { showLessonResults(); };
  } else {
    nextBtn.innerHTML = 'Next &#8594;';
    nextBtn.onclick = function() { navigateSlide(1); };
  }
  // Quiz slides gate progression: a pupil must choose an answer
  // before Next unlocks. checkQuiz() flips this off when clicked.
  var currentSlide = currentSlides[index];
  if (currentSlide && currentSlide.type === 'quiz') {
    nextBtn.disabled = true;
    nextBtn.title = 'Choose an answer to continue';
  } else {
    nextBtn.disabled = false;
    nextBtn.removeAttribute('title');
  }
}

function jumpToSlide(idx) {
  if (idx < 0 || idx >= currentSlides.length) return;
  currentSlideIndex = idx;
  renderSlide(idx);
}

function navigateSlide(dir) {
  // Block forward progression on an unanswered quiz slide
  // (arrow keys, swipe — anything that bypasses the Next button).
  if (dir > 0) {
    var cur = currentSlides[currentSlideIndex];
    var answered = !document.getElementById('quizOptions') ||
                   document.getElementById('quizOptions').classList.contains('quiz-answered');
    if (cur && cur.type === 'quiz' && !answered) return;
  }
  const newIndex = currentSlideIndex + dir;
  if (newIndex < 0 || newIndex >= currentSlides.length) return;
  currentSlideIndex = newIndex;
  var area = document.getElementById('lvSlideArea');
  if (area) {
    area.classList.remove('slide-area-forward', 'slide-area-back');
    void area.offsetWidth; // force reflow to restart animation
    area.classList.add(dir > 0 ? 'slide-area-forward' : 'slide-area-back');
  }
  renderSlide(currentSlideIndex);
}

/* ── End-of-lesson results screen ───────────────────
   Shown when the pupil clicks "Finish lesson" on the final slide.
   Marks the lesson complete (existing confetti/XP/badge flow), then
   replaces the slide area with a game-style results card. Back
   returns to the final slide. */
function showLessonResults() {
  var area = document.getElementById('lvSlideArea');
  if (!area || !currentLessonId) return;
  var id = currentLessonId;
  var wasComplete = completedLessons.has(id);
  if (!wasComplete) toggleLesson(id);

  var found = findLesson(id);
  var stats = [{ num: currentSlides.length, label: 'slides' }];
  if (lvSession.quizTotal > 0) stats.push({ num: lvSession.quizRight + '/' + lvSession.quizTotal, label: 'quiz correct' });
  var xp = (wasComplete ? 0 : 20) + lvSession.quizRight * 10;
  if (xp > 0) stats.push({ num: '+' + xp, label: 'XP earned' });
  var streakDays = (typeof getStreak === 'function') ? getStreak() : 0;
  if (streakDays > 0) stats.push({ num: streakDays + '🔥', label: 'day streak' });

  var nextId = getNextLessonId(id);
  area.innerHTML = diSlide.resultsHTML({
    emoji: wasComplete ? '✅' : '🎉',
    title: wasComplete ? 'Lesson revisited!' : 'Lesson complete!',
    sub: found ? found.lesson.title : '',
    stats: stats,
    primaryLabel: nextId ? 'Next lesson &#8594;' : 'Back to course',
    secondaryLabel: nextId ? 'Back to course' : null
  });
  if (window.diSlide && diSlide.resetScroll) diSlide.resetScroll(area); else area.scrollTop = 0;

  var primary = document.getElementById('diResultsPrimary');
  if (primary) primary.onclick = nextId
    ? function() { closeModal(); setTimeout(function() { openLesson(nextId); }, 200); }
    : function() { closeModal(); };
  var secondary = document.getElementById('diResultsSecondary');
  if (secondary) secondary.onclick = function() { closeModal(); };

  // Footer: hide Next, repoint Back at the final slide
  var nextBtn = document.getElementById('lvNext');
  if (nextBtn) nextBtn.style.visibility = 'hidden';
  var prevBtn = document.getElementById('lvPrev');
  if (prevBtn) {
    prevBtn.style.visibility = 'visible';
    prevBtn.onclick = function() {
      prevBtn.onclick = function() { navigateSlide(-1); };
      renderSlide(currentSlideIndex);
    };
  }
  var card = area.querySelector('.di-results');
  if (card && window.diSlide && diSlide.celebrate) {
    setTimeout(function() { diSlide.celebrate(card, 0); }, 250);
  }
}

function closeModal() {
  const modal = document.getElementById('lessonModal');
  if (window.diSlide && window.diSlide.fullscreen.isActive()) {
    window.diSlide.fullscreen.exit();
  }
  modal.classList.remove('open');
  modal.classList.remove('modal--lesson');
  modal.removeAttribute('aria-labelledby');
  currentSlides = [];
  currentLessonId = null;
  currentSlideIndex = 0;
  // Close notes panel
  notesPanelOpen = false;
  var panel = document.getElementById('notesPanel');
  if (panel) panel.style.display = 'none';
  var btn = document.getElementById('notesToggle');
  if (btn) btn.classList.remove('active');
}

function toggleLessonFullscreen() {
  if (!window.diSlide) return;
  var modal = document.getElementById('lessonModal');
  if (modal) window.diSlide.fullscreen.toggle(modal);
}

if (window.diSlide && window.diSlide.fullscreen) {
  window.diSlide.fullscreen.onChange(function () {
    var btn = document.getElementById('lvFsBtn');
    if (!btn) return;
    var active = window.diSlide.fullscreen.isActive();
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.title = active ? 'Exit fullscreen' : 'Fullscreen (for projecting in class)';
  });
}

/* ── Resources Rendering ───────────────────────── */
function findLessonsForResource(rid) {
  // Returns array of {id, title, num} objects
  var matches = [];
  UNITS.forEach(function(u) {
    u.lessons.forEach(function(l) {
      if (l.resources && l.resources.indexOf(rid) !== -1) {
        matches.push({ id: l.id, title: l.title, num: lessonNum(l.id) });
      }
    });
  });
  return matches;
}

function renderResources(filter) {
  currentFilter = filter || 'all';
  var items = currentFilter === 'all' ? RESOURCES : RESOURCES.filter(function(r) { return r.cat === currentFilter; });
  document.getElementById('resourcesGrid').innerHTML = items.map(function(r) {
    var linkedLessons = findLessonsForResource(r.id);
    var linkedHtml = linkedLessons.length > 0
      ? '<div class="rc-used-in">' +
          '<span class="rc-used-label">Used in:</span> ' +
          linkedLessons.map(function(l) {
            return '<span class="rc-lesson-pill" onclick="event.stopPropagation();openLesson(' + l.id + ')" title="' + l.title + '">L' + l.num + '</span>';
          }).join('') +
        '</div>'
      : '';
    return '<div class="resource-card" onclick="openResource(\'' + r.id + '\')">' +
      '<span class="rc-type" data-cat="' + r.cat + '">' + r.cat + '</span>' +
      '<h4>' + r.title + '</h4>' +
      '<p>' + r.desc + '</p>' +
      linkedHtml +
    '</div>';
  }).join('');
  document.querySelectorAll('.filter-btn').forEach(function(b) {
    b.classList.toggle('active', b.textContent.toLowerCase() === currentFilter);
  });
}

function filterResources(cat) { renderResources(cat); }

function openResource(id) {
  var r = RESOURCES.find(function(x) { return x.id === id; });
  if (!r) return;
  var content = RESOURCE_CONTENT[r.id] || '';
  var linkedLessons = findLessonsForResource(r.id);
  var linkedHtml = '';
  if (linkedLessons.length > 0) {
    linkedHtml = '<div style="margin-top:16px;margin-bottom:16px">' +
      '<strong style="font-size:.85rem;color:var(--text-dim)">Used in:</strong> ' +
      linkedLessons.map(function(l) {
        return '<span onclick="closeModal();setTimeout(function(){openLesson(' + l.id + ')},200)" ' +
          'style="cursor:pointer;font-size:.8rem;background:rgba(155,24,68,.15);color:var(--primary-light);padding:4px 12px;border-radius:999px;margin:2px;display:inline-block">' +
          'L' + l.num + ': ' + l.title + '</span>';
      }).join(' ') +
    '</div>';
  }
  var hasFields = content && (content.indexOf('resource-field') !== -1);
  var downloadBtn = hasFields
    ? '<button class="btn btn-secondary" onclick="downloadResource(\'' + r.id + '\',\'' + r.title.replace(/'/g,"\\'") + '\')" title="Download your filled template as a .txt file">⬇ Download .txt</button>'
    : '';
  var clearBtn = hasFields
    ? '<button class="btn btn-secondary" onclick="clearResource(\'' + r.id + '\')" title="Clear all saved answers">Clear</button>'
    : '';

  document.getElementById('modalBody').innerHTML =
    '<span class="rc-type" data-cat="' + r.cat + '" style="margin-bottom:12px">' + r.cat + '</span>' +
    '<h2>' + r.title + '</h2>' +
    '<p class="modal-desc">' + r.desc + '</p>' +
    linkedHtml +
    (hasFields ? '<div class="resource-autosave-notice" id="resourceSaveNotice">✓ Changes saved automatically</div>' : '') +
    '<div class="resource-body">' + (content || '<p style="color:var(--text-dim)">Full interactive content coming soon.</p>') + '</div>' +
    '<div class="modal-actions">' +
      downloadBtn + clearBtn +
      '<button class="btn btn-secondary" onclick="closeModal()">Close</button>' +
    '</div>';

  // Auto-save: restore saved values, then listen for changes
  if (hasFields) {
    var fields = document.querySelectorAll('#modalBody .resource-field');
    fields.forEach(function(field, idx) {
      var key = 'di_res_' + r.id + '_' + idx;
      var saved = localStorage.getItem(key);
      if (saved) field.value = saved;
      field.addEventListener('input', function() {
        localStorage.setItem(key, field.value);
        var notice = document.getElementById('resourceSaveNotice');
        if (notice) { notice.textContent = '✓ Saved'; notice.classList.add('just-saved'); setTimeout(function() { notice.classList.remove('just-saved'); notice.textContent = '✓ Changes saved automatically'; }, 1200); }
      });
    });
  }

  document.getElementById('lessonModal').classList.add('open');
}

function downloadResource(id, title) {
  var fields = document.querySelectorAll('#modalBody .resource-field');
  var labels = document.querySelectorAll('#modalBody .resource-template-section h5');
  var lines = [title, '='.repeat(title.length), ''];
  var labelIdx = 0;
  fields.forEach(function(field) {
    // Find the closest section heading
    var section = field.closest('.resource-template-section');
    var heading = section ? section.querySelector('h5') : null;
    if (heading) lines.push('--- ' + heading.textContent + ' ---');
    lines.push(field.value || '(blank)');
    lines.push('');
  });
  lines.push('AI and Digital Innovation — ' + new Date().toLocaleDateString('en-GB'));
  var blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = title.toLowerCase().replace(/\s+/g,'-') + '.txt';
  a.click();
  URL.revokeObjectURL(a.href);
}

function clearResource(id) {
  if (!confirm('Clear all saved answers for this template?')) return;
  var fields = document.querySelectorAll('#modalBody .resource-field');
  fields.forEach(function(field, idx) {
    localStorage.removeItem('di_res_' + id + '_' + idx);
    field.value = '';
  });
}

/* ── Search ────────────────────────────────────── */
function handleSearch(query) {
  const box = document.getElementById('searchResults');
  if (!query || query.length < 2) { box.classList.remove('open'); box.innerHTML = ''; return; }
  const q = query.toLowerCase();
  const results = [];
  // Search all course pathways, including the separate project sequences.
  Object.keys(DI_COURSES).forEach(function(track){var course=DI_COURSES[track];course.lessons.forEach(function(l){var score=[l.title,l.desc,l.unit,course.name].filter(function(t){return (t||'').toLowerCase().includes(q);}).length;if(score)results.push({type:'course',track:track,course:course,lesson:l,score:score+10});});});
  // Search glossary
  if (typeof GLOSSARY !== 'undefined') {
    for (const g of GLOSSARY) {
      const score = [g.term, g.definition].filter(s => s.toLowerCase().includes(q)).length;
      if (score > 0) results.push({ type: 'glossary', term: g, score: score + 5 });
    }
  }
  // Search resources
  for (const r of RESOURCES) {
    const score = [r.title, r.desc, r.cat].filter(s => s.toLowerCase().includes(q)).length;
    if (score > 0) results.push({ type: 'resource', resource: r, score });
  }
  results.sort((a, b) => b.score - a.score);
  const top = results.slice(0, 10);
  if (top.length === 0) {
    box.innerHTML = '<div class="search-result-item"><div class="sr-title">No results</div></div>';
  } else {
    box.innerHTML = top.map(r => {
      if(r.type==='course')return '<a class="search-result-item" href="'+DI_SITE.url(r.track,r.lesson.id)+'"><span class="sr-title">'+escapeHtml(r.lesson.title)+'</span><span class="sr-unit">'+escapeHtml(r.course.name+' · '+r.lesson.unit)+'</span></a>';
      if (r.type === 'lesson') {
        return `<div class="search-result-item" onclick="document.getElementById('searchResults').classList.remove('open');document.getElementById('searchInput').value='';showSection('units');setTimeout(()=>openLesson(${r.lesson.id}),150)">
          <div class="sr-title">Lesson ${lessonNum(r.lesson.id)}: ${r.lesson.title}</div>
          <div class="sr-unit">Unit ${r.unit.id + 1}: ${r.unit.title}</div>
        </div>`;
      } else if (r.type === 'glossary') {
        return `<div class="search-result-item" onclick="document.getElementById('searchResults').classList.remove('open');document.getElementById('searchInput').value='';showSection('glossary');setTimeout(()=>filterGlossary('${r.term.term.replace(/'/g,"\\'")}'),150)">
          <div class="sr-title">${r.term.term}</div>
          <div class="sr-unit">Glossary term</div>
        </div>`;
      } else {
        return `<div class="search-result-item" onclick="document.getElementById('searchResults').classList.remove('open');document.getElementById('searchInput').value='';openResource('${r.resource.id}')">
          <div class="sr-title">${r.resource.title}</div>
          <div class="sr-unit">Resource — ${r.resource.cat}</div>
        </div>`;
      }
    }).join('');
  }
  box.classList.add('open');
}

// Close search on outside click
document.addEventListener('click', e => {
  if (!e.target.closest('.nav-search')) {
    document.getElementById('searchResults')?.classList.remove('open');
  }
});

/* ── Progress ──────────────────────────────────── */
function renderProgress() {
  const total = UNITS.reduce((s, u) => s + u.lessons.length, 0);
  const done = completedLessons.size;
  const pct = Math.round((done / total) * 100);
  const circumference = 2 * Math.PI * 85; // r=85
  const streak = getStreak();

  // ── Ring ──
  document.getElementById('progressRingPercent').textContent = pct + '%';
  document.getElementById('progressRingFill').style.strokeDashoffset = circumference - (circumference * pct / 100);
  var ringLabel = document.getElementById('progressRingLabel');
  if (ringLabel) ringLabel.textContent = done + ' of ' + total + ' lessons';

  // Hidden compat elements
  var lc = document.getElementById('lessonsCompleted'); if (lc) lc.textContent = done;
  var lr = document.getElementById('lessonsRemaining'); if (lr) lr.textContent = total - done;
  var cs = document.getElementById('currentStreak');    if (cs) cs.textContent = streak;

  // ── Profile card ──
  var xpData = typeof loadXP === 'function' ? loadXP() : { total: 0, level: 1 };
  var level = xpData.level || 1;
  var xpTotal = xpData.total || 0;
  var XP_PER_LEVEL = 100;
  var xpInLevel = xpTotal % XP_PER_LEVEL;
  var xpPct = Math.round((xpInLevel / XP_PER_LEVEL) * 100);

  // Level titles
  var LEVEL_TITLES = ['','AI Newcomer','AI Apprentice','Prompt Crafter','Data Explorer',
    'Ethics Thinker','Policy Analyst','Algorithm Ace','Neural Navigator','AI Architect','AI Expert'];
  var levelTitle = LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length - 1)] || 'AI Expert';

  // Avatar based on level
  var AVATARS = ['🎓','🤖','💡','🧠','⚡','🏆','🌟','🔬','🚀','👑'];
  var avatar = AVATARS[Math.min(Math.floor((level - 1) / 1), AVATARS.length - 1)];

  // Quiz accuracy
  var qKeys = Object.keys(quizScores);
  var qPct = qKeys.length ? Math.round((qKeys.filter(function(k) { return quizScores[k].correct; }).length / qKeys.length) * 100) : null;

  // Badge count
  var earnedBadges = typeof BADGES !== 'undefined' ? BADGES.filter(function(b) {
    return typeof b.earned === 'function' ? b.earned() : false;
  }).length : 0;

  var setEl = function(id, val) { var e = document.getElementById(id); if (e) e.textContent = val; };
  setEl('profileAvatar', avatar);
  setEl('profileLevelBadge', 'Lv ' + level);
  setEl('profileTitle', levelTitle);
  setEl('profileXpLabel', xpTotal + ' XP  —  ' + xpInLevel + '/' + XP_PER_LEVEL + ' to Lv ' + (level + 1));
  setEl('pstatLessons', done + '/' + total);
  setEl('pstatStreak', streak + (streak > 0 ? '🔥' : ''));
  setEl('pstatBadges', earnedBadges);
  setEl('pstatQuiz', qPct !== null ? qPct + '%' : '—');

  // Display name from Supabase if logged in
  if (typeof getCurrentUser === 'function') {
    var user = getCurrentUser();
    if (user) {
      var meta = user.user_metadata;
      setEl('profileName', (meta && meta.display_name) ? meta.display_name : user.email.split('@')[0]);
    }
  }

  var xpFill = document.getElementById('profileXpFill');
  if (xpFill) xpFill.style.width = xpPct + '%';

  document.getElementById('progressByUnit').innerHTML = UNITS.map(u => {
    const uPct = unitProgressPct(u);
    return `
      <div class="pbu-item">
        <span class="pbu-label">${u.icon} Unit ${u.id + 1}: ${u.title}</span>
        <div class="pbu-bar"><div class="pbu-bar-fill" style="width:${uPct}%"></div></div>
        <span class="pbu-pct">${uPct}%</span>
      </div>`;
  }).join('');

  // Render streak heatmap
  renderStreakHeatmap();
  // Render XP progress
  renderXPSection();
  // Render badges
  renderBadges();
  // Render confused/flagged slides
  renderConfusedSection();
  // Render quiz scores
  renderQuizScoreSection();
  // Render bookmarked lessons
  renderBookmarkedSection();
}

function renderQuizScoreSection() {
  var el = document.getElementById('quizScoreSection');
  if (!el) return;
  var keys = Object.keys(quizScores);
  if (keys.length === 0) {
    el.innerHTML = '<div class="section-empty-state">' +
      '<div class="ses-icon">⚡</div>' +
      '<div class="ses-title">No quiz scores yet</div>' +
      '<div class="ses-desc">Complete a lesson and try the <strong>⚡ Quiz Me</strong> button to test your knowledge — your scores will appear here.</div>' +
    '</div>';
    return;
  }
  var correctCount = keys.filter(function(k) { return quizScores[k].correct; }).length;
  var cards = keys.map(function(k) {
    var found = findLesson(parseInt(k));
    var title = found ? 'L' + lessonNum(parseInt(k)) + ': ' + found.lesson.title : 'Lesson ' + k;
    var cls = quizScores[k].correct ? '' : ' wrong';
    var label = (quizScores[k].revision !== 'aep-2026-10' ? 'Earlier quiz · ' : '') + (quizScores[k].correct ? '✓ Correct' : '✗ Wrong');
    return '<div class="qs-card"><span class="qs-card-label">' + title + '</span><span class="qs-card-score' + cls + '">' + label + '</span></div>';
  }).join('');
  el.innerHTML = '<h3>Quiz History — ' + correctCount + '/' + keys.length + ' correct</h3><div class="qs-grid">' + cards + '</div>';
}

function renderBookmarkedSection() {
  var el = document.getElementById('bookmarkedLessons');
  if (!el) return;
  if (bookmarkedLessons.size === 0) {
    el.innerHTML = '<div class="section-empty-state">' +
      '<div class="ses-icon">★</div>' +
      '<div class="ses-title">No bookmarks yet</div>' +
      '<div class="ses-desc">Tap the <strong>★ bookmark</strong> button inside any lesson to save it here for quick access later.</div>' +
    '</div>';
    return;
  }
  var cards = [];
  bookmarkedLessons.forEach(function(id) {
    var found = findLesson(id);
    if (!found) return;
    cards.push('<div class="bm-card" onclick="openLesson(' + id + ')">' +
      '<div class="bm-card-title">★ Lesson ' + lessonNum(id) + ': ' + found.lesson.title + '</div>' +
      '<div class="bm-card-unit">Unit ' + (found.unit.id + 1) + ': ' + found.unit.title + '</div>' +
    '</div>');
  });
  el.innerHTML = '<h3>Bookmarked Lessons</h3><div class="bm-grid">' + cards.join('') + '</div>';
}

function updateHomeStats() {
  const total = UNITS.reduce((s, u) => s + u.lessons.length, 0);
  const done = completedLessons.size;
  const pct = Math.round((done / total) * 100);
  const el = document.getElementById('progressPercent');
  if (el) el.textContent = pct + '%';
  const fill = document.getElementById('pcProgressFill');
  if (fill) fill.style.width = pct + '%';
  updateContinueButton();
  updateTimeEstimate();
  renderRecentlyViewed();
  updateReviewDueBadge();

  // Streak row
  var streakRow = document.getElementById('homeStreakRow');
  if (streakRow) {
    var s = getStreak();
    if (s > 0) {
      streakRow.style.display = 'flex';
      streakRow.innerHTML = '<span class="pc-streak-fire">🔥</span><span class="pc-streak-num">' + s + '-day streak</span>' +
        (s >= 7 ? '<span class="pc-streak-badge">🏆 Week streak!</span>' : '');
    } else {
      streakRow.style.display = 'none';
    }
  }

  // Badges row — show earned unit badges as small icons
  var badgesRow = document.getElementById('homeBadgesRow');
  if (badgesRow && typeof UNIT_BADGES !== 'undefined') {
    var earned = {};
    try { earned = JSON.parse(localStorage.getItem('di_unit_badges') || '{}'); } catch(e) {}
    var earnedBadges = UNIT_BADGES.filter(function(b) { return earned[b.id]; });
    if (earnedBadges.length > 0) {
      badgesRow.style.display = 'flex';
      badgesRow.innerHTML = '<span class="pc-badges-label">Badges:</span>' +
        earnedBadges.map(function(b) {
          return '<span class="pc-badge-icon" title="' + b.title + '">' + b.icon + '</span>';
        }).join('');
    } else {
      badgesRow.style.display = 'none';
    }
  }
}

function resetProgress() {
  if (!confirm('Reset all progress? This clears lessons, quiz scores, XP, streak, badges, review queue and per-lesson notes. This cannot be undone.')) return;

  // In-memory state
  completedLessons.clear();
  bookmarkedLessons.clear();
  quizScores = {};
  if (typeof lessonRatings === 'object' && lessonRatings !== null) {
    for (var k in lessonRatings) delete lessonRatings[k];
  }

  // Course-progress localStorage keys (all of them).
  // Kept: di_theme, di_contrast, di_font, di_avatar, di_display_name,
  // di_onboarded, di_flb_dismissed — user preferences, not progress.
  var progressKeys = [
    STORAGE_KEY, STREAK_KEY, COMPLETION_DATES_KEY, XP_KEY,
    'di_bookmarks', 'di_quiz_scores', 'di_ratings', 'di_reviews',
    'di_milestones', 'di_badges', 'di_confused', 'di_capstone', 'di_recent',
    // Removes/Fluency track progress
    'di_gcse_v1', 'di_gcse_xp_awarded_v1', 'di_gcse_cert_id', 'di_gcse_cert_name', 'di_gcse_completed_date',
    'fl_progress_v1', 'fl_cert_id', 'fl_cert_name', 'fl_completed_date'
  ];
  progressKeys.forEach(function(k) { try { localStorage.removeItem(k); } catch(e) {} });

  // Per-lesson notes + exit tickets use prefixed keys — sweep by prefix.
  try {
    var toDrop = [];
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (!key) continue;
      if (key.indexOf('di_notes_') === 0 || key.indexOf('di_note_') === 0 || key.indexOf('di_gcse_exit_') === 0) toDrop.push(key);
    }
    toDrop.forEach(function(k) { localStorage.removeItem(k); });
  } catch(e) {}

  // Redraw everything that depends on progress
  renderUnits();
  renderProgress();
  updateHomeStats();
  if (typeof updateXPStrip === 'function') updateXPStrip();
  if (typeof renderXPSection === 'function') renderXPSection();
  if (typeof renderStreakHeatmap === 'function') renderStreakHeatmap();
  if (typeof renderSpacedReviewQueue === 'function') renderSpacedReviewQueue();
  if (typeof scheduleSync === 'function') scheduleSync();
}

/* ── Tag Filtering ────────────────────────────── */
function getUniqueTags() {
  var tags = {};
  UNITS.forEach(function(u) { u.lessons.forEach(function(l) {
    l.tags.forEach(function(t) { tags[t] = (tags[t] || 0) + 1; });
  }); });
  return Object.keys(tags).sort().map(function(t) { return { tag: t, count: tags[t] }; });
}

var tagFiltersExpanded = false;

function toggleTagFilters() {
  tagFiltersExpanded = !tagFiltersExpanded;
  renderTagFilters();
}

function renderTagFilters() {
  var tags = getUniqueTags();
  var active = currentTagFilter;
  var summaryLabel = active
    ? ('Filtered by: <strong>' + active + '</strong>')
    : ('Filter by tag <span class="tag-filters-count">' + tags.length + ' tags</span>');
  var list = '<button class="tag-btn' + (!active ? ' active' : '') + '" onclick="filterByTag(null)">All Lessons</button>';
  list += tags.map(function(t) {
    return '<button class="tag-btn' + (active === t.tag ? ' active' : '') + '" data-tag="' + t.tag + '" onclick="filterByTag(\'' + t.tag + '\')">' + t.tag + ' <span class="tag-count">' + t.count + '</span></button>';
  }).join('');
  var html = '' +
    '<button type="button" class="tag-filters-toggle' + (active ? ' has-active' : '') + '" aria-expanded="' + tagFiltersExpanded + '" aria-controls="tagFiltersList" onclick="toggleTagFilters()">' +
      '<span class="tag-filters-icon" aria-hidden="true">🏷</span>' +
      '<span class="tag-filters-summary">' + summaryLabel + '</span>' +
      '<span class="tag-filters-chev" aria-hidden="true">' + (tagFiltersExpanded ? '▴' : '▾') + '</span>' +
    '</button>' +
    (active ? '<button type="button" class="tag-btn tag-btn-clear" onclick="filterByTag(null)">✕ Clear</button>' : '') +
    '<div id="tagFiltersList" class="tag-filters-list"' + (tagFiltersExpanded ? '' : ' hidden') + '>' + list + '</div>';
  document.getElementById('tagFilters').innerHTML = html;
}

function filterByTag(tag) {
  currentTagFilter = tag;
  // When filtering, expand all units so results are visible
  if (tag) UNITS.forEach(function(_, i) { openUnits.add(i); });
  tagFiltersExpanded = false;
  renderTagFilters();
  renderUnits();
}

/* ── Continue Button ──────────────────────────── */
function getFirstIncompleteLesson() {
  for (var i = 0; i < UNITS.length; i++) {
    for (var j = 0; j < UNITS[i].lessons.length; j++) {
      if (!completedLessons.has(UNITS[i].lessons[j].id)) return UNITS[i].lessons[j];
    }
  }
  return null;
}

function continueLesson() {
  var next = getFirstIncompleteLesson();
  if (next) { openLesson(next.id); }
  else { showSection('units'); }
}

function updateContinueButton() {
  var btn = document.getElementById('continueBtn');
  if (!btn) return;
  var total = UNITS.reduce(function(s, u) { return s + u.lessons.length; }, 0);
  if (completedLessons.size === 0) {
    btn.textContent = 'Start AEP';
  } else if (completedLessons.size >= total) {
    btn.textContent = 'All Complete — Review';
  } else {
    var next = getFirstIncompleteLesson();
    btn.textContent = 'Continue: Lesson ' + lessonNum(next.id) + ' — ' + next.title;
  }
  updateFloatContinueLabel();
}

function updateFloatContinueLabel() {
  if(window.DI_SITE){var sharedLabel=document.getElementById('floatContinueLabel');if(sharedLabel)sharedLabel.textContent=DI_SITE.resumeLabel();return;}
  var lbl = document.getElementById('floatContinueLabel');
  if (!lbl) return;
  var total = UNITS.reduce(function(s, u) { return s + u.lessons.length; }, 0);
  if (completedLessons.size === 0) {
    lbl.textContent = window.DI_SITE?DI_SITE.resumeLabel():'Choose a course';
  } else if (completedLessons.size >= total) {
    lbl.textContent = '★ All Complete — Review';
  } else {
    var next = getFirstIncompleteLesson();
    lbl.textContent = '▶ Continue: ' + next.title;
  }
}

function initFloatContinue() {
  var floatBtn  = document.getElementById('floatContinue');
  var heroCta   = document.getElementById('continueBtn');
  if (!floatBtn || !heroCta) return;
  updateFloatContinueLabel();
  // Show float button only when hero CTA is out of viewport
  var observer = new IntersectionObserver(function(entries) {
    var heroVisible = entries[0].isIntersecting;
    if (heroVisible) {
      floatBtn.classList.add('hidden');
      setTimeout(function() { floatBtn.style.display = 'none'; }, 260);
    } else {
      floatBtn.style.display = 'flex';
      requestAnimationFrame(function() { floatBtn.classList.remove('hidden'); });
    }
  }, { threshold: 0.1 });
  observer.observe(heroCta);
}

/* ── Reflection Export (text) ─────────────────── */
function exportReflections() {
  var lines = ['AI and Digital Innovation — My Reflections', '='.repeat(45), ''];
  var count = 0;
  UNITS.forEach(function(u) {
    u.lessons.forEach(function(l) {
      var slides = getLessonSlides(l.id, l, u);
      var lessonNotes = [];
      slides.forEach(function(slide, idx) {
        var text = loadReflection(l.id, idx);
        if (text && text.trim()) lessonNotes.push(text.trim());
      });
      if (lessonNotes.length > 0) {
        count++;
        lines.push('Lesson ' + lessonNum(l.id) + ': ' + l.title);
        lines.push('Unit ' + (u.id + 1) + ': ' + u.title);
        lines.push('-'.repeat(35));
        lessonNotes.forEach(function(n) { lines.push(n); lines.push(''); });
        lines.push('');
      }
    });
  });
  if (count === 0) {
    alert('No reflections saved yet. Write some notes in the discussion slides first!');
    return;
  }
  lines.push('---');
  lines.push('Exported ' + count + ' lesson reflections on ' + new Date().toLocaleDateString());
  var blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'digital-innovations-reflections.txt';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}

/* ── Full Progress Report Export ─────────────────── */
function exportFullProgressPDF() {
  var total      = UNITS.reduce(function(s,u) { return s + u.lessons.length; }, 0);
  var done       = completedLessons.size;
  var pct        = Math.round(done / total * 100);
  var earned     = loadBadges();
  var earnedBadges = UNIT_BADGES.filter(function(b) { return earned[b.id]; });
  var quizKeys   = Object.keys(quizScores);
  var correct    = quizKeys.filter(function(k) { return quizScores[k].correct; }).length;
  var quizPct    = quizKeys.length ? Math.round(correct / quizKeys.length * 100) : null;
  var streak     = getStreak();
  var xpData     = typeof loadXP === 'function' ? loadXP() : { total: 0 };
  var xpTotal    = xpData.total || 0;
  var exportDate = new Date().toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric' });

  // Student name
  var studentName = localStorage.getItem('di_display_name') || '';
  if (!studentName && typeof getCurrentUser === 'function') {
    var cu = getCurrentUser();
    if (cu) studentName = (cu.user_metadata && cu.user_metadata.display_name) ? cu.user_metadata.display_name : cu.email.split('@')[0];
  }

  // Unit progress bars HTML
  var unitBarsHtml = UNITS.map(function(u) {
    var uDone  = u.lessons.filter(function(l) { return completedLessons.has(l.id); }).length;
    var uTotal = u.lessons.length;
    var uPct   = Math.round(uDone / uTotal * 100);
    return '<div class="unit-row">' +
      '<div class="unit-label"><span>' + u.icon + ' Unit ' + (u.id+1) + ': ' + u.title + '</span>' +
      '<span style="color:#9b1844;font-weight:700">' + uDone + '/' + uTotal + ' &nbsp;(' + uPct + '%)</span></div>' +
      '<div class="unit-bar"><div class="unit-fill" style="width:' + uPct + '%"></div></div>' +
    '</div>';
  }).join('');

  // Badges HTML
  var badgesHtml = earnedBadges.length
    ? '<div class="badge-grid">' + earnedBadges.map(function(b) {
        return '<div class="badge-pill">' + b.icon + ' <strong>' + b.name + '</strong>' +
          (earned[b.id] ? '<span class="badge-date">' + earned[b.id] + '</span>' : '') + '</div>';
      }).join('') + '</div>'
    : '<p class="empty-msg">No unit badges earned yet — complete all lessons in a unit to earn one.</p>';

  // Lesson table by unit
  var lessonTableHtml = UNITS.map(function(u) {
    var rows = u.lessons.map(function(l) {
      var slides   = getLessonSlides(l.id, l, u);
      var noteList = [];
      slides.forEach(function(s, i) {
        var t = loadReflection(l.id, i);
        if (t && t.trim()) noteList.push(t.trim().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>'));
      });
      var isDone    = completedLessons.has(l.id);
      var quizEntry = quizScores[l.id];
      var quizCell  = quizEntry
        ? (quizEntry.correct
            ? '<span class="q-ok">&#10003; Correct</span>'
            : '<span class="q-no">&#10007; Incorrect</span>')
        : '<span class="q-none">—</span>';
      var notesCell = noteList.length
        ? noteList.map(function(n) { return '<p class="note-p">' + n + '</p>'; }).join('')
        : '<span class="empty-msg">No notes</span>';
      return '<tr>' +
        '<td class="lesson-num">L' + lessonNum(l.id) + '</td>' +
        '<td class="lesson-title">' + l.title + '</td>' +
        '<td>' + (isDone ? '<span class="s-done">&#10003; Done</span>' : '<span class="s-pend">Not started</span>') + '</td>' +
        '<td>' + (quizEntry && quizEntry.revision !== 'aep-2026-10' ? 'Earlier quiz · ' : '') + quizCell + '</td>' +
        '<td class="notes-col">' + notesCell + '</td>' +
      '</tr>';
    }).join('');
    return '<tr class="unit-hdr"><td colspan="5">' + u.icon + ' Unit ' + (u.id+1) + ': ' + u.title + '</td></tr>' + rows;
  }).join('');

  var css = [
    '*{box-sizing:border-box;margin:0;padding:0}',
    'body{font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;color:#0f172a;font-size:14px}',
    /* Print action bar */
    '.pbar{background:#1e293b;color:#fff;padding:10px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px}',
    '.pbar-title{font-size:.9rem;opacity:.85}',
    '.pbtn{background:#9b1844;color:#fff;border:none;padding:9px 20px;border-radius:8px;font-size:.88rem;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:6px}',
    '.pbtn:hover{background:#7c1235}',
    /* Page */
    '.page{max-width:920px;margin:24px auto;padding:0 16px 80px}',
    /* Header */
    '.rh{background:linear-gradient(135deg,#7c1235 0%,#009fe3 100%);color:#fff;border-radius:16px;padding:32px 40px;margin-bottom:24px}',
    '.rh-brand{font-size:.72rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;opacity:.75;margin-bottom:6px}',
    '.rh-title{font-size:1.7rem;font-weight:800;margin-bottom:4px}',
    '.rh-sub{font-size:.88rem;opacity:.8}',
    '.rh-name{font-size:1rem;font-weight:600;margin-top:10px;opacity:.9}',
    /* Stats */
    '.stats{display:grid;grid-template-columns:repeat(6,1fr);gap:12px;margin-bottom:20px}',
    '.sc{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:16px 10px;text-align:center}',
    '.sn{display:block;font-size:1.6rem;font-weight:900;color:#9b1844;line-height:1;margin-bottom:4px}',
    '.sl{font-size:.7rem;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:.05em}',
    /* Cards */
    '.card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:22px 24px;margin-bottom:18px}',
    '.card-title{font-size:.95rem;font-weight:700;color:#1e293b;margin-bottom:14px;display:flex;align-items:center;gap:6px}',
    /* Unit bars */
    '.unit-row{margin-bottom:10px}',
    '.unit-label{display:flex;justify-content:space-between;font-size:.82rem;font-weight:600;margin-bottom:4px}',
    '.unit-bar{height:7px;background:#f1f5f9;border-radius:4px;overflow:hidden}',
    '.unit-fill{height:100%;background:linear-gradient(90deg,#9b1844,#009fe3);border-radius:4px}',
    /* Badges */
    '.badge-grid{display:flex;flex-wrap:wrap;gap:8px}',
    '.badge-pill{background:#f0f4ff;border:1px solid #c7d2fe;border-radius:20px;padding:7px 14px;font-size:.85rem;display:flex;align-items:center;gap:6px}',
    '.badge-date{color:#94a3b8;font-size:.72rem;margin-left:2px}',
    /* Table */
    'table{width:100%;border-collapse:collapse}',
    'th{background:#f8fafc;padding:9px 10px;text-align:left;font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#64748b;border-bottom:2px solid #e2e8f0}',
    'td{padding:7px 10px;border-bottom:1px solid #f1f5f9;vertical-align:top;font-size:.82rem}',
    'tr:last-child td{border-bottom:none}',
    '.unit-hdr td{background:#f0f4ff;font-weight:700;font-size:.82rem;color:#7c1235;padding:8px 10px}',
    '.lesson-num{color:#94a3b8;font-weight:700;white-space:nowrap;width:42px}',
    '.lesson-title{font-weight:600;color:#1e293b;max-width:220px}',
    '.s-done{color:#16a34a;font-weight:600}.s-pend{color:#94a3b8}',
    '.q-ok{color:#16a34a;font-weight:600}.q-no{color:#dc2626;font-weight:600}.q-none{color:#94a3b8}',
    '.notes-col{max-width:260px;color:#475569}',
    '.note-p{margin-bottom:4px;font-size:.8rem}',
    '.empty-msg{color:#94a3b8;font-size:.8rem;font-style:italic}',
    /* Footer */
    '.rfooter{text-align:center;font-size:.72rem;color:#94a3b8;margin-top:32px;padding-top:16px;border-top:1px solid #e2e8f0}',
    /* Print */
    '@media print{',
      '.pbar{display:none}',
      'body{background:#fff}',
      '.page{margin:0;padding:0 0 40px}',
      '.rh{-webkit-print-color-adjust:exact;print-color-adjust:exact;border-radius:8px}',
      '.unit-fill{-webkit-print-color-adjust:exact;print-color-adjust:exact}',
      '.card{break-inside:avoid;border-radius:8px}',
      '.stats{break-inside:avoid}',
    '}'
  ].join('');

  var html = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">' +
    '<title>AI and Digital Innovation — Progress Report</title>' +
    '<style>' + css + '</style></head><body>' +
    /* Print bar */
    '<div class="pbar">' +
      '<span class="pbar-title">AI and Digital Innovation — Progress Report &bull; ' + exportDate + '</span>' +
      '<button class="pbtn" onclick="window.print()">🖨&nbsp; Save as PDF / Print</button>' +
    '</div>' +
    '<div class="page">' +
    /* Header */
    '<div class="rh">' +
      '<div class="rh-brand">AI and Digital Innovation &bull; KS5 AI Course</div>' +
      '<div class="rh-title">📊 Progress Report</div>' +
      '<div class="rh-sub">Exported ' + exportDate + '</div>' +
      (studentName ? '<div class="rh-name">Pupil: ' + studentName + '</div>' : '') +
    '</div>' +
    /* Stats grid */
    '<div class="stats">' +
      '<div class="sc"><span class="sn">' + pct + '%</span><span class="sl">Complete</span></div>' +
      '<div class="sc"><span class="sn">' + done + '/' + total + '</span><span class="sl">Lessons done</span></div>' +
      '<div class="sc"><span class="sn">' + (quizPct !== null ? quizPct + '%' : '—') + '</span><span class="sl">Quiz accuracy</span></div>' +
      '<div class="sc"><span class="sn">' + correct + '/' + quizKeys.length + '</span><span class="sl">Quizzes passed</span></div>' +
      '<div class="sc"><span class="sn">' + streak + (streak > 0 ? '🔥' : '') + '</span><span class="sl">Day streak</span></div>' +
      '<div class="sc"><span class="sn">' + xpTotal + '</span><span class="sl">Total XP</span></div>' +
    '</div>' +
    /* Unit progress */
    '<div class="card">' +
      '<div class="card-title">📈 Progress by Unit</div>' +
      unitBarsHtml +
    '</div>' +
    /* Badges */
    '<div class="card">' +
      '<div class="card-title">🏅 Badges Earned (' + earnedBadges.length + '/' + UNIT_BADGES.length + ')</div>' +
      badgesHtml +
    '</div>' +
    /* Lesson table */
    '<div class="card">' +
      '<div class="card-title">📝 Lesson Detail &amp; Reflection Notes</div>' +
      '<table><thead><tr>' +
        '<th>#</th><th>Lesson</th><th>Status</th><th>Quiz</th><th>My Notes</th>' +
      '</tr></thead><tbody>' + lessonTableHtml + '</tbody></table>' +
    '</div>' +
    /* Footer */
    '<div class="rfooter">AI and Digital Innovation &bull; KS5 AI &amp; Society Course &bull; Report generated ' + exportDate + '</div>' +
    '</div></body></html>';

  var win = window.open('', '_blank');
  if (!win) { alert('Please allow pop-ups for this site to export your report.'); return; }
  win.document.write(html);
  win.document.close();
}

/* ── Quiz Logic ───────────────────────────────── */
function checkQuiz(btn, correctIdx, slideIdx) {
  var container = document.getElementById('quizOptions');
  if (container.classList.contains('quiz-answered')) return;
  container.classList.add('quiz-answered');
  var chosen = parseInt(btn.dataset.idx);
  var isCorrect = chosen === correctIdx;
  var buttons = container.querySelectorAll('.quiz-option');
  buttons.forEach(function(b) {
    var idx = parseInt(b.dataset.idx);
    if (idx === correctIdx) b.classList.add('quiz-correct');
    if (idx === chosen && chosen !== correctIdx) b.classList.add('quiz-wrong');
  });
  document.getElementById('quizExplanation').style.display = 'block';
  // Show Learn More section if present
  var lm = document.getElementById('quizLearnMore');
  if (lm) lm.style.display = 'block';
  // Save quiz score
  if (currentLessonId) saveQuizScore(currentLessonId, isCorrect);
  // Session stats + streak-aware celebration
  lvSession.quizTotal++;
  if (isCorrect) {
    lvSession.quizRight++;
    lvSession.streak++;
    addXP(10, 'Quiz answered correctly');
    if (window.diSlide && diSlide.celebrate) diSlide.celebrate(btn, lvSession.streak);
  } else {
    lvSession.streak = 0;
  }
  // Adaptive nudge on wrong answer
  if (!isCorrect) showAdaptiveNudge(currentLessonId);
  // Unlock the Next button — pupil has engaged with the question.
  var nextBtn = document.getElementById('lvNext');
  if (nextBtn) { nextBtn.disabled = false; nextBtn.removeAttribute('title'); }
}

/* ── Glossary Tooltip Injection ───────────────── */
function injectGlossaryTooltips(container) {
  if (typeof GLOSSARY === 'undefined') return;
  // Only process text nodes inside non-interactive elements
  var targets = container.querySelectorAll('.concept-body, .hook-body, .slide-title, .scenario-situation, .scenario-question');
  targets.forEach(function(el) {
    var html = el.innerHTML;
    GLOSSARY.forEach(function(g) {
      var term = g.term;
      if (term.length < 4) return; // skip very short terms
      var def = g.definition.replace(/"/g, '&quot;');
      // Only replace first occurrence, case-sensitive match at word boundary
      var regex = new RegExp('(?<![\\w\\-])(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\w\\-])', 'i');
      html = html.replace(regex, function(match) {
        return '<span class="glossary-tip">' + match + '<span class="glossary-tip-popup">' + def + '</span></span>';
      });
    });
    el.innerHTML = html;
  });
}

/* ── Unit Certificate ──────────────────────────── */
function printUnitCertificate(badge) {
  var earned = loadBadges();
  var dateStr = earned[badge.id] ? earned[badge.id] : new Date().toISOString().slice(0,10);
  var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Certificate — ' + badge.name + '</title>' +
    '<style>body{font-family:Georgia,serif;text-align:center;padding:60px;background:#fff;color:#0f172a}' +
    '.border{border:6px double #9b1844;padding:40px;display:inline-block;max-width:600px;width:100%}' +
    '.icon{font-size:4rem;margin-bottom:12px}h1{font-size:1.5rem;color:#9b1844;margin-bottom:4px}' +
    '.subtitle{font-size:.9rem;color:#64748b;margin-bottom:24px}.name-line{font-size:2rem;font-weight:700;border-bottom:2px solid #9b1844;display:inline-block;padding:0 32px;margin-bottom:20px}' +
    '.badge-name{font-size:1.4rem;font-weight:700;color:#7c1235;margin:8px 0}.desc{font-size:.9rem;color:#475569;margin-bottom:24px}' +
    '.date{font-size:.8rem;color:#94a3b8}.footer{font-size:.75rem;color:#94a3b8;margin-top:32px}' +
    '@media print{button{display:none}}</style></head><body>' +
    '<div class="border"><div class="icon">' + badge.icon + '</div>' +
    '<h1>AI and Digital Innovation</h1><p class="subtitle">KS5 Course Certificate of Achievement</p>' +
    '<p>This certifies that</p><div class="name-line">Student</div>' +
    '<p>has earned the badge</p><div class="badge-name">' + badge.name + '</div>' +
    '<p class="desc">' + badge.desc + '</p>' +
    '<p class="date">Awarded: ' + dateStr + '</p>' +
    '<div class="footer">AI and Digital Innovation &bull; KS5 Curriculum</div></div>' +
    '<br><button onclick="window.print()" style="margin-top:16px;padding:10px 24px;background:#9b1844;color:#fff;border:none;border-radius:8px;font-size:1rem;cursor:pointer">Print Certificate</button>' +
    '</body></html>';
  var win = window.open('', '_blank');
  if (!win) return;
  win.document.write(html);
  win.document.close();
}

/* ── Glossary ─────────────────────────────────── */
function renderGlossary(filter) {
  if (typeof GLOSSARY === 'undefined') return;
  var q = (filter || '').toLowerCase();
  var items = q ? GLOSSARY.filter(function(g) {
    return g.term.toLowerCase().indexOf(q) !== -1 || g.definition.toLowerCase().indexOf(q) !== -1;
  }) : GLOSSARY;
  var html = items.map(function(g) {
    var lessonLinks = (g.lessons || []).map(function(lid) {
      var found = findLesson(lid);
      return found ? '<span class="glossary-lesson-link" onclick="showSection(\'units\');setTimeout(function(){openLesson(' + lid + ')},150)">L' + lid + '</span>' : '';
    }).join(' ');
    return '<div class="glossary-item" onclick="this.classList.toggle(\'open\')">' +
      '<div class="glossary-term">' +
        '<span class="glossary-term-text">' + g.term + '</span>' +
        '<span class="glossary-toggle">+</span>' +
      '</div>' +
      '<div class="glossary-body">' +
        '<p>' + g.definition + '</p>' +
        (lessonLinks ? '<div class="glossary-lessons">Used in: ' + lessonLinks + '</div>' : '') +
      '</div>' +
    '</div>';
  }).join('');
  document.getElementById('glossaryList').innerHTML = html || '<p style="color:var(--text-dim);text-align:center;padding:32px">No matching terms found.</p>';
}

function filterGlossary(query) { renderGlossary(query); }

/* ── Teacher Mode ──────────────────────────────── */
var teacherModeActive = false;
function toggleTeacherMode() {
  teacherModeActive = !teacherModeActive;
  document.body.classList.toggle('teacher-mode', teacherModeActive);
  document.getElementById('teacherBanner').style.display = teacherModeActive ? 'block' : 'none';
  var btn = document.getElementById('teacherModeBtn');
  if (btn) btn.classList.toggle('active', teacherModeActive);
}

/* ── Keyboard Shortcuts Overlay ────────────────── */
function openShortcuts() { document.getElementById('shortcutsOverlay').classList.add('open'); }
function closeShortcuts() { document.getElementById('shortcutsOverlay').classList.remove('open'); }

function openKb() { openShortcuts(); }
function closeKb() { closeShortcuts(); }

/* ── Profile Modal ─────────────────────────────── */
var PM_AVATARS = ['👤','🧑‍💻','👩‍💻','🧠','🤖','🚀','⚡','🎓','🌟','🦊','🐼','🦁','🎯','💡','🔬','📚'];

function openProfileModal() {
  var modal = document.getElementById('profileModal');
  if (!modal) return;
  pmPopulate();
  pmInitLeaderboardToggle();
  modal.classList.add('open');
}
function closeProfileModal() {
  var modal = document.getElementById('profileModal');
  if (modal) modal.classList.remove('open');
  var picker = document.getElementById('pmAvatarPicker');
  if (picker) picker.style.display = 'none';
}

function pmPopulate() {
  // Avatar
  var savedAvatar = localStorage.getItem('di_avatar') || '👤';
  var avatarEl = document.getElementById('pmAvatar');
  var chipAvatar = document.getElementById('userAvatarChip');
  if (avatarEl) avatarEl.textContent = savedAvatar;
  if (chipAvatar) chipAvatar.textContent = savedAvatar;

  // Name
  var nameInput = document.getElementById('pmDisplayName');
  var user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  var savedName = localStorage.getItem('di_display_name') || '';
  if (!savedName && user) {
    var meta = user.user_metadata;
    savedName = (meta && meta.display_name) ? meta.display_name : user.email.split('@')[0];
  }
  if (nameInput) nameInput.value = savedName;

  // Email + joined
  var emailEl = document.getElementById('pmEmail');
  var joinedEl = document.getElementById('pmJoined');
  if (emailEl) emailEl.textContent = user ? user.email : 'Not signed in';
  if (joinedEl && user && user.created_at) {
    joinedEl.textContent = 'Joined ' + new Date(user.created_at).toLocaleDateString('en-GB', { month:'long', year:'numeric' });
  }

  // XP + level
  var xpData = (typeof getXPData === 'function') ? getXPData() : null;
  var levelBadge = document.getElementById('pmLevelBadge');
  var xpFill = document.getElementById('pmXpFill');
  var xpLabel = document.getElementById('pmXpLabel');
  if (xpData) {
    if (levelBadge) levelBadge.textContent = 'Lv ' + xpData.level;
    if (xpFill) xpFill.style.width = xpData.pct + '%';
    if (xpLabel) xpLabel.textContent = xpData.xp + ' XP — ' + xpData.xpToNext + ' to next level';
  }

  // Stats
  var total = UNITS.reduce(function(s,u){return s+u.lessons.length;},0);
  var done = completedLessons.size;
  var streak = (typeof getCurrentStreak === 'function') ? getCurrentStreak() : 0;
  var qKeys = Object.keys(quizScores);
  var qAvg = qKeys.length ? Math.round(qKeys.filter(function(k){return quizScores[k].correct;}).length/qKeys.length*100) : null;
  var badgeCount = (typeof loadBadges === 'function') ? Object.keys(loadBadges()).length : 0;
  var statLessons = document.getElementById('pmStatLessons');
  var statStreak = document.getElementById('pmStatStreak');
  var statQuiz = document.getElementById('pmStatQuiz');
  var statBadges = document.getElementById('pmStatBadges');
  if (statLessons) statLessons.textContent = done + '/' + total;
  if (statStreak) statStreak.textContent = streak + (streak>0?'🔥':'');
  if (statQuiz) statQuiz.textContent = qAvg !== null ? qAvg + '%' : '—';
  if (statBadges) statBadges.textContent = badgeCount;

  // Unit progress
  var unitsEl = document.getElementById('pmUnits');
  if (unitsEl) {
    unitsEl.innerHTML = UNITS.map(function(u, i) {
      var unitDone = u.lessons.filter(function(l){return completedLessons.has(l.id);}).length;
      var pct = Math.round(unitDone/u.lessons.length*100);
      var colour = UNIT_COLOURS[i] || '#9b1844';
      return '<div class="pm-unit-row">' +
        '<div class="pm-unit-dot" style="background:'+colour+'"></div>' +
        '<div class="pm-unit-label">'+u.icon+' '+u.title+'</div>' +
        '<div class="pm-unit-bar-track"><div class="pm-unit-bar-fill" style="width:'+pct+'%;background:'+colour+'"></div></div>' +
        '<div class="pm-unit-pct">'+pct+'%</div>' +
      '</div>';
    }).join('');
  }

  // Badges
  var badgesEl = document.getElementById('pmBadges');
  if (badgesEl && typeof BADGE_DEFINITIONS !== 'undefined') {
    var earnedBadges = (typeof loadBadges === 'function') ? loadBadges() : {};
    badgesEl.innerHTML = BADGE_DEFINITIONS.map(function(b) {
      var isEarned = !!earnedBadges[b.id];
      return '<div class="pm-badge-chip ' + (isEarned ? 'earned' : 'locked') + '" title="' + (isEarned ? 'Earned' : 'Locked') + '">' +
        b.icon + ' ' + b.name +
      '</div>';
    }).join('');
  }

  // Ratings
  var ratingsEl = document.getElementById('pmRatings');
  var ratingsTitle = document.getElementById('pmRatingsTitle');
  if (ratingsEl) {
    var ratingEntries = Object.entries(lessonRatings);
    if (ratingsTitle) ratingsTitle.style.display = ratingEntries.length ? '' : 'none';
    ratingsEl.innerHTML = ratingEntries.map(function(entry) {
      var lid = parseInt(entry[0]), val = entry[1];
      var found = findLesson(lid);
      var title = found ? 'L' + lessonNum(lid) + ': ' + found.lesson.title : 'Lesson ' + lid;
      return '<span class="pm-rating-pill pm-rating-' + val + '" onclick="closeProfileModal();openLesson(' + lid + ')" style="cursor:pointer" title="Click to open">' +
        (val==='up'?'👍':'👎') + ' ' + title +
      '</span>';
    }).join('');
  }

  // Avatar picker grid
  pmBuildAvatarGrid(savedAvatar);
}

function pmBuildAvatarGrid(current) {
  var grid = document.getElementById('pmAvatarGrid');
  if (!grid) return;
  grid.innerHTML = PM_AVATARS.map(function(emoji) {
    return '<button class="pm-avatar-opt' + (emoji===current?' selected':'') + '" onclick="pmSelectAvatar(\'' + emoji + '\')">' + emoji + '</button>';
  }).join('');
}

function openAvatarPicker() {
  var picker = document.getElementById('pmAvatarPicker');
  if (picker) picker.style.display = picker.style.display === 'none' ? 'block' : 'none';
}

function pmSelectAvatar(emoji) {
  localStorage.setItem('di_avatar', emoji);
  var avatarEl = document.getElementById('pmAvatar');
  var chipAvatar = document.getElementById('userAvatarChip');
  if (avatarEl) avatarEl.textContent = emoji;
  if (chipAvatar) chipAvatar.textContent = emoji;
  var picker = document.getElementById('pmAvatarPicker');
  if (picker) picker.style.display = 'none';
  pmBuildAvatarGrid(emoji);
}

function pmSaveName(val) {
  if (val.trim()) {
    localStorage.setItem('di_display_name', val.trim());
    var nameEl = document.getElementById('userDisplayName');
    if (nameEl) nameEl.textContent = val.trim();
  }
}

/* ── Class leaderboard — opt-in, weekly XP ───────────
   Opt-in is stored locally at di_leaderboard_opt_in and
   mirrored into progress.data.leaderboard_opt_in on sync,
   so the reader (anyone else viewing the leaderboard) can
   filter to consenting pupils. */
function pmInitLeaderboardToggle() {
  var cb = document.getElementById('pmLeaderboardOpt');
  if (!cb) return;
  cb.checked = localStorage.getItem('di_leaderboard_opt_in') === '1';
}
function pmToggleLeaderboard(on) {
  try { localStorage.setItem('di_leaderboard_opt_in', on ? '1' : '0'); } catch(e) {}
  // Mirror the flag into progress.data via a sync.
  if (typeof scheduleSync === 'function') scheduleSync();
}

/* Weekly XP baseline — stored as {monday: 'YYYY-MM-DD', xpAtStart: N}.
   Resets whenever the current Monday differs from stored monday. */
function getWeeklyXPBaseline() {
  var now = new Date();
  var day = (now.getUTCDay() + 6) % 7; // 0 = Monday
  var monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - day));
  var mondayStr = monday.toISOString().slice(0, 10);
  var stored = safeParse('di_xp_week_start', null);
  var currentXP = (loadXP && loadXP().total) || 0;
  if (!stored || stored.monday !== mondayStr) {
    stored = { monday: mondayStr, xpAtStart: currentXP };
    try { localStorage.setItem('di_xp_week_start', JSON.stringify(stored)); } catch(e) {}
  }
  return stored;
}
function weeklyXPGain() {
  var base = getWeeklyXPBaseline();
  var currentXP = (loadXP && loadXP().total) || 0;
  return Math.max(0, currentXP - (base.xpAtStart || 0));
}

function renderLeaderboard() {
  var list = document.getElementById('leaderboardList');
  if (!list) return;
  var panel = document.getElementById('leaderboardPanel');
  list.innerHTML = '<div class="lb-empty">Loading leaderboard…</div>';
  if (typeof _sb === 'undefined' || !_sb || typeof _currentUser === 'undefined' || !_currentUser) {
    list.innerHTML = '<div class="lb-empty">Sign in to see the class leaderboard. It\'s opt-in on both sides — you only appear if you turn it on in your profile, and you only see classmates who\'ve turned it on too.</div>';
    return;
  }
  _sb.from('profiles').select('user_id, display_name').then(function(profRes) {
    _sb.from('progress').select('user_id, data').then(function(progRes) {
      if (progRes.error || profRes.error) {
        list.innerHTML = '<div class="lb-empty">Couldn\'t load leaderboard. ' + ((progRes.error || profRes.error).message || '') + '</div>';
        return;
      }
      var names = {};
      (profRes.data || []).forEach(function(p) { names[p.user_id] = p.display_name || '(no name)'; });
      var baseline = getWeeklyXPBaseline();
      var rows = (progRes.data || [])
        .filter(function(r) { return r.data && r.data.leaderboard_opt_in === true && r.data.xp && typeof r.data.xp.total === 'number'; })
        .map(function(r) {
          var ws = r.data.xp_week_start || {};
          var weekXP = Math.max(0, (r.data.xp.total || 0) - (ws.monday === baseline.monday ? (ws.xpAtStart || 0) : (r.data.xp.total || 0)));
          return { userId: r.user_id, name: names[r.user_id] || '(no name)', weekXP: weekXP, totalXP: r.data.xp.total };
        })
        .filter(function(r) { return r.weekXP >= 0; })
        .sort(function(a, b) { return b.weekXP - a.weekXP; })
        .slice(0, 10);
      if (!rows.length) {
        list.innerHTML = '<div class="lb-empty">No one is on the leaderboard yet this week. Be first — opt in from your profile.</div>';
        return;
      }
      list.innerHTML = rows.map(function(r, i) {
        var rank = i + 1;
        var rankClass = 'lb-rank' + (rank <= 3 ? ' lb-rank-' + rank : '');
        var medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank;
        var mine = r.userId === (_currentUser && _currentUser.id) ? ' lb-me' : '';
        return '<div class="lb-row' + mine + '">' +
          '<span class="' + rankClass + '">' + medal + '</span>' +
          '<span class="lb-name">' + String(r.name).replace(/[<>&"']/g, '') + '</span>' +
          '<span class="lb-xp">+' + r.weekXP + ' XP</span>' +
        '</div>';
      }).join('');
    });
  });
}
function refreshLeaderboard() { renderLeaderboard(); }

/* ── Parent/governor summary — generates a shareable read-only
   snapshot URL. No scores, no answers, no notes — just which
   lessons they worked on this week, streak, and overall %. */
function pmGenerateFamilyLink() {
  var now = new Date();
  // Determine last Monday 00:00 UTC
  var day = (now.getUTCDay() + 6) % 7;
  var mondayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - day)).toISOString().slice(0, 10);

  // Gather lesson titles completed >= Monday
  var dates = safeParse(COMPLETION_DATES_KEY, {});
  var recentIds = Object.keys(dates).filter(function(id) {
    return dates[id] && dates[id] >= mondayStart;
  });
  // Also include Removes completions from di_gcse_completed_at
  var removesDates = safeParse('di_gcse_completed_at', {});
  Object.keys(removesDates).forEach(function(id) {
    if (removesDates[id] && removesDates[id] >= mondayStart) recentIds.push(id);
  });

  // Map ids → titles (try AEP UNITS first, then Removes GCSE_UNITS if loaded)
  var idToTitle = {};
  try { UNITS.forEach(function(u) { u.lessons.forEach(function(l) { idToTitle[l.id] = l.title; }); }); } catch(e) {}
  try { if (typeof GCSE_UNITS !== 'undefined') GCSE_UNITS.forEach(function(u) { u.lessons.forEach(function(l) { idToTitle[l.id] = l.title; }); }); } catch(e) {}
  var thisWeekTitles = recentIds.map(function(id) { return idToTitle[id] || ('Lesson ' + id); });

  var total = 0;
  try { UNITS.forEach(function(u) { total += u.lessons.length; }); } catch(e) { total = 59; }
  var pct = total ? Math.round(completedLessons.size / total * 100) : 0;

  var name = localStorage.getItem('di_display_name') || localStorage.getItem('gs_cert_name') || 'Pupil';

  var snap = {
    name: name,
    trackLabel: 'AI and Digital Innovation AEP',
    thisWeekTitles: thisWeekTitles,
    streak: getStreak(),
    pct: pct,
    generatedAt: new Date().toISOString()
  };

  // Base64url encode
  var json = JSON.stringify(snap);
  var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  var url = window.location.href.replace(/[?#].*$/, '').replace(/index\.html?$/, '') + 'family.html?s=' + b64;

  // Copy to clipboard with a small status swap on the button
  var btn = document.getElementById('pmFamilyBtn');
  var done = function(msg) {
    if (!btn) return;
    var old = btn.textContent;
    btn.textContent = msg;
    setTimeout(function() { btn.textContent = old; }, 2200);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(function() { done('✓ Link copied — send it to your parent/governor'); }).catch(function() { done('Copy failed — try again'); });
  } else {
    var ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done('✓ Link copied'); } catch(e) { done('Copy failed'); }
    document.body.removeChild(ta);
  }
}

/* ── Notes Panel ───────────────────────────────── */
var notesPanelOpen = false;
function loadLessonNotes(lessonId) {
  return localStorage.getItem('di_notes_' + lessonId) || '';
}
function saveLessonNotes(lessonId, text) {
  localStorage.setItem('di_notes_' + lessonId, text);
}
function toggleNotesPanel() {
  notesPanelOpen = !notesPanelOpen;
  var panel = document.getElementById('notesPanel');
  var btn = document.getElementById('notesToggle');
  if (!panel) return;
  panel.style.display = notesPanelOpen ? 'flex' : 'none';
  if (btn) btn.classList.toggle('active', notesPanelOpen);
  if (notesPanelOpen && currentLessonId) {
    var ta = document.getElementById('notesPanelText');
    if (ta) {
      ta.value = loadLessonNotes(currentLessonId);
      var saveTimer = null;
      ta.oninput = function() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function() {
          saveLessonNotes(currentLessonId, ta.value);
          var ind = document.getElementById('notesSavedIndicator');
          if (ind) { ind.style.display = 'inline'; setTimeout(function(){ ind.style.display = 'none'; }, 1500); }
        }, 500);
      };
    }
  }
}

/* ── Spaced Repetition ─────────────────────────── */
function getQuizDueList() {
  var due = [];
  var today = new Date();
  Object.keys(quizScores).forEach(function(lid) {
    var score = quizScores[lid];
    var daysSince = (today - new Date(score.date)) / 86400000;
    if (!score.correct || daysSince >= 7) {
      var found = findLesson(parseInt(lid));
      if (found) due.push({ id: parseInt(lid), title: found.lesson.title, correct: score.correct, daysSince: Math.floor(daysSince) });
    }
  });
  return due;
}
/* ── Spaced Review Queue ────────────────────────── */
function renderSpacedReviewQueue() {
  var el = document.getElementById('spacedReviewSection');
  if (!el) return;
  var due = getSpacedReviewDue();
  if (!due.length) {
    if (completedLessons.size === 0) { el.style.display = 'none'; return; }
    // Some lessons completed but nothing due — show a caught-up state
    el.style.display = 'block';
    el.innerHTML =
      '<div class="srq-header">' +
        '<span class="srq-title">📅 Spaced Review</span>' +
        '<span class="srq-sub">Nothing due right now — great work keeping up!</span>' +
      '</div>' +
      '<div class="srq-empty">✓ You\'re all caught up. Check back after studying more lessons.</div>';
    return;
  }
  el.style.display = 'block';
  el.innerHTML =
    '<div class="srq-header">' +
      '<span class="srq-title">📅 Due for Review</span>' +
      '<span class="srq-sub">' + due.length + ' lesson' + (due.length === 1 ? '' : 's') + ' — revisit to strengthen your memory</span>' +
    '</div>' +
    '<div class="srq-list">' +
    due.slice(0, 5).map(function(d) {
      return '<button class="srq-item" onclick="openLesson(' + d.id + ')">' +
        '<span class="srq-lesson-title">L' + d.id + ': ' + d.title + '</span>' +
        '<span class="srq-days">' + d.daysSince + 'd ago</span>' +
        '<span class="srq-go">Review →</span>' +
      '</button>';
    }).join('') +
    (due.length > 5 ? '<div class="srq-more">+' + (due.length - 5) + ' more — go to My Progress to see all</div>' : '') +
    '</div>';
}

function updateReviewDueBadge() {
  var el = document.getElementById('heroReviewDue');
  if (!el) return;
  var due = getQuizDueList();
  if (due.length === 0) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.innerHTML = '<span class="review-due-badge" onclick="startQuickQuizDueOnly()">📅 ' + due.length + ' quiz' + (due.length === 1 ? '' : 'zes') + ' due for review — tap to practice</span>';
}
function startQuickQuizDueOnly() {
  var due = getQuizDueList();
  if (due.length === 0) return;
  quickQuizQuestions = [];
  var dueIds = due.map(function(d) { return d.id; });
  UNITS.forEach(function(u) {
    u.lessons.forEach(function(l) {
      if (!dueIds.includes(l.id)) return;
      var slides = getLessonSlides(l.id, l, u);
      slides.forEach(function(slide) {
        if (slide.type === 'quiz') quickQuizQuestions.push({ lessonId: l.id, lessonTitle: l.title, unitTitle: u.title, slide: slide });
      });
      // Also pull from QUIZ_BANK
      if (typeof QUIZ_BANK !== 'undefined' && QUIZ_BANK[l.id]) {
        QUIZ_BANK[l.id].forEach(function(q) {
          quickQuizQuestions.push({ lessonId: l.id, lessonTitle: l.title, unitTitle: u.title, slide: { type:'quiz', question: q.question, options: q.options, correct: q.correct, explanation: q.explanation } });
        });
      }
    });
  });
  quickQuizIndex = 0; quickQuizScore = 0;
  renderQuickQuizSlide();
  document.getElementById('quickQuizModal').classList.add('open');
}

/* ── Viva Practice Mode ────────────────────────── */
var VIVA_QUESTIONS = [
  // Your Project
  { cat:'project', q:"Walk me through how your project works from the user's perspective.", hint:"Start with the problem, then describe the user journey step by step." },
  { cat:'project', q:"What problem were you trying to solve, and how do you know it was a real problem?", hint:"Evidence of need: interviews, statistics, personal experience. Avoid 'I thought it would be useful.'" },
  { cat:'project', q:"Why did you choose this approach rather than an alternative?", hint:"Name at least one alternative you considered and explain why you rejected it." },
  { cat:'project', q:"What is the single most technically interesting decision you made, and why?", hint:"Focus on a decision with real trade-offs — not just 'I used GPT-4 because it's the best.'" },
  { cat:'project', q:"If you had twice as much time, what would you add first?", hint:"Shows self-awareness. Prioritise by user impact, not technical interest." },
  // Ethics
  { cat:'ethics', q:"What is the biggest ethical risk your project creates? What did you do about it?", hint:"Be specific. Vague answers ('privacy could be a concern') score lower than named risks with named mitigations." },
  { cat:'ethics', q:"Who could be harmed by your project — directly or indirectly?", hint:"Think beyond primary users: third parties, marginalised groups, people who didn't consent to be affected." },
  { cat:'ethics', q:"How does your project handle user data? Did you consider privacy by design?", hint:"Data minimisation, purpose limitation, user control. What data do you collect and why is each piece necessary?" },
  { cat:'ethics', q:"Could your project produce biased outputs? How did you test for this?", hint:"Bias can come from training data, prompt design, or the framing of the problem itself. Be specific about your testing approach." },
  { cat:'ethics', q:"If your project was deployed at scale to millions of users, what new risks would emerge?", hint:"Scale changes everything: misuse, adversarial inputs, societal effects, environmental cost." },
  // Technical
  { cat:'technical', q:"Why did you choose the AI tools and models you used? What alternatives did you consider?", hint:"Evaluate on: capability, cost, privacy, ethics of the provider, terms of service." },
  { cat:'technical', q:"Show me your most important prompt. Why is it structured the way it is?", hint:"Reference the PTFC framework. Explain each element and what happens when you remove it." },
  { cat:'technical', q:"What was the hardest problem you encountered? How did you solve it?", hint:"Process matters: what did you try first? What failed? How did failure lead to the solution?" },
  { cat:'technical', q:"How did you test that your system works as intended?", hint:"Systematic testing vs. ad hoc testing. Edge cases. What would cause it to fail?" },
  { cat:'technical', q:"What assumptions did you make that turned out to be wrong?", hint:"Intellectual honesty here is valued. Everyone makes wrong assumptions — the skill is recognising and adapting." },
  // Reflection
  { cat:'reflection', q:"What is the most important thing you learned — not about AI, but about yourself as a learner?", hint:"Avoid generic answers. The examiner wants specificity: a moment, a realisation, a changed behaviour." },
  { cat:'reflection', q:"What would you do completely differently if you started again?", hint:"Distinguish process improvements (how you worked) from product improvements (what you built)." },
  { cat:'reflection', q:"How has this project changed how you think about AI?", hint:"Contrast your view at the start of the course with your view now. What evidence changed your mind?" },
  { cat:'reflection', q:"What do you know now that you wish you had known at the start of the project?", hint:"Technical knowledge, process knowledge, or self-knowledge — any of these count." },
  // Wider Course
  { cat:'wider', q:"Which lesson from the course was most useful when building your project? Why?", hint:"Be specific about which concepts from that lesson you applied and where." },
  { cat:'wider', q:"How does your project relate to the AI regulation landscape we studied?", hint:"EU AI Act risk classification, UK and US approaches. Where would your project sit on the risk spectrum?" },
  { cat:'wider', q:"Does your project raise questions about human oversight? Where is the human in the loop?", hint:"Human-in/on/out-of-the-loop. Could your project cause harm without human review at a critical step?" },
  { cat:'wider', q:"If you were writing the policy that governed use of your own project, what would it say?", hint:"Acceptable use, prohibited uses, data retention, oversight requirements. Be specific." }
];
var VIVA_CATEGORY_LABELS = { project:'Your Project', ethics:'Ethical Analysis', technical:'Technical & Design', reflection:'Reflection & Learning', wider:'Wider Course', all:'All Questions' };

var _vivaQueue = [];
var _vivaIndex = 0;
var _vivaScores = {};
var _vivaFilter = 'all';

function openVivaPractice() {
  _vivaFilter = 'all';
  document.querySelectorAll('.viva-filter-btn').forEach(function(b) { b.classList.toggle('active', b.getAttribute('onclick').includes("'all'")); });
  startVivaSession();
  document.getElementById('vivaPracticeModal').classList.add('open');
}
function closeVivaPractice() { document.getElementById('vivaPracticeModal').classList.remove('open'); }

function startVivaSession() {
  _vivaScores = {};
  _vivaIndex = 0;
  var filtered = _vivaFilter === 'all' ? VIVA_QUESTIONS : VIVA_QUESTIONS.filter(function(q) { return q.cat === _vivaFilter; });
  // Shuffle
  _vivaQueue = filtered.slice().sort(function() { return Math.random() - 0.5; });
  document.getElementById('vivaDoneMsg').style.display = 'none';
  document.getElementById('vivaCard').style.display = 'block';
  document.querySelectorAll('.viva-rate-btn').forEach(function(b) { b.style.display = 'inline-flex'; });
  document.querySelector('.viva-instructions').style.display = 'block';
  renderVivaCard();
  updateVivaScoreDisplay();
}

function renderVivaCard() {
  var q = _vivaQueue[_vivaIndex];
  if (!q) return;
  document.getElementById('vivaCat').textContent = VIVA_CATEGORY_LABELS[q.cat] || q.cat;
  document.getElementById('vivaQuestion').textContent = q.q;
  var hintEl = document.getElementById('vivaHint');
  hintEl.textContent = q.hint;
  hintEl.style.display = 'none';
  document.getElementById('vivaHintBtn').textContent = '💡 Show prompt';
  var pct = Math.round(_vivaIndex / _vivaQueue.length * 100);
  document.getElementById('vivaProgressFill').style.width = pct + '%';
  document.getElementById('vivaProgressLabel').textContent = 'Question ' + (_vivaIndex + 1) + ' of ' + _vivaQueue.length;
}

function toggleVivaHint() {
  var h = document.getElementById('vivaHint');
  var visible = h.style.display !== 'none';
  h.style.display = visible ? 'none' : 'block';
  document.getElementById('vivaHintBtn').textContent = visible ? '💡 Show prompt' : '💡 Hide prompt';
}

function rateViva(rating) {
  var q = _vivaQueue[_vivaIndex];
  if (q) _vivaScores[_vivaIndex] = rating;
  _vivaIndex++;
  if (_vivaIndex >= _vivaQueue.length) { showVivaDone(); return; }
  renderVivaCard();
  updateVivaScoreDisplay();
}

function updateVivaScoreDisplay() {
  var vals = Object.values(_vivaScores);
  document.getElementById('vivaScoreGreen').textContent = vals.filter(function(v) { return v === 'green'; }).length + ' Confident';
  document.getElementById('vivaScoreAmber').textContent = vals.filter(function(v) { return v === 'amber'; }).length + ' Unsure';
  document.getElementById('vivaScoreRed').textContent   = vals.filter(function(v) { return v === 'red';   }).length + ' Struggling';
}

function showVivaDone() {
  document.getElementById('vivaProgressFill').style.width = '100%';
  document.getElementById('vivaProgressLabel').textContent = 'Complete!';
  document.getElementById('vivaCard').style.display = 'none';
  document.querySelectorAll('.viva-rate-btn').forEach(function(b) { b.style.display = 'none'; });
  document.querySelector('.viva-instructions').style.display = 'none';
  var vals = Object.values(_vivaScores);
  var green = vals.filter(function(v) { return v === 'green'; }).length;
  var amber = vals.filter(function(v) { return v === 'amber'; }).length;
  var red   = vals.filter(function(v) { return v === 'red';   }).length;
  document.getElementById('vivaDoneSummary').innerHTML =
    '<strong>' + green + '</strong> confident &nbsp;·&nbsp; <strong>' + amber + '</strong> getting there &nbsp;·&nbsp; <strong>' + red + '</strong> need work';
  document.getElementById('vivaDoneMsg').style.display = 'block';
  updateVivaScoreDisplay();
}

function restartViva() { startVivaSession(); }

function reviewVivaWeak() {
  // Only review questions rated 'red'
  var weak = _vivaQueue.filter(function(_, i) { return _vivaScores[i] === 'red'; });
  if (!weak.length) { alert('No struggling questions to review — great work!'); return; }
  _vivaQueue = weak;
  _vivaScores = {};
  _vivaIndex = 0;
  document.getElementById('vivaDoneMsg').style.display = 'none';
  document.getElementById('vivaCard').style.display = 'block';
  document.querySelectorAll('.viva-rate-btn').forEach(function(b) { b.style.display = 'inline-flex'; });
  document.querySelector('.viva-instructions').style.display = 'block';
  renderVivaCard();
  updateVivaScoreDisplay();
}

function setVivaFilter(filter) {
  _vivaFilter = filter;
  document.querySelectorAll('.viva-filter-btn').forEach(function(b) {
    b.classList.toggle('active', b.getAttribute('onclick').includes("'" + filter + "'"));
  });
  startVivaSession();
}

/* ── Assessment Mode ───────────────────────────── */
var assessmentUnitIdx = null;
var assessmentQuestions = [];
var assessmentIdx = 0;
var assessmentScore = 0;
var assessmentTimer = null;
var assessmentTimeLeft = 0;
var assessmentWrong = [];

function openAssessment() {
  assessmentUnitIdx = null;
  var unitCards = UNITS.map(function(u, i) {
    var quizCount = 0;
    u.lessons.forEach(function(l) {
      var slides = getLessonSlides(l.id, l, u);
      slides.forEach(function(s) { if (s.type === 'quiz') quizCount++; });
      if (typeof QUIZ_BANK !== 'undefined' && QUIZ_BANK[l.id]) quizCount += QUIZ_BANK[l.id].length;
    });
    var mins = Math.round(quizCount * 30 / 60);
    return '<div class="au-card" onclick="startAssessment(' + i + ')">' +
      '<div class="au-icon">' + u.icon + '</div>' +
      '<div class="au-title">Unit ' + (i+1) + ': ' + u.title + '</div>' +
      '<div class="au-count">' + quizCount + ' questions · ~' + mins + ' min</div>' +
    '</div>';
  }).join('');
  document.getElementById('assessmentBody').innerHTML =
    '<h2 style="margin-bottom:8px">🎯 Unit Assessment</h2>' +
    '<p style="color:var(--text-dim);font-size:.9rem;margin-bottom:16px">Choose a unit to test yourself. 30 seconds per question. No peeking!</p>' +
    '<div class="assessment-unit-grid">' + unitCards + '</div>';
  document.getElementById('assessmentModal').classList.add('open');
}
function closeAssessment() {
  if (assessmentTimer) clearInterval(assessmentTimer);
  document.getElementById('assessmentModal').classList.remove('open');
}
function startAssessment(unitIdx) {
  assessmentUnitIdx = unitIdx;
  var u = UNITS[unitIdx];
  assessmentQuestions = [];
  u.lessons.forEach(function(l) {
    var slides = getLessonSlides(l.id, l, u);
    slides.forEach(function(s) {
      if (s.type === 'quiz') assessmentQuestions.push({ lessonId: l.id, lessonTitle: l.title, slide: s });
    });
    // Add extra questions from QUIZ_BANK if available
    if (typeof QUIZ_BANK !== 'undefined' && QUIZ_BANK[l.id]) {
      QUIZ_BANK[l.id].forEach(function(q) {
        assessmentQuestions.push({ lessonId: l.id, lessonTitle: l.title, slide: { type:'quiz', question: q.question, options: q.options, correct: q.correct, explanation: q.explanation } });
      });
    }
  });
  assessmentIdx = 0; assessmentScore = 0; assessmentWrong = [];
  renderAssessmentQuestion();
}
function renderAssessmentQuestion() {
  if (assessmentIdx >= assessmentQuestions.length) { showAssessmentResults(); return; }
  var q = assessmentQuestions[assessmentIdx];
  var slide = q.slide;
  assessmentTimeLeft = 30;
  if (assessmentTimer) clearInterval(assessmentTimer);
  assessmentTimer = setInterval(function() {
    assessmentTimeLeft--;
    var timerEl = document.getElementById('assessTimer');
    if (timerEl) {
      timerEl.textContent = assessmentTimeLeft + 's';
      timerEl.className = 'assessment-timer' + (assessmentTimeLeft <= 5 ? ' danger' : assessmentTimeLeft <= 10 ? ' warning' : '');
    }
    if (assessmentTimeLeft <= 0) { clearInterval(assessmentTimer); autoFailAssessment(slide.correct, q); }
  }, 1000);
  var optHtml = slide.options.map(function(opt, i) {
    return '<button class="quiz-option" data-idx="' + i + '" onclick="answerAssessment(this,' + slide.correct + ',' + i + ')">' +
      '<span class="quiz-option-letter">' + String.fromCharCode(65+i) + '</span>' +
      '<span class="quiz-option-text">' + opt + '</span>' +
    '</button>';
  }).join('');
  document.getElementById('assessmentBody').innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<span style="font-size:.8rem;color:var(--text-dim)">Q' + (assessmentIdx+1) + '/' + assessmentQuestions.length + ' &bull; ' + UNITS[assessmentUnitIdx].title + '</span>' +
      '<span class="assessment-timer" id="assessTimer">30s</span>' +
    '</div>' +
    '<div class="lv-progress-track" style="margin-bottom:16px"><div class="lv-progress-fill" style="width:' + ((assessmentIdx/assessmentQuestions.length)*100) + '%"></div></div>' +
    '<div style="font-size:.75rem;color:var(--primary-light);margin-bottom:8px">L' + q.lessonId + ': ' + q.lessonTitle + '</div>' +
    '<div class="qq-question">' + slide.question + '</div>' +
    '<div class="quiz-options" id="assessOptions">' + optHtml + '</div>' +
    '<div class="quiz-explanation" id="assessExplanation" style="display:none"><strong>Explanation:</strong> ' + slide.explanation + '</div>' +
    '<div id="assessNextBtn" style="display:none;margin-top:16px;text-align:right"><button class="btn btn-primary" onclick="nextAssessment()">Next →</button></div>';
}
function answerAssessment(btn, correctIdx, chosen) {
  var container = document.getElementById('assessOptions');
  if (!container || container.classList.contains('quiz-answered')) return;
  if (assessmentTimer) clearInterval(assessmentTimer);
  container.classList.add('quiz-answered');
  var isCorrect = chosen === correctIdx;
  if (isCorrect) assessmentScore++;
  else assessmentWrong.push(assessmentQuestions[assessmentIdx]);
  container.querySelectorAll('.quiz-option').forEach(function(b) {
    var idx = parseInt(b.dataset.idx);
    if (idx === correctIdx) b.classList.add('quiz-correct');
    if (idx === chosen && !isCorrect) b.classList.add('quiz-wrong');
  });
  document.getElementById('assessExplanation').style.display = 'block';
  document.getElementById('assessNextBtn').style.display = 'block';
}
function autoFailAssessment(correctIdx, q) {
  assessmentWrong.push(q);
  var container = document.getElementById('assessOptions');
  if (container) {
    container.classList.add('quiz-answered');
    container.querySelectorAll('.quiz-option').forEach(function(b) {
      if (parseInt(b.dataset.idx) === correctIdx) b.classList.add('quiz-correct');
    });
  }
  var exp = document.getElementById('assessExplanation');
  if (exp) exp.style.display = 'block';
  var nb = document.getElementById('assessNextBtn');
  if (nb) nb.style.display = 'block';
}
function nextAssessment() { assessmentIdx++; renderAssessmentQuestion(); }
function showAssessmentResults() {
  if (assessmentTimer) clearInterval(assessmentTimer);
  var pct = Math.round(assessmentScore / assessmentQuestions.length * 100);
  var grade = pct >= 80 ? '🏆 Distinction' : pct >= 60 ? '✅ Merit' : pct >= 40 ? '📚 Pass' : '🔄 More revision needed';
  var wrongItems = assessmentWrong.length > 0
    ? '<div class="ar-wrong-list"><h4 style="font-size:.9rem;margin-bottom:8px">Review these questions:</h4>' +
        assessmentWrong.map(function(q) {
          return '<div class="ar-wrong-item" onclick="closeAssessment();setTimeout(function(){openLesson(' + q.lessonId + ')},200)">L' + q.lessonId + ': ' + q.lessonTitle + '</div>';
        }).join('') +
      '</div>'
    : '<p style="color:var(--success);margin-top:12px">🎉 Perfect score! No questions to review.</p>';
  document.getElementById('assessmentBody').innerHTML =
    '<h2 style="margin-bottom:4px">Results — Unit ' + (assessmentUnitIdx+1) + '</h2>' +
    '<p style="color:var(--text-dim);font-size:.88rem;margin-bottom:16px">' + UNITS[assessmentUnitIdx].title + '</p>' +
    '<div class="assessment-results-grid">' +
      '<div class="ar-stat"><div class="ar-num">' + assessmentScore + '/' + assessmentQuestions.length + '</div><div class="ar-label">Score</div></div>' +
      '<div class="ar-stat"><div class="ar-num">' + pct + '%</div><div class="ar-label">Percentage</div></div>' +
      '<div class="ar-stat"><div class="ar-num" style="font-size:1rem">' + grade.split(' ').slice(1).join(' ') + '</div><div class="ar-label">Grade</div></div>' +
    '</div>' +
    wrongItems +
    '<div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">' +
      '<button class="btn btn-primary" onclick="startAssessment(' + assessmentUnitIdx + ')">Retry This Unit</button>' +
      '<button class="btn btn-secondary" onclick="openAssessment()">Change Unit</button>' +
      '<button class="btn btn-secondary" onclick="closeAssessment()">Close</button>' +
    '</div>';
}

/* ── Milestone Celebrations ────────────────────── */
function checkMilestone() {
  var total = UNITS.reduce(function(s,u){ return s+u.lessons.length; }, 0);
  var done = completedLessons.size;
  var pct = done / total;
  var milestones = [
    { threshold: 0.25, emoji: '🌱', msg: '25% Complete!', sub: 'A quarter of the way through. You\'re building real momentum.' },
    { threshold: 0.50, emoji: '⚡', msg: 'Halfway There!', sub: 'You\'ve completed ' + done + ' of ' + total + ' lessons. The hard work is paying off.' },
    { threshold: 0.75, emoji: '🚀', msg: '75% Done!', sub: 'Three-quarters complete. The finish line is in sight.' },
    { threshold: 1.00, emoji: '🏆', msg: 'Course Complete!', sub: 'You\'ve finished all ' + total + ' lessons. Absolutely outstanding.' }
  ];
  var seen = JSON.parse(localStorage.getItem('di_milestones') || '[]');
  milestones.forEach(function(m) {
    if (pct >= m.threshold && !seen.includes(m.threshold)) {
      seen.push(m.threshold);
      localStorage.setItem('di_milestones', JSON.stringify(seen));
      showMilestoneCelebration(m);
    }
  });
}
function showMilestoneCelebration(m) {
  var total = UNITS.reduce(function(s,u){ return s+u.lessons.length; }, 0);
  var done = completedLessons.size;
  document.getElementById('milestoneBody').innerHTML =
    '<span class="milestone-emoji">' + m.emoji + '</span>' +
    '<div class="milestone-pct">' + Math.round(done/total*100) + '%</div>' +
    '<div class="milestone-msg">' + m.msg + '</div>' +
    '<div class="milestone-sub">' + m.sub + '</div>' +
    '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
      '<button class="btn btn-primary" onclick="closeMilestone()">Keep Going! →</button>' +
    '</div>';
  document.getElementById('milestoneModal').classList.add('open');
  launchConfetti();
}
function closeMilestone() { document.getElementById('milestoneModal').classList.remove('open'); }

/* ── Revision Card Print ───────────────────────── */
function printRevisionCard(lessonId) {
  var found = findLesson(lessonId);
  if (!found) return;
  var lesson = found.lesson;
  var unit = found.unit;
  var slides = getLessonSlides(lessonId, lesson, unit);
  var hookSlide = slides.find(function(s){ return s.type === 'hook'; });
  var quizSlide = slides.find(function(s){ return s.type === 'quiz'; });
  var summarySlide = slides.find(function(s){ return s.type === 'summary'; });
  var summaryPoints = summarySlide ? summarySlide.points.map(function(p){ return '<li>' + (p.label || p.text) + '</li>'; }).join('') : '';
  var notes = loadLessonNotes(lessonId);
  var html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Revision Card — L' + lessonId + '</title>' +
    '<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:system-ui,sans-serif;font-size:13px;color:#0f172a}' +
    '.card{width:148mm;min-height:105mm;border:2px solid #9b1844;border-radius:8px;padding:14px;page-break-inside:avoid}' +
    '.card-header{background:#9b1844;color:#fff;padding:8px 12px;margin:-14px -14px 10px;border-radius:6px 6px 0 0}' +
    '.card-title{font-size:1rem;font-weight:800}.card-sub{font-size:.75rem;opacity:.8}' +
    'ul{padding-left:16px;margin:6px 0}li{margin:3px 0;line-height:1.4}' +
    '.quiz-box{background:#f0f4ff;border-left:3px solid #9b1844;padding:8px;margin-top:10px;border-radius:4px}' +
    '.notes-box{background:#fefce8;border-left:3px solid #f59e0b;padding:8px;margin-top:10px;border-radius:4px}' +
    'h3{font-size:.8rem;font-weight:700;color:#9b1844;text-transform:uppercase;letter-spacing:.04em;margin:8px 0 4px}' +
    '@media print{body{padding:10mm}.card{border:2px solid #9b1844}}</style></head><body>' +
    '<div class="card"><div class="card-header"><div class="card-title">L' + lessonId + ': ' + lesson.title + '</div>' +
    '<div class="card-sub">Unit ' + (unit.id+1) + ': ' + unit.title + ' &bull; ' + (lesson.difficulty || '') + '</div></div>' +
    (summaryPoints ? '<h3>Key Takeaways</h3><ul>' + summaryPoints + '</ul>' : '') +
    (quizSlide ? '<div class="quiz-box"><h3>Quick Check</h3><strong>Q:</strong> ' + quizSlide.question + '<br><strong>A:</strong> ' + quizSlide.options[quizSlide.correct] + '</div>' : '') +
    (notes ? '<div class="notes-box"><h3>My Notes</h3>' + notes.replace(/\n/g,'<br>') + '</div>' : '') +
    '</div><br><button onclick="window.print()" style="padding:8px 20px;background:#9b1844;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:.9rem">Print Card</button>' +
    '</body></html>';
  var win = window.open('', '_blank');
  if (!win) return;
  win.document.write(html);
  win.document.close();
}

/* ── Recently Viewed ───────────────────────────── */
function loadRecentlyViewed() {
  try { return JSON.parse(localStorage.getItem('di_recent')) || []; }
  catch(e) { return []; }
}
function addToRecentlyViewed(id) {
  var recent = loadRecentlyViewed().filter(function(x) { return x !== id; });
  recent.unshift(id);
  localStorage.setItem('di_recent', JSON.stringify(recent.slice(0, 3)));
}
function renderRecentlyViewed() {
  var recent = loadRecentlyViewed();
  var el = document.getElementById('recentlyViewedSection');
  if (!el) return;
  el.style.display = 'block';
  if (recent.length === 0) {
    el.innerHTML = '<div class="rv-empty">' +
      '<div class="rv-empty-icon">📖</div>' +
      '<div class="rv-empty-msg">No lessons viewed yet.</div>' +
      '<div class="rv-empty-hint">Open a lesson from <button class="rv-empty-link" onclick="showSection(\'units\')">Units</button> to start your journey.</div>' +
    '</div>';
    return;
  }
  var cards = recent.map(function(id) {
    var found = findLesson(id);
    if (!found) return '';
    var done = completedLessons.has(id);
    return '<div class="rv-card" onclick="openLesson(' + id + ')">' +
      '<div class="rv-card-num">Lesson ' + lessonNum(id) + (done ? ' ✓' : '') + '</div>' +
      '<div class="rv-card-title">' + found.lesson.title + '</div>' +
    '</div>';
  }).filter(Boolean).join('');
  el.innerHTML = '<div class="rv-label">Recently Viewed</div><div class="rv-cards">' + cards + '</div>';
}
function updateTimeEstimate() {
  var el = document.getElementById('heroTimeEst');
  if (!el) return;
  var remaining = 0;
  UNITS.forEach(function(u) {
    u.lessons.forEach(function(l) {
      if (!completedLessons.has(l.id)) {
        var slides = getLessonSlides(l.id, l, u);
        remaining += slides.length;
      }
    });
  });
  if (remaining === 0) { el.textContent = '🎉 You\'ve completed the entire course!'; return; }
  var hours = Math.round(remaining * 5 / 60 * 10) / 10;
  el.textContent = '~' + hours + ' hours remaining (' + remaining + ' slides across ' + (UNITS.reduce(function(s,u){return s+u.lessons.filter(function(l){return !completedLessons.has(l.id);}).length;},0)) + ' lessons)';
}

/* ── Confused Slides ───────────────────────────── */
function loadConfused() {
  try { return JSON.parse(localStorage.getItem('di_confused')) || {}; }
  catch(e) { return {}; }
}
function saveConfused(data) { localStorage.setItem('di_confused', JSON.stringify(data)); }
function toggleConfused(lessonId, slideIdx) {
  var confused = loadConfused();
  var key = lessonId + '_' + slideIdx;
  if (confused[key]) delete confused[key];
  else confused[key] = true;
  saveConfused(confused);
  // Update button state
  var btn = document.getElementById('confusedBtn');
  if (btn) btn.classList.toggle('flagged', !!confused[key]);
  // Update course map if open
  var tile = document.querySelector('.cm-lesson[data-id="' + lessonId + '"]');
  if (tile) tile.classList.toggle('confused', isLessonConfused(lessonId));
}
function isLessonConfused(lessonId) {
  var confused = loadConfused();
  return Object.keys(confused).some(function(k) { return k.startsWith(lessonId + '_'); });
}
function isSlideConfused(lessonId, slideIdx) {
  var confused = loadConfused();
  return !!confused[lessonId + '_' + slideIdx];
}
function renderConfusedSection() {
  var el = document.getElementById('confusedSection');
  if (!el) return;
  var confused = loadConfused();
  var keys = Object.keys(confused);
  if (keys.length === 0) { el.innerHTML = ''; return; }
  var cards = keys.map(function(k) {
    var parts = k.split('_');
    var lid = parseInt(parts[0]), sidx = parseInt(parts[1]);
    var found = findLesson(lid);
    if (!found) return '';
    var slides = getLessonSlides(lid, found.lesson, found.unit);
    var slide = slides[sidx];
    var slideLabel = slide ? (slide.type.charAt(0).toUpperCase() + slide.type.slice(1) + ': ' + (slide.title || slide.question || '')) : 'Slide ' + (sidx+1);
    return '<div class="confused-card" onclick="showSection(\'units\');setTimeout(function(){openLesson(' + lid + ');setTimeout(function(){jumpToSlide(' + sidx + ')},300)},150)">' +
      '<div><div class="confused-card-title">L' + lid + ': ' + found.lesson.title + '</div>' +
      '<div class="confused-card-sub">' + slideLabel + '</div></div>' +
      '<span style="font-size:1.2rem">🔖</span>' +
    '</div>';
  }).filter(Boolean).join('');
  el.innerHTML = '<h3>🔖 Flagged for Review (' + keys.length + ')</h3><div class="confused-grid">' + cards + '</div>';
}

/* ── Difficulty Filter ─────────────────────────── */
var currentDiffFilter = null;
function renderDifficultyFilter() {
  var el = document.getElementById('diffFilters');
  if (!el) return;
  var html = '<span class="diff-filter-label">Difficulty:</span>' +
    '<button class="diff-chip' + (!currentDiffFilter ? ' active' : '') + '" onclick="filterByDiff(null)">All</button>' +
    '<button class="diff-chip diff-chip-beginner' + (currentDiffFilter === 'beginner' ? ' active' : '') + '" onclick="filterByDiff(\'beginner\')">Beginner</button>' +
    '<button class="diff-chip diff-chip-intermediate' + (currentDiffFilter === 'intermediate' ? ' active' : '') + '" onclick="filterByDiff(\'intermediate\')">Intermediate</button>' +
    '<button class="diff-chip diff-chip-advanced' + (currentDiffFilter === 'advanced' ? ' active' : '') + '" onclick="filterByDiff(\'advanced\')">Advanced</button>';
  el.innerHTML = html;
}
function filterByDiff(diff) {
  currentDiffFilter = diff;
  if (diff) UNITS.forEach(function(_, i) { openUnits.add(i); });
  renderDifficultyFilter();
  renderUnits();
}

/* ── Quick Quiz ────────────────────────────────── */
var quickQuizQuestions = [];
var quickQuizIndex = 0;
var quickQuizScore = 0;

function startQuickQuiz() {
  // Gather quiz slides from all (not just completed) lessons — more useful for exam prep
  quickQuizQuestions = [];
  UNITS.forEach(function(u) {
    u.lessons.forEach(function(l) {
      var slides = getLessonSlides(l.id, l, u);
      slides.forEach(function(slide) {
        if (slide.type === 'quiz') {
          quickQuizQuestions.push({ lessonId: l.id, lessonTitle: l.title, unitTitle: u.title, slide: slide });
        }
      });
    });
  });
  // Fisher-Yates shuffle
  for (var i = quickQuizQuestions.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = quickQuizQuestions[i]; quickQuizQuestions[i] = quickQuizQuestions[j]; quickQuizQuestions[j] = t;
  }
  quickQuizIndex = 0;
  quickQuizScore = 0;
  renderQuickQuizSlide();
  document.getElementById('quickQuizModal').classList.add('open');
}

function renderQuickQuizSlide() {
  if (quickQuizIndex >= quickQuizQuestions.length) { showQuickQuizResults(); return; }
  var q = quickQuizQuestions[quickQuizIndex];
  var slide = q.slide;
  var optHtml = slide.options.map(function(opt, i) {
    return '<button class="quiz-option" data-idx="' + i + '" onclick="answerQuickQuiz(this,' + slide.correct + ',' + i + ')">' +
      '<span class="quiz-option-letter">' + String.fromCharCode(65 + i) + '</span>' +
      '<span class="quiz-option-text">' + opt + '</span>' +
    '</button>';
  }).join('');
  document.getElementById('qqBody').innerHTML =
    '<div class="qq-source">Lesson ' + lessonNum(q.lessonId) + ': ' + q.lessonTitle + '</div>' +
    '<div class="qq-question">' + slide.question + '</div>' +
    '<div class="quiz-options" id="qqOptions">' + optHtml + '</div>' +
    '<div class="quiz-explanation" id="qqExplanation" style="display:none"><strong>Explanation:</strong> ' + slide.explanation + '</div>' +
    '<div id="qqNextBtn" style="display:none;margin-top:16px;text-align:right">' +
      '<button class="btn btn-primary" onclick="nextQuickQuiz()">' +
        (quickQuizIndex === quickQuizQuestions.length - 1 ? 'See Results' : 'Next →') +
      '</button></div>';
  document.getElementById('qqProgress').textContent = (quickQuizIndex + 1) + ' / ' + quickQuizQuestions.length;
  document.getElementById('qqScore').textContent = 'Score: ' + quickQuizScore + '/' + quickQuizIndex;
}

function answerQuickQuiz(btn, correctIdx, chosen) {
  var container = document.getElementById('qqOptions');
  if (!container || container.classList.contains('quiz-answered')) return;
  container.classList.add('quiz-answered');
  if (chosen === correctIdx) quickQuizScore++;
  container.querySelectorAll('.quiz-option').forEach(function(b) {
    var idx = parseInt(b.dataset.idx);
    if (idx === correctIdx) b.classList.add('quiz-correct');
    if (idx === chosen && chosen !== correctIdx) b.classList.add('quiz-wrong');
  });
  document.getElementById('qqExplanation').style.display = 'block';
  var nb = document.getElementById('qqNextBtn');
  if (nb) { nb.style.display = 'block'; nb.querySelector('button').textContent = quickQuizIndex === quickQuizQuestions.length - 1 ? 'See Results' : 'Next →'; }
  document.getElementById('qqScore').textContent = 'Score: ' + quickQuizScore + '/' + (quickQuizIndex + 1);
}

function nextQuickQuiz() {
  quickQuizIndex++;
  renderQuickQuizSlide();
}

function showQuickQuizResults() {
  var pct = Math.round(quickQuizScore / quickQuizQuestions.length * 100);
  var msg = pct >= 80 ? '🏆 Excellent!' : pct >= 60 ? '👍 Good work' : '📚 Keep revising';
  document.getElementById('qqBody').innerHTML =
    '<div style="text-align:center;padding:32px 16px">' +
      '<div style="font-size:3rem;margin-bottom:12px">' + (pct >= 80 ? '🏆' : pct >= 60 ? '✅' : '📖') + '</div>' +
      '<div style="font-size:1.8rem;font-weight:800;color:var(--primary)">' + quickQuizScore + ' / ' + quickQuizQuestions.length + '</div>' +
      '<div style="font-size:1rem;margin:8px 0;color:var(--text)">' + msg + '</div>' +
      '<div style="color:var(--text-dim);font-size:.9rem;margin-bottom:28px">' + pct + '% correct</div>' +
      '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
        '<button class="btn btn-primary" onclick="startQuickQuiz()">New Random Quiz</button>' +
        '<button class="btn btn-secondary" onclick="closeQuickQuiz()">Close</button>' +
      '</div>' +
    '</div>';
  document.getElementById('qqProgress').textContent = 'Complete!';
  document.getElementById('qqScore').textContent = 'Final: ' + quickQuizScore + '/' + quickQuizQuestions.length;
}

function closeQuickQuiz() {
  document.getElementById('quickQuizModal').classList.remove('open');
}

/* ── Course Map ────────────────────────────────── */
var cmShowDeps = false;
function renderCourseMap() {
  var container = document.getElementById('courseMapContainer');
  if (!container) return;
  container.style.position = 'relative';
  container.innerHTML = UNITS.map(function(unit, idx) {
    var pct = unitProgressPct(unit);
    var tiles = unit.lessons.map(function(l) {
      var done = completedLessons.has(l.id);
      var confused = isLessonConfused(l.id);
      var hasPrereqs = l.prereqs && l.prereqs.length;
      return '<div class="cm-lesson' + (done ? ' done' : '') + (confused ? ' confused' : '') + (hasPrereqs ? ' has-prereqs' : '') + '" data-id="' + l.id + '" onclick="showSection(\'units\');setTimeout(function(){openLesson(' + l.id + ')},150)" title="' + l.title + (hasPrereqs ? ' (requires L' + l.prereqs.map(lessonNum).join(', L') + ')' : '') + '">' +
        '<div class="cm-lesson-num">Lesson ' + lessonNum(l.id) + '</div>' +
        '<div class="cm-lesson-title">' + l.title + '</div>' +
        '<div class="cm-lesson-diff">' + diffBadge(l.difficulty) + '</div>' +
        (hasPrereqs ? '<div class="cm-prereq-badge" title="Has prerequisites">🔗</div>' : '') +
      '</div>';
    }).join('');
    return '<div class="cm-unit">' +
      '<div class="cm-unit-header">' +
        '<span style="font-size:1.5rem">' + unit.icon + '</span>' +
        '<div style="flex:1">' +
          '<div style="font-weight:700;font-size:.95rem">Unit ' + (idx+1) + ': ' + unit.title + '</div>' +
          '<div style="font-size:.8rem;color:var(--text-dim);margin-top:2px">' + unit.lessons.length + ' lessons &bull; ' + pct + '% complete</div>' +
        '</div>' +
        (pct === 100 ? '<span style="font-size:1.3rem" title="Unit complete!">🏆</span>' : '') +
      '</div>' +
      '<div class="cm-unit-bar"><div class="cm-unit-bar-fill" style="width:' + pct + '%"></div></div>' +
      '<div class="cm-lessons-grid">' + tiles + '</div>' +
    '</div>';
  }).join('');

  if (cmShowDeps) requestAnimationFrame(function() { drawCourseMapDeps(container); });
}

function toggleCourseMapDeps() {
  cmShowDeps = !cmShowDeps;
  var btn = document.getElementById('cmDepToggle');
  if (btn) btn.textContent = cmShowDeps ? 'Hide dependencies' : 'Show dependencies';
  var container = document.getElementById('courseMapContainer');
  if (!container) return;
  var old = container.querySelector('.cm-dep-svg');
  if (old) old.remove();
  if (cmShowDeps) requestAnimationFrame(function() { drawCourseMapDeps(container); });
}

function drawCourseMapDeps(container) {
  var old = container.querySelector('.cm-dep-svg');
  if (old) old.remove();

  var cRect = container.getBoundingClientRect();
  if (!cRect.width) return;

  // Build id → element map
  var tileMap = {};
  container.querySelectorAll('[data-id]').forEach(function(el) {
    tileMap[+el.dataset.id] = el;
  });

  // Collect all prereq pairs
  var pairs = [];
  UNITS.forEach(function(u) {
    u.lessons.forEach(function(l) {
      if (!l.prereqs || !l.prereqs.length) return;
      var toEl = tileMap[l.id];
      if (!toEl) return;
      l.prereqs.forEach(function(pid) {
        var fromEl = tileMap[pid];
        if (!fromEl) return;
        pairs.push({ from: fromEl, to: toEl, prereqDone: completedLessons.has(pid) });
      });
    });
  });
  if (!pairs.length) return;

  var svgNS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'cm-dep-svg');

  var defs = document.createElementNS(svgNS, 'defs');
  [['cm-arr-done', 'var(--primary)'], ['cm-arr-todo', 'var(--border)']].forEach(function(pair) {
    var marker = document.createElementNS(svgNS, 'marker');
    marker.setAttribute('id', pair[0]);
    marker.setAttribute('markerWidth', '7');
    marker.setAttribute('markerHeight', '7');
    marker.setAttribute('refX', '6');
    marker.setAttribute('refY', '3.5');
    marker.setAttribute('orient', 'auto');
    var p = document.createElementNS(svgNS, 'path');
    p.setAttribute('d', 'M0,0 L0,7 L7,3.5 z');
    p.setAttribute('fill', pair[1]);
    marker.appendChild(p);
    defs.appendChild(marker);
  });
  svg.appendChild(defs);

  var scrollTop = container.scrollTop || 0;
  pairs.forEach(function(pair) {
    var fR = pair.from.getBoundingClientRect();
    var tR = pair.to.getBoundingClientRect();
    var x1 = fR.right - cRect.left;
    var y1 = fR.top - cRect.top + fR.height / 2 + scrollTop;
    var x2 = tR.left - cRect.left;
    var y2 = tR.top - cRect.top + tR.height / 2 + scrollTop;
    var cp = Math.abs(x2 - x1) * 0.5;
    var pathEl = document.createElementNS(svgNS, 'path');
    pathEl.setAttribute('d', 'M' + x1 + ',' + y1 + ' C' + (x1+cp) + ',' + y1 + ' ' + (x2-cp) + ',' + y2 + ' ' + x2 + ',' + y2);
    pathEl.setAttribute('stroke', pair.prereqDone ? 'var(--primary)' : 'var(--border)');
    pathEl.setAttribute('stroke-width', '1.5');
    pathEl.setAttribute('fill', 'none');
    pathEl.setAttribute('stroke-dasharray', pair.prereqDone ? 'none' : '6,4');
    pathEl.setAttribute('marker-end', 'url(#' + (pair.prereqDone ? 'cm-arr-done' : 'cm-arr-todo') + ')');
    pathEl.setAttribute('opacity', '0.65');
    svg.appendChild(pathEl);
  });

  svg.style.cssText = 'position:absolute;top:0;left:0;width:100%;pointer-events:none;overflow:visible';
  svg.setAttribute('height', container.scrollHeight);
  container.appendChild(svg);
}

/* ── Unit Badges ───────────────────────────────── */
var UNIT_BADGES = [
  { id: 'u1', unitIdx: 0, icon: '🧠', name: 'AI Pioneer',        desc: 'Completed all Foundations of AI lessons' },
  { id: 'u2', unitIdx: 1, icon: '✍️', name: 'Prompt Master',     desc: 'Completed all Prompt Engineering lessons' },
  { id: 'u3', unitIdx: 2, icon: '🌐', name: 'Digital Citizen',   desc: 'Completed all AI & Society lessons' },
  { id: 'u4', unitIdx: 3, icon: '📜', name: 'Policy Architect',  desc: 'Completed all Policy & Governance lessons' },
  { id: 'u5', unitIdx: 4, icon: '🚀', name: 'Innovator',         desc: 'Completed all Capstone Project lessons' },
  { id: 'u6', unitIdx: 5, icon: '🎤', name: 'Communicator',      desc: 'Completed all Presentations & Reflection lessons' },
  { id: 'labs10', unitIdx: -1, icon: '🧪', name: 'Lab Scientist', desc: 'Completed 10 interactive labs' },
  { id: 'champion', unitIdx: -1, icon: '⭐', name: 'Course Champion', desc: 'Completed the entire AI and Digital Innovation course!' }
];

function loadBadges() {
  try { return JSON.parse(localStorage.getItem('di_badges')) || {}; }
  catch(e) { return {}; }
}
function saveBadges(b) { localStorage.setItem('di_badges', JSON.stringify(b)); }

/* Interactive labs (js/labs.js) report first completions via this
   event — award XP-adjacent badges and push the progress sync. */
document.addEventListener('di-lab-complete', function () {
  try { checkAndAwardBadges(); } catch (e) {}
  if (typeof scheduleSync === 'function') scheduleSync();
});

function checkAndAwardBadges() {
  var earned = loadBadges();
  var changed = false;
  var newBadge = null;
  UNIT_BADGES.forEach(function(badge) {
    if (earned[badge.id]) return;
    if (badge.id === 'labs10') {
      var labCount = window.DI_LABS_DONE ? Object.keys(DI_LABS_DONE()).length : 0;
      if (labCount >= 10) {
        earned[badge.id] = new Date().toISOString().slice(0,10);
        changed = true; newBadge = badge;
      }
      return;
    }
    var unit = UNITS[badge.unitIdx];
    if (!unit) {
      // champion badge
      var allDone = UNITS.every(function(u) {
        return u.lessons.every(function(l) { return completedLessons.has(l.id); });
      });
      if (allDone) {
        earned[badge.id] = new Date().toISOString().slice(0,10);
        changed = true; newBadge = badge;
      }
      return;
    }
    var unitDone = unit.lessons.every(function(l) { return completedLessons.has(l.id); });
    if (unitDone) {
      earned[badge.id] = new Date().toISOString().slice(0,10);
      changed = true; newBadge = badge;
    }
  });
  if (changed) {
    saveBadges(earned);
    if (newBadge) showBadgeToast(newBadge);
    if (document.getElementById('section-progress')?.classList.contains('active')) renderBadges();
  }
}

function showBadgeToast(badge) {
  var toast = document.createElement('div');
  toast.className = 'badge-toast';
  var badgeRef = JSON.stringify(badge).replace(/"/g, '&quot;');
  toast.innerHTML = '<span class="badge-toast-icon">' + badge.icon + '</span>' +
    '<div><div class="badge-toast-title">Badge Unlocked!</div>' +
    '<div class="badge-toast-name">' + badge.name + '</div>' +
    '<span class="badge-toast-cert" onclick="printUnitCertificate(' + badgeRef + ')">🖨 Print Certificate</span>' +
    '</div>';
  document.body.appendChild(toast);
  setTimeout(function() { toast.classList.add('show'); }, 50);
  setTimeout(function() { toast.classList.remove('show'); setTimeout(function() { toast.remove(); }, 400); }, 5000);
}

function renderBadges() {
  var el = document.getElementById('badgesSection');
  if (!el) return;
  var earned = loadBadges();
  var cards = UNIT_BADGES.map(function(badge) {
    var isEarned = !!earned[badge.id];
    var dateStr = isEarned ? '<div class="badge-date">Earned ' + earned[badge.id] + '</div>' : '<div class="badge-date" style="color:var(--text-dim)">Not yet earned</div>';
    return '<div class="badge-card ' + (isEarned ? 'earned' : 'locked') + '">' +
      '<span class="badge-icon">' + badge.icon + '</span>' +
      '<div class="badge-name">' + badge.name + '</div>' +
      '<div class="badge-desc">' + badge.desc + '</div>' +
      dateStr +
    '</div>';
  }).join('');
  el.innerHTML = '<h3>🏅 Badges</h3><div class="badges-grid">' + cards + '</div>';
}

/* ── PTFC Builder ──────────────────────────────── */
function assemblePTFC() {
  var p = (document.getElementById('ptfc_p')?.value || '').trim();
  var t = (document.getElementById('ptfc_t')?.value || '').trim();
  var f = (document.getElementById('ptfc_f')?.value || '').trim();
  var c = (document.getElementById('ptfc_c')?.value || '').trim();
  var out = document.getElementById('ptfcOutput');
  if (!out) return;
  if (!p && !t && !f && !c) {
    out.innerHTML = '<span style="color:var(--text-dim);font-style:italic">Fill in the fields above to see your prompt...</span>';
    return;
  }
  var esc = function(s) { return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>'); };
  var parts = [];
  if (p) parts.push('<strong style="color:#009fe3">[Persona]</strong> ' + esc(p));
  if (t) parts.push('<strong style="color:#9b1844">[Task]</strong> ' + esc(t));
  if (f) parts.push('<strong style="color:#22c55e">[Format]</strong> ' + esc(f));
  if (c) parts.push('<strong style="color:#f59e0b">[Context]</strong> ' + esc(c));
  out.innerHTML = parts.join('<br><br>');
}
function copyPTFC() {
  var p = (document.getElementById('ptfc_p')?.value || '').trim();
  var t = (document.getElementById('ptfc_t')?.value || '').trim();
  var f = (document.getElementById('ptfc_f')?.value || '').trim();
  var c = (document.getElementById('ptfc_c')?.value || '').trim();
  var text = [p&&('[Persona] '+p), t&&('[Task] '+t), f&&('[Format] '+f), c&&('[Context] '+c)].filter(Boolean).join('\n\n');
  if (!text.trim()) return;
  var btn = document.getElementById('ptfcCopyBtn');
  var done = function() { if (btn) { btn.textContent = '✓ Copied!'; setTimeout(function(){ btn.textContent = 'Copy to Clipboard'; }, 2000); } };
  if (navigator.clipboard) { navigator.clipboard.writeText(text).then(done).catch(done); }
  else {
    var ta = document.createElement('textarea'); ta.value = text;
    document.body.appendChild(ta); ta.select(); document.execCommand('copy');
    document.body.removeChild(ta); done();
  }
}
function loadPTFCExample() {
  var vals = {
    ptfc_p: 'You are an experienced AQA A-Level Biology examiner who marks at distinction level.',
    ptfc_t: 'Explain the light-dependent reactions of photosynthesis — specifically what happens to electrons in the thylakoid membrane.',
    ptfc_f: 'Brief overview (2 sentences), then numbered step-by-step with maximum 2 sentences per step, then 3 self-test questions with answers.',
    ptfc_c: 'I understand basic redox reactions but always confuse Photosystem I and II. Year 13 OCR pupil. Exam in 4 weeks. I need to understand the mechanism, not just memorise it.'
  };
  Object.keys(vals).forEach(function(id) { var el = document.getElementById(id); if (el) el.value = vals[id]; });
  assemblePTFC();
}
function clearPTFC() {
  ['ptfc_p','ptfc_t','ptfc_f','ptfc_c'].forEach(function(id) { var el = document.getElementById(id); if (el) el.value = ''; });
  assemblePTFC();
}

/* ── XP System ─────────────────────────────────── */
var XP_KEY = 'di_xp';
function loadXP() {
  try { return JSON.parse(localStorage.getItem(XP_KEY)) || { total: 0 }; }
  catch(e) { return { total: 0 }; }
}
function saveXPData(d) {
  localStorage.setItem(XP_KEY, JSON.stringify(d));
  if (typeof scheduleSync === 'function') scheduleSync();
}
function addXP(amount, reason) {
  var d = loadXP();
  d.total = (d.total || 0) + amount;
  saveXPData(d);
  showXPToast('+' + amount + ' XP — ' + reason);
  updateXPStrip();
}
function getLevel(xp) {
  if (xp < 100) return { name: 'Novice', icon: '🌱', min: 0, max: 100, next: 'Explorer' };
  if (xp < 250) return { name: 'Explorer', icon: '🔍', min: 100, max: 250, next: 'Innovator' };
  if (xp < 500) return { name: 'Innovator', icon: '⚡', min: 250, max: 500, next: 'Pioneer' };
  return { name: 'Pioneer', icon: '🚀', min: 500, max: null, next: null };
}
function showXPToast(msg) {
  var el = document.createElement('div');
  el.className = 'xp-toast';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.textContent = msg;
  document.body.appendChild(el);
  requestAnimationFrame(function() { el.classList.add('show'); });
  setTimeout(function() {
    el.classList.remove('show');
    setTimeout(function() { el.remove(); }, 400);
  }, 2200);
}
function updateXPStrip() {
  var wrap = document.getElementById('xpLevelDisplay');
  if (!wrap) return;
  var d = loadXP();
  var lvl = getLevel(d.total);
  var pct = lvl.max ? Math.min(100, Math.round(((d.total - lvl.min) / (lvl.max - lvl.min)) * 100)) : 100;
  wrap.innerHTML = '<span class="xp-level-badge">' + lvl.icon + ' ' + lvl.name + '</span>' +
    '<div class="xp-bar-track"><div class="xp-bar-fill" style="width:' + pct + '%"></div></div>' +
    '<span class="xp-label">' + d.total + ' XP' + (lvl.max ? ' → ' + lvl.next + ' at ' + lvl.max : ' — Max Level!') + '</span>';
}
function renderXPSection() {
  var el = document.getElementById('xpProgressSection');
  if (!el) return;
  var d = loadXP();
  var lvl = getLevel(d.total);
  var pct = lvl.max ? Math.min(100, Math.round(((d.total - lvl.min) / (lvl.max - lvl.min)) * 100)) : 100;
  var levels = [
    { name: 'Novice 🌱', min: 0 }, { name: 'Explorer 🔍', min: 100 },
    { name: 'Innovator ⚡', min: 250 }, { name: 'Pioneer 🚀', min: 500 }
  ];
  el.innerHTML = '<h3>🏅 XP Level — ' + lvl.icon + ' ' + lvl.name + '</h3>' +
    '<div class="xp-full-bar"><div class="xp-full-fill" style="width:' + pct + '%"></div></div>' +
    '<p style="font-size:.82rem;color:var(--text-dim);margin:6px 0">' + d.total + ' XP earned' +
      (lvl.max ? ' — ' + (lvl.max - d.total) + ' XP until ' + lvl.next : ' — Max level reached!') + '</p>' +
    '<div class="xp-level-row">' +
      levels.map(function(lv) {
        return '<span class="xp-level-chip' + (lvl.name === lv.name.split(' ')[0] ? ' current' : '') + '">' + lv.name + '</span>';
      }).join('') +
    '</div>';
}

/* ── Streak Heatmap ─────────────────────────────── */
function renderStreakHeatmap() {
  var el = document.getElementById('streakHeatmap');
  if (!el) return;
  var data;
  try { data = JSON.parse(localStorage.getItem(STREAK_KEY)) || {}; } catch(e) { data = {}; }
  var days = data.days || [];
  var today = new Date();
  var html = '<div class="heatmap-title">📅 Study Activity — last 30 days</div><div class="heatmap-grid">';
  for (var i = 29; i >= 0; i--) {
    var d = new Date(today);
    d.setDate(d.getDate() - i);
    var ds = d.toISOString().slice(0, 10);
    html += '<div class="heatmap-cell' + (days.indexOf(ds) >= 0 ? ' active' : '') + '" title="' + ds + '"></div>';
  }
  html += '</div><div class="heatmap-streak">' + getStreak() + ' day streak 🔥</div>';
  el.innerHTML = html;
}

/* ── News Ticker ─────────────────────────────────── */
/* Merge auto-fetched headlines (js/news-live.js — regenerated daily
   by the update-news GitHub Action) into the curated AI_NEWS list.
   Reverse order so the newest live item ends up first. */
(function mergeLiveNews() {
  if (typeof AI_NEWS_LIVE === 'undefined' || typeof AI_NEWS === 'undefined') return;
  for (var i = AI_NEWS_LIVE.length - 1; i >= 0; i--) {
    var item = AI_NEWS_LIVE[i];
    var exists = AI_NEWS.some(function(n) { return n.headline === item.headline; });
    if (!exists) AI_NEWS.unshift(item);
  }
})();

function newsText(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});
}
function newsUrl(value) {
  try {var u=new URL(value);return /^(https?:)$/.test(u.protocol)&&!u.username&&!u.password?newsText(u.href):'';}catch(e){return '';}
}
function newsDate(item) {
  if(item.publishedAt){var exact=new Date(item.publishedAt);if(!isNaN(exact))return exact;}
  var months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var parts=String(item.date||'').split(' '),month=months.indexOf(parts[0]),year=Number(parts[1]);
  return month>=0&&year>=2000?new Date(Date.UTC(year,month,1)):null;
}
function recentNews(item) {var date=newsDate(item);return date&&Date.now()-date.getTime()<=45*86400000&&date.getTime()<=Date.now();}

function renderNewsTicker() {
  var track = document.getElementById('tickerTrack');
  if (!track || typeof AI_NEWS === 'undefined') return;
  var tagColors = { policy:'#9b1844', research:'#009fe3', tools:'#22c55e', industry:'#f59e0b', ethics:'#ef4444', health:'#ec4899' };
  var items = AI_NEWS.map(function(n) {
    var col = tagColors[n.tag] || '#9b1844';
    var inner = '<span class="ticker-tag" style="background:' + col + '22;color:' + col + '">' + newsText(n.tag) + '</span>' +
      newsText(n.headline) +
      ' <span class="ticker-source">— ' + newsText(n.source) + ', ' + newsText(n.date) + '</span>';
    if (newsUrl(n.url)) {
      return '<a class="ticker-item ticker-item-link" href="' + newsUrl(n.url) + '" target="_blank" rel="noopener" title="Read full article">' + inner + ' ↗</a>';
    }
    return '<span class="ticker-item">' + inner + '</span>';
  }).join('');
  track.innerHTML = items + items;
}

var _newsTagFilter = 'all';

function buildNewsCard(n) {
  var tagColors={policy:'#9b1844',research:'#009fe3',tools:'#22c55e',industry:'#f59e0b',ethics:'#ef4444',health:'#ec4899',creativity:'#a78bfa',robotics:'#38bdf8',games:'#fb923c',environment:'#84cc16'};
  var col=tagColors[n.tag]||'#9b1844',url=newsUrl(n.url);
  var kinds={maker:'Maker / community post',research:'Research source',reporting:'Reporting'};
  return '<article class="news-card"><div class="news-card-top"><span class="news-card-tag" style="background:'+col+'22;color:'+col+'">'+newsText(n.tag)+'</span><span class="news-card-date">'+newsText(n.publishedAt?new Date(n.publishedAt).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):n.date)+'</span></div><p class="news-card-headline">'+newsText(n.headline)+'</p>'+
    (n.sourceKind?'<div class="news-source-kind">'+newsText(kinds[n.sourceKind]||n.sourceKind)+'</div>':'')+
    (n.question?'<details class="news-think"><summary>A question to take into the story</summary><p>'+newsText(n.question)+'</p></details>':'')+
    '<div class="news-card-footer"><span class="news-card-source">'+newsText(n.source)+'</span>'+(url?'<a class="news-card-link" href="'+url+'" target="_blank" rel="noopener">Read story →</a>':'')+'</div>'+
    (n.access?'<small class="news-access">'+newsText(n.access)+'</small>':'')+'</article>';
}

function renderNewsSection() {
  // Home teaser — 4 cards, no filter
  var teaser = document.getElementById('latestNewsGrid');
  if (teaser && typeof AI_NEWS !== 'undefined') {
    var recent=AI_NEWS.filter(recentNews).slice(0,4);
    teaser.innerHTML = recent.length?recent.map(buildNewsCard).join(''):'<p>New stories are on their way. Open News to explore earlier coverage.</p>';
  }
  // Full news page
  renderFullNewsGrid();
}

function renderFullNewsGrid() {
  var el = document.getElementById('fullNewsGrid');
  if (!el || typeof AI_NEWS === 'undefined') return;
  var filtered = _newsTagFilter === 'all' ? AI_NEWS : AI_NEWS.filter(function(n) { return n.tag === _newsTagFilter; });
  var current=filtered.filter(recentNews),archive=filtered.filter(function(n){return !recentNews(n);});
  el.innerHTML = current.length?current.map(buildNewsCard).join(''):'<p>No recent stories in this category. Try another topic or explore the archive.</p>';
  var archiveGrid=document.getElementById('archiveNewsGrid');if(archiveGrid)archiveGrid.innerHTML=archive.map(buildNewsCard).join('');
  var archiveCount=document.getElementById('archiveNewsCount');if(archiveCount)archiveCount.textContent=archive.length;
  renderNewsTagFilters();
  renderNewsStaleness();
}

function renderNewsTagFilters() {
  var el = document.getElementById('newsTagFilters');
  if (!el || typeof AI_NEWS === 'undefined') return;
  var tags = ['all'].concat(Array.from(new Set(AI_NEWS.map(function(n) { return n.tag; }))).sort());
  el.innerHTML = tags.map(function(t) {
    var active = t === _newsTagFilter ? ' active' : '';
    return '<button class="news-tag-btn' + active + '" data-news-tag="' + newsText(t) + '" onclick="setNewsTagFilter(this.dataset.newsTag)">' + (t === 'all' ? 'All' : newsText(t)) + '</button>';
  }).join('');
}

function setNewsTagFilter(tag) {
  _newsTagFilter = tag;
  renderFullNewsGrid();
}

/* ── News staleness ─────────────────────────────── */
var _newsLastFetched = null; // set by auth.js after successful Supabase pull

function _parseMostRecentNewsDate() {
  if (typeof AI_NEWS === 'undefined' || !AI_NEWS.length) return null;
  var best=null;
  AI_NEWS.forEach(function(n){var d=newsDate(n);if(d&&(!best||d>best))best=d;});
  return best;
}

function renderNewsStaleness() {
  var el = document.getElementById('newsStalenessBanner');
  if (!el) return;
  var mostRecent = _parseMostRecentNewsDate();
  if (!mostRecent) { el.innerHTML = ''; return; }

  var now        = new Date();
  var daysSince  = Math.floor((now - mostRecent) / 86400000);
  var monNames   = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var dateLabel  = monNames[mostRecent.getMonth()] + ' ' + mostRecent.getFullYear();

  var html = '<div class="news-freshness-bar">';
  if (daysSince > 60) {
    html += '<span class="news-stale-warn"><svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" style="vertical-align:-2px;margin-right:4px"><path d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-4a1 1 0 00-1 1v2a1 1 0 002 0V10a1 1 0 00-1-1z"/></svg>' +
             'Feed may be outdated — most recent article: <strong>' + dateLabel + '</strong>. Check the publisher for newer coverage.</span>';
  } else {
    html += '<span class="news-fresh-ok"><svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor" style="vertical-align:-2px;margin-right:4px"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>' +
             'Most recent article: <strong>' + dateLabel + '</strong>.</span>';
  }
  if (_newsLastFetched) {
    var t = _newsLastFetched.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    html += '<span class="news-fetched-at">Live articles loaded at ' + t + '.</span>';
  }
  html += '</div>';
  el.innerHTML = html;
}

/* ── Onboarding Tour ──────────────────────────────── */
var OB_STEPS = [
  { title: 'Welcome to AI and Digital Innovation! 👋', text: 'Four courses for pupils, parents and carers: <strong>Removes</strong>, <strong>AEP</strong>, <strong>AI Digital Passport</strong> and <strong>AI at Home</strong>. Find the route that fits you.' },
  { title: 'Choose your course 📚', text: '<strong>Removes</strong> builds AI and study skills across 30 lessons. <strong>AEP</strong> goes deeper across 56 lessons. The <strong>AI Digital Passport</strong> is a focused 20-lesson selection from Removes.' },
  { title: 'Learning for parents, too 💬', text: '<strong>AI at Home</strong> has 15 lessons for parents and carers, with on-screen scenarios, interactive checks and optional Gemini practice. No written assignments. Complete every lesson to unlock your personalised Haileybury certificate.' },
  { title: 'Learn at your own pace', text: 'Open any lesson, use the reading settings and return when you are ready. Progress is saved in this browser. Use <strong>Save or move my work</strong> to back it up before changing devices or clearing browser data.' },
  { title: 'Find your next step →', text: 'Explore all four courses on the homepage. You can also continue your current course or choose an additional Climate Innovation or Digital Productivity project.', cta: true },
];
var obStep = 0;
function checkOnboarding() { if (!localStorage.getItem('di_onboarded')) setTimeout(startOnboarding, 1400); }
function startOnboarding() { obStep = 0; renderObStep(); var ov = document.getElementById('onboardingOverlay'); if (ov) ov.classList.add('open'); }
function renderObStep() {
  var body = document.getElementById('obBody');
  if (!body) return;
  var s = OB_STEPS[obStep];
  var isLast = obStep === OB_STEPS.length - 1;
  body.innerHTML = '<div class="ob-step">Step ' + (obStep + 1) + ' of ' + OB_STEPS.length + '</div>' +
    '<h3 class="ob-title">' + s.title + '</h3>' +
    '<p class="ob-text">' + s.text + '</p>' +
    '<div class="ob-actions">' +
      (isLast
        ? '<button class="btn btn-primary" onclick="closeOnboarding();showSection(\'home\');document.getElementById(\'choose-course\').scrollIntoView()">Choose your course →</button>'
        : '<button class="btn btn-primary" onclick="nextObStep()">Next →</button>') +
      '<button class="btn btn-secondary" onclick="closeOnboarding()">Skip</button>' +
    '</div>' +
    '<div class="ob-dots">' + OB_STEPS.map(function(_,i){ return '<span class="ob-dot' + (i===obStep?' active':'') + '"></span>'; }).join('') + '</div>';
}
function nextObStep() { obStep++; if (obStep >= OB_STEPS.length) { closeOnboarding(); return; } renderObStep(); }
function closeOnboarding() { var ov = document.getElementById('onboardingOverlay'); if (ov) ov.classList.remove('open'); localStorage.setItem('di_onboarded','1'); }

/* ── First-Lesson Banner ────────────────────────── */
function updateFirstLessonBanner() {
  var banner = document.getElementById('firstLessonBanner');
  if (!banner) return;
  var dismissed = localStorage.getItem('di_flb_dismissed');
  if (dismissed || completedLessons.size > 0) {
    banner.style.display = 'none';
  } else {
    banner.style.display = 'flex';
  }
}
function dismissFirstLessonBanner() {
  localStorage.setItem('di_flb_dismissed', '1');
  var banner = document.getElementById('firstLessonBanner');
  if (banner) banner.style.display = 'none';
}

/* ── Exemplar Gallery ──────────────────────────── */
var _exemplarFilter = 'all';
function renderExemplars() {
  var el = document.getElementById('exemplarContainer');
  if (!el || typeof EXEMPLARS === 'undefined') return;

  // Filter bar
  var filterBar = document.getElementById('exemplarFilters');
  if (filterBar && !filterBar.dataset.built) {
    filterBar.dataset.built = '1';
    filterBar.innerHTML =
      ['all','strong','poor'].map(function(f) {
        var labels = { all:'All Examples', strong:'✅ Strong Examples', poor:'🚩 What NOT to Do' };
        return '<button class="exemplar-filter-btn' + (f === _exemplarFilter ? ' active' : '') + '" onclick="setExemplarFilter(\'' + f + '\')">' + labels[f] + '</button>';
      }).join('');
  }

  var list = _exemplarFilter === 'all' ? EXEMPLARS : EXEMPLARS.filter(function(e) { return e.quality === _exemplarFilter; });

  el.innerHTML = list.map(function(ex) {
    var isPoor = ex.quality === 'poor';
    var qualityBadge = isPoor
      ? '<span class="exemplar-quality-badge exemplar-quality-poor">🚩 What NOT to do</span>'
      : '<span class="exemplar-quality-badge exemplar-quality-strong">✅ Strong Example</span>';

    var ptfcRows = isPoor
      ? [['p',ex.persona||'<em style="color:var(--text-dim)">Not provided</em>'],['t',ex.taskText],['f',ex.format||'<em style="color:var(--text-dim)">Not specified</em>'],['c',ex.context||'<em style="color:var(--text-dim)">Not provided</em>']]
      : [['p',ex.persona],['t',ex.taskText],['f',ex.format],['c',ex.context]];

    return '<div class="exemplar-card' + (isPoor ? ' exemplar-card-poor' : '') + '">' +
      qualityBadge +
      '<div class="exemplar-header">' +
        '<div><div class="exemplar-name">' + ex.name + '</div><div class="exemplar-task">' + ex.task + '</div></div>' +
        '<span class="exemplar-tool">' + ex.tool + '</span>' +
      '</div>' +
      '<div class="ptfc-breakdown">' +
        ptfcRows.map(function(row) {
          return '<div class="ptfc-row-ex"><span class="ptfc-label-ex ptfc-' + row[0] + '-ex">' + row[0].toUpperCase() + '</span><div class="ptfc-val">' + row[1] + '</div></div>';
        }).join('') +
      '</div>' +
      '<div class="exemplar-teacher-note"><span class="teacher-note-icon">' + (isPoor ? '⚠️' : '👩‍🏫') + '</span><span>' + ex.teacherNote + '</span></div>' +
    '</div>';
  }).join('');
}

function setExemplarFilter(f) {
  _exemplarFilter = f;
  var btns = document.querySelectorAll('.exemplar-filter-btn');
  btns.forEach(function(b) { b.classList.toggle('active', b.textContent.toLowerCase().includes(f) || f === 'all' && b.textContent.includes('All')); });
  renderExemplars();
}

/* ── Capstone Portfolio ─────────────────────────── */
function openCapstone() {
  loadCapstoneForm();
  var m = document.getElementById('capstoneModal');
  if (m) m.classList.add('open');
}
function closeCapstone() {
  var m = document.getElementById('capstoneModal');
  if (m) m.classList.remove('open');
}
function loadCapstoneForm() {
  var data;
  try { data = JSON.parse(localStorage.getItem('di_capstone')) || {}; } catch(e) { data = {}; }
  ['capstone_title','capstone_problem','capstone_audience','capstone_persona','capstone_task','capstone_format','capstone_context','capstone_findings','capstone_reflection'].forEach(function(id) {
    var el = document.getElementById(id);
    if (el) el.value = data[id] || '';
  });
}
function saveCapstoneData() {
  var data = {};
  ['capstone_title','capstone_problem','capstone_audience','capstone_persona','capstone_task','capstone_format','capstone_context','capstone_findings','capstone_reflection'].forEach(function(id) {
    var el = document.getElementById(id); if (el) data[id] = el.value;
  });
  localStorage.setItem('di_capstone', JSON.stringify(data));
  var ind = document.getElementById('capstoneSavedInd');
  if (ind) { ind.style.display = 'inline'; setTimeout(function() { ind.style.display = 'none'; }, 2000); }
}
function aepSavedNotes(id) {
  var shared=AEP_SHARED_LESSONS[id];
  if(shared)return aepSavedNotes(shared).concat(aepSavedNotesOriginal(id).map(function(n){return 'Earlier AEP lesson: '+n;}));
  return aepSavedNotesOriginal(id);
}
function aepSavedNotesOriginal(id) {
  var prefix = 'di_note_' + id + '_';
  return Object.keys(localStorage).filter(function(key) {
    return key.indexOf(prefix) === 0 && /^(?:r[0-9]+_)?\d+$/.test(key.slice(prefix.length));
  }).sort(function(a,b) { return Number(a.slice(prefix.length)) - Number(b.slice(prefix.length)); })
    .map(function(key) { return localStorage.getItem(key); }).filter(function(note) { return note && note.trim(); });
}
function printCapstone() {
  saveCapstoneData();
  var d;
  try { d = JSON.parse(localStorage.getItem('di_capstone')) || {}; } catch(e) { d = {}; }
  var w = window.open('', '_blank');
  if (!w) return;

  var CAPSTONE_PHASES = [
    { phase: 'Phase 1 — Define', lessons: [{id:21,label:'From Consumer to Co-Creator'},{id:22,label:'Defining the Problem Statement'}] },
    { phase: 'Phase 2 — Design', lessons: [{id:23,label:'Ethics by Design'},{id:24,label:'Project Planning & Architecture'}] },
    { phase: 'Phase 3 — Build', lessons: [{id:25,label:'Applying Prompt Architecture'},{id:26,label:'Logic Flows & Edge Cases'},{id:27,label:'Sprint 0 — Foundation'},{id:28,label:'Initial Peer Review'},{id:29,label:'Deep Work 1'},{id:30,label:'Deep Work 2'},{id:31,label:'Deep Work 3'},{id:32,label:'Deep Work 4'},{id:33,label:'Deep Work 5'}] },
    { phase: 'Phase 4 — Evaluate', lessons: [{id:34,label:'The Ethical Audit'},{id:35,label:'The Pitch Deck'},{id:36,label:'Dress Rehearsal'}] },
    { phase: 'Phase 5 — Communicate', lessons: [{id:39,label:'Viva Voce Prep'},{id:41,label:'The Automated Graduate'},{id:43,label:'Course Retrospective'},{id:44,label:'The AI Manifesto'}] }
  ];

  var notesHtml = '';
  var hasAnyNotes = false;
  CAPSTONE_PHASES.forEach(function(ph) {
    var phaseHtml = '';
    ph.lessons.forEach(function(l) {
      var lessonHtml = '';
      aepSavedNotes(l.id).forEach(function(note) {
        lessonHtml += '<p>' + note.trim().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</p>';
      });
      if (lessonHtml) {
        phaseHtml += '<div class="lesson-notes"><h3>' + l.label + '</h3>' + lessonHtml + '</div>';
      }
    });
    if (phaseHtml) {
      hasAnyNotes = true;
      notesHtml += '<div class="phase-block"><h2>' + ph.phase + '</h2>' + phaseHtml + '</div>';
    }
  });
  if (!hasAnyNotes) {
    notesHtml = '<p style="color:#94a3b8;font-style:italic">No sprint diary notes recorded yet.</p>';
  }

  w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Capstone Portfolio</title>' +
    '<style>body{font-family:Georgia,serif;max-width:800px;margin:40px auto;color:#111;line-height:1.6}' +
    'h1{color:#9b1844;border-bottom:2px solid #9b1844;padding-bottom:8px;margin-bottom:4px}' +
    'h2{color:#333;margin-top:24px;font-size:.9rem;text-transform:uppercase;letter-spacing:.05em;color:#64748b}' +
    '.ptfc{background:#f8f9fa;border-left:4px solid #9b1844;padding:10px 16px;margin:6px 0;border-radius:0 4px 4px 0}' +
    '.lbl{font-weight:700;color:#9b1844;margin-right:8px}p{margin:4px 0}' +
    '.phase-block{margin-top:24px}' +
    '.phase-block h2{color:#9b1844;font-size:.85rem;text-transform:uppercase;letter-spacing:.05em;border-bottom:1px solid #e2e8f0;padding-bottom:4px}' +
    '.lesson-notes{margin:12px 0 0 16px}' +
    '.lesson-notes h3{font-size:.9rem;color:#334155;margin:8px 0 4px}' +
    '.lesson-notes p{font-size:.85rem;color:#475569;margin:0 0 8px;white-space:pre-wrap}' +
    '@media print{button{display:none}}</style></head><body>' +
    '<h1>📋 Capstone Project Portfolio</h1>' +
    '<h2>Project Title</h2><p>' + escapeHtml(d.capstone_title || '—') + '</p>' +
    '<h2>Problem Statement</h2><p>' + escapeHtml(d.capstone_problem || '—') + '</p>' +
    '<h2>Target Audience</h2><p>' + escapeHtml(d.capstone_audience || '—') + '</p>' +
    '<h2>PTFC Research Prompt</h2>' +
    '<div class="ptfc"><span class="lbl">P</span>' + escapeHtml(d.capstone_persona || '—') + '</div>' +
    '<div class="ptfc"><span class="lbl">T</span>' + escapeHtml(d.capstone_task || '—') + '</div>' +
    '<div class="ptfc"><span class="lbl">F</span>' + escapeHtml(d.capstone_format || '—') + '</div>' +
    '<div class="ptfc"><span class="lbl">C</span>' + escapeHtml(d.capstone_context || '—') + '</div>' +
    '<h2>Key Findings</h2><p>' + (escapeHtml(d.capstone_findings || '—').replace(/\n/g,'<br>')) + '</p>' +
    '<h2>Self-Reflection</h2><p>' + (escapeHtml(d.capstone_reflection || '—').replace(/\n/g,'<br>')) + '</p>' +
    '<h1>📓 Sprint Diary & Build Notes</h1>' +
    notesHtml +
    '<p style="margin-top:40px;color:#999;font-size:.78rem">AI and Digital Innovation AEP — Printed ' + new Date().toLocaleDateString('en-GB') + '</p>' +
    '<br><button onclick="window.print()" style="padding:10px 24px;background:#9b1844;color:#fff;border:none;border-radius:6px;cursor:pointer">Print</button>' +
    '</body></html>');
  w.document.close(); w.print();
}
function downloadPortfolio() {
  saveCapstoneData();
  var d;
  try { d = JSON.parse(localStorage.getItem('di_capstone')) || {}; } catch(e) { d = {}; }
  var lines = [];
  var date = new Date().toLocaleDateString('en-GB');
  lines.push('DIGITAL INNOVATIONS — CAPSTONE PORTFOLIO');
  lines.push('Generated: ' + date);
  lines.push('='.repeat(50));
  lines.push('');
  lines.push('PROJECT TITLE');
  lines.push(d.capstone_title || '(not set)');
  lines.push('');
  lines.push('PROBLEM STATEMENT');
  lines.push(d.capstone_problem || '(not set)');
  lines.push('');
  lines.push('TARGET AUDIENCE');
  lines.push(d.capstone_audience || '(not set)');
  lines.push('');
  lines.push('PTFC RESEARCH PROMPT');
  lines.push('P — ' + (d.capstone_persona || '(not set)'));
  lines.push('T — ' + (d.capstone_task || '(not set)'));
  lines.push('F — ' + (d.capstone_format || '(not set)'));
  lines.push('C — ' + (d.capstone_context || '(not set)'));
  lines.push('');
  lines.push('KEY FINDINGS');
  lines.push(d.capstone_findings || '(not set)');
  lines.push('');
  lines.push('SELF-REFLECTION');
  lines.push(d.capstone_reflection || '(not set)');
  lines.push('');
  lines.push('='.repeat(50));
  lines.push('SPRINT DIARY & BUILD NOTES');
  lines.push('='.repeat(50));
  lines.push('');

  var CAPSTONE_PHASES = [
    { phase: 'Phase 1 — Define', lessons: [{id:21,label:'From Consumer to Co-Creator'},{id:22,label:'Defining the Problem Statement'}] },
    { phase: 'Phase 2 — Design', lessons: [{id:23,label:'Ethics by Design'},{id:24,label:'Project Planning & Architecture'}] },
    { phase: 'Phase 3 — Build', lessons: [{id:25,label:'Applying Prompt Architecture'},{id:26,label:'Logic Flows & Edge Cases'},{id:27,label:'Sprint 0 — Foundation'},{id:28,label:'Initial Peer Review'},{id:29,label:'Deep Work 1'},{id:30,label:'Deep Work 2'},{id:31,label:'Deep Work 3'},{id:32,label:'Deep Work 4'},{id:33,label:'Deep Work 5'}] },
    { phase: 'Phase 4 — Evaluate', lessons: [{id:34,label:'The Ethical Audit'},{id:35,label:'The Pitch Deck'},{id:36,label:'Dress Rehearsal'}] },
    { phase: 'Phase 5 — Communicate', lessons: [{id:39,label:'Viva Voce Prep'},{id:41,label:'The Automated Graduate'},{id:43,label:'Course Retrospective'},{id:44,label:'The AI Manifesto'}] }
  ];

  var hasAny = false;
  CAPSTONE_PHASES.forEach(function(ph) {
    var phaseLines = [];
    ph.lessons.forEach(function(l) {
      var lessonLines = [];
      aepSavedNotes(l.id).forEach(function(note) { lessonLines.push(note.trim()); });
      if (lessonLines.length) {
        phaseLines.push('  ' + l.label);
        phaseLines.push('  ' + '-'.repeat(30));
        lessonLines.forEach(function(n) { phaseLines.push('  ' + n); });
        phaseLines.push('');
      }
    });
    if (phaseLines.length) {
      hasAny = true;
      lines.push(ph.phase.toUpperCase());
      lines.push('-'.repeat(40));
      phaseLines.forEach(function(l) { lines.push(l); });
    }
  });

  if (!hasAny) lines.push('No sprint diary notes recorded yet.');
  lines.push('');
  lines.push('---');
  lines.push('AI and Digital Innovation AEP — ' + date);

  var blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'capstone-portfolio-' + date.replace(/\//g,'-') + '.txt';
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ── Debate / Discussion Vote ──────────────────── */
function getVoteMessage(stance) {
  var msgs = { agree: '✅ You agree — keep this in mind as you work through the lesson.', disagree: '❌ You disagree — note your reasons; they\'re worth including in any essay.', unsure: '🤔 Not sure yet — that\'s fine! Come back after the lesson.' };
  return msgs[stance] || '';
}
function voteDebate(lessonId, slideIdx, stance) {
  var key = 'di_vote_' + lessonId + '_' + slideIdx;
  localStorage.setItem(key, stance);
  document.querySelectorAll('.debate-vote-btn').forEach(function(b) {
    b.classList.toggle('voted', b.dataset.stance === stance);
  });
  var res = document.getElementById('debateVoteResult');
  if (res) { res.textContent = getVoteMessage(stance); res.style.display = 'block'; }
}

/* ── Adaptive Review Nudge ──────────────────────── */
function showAdaptiveNudge(lessonId) {
  var found = findLesson(lessonId);
  if (!found || !found.lesson.prereqs || !found.lesson.prereqs.length) return;
  var unmet = found.lesson.prereqs.filter(function(pid) { return !completedLessons.has(pid); });
  if (!unmet.length) return;
  var el = document.getElementById('quizExplanation');
  if (!el) return;
  var links = unmet.map(function(pid) {
    var pf = findLesson(pid);
    return pf ? '<span onclick="closeModal();setTimeout(function(){openLesson(' + pid + ')},200)" style="cursor:pointer;color:var(--primary-light);text-decoration:underline">Lesson ' + lessonNum(pid) + ': ' + pf.lesson.title + '</span>' : '';
  }).filter(Boolean).join(', ');
  var nudge = document.createElement('div');
  nudge.style.cssText = 'margin-top:10px;padding:10px 14px;background:rgba(245,158,11,.08);border-left:3px solid var(--warning);border-radius:0 6px 6px 0;font-size:.82rem;color:var(--text-muted)';
  nudge.innerHTML = '💡 <strong>Struggling?</strong> You might find it easier after completing: ' + links;
  el.appendChild(nudge);
}

/* ── PWA Install ─────────────────────────────────── */
var _deferredInstall = null;
window.addEventListener('beforeinstallprompt', function(e) {
  e.preventDefault();
  _deferredInstall = e;
  var btn = document.getElementById('pwaInstallBtn');
  if (btn) btn.style.display = 'inline-flex';
});
function installPWA() {
  if (!_deferredInstall) return;
  _deferredInstall.prompt();
  _deferredInstall.userChoice.then(function() { _deferredInstall = null; var btn = document.getElementById('pwaInstallBtn'); if (btn) btn.style.display = 'none'; });
}

/* ── Scenario % Breakdown ──────────────────────── */
function seededRandom(seed) {
  var x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

function getScenarioPercentages(lessonId, slideIdx, numChoices) {
  var seed = lessonId * 100 + slideIdx;
  var raws = [];
  for (var i = 0; i < numChoices; i++) {
    raws.push(seededRandom(seed + i * 7.3) + 0.1);
  }
  var total = raws.reduce(function(a,b) { return a+b; }, 0);
  var pcts = raws.map(function(r) { return Math.round(r / total * 100); });
  var sum = pcts.reduce(function(a,b) { return a+b; }, 0);
  pcts[0] += (100 - sum);
  return pcts;
}

/* ── Scenario Logic ───────────────────────────── */
function revealScenarioOutcome(el) {
  var container = document.getElementById('scenarioChoices');
  if (!container || container.classList.contains('scenario-answered')) return;
  container.classList.add('scenario-answered');
  el.classList.add('scenario-chosen');
  var outcome = el.getAttribute('data-outcome');

  // Show % breakdown
  var lessonId = parseInt(container.getAttribute('data-lesson-id')) || currentLessonId;
  var slideIdx = parseInt(container.getAttribute('data-slide-idx')) || 0;
  var numChoices = parseInt(container.getAttribute('data-choice-count')) || 2;
  var pcts = getScenarioPercentages(lessonId, slideIdx, numChoices);
  var choices = container.querySelectorAll('.scenario-choice');
  choices.forEach(function(c, i) {
    var pctEl = document.createElement('span');
    pctEl.className = 'scenario-pct';
    pctEl.textContent = pcts[i] + '%';
    c.appendChild(pctEl);
  });

  var outcomeEl = document.getElementById('scenarioOutcome');
  if (outcomeEl) {
    outcomeEl.style.display = 'block';
    outcomeEl.innerHTML = '<strong>What happened:</strong> ' + outcome +
      '<div class="scenario-pct-note">Percentages show how a typical class splits on this scenario.</div>';
  }
}

/* ── Confetti Celebration ─────────────────────── */
function launchConfetti() {
  // Respect prefers-reduced-motion — skip the particle shower entirely.
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  var particles = [];
  var colours = ['#9b1844','#009fe3','#22c55e','#f59e0b','#ef4444','#a855f7','#ec4899'];
  for (var i = 0; i < 120; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height * -1,
      w: Math.random() * 8 + 4,
      h: Math.random() * 6 + 3,
      color: colours[Math.floor(Math.random() * colours.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: Math.random() * 4 + 2,
      rot: Math.random() * 360,
      rv: (Math.random() - 0.5) * 10
    });
  }
  var frames = 0;
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var alive = false;
    particles.forEach(function(p) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05;
      p.rot += p.rv;
      if (p.y < canvas.height + 20) alive = true;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    frames++;
    if (alive && frames < 180) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  draw();
}

/* ── AI History Timeline ───────────────────────── */
var tlFilter = 'all';

function renderTimeline() {
  if (typeof AI_TIMELINE === 'undefined') return;
  renderTimelineFilters();
  renderTimelineEvents();
}

function renderTimelineFilters() {
  var el = document.getElementById('timelineFilters');
  if (!el) return;
  var cats = ['all','milestone','research','tools','policy','industry','theory'];
  var labels = { all:'All Events', milestone:'🏆 Milestones', research:'🔬 Research', tools:'🛠️ Tools', policy:'🏛️ Policy', industry:'🏭 Industry', theory:'💭 Theory' };
  el.innerHTML = cats.map(function(c) {
    return '<button class="tl-filter' + (tlFilter === c ? ' active' : '') + '" onclick="setTlFilter(\'' + c + '\')">' + labels[c] + '</button>';
  }).join('');
}

function setTlFilter(cat) {
  tlFilter = cat;
  renderTimelineFilters();
  document.querySelectorAll('.tl-event').forEach(function(ev) {
    var evCat = ev.dataset.category;
    ev.classList.toggle('hidden', cat !== 'all' && evCat !== cat);
  });
}

function renderTimelineEvents() {
  var container = document.getElementById('timelineContainer');
  if (!container) return;

  var html = '<div class="timeline-spine"></div>';

  AI_TIMELINE.forEach(function(ev, idx) {
    var hidden = tlFilter !== 'all' && ev.category !== tlFilter;
    var peopleHtml = '';
    if (ev.people && ev.people.length > 0) {
      peopleHtml = '<div class="tl-people">' +
        ev.people.map(function(name) {
          var p = (typeof AI_PEOPLE !== 'undefined') ? AI_PEOPLE[name] : null;
          if (!p) return '<span class="person-chip">' + name + '</span>';
          return '<span class="person-chip">' +
            p.icon + ' ' + name +
            '<span class="person-bio-popup">' +
              '<div class="pbp-name">' + name + '</div>' +
              '<div class="pbp-role">' + p.role + '</div>' +
              '<div class="pbp-dates">' + p.dates + '</div>' +
              '<div class="pbp-bio">' + p.bio + '</div>' +
            '</span>' +
          '</span>';
        }).join('') +
      '</div>';
    }

    html += '<div class="tl-event' + (hidden ? ' hidden' : '') + '" data-category="' + ev.category + '" data-idx="' + idx + '">' +
      '<div class="tl-year">' + ev.year + '</div>' +
      '<div class="tl-dot-col"><div class="tl-dot dot-' + ev.category + '"></div></div>' +
      '<div class="tl-card" onclick="if(!event.target.closest(\'a\'))toggleTlCard(this)" onkeydown="if(event.target===this &amp;&amp; (event.key===\'Enter\'||event.key===\' \')){event.preventDefault();toggleTlCard(this)}" tabindex="0" role="button" aria-expanded="false">' +
        '<div class="tl-card-header">' +
          '<span class="tl-icon">' + ev.icon + '</span>' +
          '<span class="tl-card-title">' + ev.title + '</span>' +
          '<span class="tl-cat-badge cat-' + ev.category + '">' + ev.category + '</span>' +
          '<span class="tl-chevron">▼</span>' +
        '</div>' +
        '<div class="tl-summary">' + ev.summary + '</div>' +
        '<div class="tl-detail">' +
          '<p class="tl-detail-text">' + ev.detail + '</p>' +
          (window.diSlide ? diSlide.sourcesHTML(ev) : '') +
          peopleHtml +
        '</div>' +
      '</div>' +
    '</div>';
  });

  container.innerHTML = html;
}

function toggleTlCard(card) {
  var isOpen = card.classList.contains('open');
  // Close all open cards
  document.querySelectorAll('.tl-card.open').forEach(function(c) {
    c.classList.remove('open');
    c.setAttribute('aria-expanded', 'false');
  });
  if (!isOpen) {
    card.classList.add('open');
    card.setAttribute('aria-expanded', 'true');
  }
}

/* ── Init ──────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  renderUnits();
  renderResources('all');
  renderTagFilters();
  renderDifficultyFilter();
  renderGlossary();
  renderExemplars();
  updateHomeStats();
  updateContinueButton();
  renderRecentlyViewed();
  updateTimeEstimate();
  renderNewsTicker();
  renderNewsSection();
  updateXPStrip();
  checkOnboarding();
  initFloatContinue();
  updateFirstLessonBanner();
  renderSpacedReviewQueue();
  initOfflineBanner();
  var requestedSection=new URLSearchParams(location.search).get('section');if(requestedSection)showSection(requestedSection,true);
  var requestedLesson = Number(new URLSearchParams(location.search).get('lesson'));
  if (findLesson(requestedLesson)) {
    openLesson(requestedLesson);
    if (!AEP_SHARED_LESSONS[requestedLesson] && new URLSearchParams(location.search).get('evidence') === '1') jumpToSlide(currentSlides.length - 1);
  }
  // Restore avatar on chip
  var savedAvatar = localStorage.getItem('di_avatar');
  if (savedAvatar) {
    var chipAvatar = document.getElementById('userAvatarChip');
    if (chipAvatar) chipAvatar.textContent = savedAvatar;
  }
});

/* ── Lesson Rating ─────────────────────────────── */
function rateLesson(lessonId, value) {
  saveRating(lessonId, value);
  // Update UI
  var upBtn   = document.getElementById('ratingUp');
  var downBtn = document.getElementById('ratingDown');
  var thanks  = document.getElementById('ratingThanks');
  if (upBtn)   { upBtn.classList.toggle('rated-up',   value === 'up');   upBtn.classList.remove('rated-down'); }
  if (downBtn) { downBtn.classList.toggle('rated-down', value === 'down'); downBtn.classList.remove('rated-up'); }
  if (thanks)  { thanks.classList.add('visible'); }
}

function initOfflineBanner() {
  var banner = document.getElementById('offlineBanner');
  if (!banner) return;
  function update() { banner.style.display = navigator.onLine ? 'none' : 'flex'; }
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}

// Keyboard shortcuts
/* ── Touch swipe for slide navigation ─────────── */
function initSlideSwipe(areaId, callback) {
  var el = document.getElementById(areaId);
  if (!el) return;
  var startX = 0, startY = 0;
  el.addEventListener('touchstart', function(e) {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, { passive: true });
  el.addEventListener('touchend', function(e) {
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      callback(dx < 0 ? 1 : -1);
    }
  }, { passive: true });
}

document.addEventListener('keydown', e => {
  // Don't fire shortcuts when typing in inputs/textareas
  var tag = (e.target.tagName || '').toLowerCase();
  var inInput = (tag === 'input' || tag === 'textarea' || e.target.isContentEditable);

  if (e.key === 'Escape') {
    // If we're in fullscreen, the browser handles ESC to exit fullscreen —
    // don't also tear down every modal underneath it.
    if (window.diSlide && window.diSlide.fullscreen.isActive()) return;
    closeModal();
    closeQuickQuiz();
    closeAssessment();
    closeMilestone();
    closeShortcuts();
    closeCapstone();
    closeOnboarding();
    closeVivaPractice();
    closeProfileModal();
    if (typeof closeAuthModal === 'function') closeAuthModal();
  }
  if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
    if (!inInput) {
      e.preventDefault();
      var kb = document.getElementById('shortcutsOverlay');
      if (kb && kb.classList.contains('open')) { closeShortcuts(); } else { openShortcuts(); }
      return;
    }
  }
  // Cmd+K / Ctrl+K — focus search
  if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    var si = document.getElementById('searchInput');
    if (si) { si.focus(); si.select(); }
    return;
  }
  if (e.key === 'd' || e.key === 'D') {
    // only if not typing in an input
    if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      toggleTheme();
    }
  }
  if ((e.key === 'f' || e.key === 'F') && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
    if (currentSlides.length === 0) window.location.href = 'fluency.html';
  }
  if (currentSlides.length > 0) {
    // Arrow keys move the caret when typing in the notes box, not the deck
    if (!inInput && e.key === 'ArrowRight') navigateSlide(1);
    if (!inInput && e.key === 'ArrowLeft') navigateSlide(-1);
    if (!inInput) {
      if (e.key === 'M' || e.key === 'm') { if (currentLessonId) toggleLesson(currentLessonId); }
      if (e.key === 'B' || e.key === 'b') { if (currentLessonId) toggleBookmark(currentLessonId); }
      if (e.key === 'N' || e.key === 'n') toggleNotesPanel();
      if (e.key === 'F' || e.key === 'f') toggleConfused(currentLessonId, currentSlideIndex);
    }
  }
});

window.addEventListener('popstate',function(){showSection(new URLSearchParams(location.search).get('section')||'home',true);});
