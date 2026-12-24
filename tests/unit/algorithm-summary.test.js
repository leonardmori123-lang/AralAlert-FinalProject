import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const page = read('../../public/admin/dashboard.html');
const model = JSON.parse(read('../../models/model-v3.json'));
// The words on the page, without tags or line breaks.
const words = page.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('admin dashboard, "How the prediction works"', () => {
  it('answers both questions, closed until someone opens them', () => {
    expect(words).toContain('How the prediction works');
    expect(words).toContain('How does the algorithm work?');
    expect(words).toContain('Why Random Forest?');
    expect(page.match(/<details[\s>]/g)).toHaveLength(2);
    expect(page).not.toMatch(/<details[^>]*\sopen/);
  });

  // The numbers are typed into the page, so retraining must not leave them stale.
  it('quotes the number of trees of the model in use', () => {
    expect(words).toContain(`${model.params.nEstimators} decision trees`);
  });

  it('quotes the test scores of the three methods as the model file has them', () => {
    const { test, comparison } = model.metrics;
    expect(words).toContain(`macro F1 ${test.macroF1.toFixed(3)}`);
    expect(comparison).toHaveLength(3);
    for (const { test: other } of comparison) {
      expect(words).toContain(other.macroF1.toFixed(3));
    }
  });

  it('says the scores come from made-up students', () => {
    expect(words).toContain('computer-generated students');
  });
});
