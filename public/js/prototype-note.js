// The line shown under the top bar while the active model was trained on computer-generated
// students. It returns null when the model was trained on something else.

export function prototypeNote(info) {
  if (!info?.synthetic) return null;
  const model = info.modelVersion ? ` (model v${info.modelVersion})` : '';
  return `Prototype${model}: scores come from computer-generated students, so they are not predictions for real students.`;
}
