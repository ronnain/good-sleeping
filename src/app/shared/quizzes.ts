import { ILLUSTRATIONS_PATH } from './illustrations/article-illustration';

export interface QuizLink {
  path: string;
  title: string;
  hint: string;
  /** Illustration sans texte (thème « quizz »). */
  illustration: string;
}

/** Les tests du sommeil (pages dédiées, voir app.routes.ts). */
export const QUIZZES: QuizLink[] = [
  { path: '/articles/test-chronotype-animal', title: 'Chronotype animal', hint: 'Lion, ours, loup ou dauphin ?', illustration: `${ILLUSTRATIONS_PATH}quizz-2.svg` },
  { path: '/articles/test-depistage-apnee-sommeil', title: "Dépistage de l'apnée", hint: '13 questions', illustration: `${ILLUSTRATIONS_PATH}quizz-1.svg` },
  { path: '/articles/test-severite-insomnie', title: "Sévérité de l'insomnie", hint: 'Où en es-tu vraiment ?', illustration: `${ILLUSTRATIONS_PATH}quizz-3.svg` },
  { path: '/articles/test-chronotype', title: 'Test chronotype', hint: 'Plutôt du matin ou du soir ?', illustration: `${ILLUSTRATIONS_PATH}quizz-6.svg` },
];
