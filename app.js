import { questions } from './data.js';

const storageKey = 'week10-toefl-structure-studio-v1';
const slideNames = ['Situation', 'How it works', 'Your worksheet'];
const grid = document.querySelector('#question-grid');
const lesson = document.querySelector('#lesson');
const activity = document.querySelector('#activity');
const modeTabs = [...document.querySelectorAll('[role="tab"]')];

function loadResponses() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

const responses = loadResponses();

function saveResponse(key, answer) {
  responses[key] = answer;
  try {
    localStorage.setItem(storageKey, JSON.stringify(responses));
  } catch {
    // A browser that blocks local storage can still use the whole lesson.
  }
}

function readLocation() {
  const match = /^#q-([1-9][0-9]?)(-practice)?$/.exec(location.hash);
  const id = match ? Number(match[1]) : 1;
  return {
    id: id <= questions.length ? id : 1,
    mode: match?.[2] && id <= questions.length ? 'practice' : 'presentation'
  };
}

const state = { ...readLocation(), slide: 0, exercise: 0 };
const currentQuestion = () => questions[state.id - 1];
const keyFor = (id, exercise) => exercise === null ? id + ':worksheet' : id + ':practice:' + exercise;

function getAnswer(item, key) {
  const saved = responses[key];
  const valid = Number.isInteger(saved?.choice) && saved.choice >= 0 && saved.choice < item.choices.length;
  return valid ? { choice: saved.choice, checked: saved.checked === true } : { choice: null, checked: false };
}

function isCorrect(item, key) {
  const { choice, checked } = getAnswer(item, key);
  return checked && choice === item.correct;
}

function moduleStatus(question) {
  const practiceKeys = question.practice.map((_, i) => keyFor(question.id, i));
  if (question.practice.every((item, i) => isCorrect(item, practiceKeys[i]))) return 'done';
  const started = question.practice.some((item, i) => getAnswer(item, practiceKeys[i]).choice !== null)
    || getAnswer(question, keyFor(question.id, null)).choice !== null;
  return started ? 'started' : 'new';
}

function updateProgress() {
  let done = 0;
  for (const question of questions) {
    const button = grid.children[question.id - 1];
    const status = moduleStatus(question);
    if (status === 'done') done += 1;
    button.dataset.status = status;
    button.setAttribute('aria-current', String(question.id === state.id));
    const note = status === 'done' ? ' (practised)' : status === 'started' ? ' (started)' : '';
    button.setAttribute('aria-label', 'Question ' + question.id + note);
  }
  document.querySelector('#overall-progress').max = questions.length;
  document.querySelector('#overall-progress').value = done;
  document.querySelector('#progress-label').textContent = done + ' of ' + questions.length + ' practised';
}

function controls(previous, next) {
  return '<div class="slide-footer">' + (previous || '') + (next || '') + '</div>';
}

function control(label, action, value, primary = false, disabled = false) {
  return '<button type="button" class="button button-' + (primary ? 'primary' : 'secondary')
    + '" data-action="' + action + '" data-value="' + value + '"'
    + (disabled ? ' disabled' : '') + '>' + label + '</button>';
}

// All templates below use the bundled lesson text. No student-entered HTML is rendered.
function exerciseMarkup(item, key, detail, isWorksheet = false) {
  const saved = getAnswer(item, key);
  const correct = saved.checked && saved.choice === item.correct;
  const prompt = (item.sentence || item.prompt).replace('___', correct
    ? '<mark>' + item.choices[item.correct] + '</mark>'
    : '<span class="blank" role="img" aria-label="blank">___</span>');
  const choices = item.choices.map((choice, index) => {
    const active = saved.choice === index;
    const result = saved.checked && active ? (correct ? 'correct' : 'incorrect') : '';
    return '<button type="button" class="choice" data-action="choice" data-value="' + index + '"'
      + ' aria-pressed="' + active + '" data-result="' + result + '"' + (correct ? ' disabled' : '') + '>'
      + '<span class="choice-letter" aria-hidden="true">' + String.fromCharCode(65 + index) + '</span>'
      + '<span>' + choice + '</span></button>';
  }).join('');
  const feedback = !saved.checked ? '' : correct
    ? '<div id="answer-feedback" class="feedback correct" tabindex="-1"><strong>That fits.</strong>' + detail + '</div>'
    : '<div id="answer-feedback" class="feedback incorrect" tabindex="-1"><strong>Try another choice.</strong>'
      + (isWorksheet ? 'Read the whole sentence with the words you chose. ' : '')
      + detail + '</div>';
  return '<div class="exercise"><p id="current-prompt" class="prompt">' + prompt
    + '</p><div class="choices" role="group" aria-labelledby="current-prompt">' + choices + '</div>' + feedback
    + (correct ? '' : '<div class="check-row">'
      + control('Check answer', 'check', '', true, saved.choice === null || saved.checked) + '</div>') + '</div>';
}

function presentation(question) {
  const navigation = '<nav class="slide-nav" aria-label="Presentation slides">'
    + slideNames.map((name, i) => '<button type="button" data-action="slide" data-value="' + i
      + '" aria-current="' + (state.slide === i ? 'step' : 'false') + '"><span class="slide-index">'
      + (i + 1) + '</span> ' + name + '</button>').join('') + '</nav>';
  let content;
  if (state.slide === 0) {
    const [before, focus, after] = question.example;
    content = '<div class="scene"><div class="scene-copy"><h3>' + question.setting + '</h3><p>'
      + question.scene + '</p></div><div class="sentence-board"><p class="example-label">What you might say</p>'
      + '<p class="sentence-example">' + before + '<mark>' + focus + '</mark>' + after + '</p></div></div>'
      + controls(null, control('See how it works', 'slide', 1, true));
  } else if (state.slide === 1) {
    const pieces = question.pieces.map(piece => '<span class="pattern-piece">' + piece + '</span>')
      .join('<span class="pattern-connector" aria-hidden="true"></span>');
    content = '<div class="pattern" aria-label="Words that make the pattern">' + pieces + '</div>'
      + '<p class="explanation">' + question.explain + '</p>'
      + '<div class="second-example"><p class="example-label">One more example</p><p>' + question.second + '</p></div>'
      + controls(control('Back', 'slide', 0), control('Try your worksheet item', 'slide', 2, true));
  } else {
    content = exerciseMarkup(question, keyFor(question.id, null), question.worksheetNote, true)
      + controls(control('Back', 'slide', 1), control('Start practice', 'mode', 'practice', true));
  }
  return navigation + content;
}

function practice(question) {
  if (state.exercise === question.practice.length) {
    return '<div class="complete" tabindex="-1" id="practice-done"><strong>Question ' + question.id
      + ' practised.</strong><p>You got both new examples right.</p></div>'
      + controls(control('Review practice', 'exercise', 0),
        question.id < questions.length ? control('Next worksheet question', 'question', question.id + 1, true)
          : control('Choose another question', 'choose-question', '', true));
  }
  const item = question.practice[state.exercise];
  const key = keyFor(question.id, state.exercise);
  const steps = '<nav class="practice-steps" aria-label="Practice questions">'
    + question.practice.map((exercise, i) => '<button type="button" class="practice-step" data-action="exercise" data-value="'
      + i + '" aria-current="' + (state.exercise === i ? 'step' : 'false') + '">Practice ' + (i + 1)
      + (isCorrect(exercise, keyFor(question.id, i)) ? ' ✓' : '') + '</button>').join('') + '</nav>';
  const solved = isCorrect(item, key);
  const done = moduleStatus(question) === 'done';
  const next = state.exercise + 1;
  return steps + '<div class="practice-copy"><p class="practice-kicker">New example '
    + (state.exercise + 1) + ' of ' + question.practice.length + '</p>'
    + '<h3>Choose the words that fit.</h3></div>'
    + exerciseMarkup(item, key, item.why) + controls(
      control('Review presentation', 'mode', 'presentation'),
      next === question.practice.length
        ? control(done ? 'Finish practice' : 'Go to practice 1', 'exercise', done ? next : 0, true, !solved)
        : control('Next practice', 'exercise', next, true, !solved)
    );
}

function render() {
  const question = currentQuestion();
  updateProgress();
  lesson.dataset.tone = question.tone;
  document.querySelector('#question-tag').textContent = 'Question ' + question.id;
  document.querySelector('#group-tag').textContent = question.group;
  document.querySelector('#lesson-title').textContent = question.title;
  for (const tab of modeTabs) {
    const selected = tab.dataset.value === state.mode;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  activity.setAttribute('aria-labelledby', state.mode + '-tab');
  activity.innerHTML = state.mode === 'practice' ? practice(question) : presentation(question);
}

function setLocation(push) {
  const hash = '#q-' + state.id + (state.mode === 'practice' ? '-practice' : '');
  if (location.hash !== hash) history[push ? 'pushState' : 'replaceState'](null, '', hash);
}

function chooseQuestion(id) {
  state.id = id;
  state.mode = 'presentation';
  state.slide = 0;
  state.exercise = 0;
  setLocation(true);
  render();
  if (matchMedia('(max-width: 680px)').matches) lesson.scrollIntoView({ block: 'start' });
  lesson.focus({ preventScroll: true });
}

function setMode(mode) {
  state.mode = mode;
  setLocation(false);
  render();
  document.querySelector('#' + mode + '-tab').focus({ preventScroll: true });
}

function currentExercise() {
  const question = currentQuestion();
  const index = state.mode === 'practice' ? state.exercise : null;
  return {
    item: index === null ? question : question.practice[index],
    key: keyFor(question.id, index)
  };
}

grid.innerHTML = questions.map(question => '<button type="button" class="question-pick" data-action="question" data-value="'
  + question.id + '">' + question.id + '</button>').join('');

document.querySelector('.workspace').addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const { action, value } = button.dataset;
  if (action === 'question') {
    chooseQuestion(Number(value));
  } else if (action === 'choose-question') {
    grid.children[state.id - 1].focus();
  } else if (action === 'mode') {
    setMode(value);
  } else if (action === 'slide') {
    state.slide = Number(value);
    render();
    activity.querySelector('.slide-nav [aria-current="step"]')?.focus({ preventScroll: true });
  } else if (action === 'exercise') {
    state.exercise = Number(value);
    render();
    activity.querySelector('#practice-done, .practice-steps [aria-current="step"]')?.focus({ preventScroll: true });
  } else if (action === 'choice' || action === 'check') {
    const { item, key } = currentExercise();
    const saved = getAnswer(item, key);
    if (action === 'choice') {
      saveResponse(key, { choice: Number(value), checked: false });
      render();
      activity.querySelector('.choice[aria-pressed="true"]')?.focus({ preventScroll: true });
    } else if (saved.choice !== null) {
      saveResponse(key, { ...saved, checked: true });
      render();
      document.querySelector('#answer-feedback')?.focus();
    }
  }
});

document.querySelector('[role="tablist"]').addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const mode = event.key === 'Home' ? 'presentation' : event.key === 'End' ? 'practice'
    : state.mode === 'presentation' ? 'practice' : 'presentation';
  setMode(mode);
});

window.addEventListener('hashchange', () => {
  if (location.hash === '#lesson') return;
  Object.assign(state, readLocation(), { slide: 0, exercise: 0 });
  render();
});

render();
