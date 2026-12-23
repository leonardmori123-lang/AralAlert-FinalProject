// The adviser's home page: every student this term, those who need help first.

import { api } from '../api.js';
import { initLayout } from '../layout.js';
import { announce, el } from '../ui.js';
import { LEVELS, percent, riskBadge } from './risk.js';
import { showSubject } from './subject.js';

const list = document.getElementById('worklist');
const counts = document.getElementById('counts');
const filter = document.getElementById('section-filter');
const subjectFilter = document.getElementById('subject-filter');
const modelNote = document.getElementById('model-note');
const exportLink = document.getElementById('export-link');
const printButton = document.getElementById('print-button');
const printLine = document.getElementById('print-line');
let subjectName = '';
let subjectCode = '';

let students = [];

const cell = (label, ...children) => el('td', { 'data-label': label }, ...children);

const MOVED_LABELS = {
  better: { class: 'move-tag move-tag--better', text: '↑ Improved' },
  worse: { class: 'move-tag move-tag--worse', text: '↓ Worse' },
};

function row(s) {
  const risk = [riskBadge(s.riskLevel)];
  const tags = [];
  if (MOVED_LABELS[s.moved]) {
    tags.push(el('span', MOVED_LABELS[s.moved]));
  }
  if (s.borderline) {
    tags.push(el('span', { class: 'borderline-tag', text: 'Borderline' }));
  }
  if (tags.length > 0) {
    risk.push(el('div', { class: 'risk-tags' }, tags));
  }
  if (s.riskLevel) {
    risk.push(el('div', { class: 'note', text: `${percent(s.atRiskShare)} At-Risk vote` }));
  }
  if (s.lowConfidence) {
    risk.push(el('div', { class: 'note', text: 'Less certain: no midterm yet' }));
  }

  return el(
    'tr',
    {},
    el(
      'td',
      {},
      el('a', {
        class: 'student-name',
        href: `/adviser/students/${s.id}`,
        text: `${s.lastName}, ${s.firstName}`,
      }),
      el('span', { class: 'note', text: `${s.studentNo} · ${s.sectionCode}` }),
    ),
    cell('Risk', ...risk),
    cell('Top reason', s.topReason ?? 'No reason to show'),
    cell('Suggested action', s.action ?? 'None yet'),
  );
}

function render() {
  const shown = filter.value ? students.filter((s) => s.sectionCode === filter.value) : students;

  counts.replaceChildren(
    ...LEVELS.map((level) =>
      el('li', {}, riskBadge(level), ` ${shown.filter((s) => s.riskLevel === level).length}`),
    ),
  );

  if (students.length === 0) {
    counts.replaceChildren();
    list.replaceChildren(
      el('p', { text: 'No class record for this subject yet. Import a CSV to start.' }),
      el(
        'div',
        { class: 'form-actions' },
        el('a', {
          class: 'button',
          href: `/adviser/import?subject=${encodeURIComponent(subjectCode)}`,
          text: 'Import class records',
        }),
      ),
    );
    return;
  }

  list.replaceChildren(
    el(
      'table',
      { class: 'data-table worklist' },
      el(
        'thead',
        {},
        el(
          'tr',
          {},
          ['Student', 'Risk', 'Top reason', 'Suggested action'].map((text) =>
            el('th', { scope: 'col', text }),
          ),
        ),
      ),
      el('tbody', {}, shown.map(row)),
    ),
  );
}

// The download and the printed page follow the subject and the section filter.
function updateExport() {
  const query = new URLSearchParams({ subject: subjectCode });
  if (filter.value) query.set('section', filter.value);
  exportLink.href = `/api/adviser/worklist.csv?${query}`;
  const date = new Date().toISOString().slice(0, 10);
  const where = filter.value || 'all sections';
  printLine.textContent = `AralAlert worklist · ${subjectName} · ${where} · printed ${date}`;
}

filter.addEventListener('change', () => {
  render();
  updateExport();
});
printButton.addEventListener('click', () => window.print());

// Loads one subject. The address keeps the choice, so Back and reload return to it.
let latest = 0;
async function load(code) {
  const request = ++latest;
  try {
    const query = code ? `?subject=${encodeURIComponent(code)}` : '';
    const data = await api.get(`/api/adviser/worklist${query}`);
    if (request !== latest) return; // a newer choice is already on its way
    students = data.students;
    subjectCode = data.subject.code;
    subjectName = `${data.subject.code} ${data.subject.name}`;
    showSubject(data.subject);
    modelNote.textContent = data.modelNote ?? '';
    modelNote.hidden = !data.modelNote;
    subjectFilter.replaceChildren(
      ...data.subjects.map((s) => el('option', { value: s.code, text: `${s.code} ${s.name}` })),
    );
    subjectFilter.value = subjectCode;
    const codes = [...new Set(students.map((s) => s.sectionCode))].sort();
    filter.replaceChildren(
      el('option', { value: '', text: 'All sections' }),
      ...codes.map((c) => el('option', { value: c, text: c })),
    );
    render();
    updateExport();
  } catch (error) {
    announce(error.message, { error: true });
  }
}

subjectFilter.addEventListener('change', () => {
  history.replaceState(null, '', `?subject=${encodeURIComponent(subjectFilter.value)}`);
  load(subjectFilter.value);
});

await initLayout();
await load(new URLSearchParams(location.search).get('subject'));
