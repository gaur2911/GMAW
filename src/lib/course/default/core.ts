/**
 * The default course was written from four reference documents. If the teacher uploads one of them
 * (by its usual file name), it is recognised as part of the default course, so it feeds the tutor but does
 * not produce duplicate add-on lessons.
 */
const PATTERNS = [/atweldsim.*user.?manual/i, /atweldsim.*do.?s.?and.?don.?t/i, /atweldsim.*troubleshooting/i, /lincoln.*gmaw|gas.?metal.?arc.?welding.*product.*procedure/i];

export function isReferenceFilename(name: string): boolean {
  return PATTERNS.some((p) => p.test(name));
}
