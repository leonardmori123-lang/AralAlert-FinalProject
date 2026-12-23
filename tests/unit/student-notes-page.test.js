import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT_DIR } from '../../src/paths.js';

const read = (file) => readFileSync(path.join(ROOT_DIR, file), 'utf8');

describe('the Adviser notes page', () => {
  it('loads only the student notes API and writes text without innerHTML', () => {
    const script = read('public/js/pages/student-notes.js');
    expect(read('public/student/notes.html')).toContain('/js/pages/student-notes.js');
    expect(script).toContain("api.get('/api/student/notes')");
    expect(script).not.toMatch(/\binnerHTML\s*=/);
    expect(script).toContain('Your adviser has not shared a note yet.');
  });

  it('is in the student menu only', () => {
    const layout = read('public/js/layout.js');
    expect(layout.match(/'\/student\/notes'/g)).toHaveLength(1);
    expect(layout).toMatch(/student: \[[^;]*'\/student\/notes'/);
  });

  it('lets the adviser choose on the note form, shared unless unticked', () => {
    const script = read('public/js/pages/student-followups.js');
    expect(script).toContain("name: 'visibleToStudent', type: 'checkbox', checked: true");
    expect(script).toContain('Student can see this note');
  });
});
