import type { CourseView, TestState } from "@/lib/progress";
import { t } from "@/lib/i18n";

export interface NextStep {
  title: string;
  detail: string;
  href: string;
  cta: string;
}

/** Works out the single best "next step" button for the home screen. */
export function nextStep(course: CourseView, tests: { pre: TestState; post: TestState; retention: TestState }): NextStep {
  if (!tests.pre.done) {
    return { title: t("next.pre.title"), detail: t("next.pre.detail"), href: "/tests/pre", cta: t("next.pre.cta") };
  }
  const open = course.units.find((u) => u.status === "available" || u.status === "in_progress");
  if (open) {
    if (!open.theory_done) return { title: open.title, detail: t("next.theory.detail"), href: `/learn/${open.id}/theory`, cta: t("next.theory.cta") };
    if (!open.quiz_mastered) return { title: open.title, detail: t("next.quiz.detail"), href: `/learn/${open.id}/quiz`, cta: t("next.quiz.cta") };
    if (!open.exercise_done) return { title: open.title, detail: t("next.exercise.detail"), href: `/learn/${open.id}/exercise`, cta: t("next.exercise.cta") };
  }
  if (tests.post.unlocked && !tests.post.done) {
    return { title: t("next.post.title"), detail: t("next.post.detail"), href: "/tests/post", cta: t("next.post.cta") };
  }
  if (tests.retention.unlocked && !tests.retention.done) {
    return { title: t("next.retention.title"), detail: t("next.retention.detail"), href: "/tests/retention", cta: t("next.retention.cta") };
  }
  return { title: t("next.practice.title"), detail: t("next.practice.detail"), href: "/practice", cta: t("next.practice.cta") };
}
