// Turns student-opinion evidence (the permitted Rate My Professors import and
// r/VirginiaTech posts) into the difficulty, rating, and ranking signals used
// by recommend(). Everything here is derived from retrieved records only;
// nothing is invented when evidence is missing.
import type { EvidenceCourse, ReviewRecord } from "./contracts";
import type { SourceCitation } from "../src/types/index";

type Difficulty = ReviewRecord["difficulty"];

const placeholder = /^(staff|tba|n\/a|not listed|unknown)?$/i;

function nameParts(name: string) {
  const cleaned = name.replace(/\b(dr|prof|professor)\.?\s+/gi, "").trim();
  // Sources disagree on order: "Smith, Jane" versus "Jane Smith".
  const ordered = cleaned.includes(",")
    ? cleaned.split(",").reverse().join(" ")
    : cleaned;
  const words = ordered
    .toLowerCase()
    .split(/[^a-z'-]+/)
    .filter(Boolean);
  return { first: words.length > 1 ? words[0] : "", last: words.at(-1) ?? "" };
}

// The timetable lists instructors by initials ("JA Smith") while reviews use
// full names ("Jane Smith"), so an exact string comparison never matches.
export function sameProfessor(a: string, b: string): boolean {
  if (placeholder.test(a.trim()) || placeholder.test(b.trim())) return false;
  const x = nameParts(a);
  const y = nameParts(b);
  if (!x.last || x.last !== y.last) return false;
  if (!x.first || !y.first) return true;
  if (x.first === y.first) return true;
  const initials = x.first.length <= 2 || y.first.length <= 2;
  return initials && x.first[0] === y.first[0];
}

export interface ReviewSummary {
  // "professor": records for this section's instructor. "course": records for
  // the course under other instructors, which say nothing about this one.
  scope: "professor" | "course";
  count: number;
  rating: number | null;
  difficulty: Difficulty;
  workload: string;
  citations: SourceCitation[];
}

export function summarizeReviews(
  reviews: ReviewRecord[],
  courseId: string,
  professor: string,
): ReviewSummary | null {
  const forCourse = reviews.filter((r) => r.courseId === courseId);
  const forProfessor = forCourse.filter((r) =>
    sameProfessor(r.professor, professor),
  );
  const used = forProfessor.length ? forProfessor : forCourse;
  if (!used.length) return null;
  const scope = forProfessor.length ? "professor" : "course";
  const ratings = used.flatMap((r) => (r.rating === null ? [] : [r.rating]));
  const votes = { Easy: 0, Moderate: 0, Hard: 0 };
  for (const r of used) if (r.difficulty !== "Unknown") votes[r.difficulty]++;
  const top = Math.max(votes.Easy, votes.Moderate, votes.Hard);
  const leaders = (["Easy", "Moderate", "Hard"] as const).filter(
    (d) => votes[d] === top,
  );
  return {
    scope,
    count: used.length,
    // A rating describes one instructor, so it is not carried over to a
    // section taught by someone else.
    rating:
      scope === "professor" && ratings.length
        ? Math.round(
            (ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10,
          ) / 10
        : null,
    difficulty: !top
      ? "Unknown"
      : leaders.length === 1
        ? leaders[0]
        : "Moderate",
    workload: scope === "professor" ? used[0].workload : "Varies by professor",
    citations: used.slice(0, 3).map((r) => r.citation),
  };
}

const easyWords =
  /\b(easy|easiest|easier|light workload|not (?:too |that |very )?(?:bad|hard|difficult)|manageable|chill|gpa booster|doable)\b/g;
const hardWords =
  /\b(hard|hardest|harder|difficult|tough|brutal|heavy workload|time[- ]consuming|weed[- ]?out|nightmare|rough)\b/g;

// Each post gets one vote. A lean needs at least two posts and a strict
// majority, so a single anecdote never labels a course.
export function redditLean(posts: SourceCitation[]): "Easy" | "Hard" | null {
  let easy = 0;
  let hard = 0;
  for (const post of posts) {
    const text = post.excerpt.toLowerCase();
    const e = text.match(easyWords)?.length ?? 0;
    // Remove "not hard"-style phrases first so they do not count as "hard".
    const h = text.replace(easyWords, " ").match(hardWords)?.length ?? 0;
    if (e > h) easy++;
    else if (h > e) hard++;
  }
  if (easy + hard < 2 || easy === hard) return null;
  return easy > hard ? "Easy" : "Hard";
}

const wantsEasy =
  /\b(easy|easier|easiest|light|chill|manageable|low[- ]workload|gpa)\b/i;
const wantsProfessor =
  /\b(professors?|instructors?|teachers?|rated|ratings?|reviews?)\b/i;
const difficultyWeight = { Easy: 2, Moderate: 0.5, Hard: -2, Unknown: 0 };

// Added to the keyword-match score. Evidence only matters when the request
// asks about it; otherwise the rating stays a small tie-breaker.
export function evidenceScore(course: EvidenceCourse, prompt: string): number {
  let score = (course.rating ?? 0) / 10;
  if (wantsEasy.test(prompt))
    score += difficultyWeight[course.difficulty as Difficulty] ?? 0;
  if (wantsProfessor.test(prompt) && course.rating !== null)
    score += course.rating - 3;
  return score;
}

export function asksAboutEvidence(prompt: string): boolean {
  return (
    wantsEasy.test(prompt) ||
    wantsProfessor.test(prompt) ||
    /workload|difficult/i.test(prompt)
  );
}
