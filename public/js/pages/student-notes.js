// The student's "Adviser notes" page. It only reads GET /api/student/notes, which
// returns the notes the adviser chose to share. Markup is built with createElement
// and textContent, never innerHTML.

import { api } from '../api.js';
import { initLayout } from '../layout.js';
import { announce, el } from '../ui.js';
import { day } from './risk.js';

const box = document.getElementById('notes');

const item = (note) =>
  el(
    'li',
    {},
    el('p', {
      class: 'note',
      text: [note.subjectCode, day(note.createdAt), note.author].filter(Boolean).join(' · '),
    }),
    el('p', { class: 'followup-text', text: note.notes }),
    note.followUpDate
      ? el('p', {
          class: 'note',
          // T00:00:00 keeps the day the same in every time zone
          text: `Follow up on ${day(`${note.followUpDate}T00:00:00`)}`,
        })
      : null,
  );

await initLayout();
try {
  const { notes } = await api.get('/api/student/notes');
  box.replaceChildren(
    notes.length === 0
      ? el('p', { class: 'empty', text: 'Your adviser has not shared a note yet.' })
      : el('ul', { class: 'followup-list' }, notes.map(item)),
  );
} catch (error) {
  box.replaceChildren(el('p', { class: 'empty', text: error.message }));
  announce(error.message, { error: true });
}
