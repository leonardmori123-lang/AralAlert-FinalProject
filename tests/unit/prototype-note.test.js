import { describe, expect, it } from 'vitest';
import { prototypeNote } from '../../public/js/prototype-note.js';

describe('prototypeNote', () => {
  it('names the model version and says the scores are not for real students', () => {
    expect(prototypeNote({ synthetic: true, modelVersion: 3 })).toBe(
      'Prototype (model v3): scores come from computer-generated students, so they are not predictions for real students.',
    );
  });

  it('works without a version number', () => {
    expect(prototypeNote({ synthetic: true, modelVersion: null })).toMatch(
      /^Prototype: scores come/,
    );
  });

  it('shows nothing when the model was not trained on computer-generated students', () => {
    expect(prototypeNote({ synthetic: false, modelVersion: 4 })).toBeNull();
    expect(prototypeNote(null)).toBeNull();
    expect(prototypeNote(undefined)).toBeNull();
  });
});
