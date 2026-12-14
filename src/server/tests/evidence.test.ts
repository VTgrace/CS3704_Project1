// AI-generated tests; a teammate reviews them in the pull request, per the
// team AI policy.
import test from "node:test";
import assert from "node:assert/strict";
import type { Dependencies, ReviewRecord } from "../contracts";
import type { SourceCitation } from "../../src/types/index";
import {
  evidenceScore,
  redditLean,
  sameProfessor,
  summarizeReviews,
} from "../evidence";
import { recommend } from "../recommend";
import { rankingInput } from "../rankingInput";
import { parseTimetable } from "../providers/vt";
import { defaultFilters } from "../../src/data/mockData";

const row = (crn: string, course: string, instructor: string, time: string) =>
  `<tr><td>${crn}</td><td>${course}</td><td>Course ${course}</td><td>L</td><td>Face-to-Face Instruction</td><td>3</td><td>40</td><td>${instructor}</td><td>T R</td><td>${time}</td><td>MCB 100</td><td>10T</td></tr>`;
const page = (...rows: string[]) =>
  `<table summary="This table displays the Timetable of Classes"><tr><td>CRN</td><td>Course</td></tr>${rows.join("")}</table>`;
const timetable = parseTimetable(
  page(
    row("11111", "CS-3114", "JA Smith", "10:00AM</td><td>11:15AM"),
    row("22222", "CS-3214", "N/A", "12:30PM</td><td>1:45PM"),
    row("33333", "CS-3304", "RT Jones", "2:00PM</td><td>3:15PM"),
  ),
  "Fall 2026",
);

const review = (
  courseId: string,
  professor: string,
  rating: number | null,
  difficulty: ReviewRecord["difficulty"],
  n = 0,
): ReviewRecord => ({
  courseId,
  professor,
  rating,
  difficulty,
  workload: "6 hours/week",
  citation: {
    id: `rmp-${courseId}-${professor}-${n}`,
    source: "ratemyprofessors",
    title: `Rate My Professors · ${professor} · ${courseId}`,
    url: "https://www.ratemyprofessors.com/professor/1",
    retrievedAt: "2026-11-01T00:00:00.000Z",
    excerpt: "Review excerpt.",
    courseIds: [courseId],
  },
});
const post = (
  courseId: string,
  id: string,
  excerpt: string,
): SourceCitation => ({
  id: `reddit-${id}`,
  source: "reddit",
  title: excerpt.slice(0, 40),
  url: `https://www.reddit.com/r/VirginiaTech/comments/${id}/x/`,
  retrievedAt: "2026-11-01T00:00:00.000Z",
  excerpt,
  courseIds: [courseId],
});
const ready = (source: "ratemyprofessors" | "reddit") => ({
  source,
  state: "ready" as const,
  detail: "test",
});
function deps(reviews: ReviewRecord[], posts: SourceCitation[]): Dependencies {
  return {
    timetable: async () => ({
      items: structuredClone(timetable),
      status: { source: "vt-timetable", state: "ready", detail: "test" },
    }),
    catalog: async () => ({
      items: [],
      status: { source: "vt-catalog", state: "unavailable", detail: "test" },
    }),
    reviews: async () => ({
      items: reviews,
      status: ready("ratemyprofessors"),
    }),
    reddit: async (ids) => ({
      items: posts.filter((p) => ids.includes(p.courseIds[0])),
      status: ready("reddit"),
    }),
  };
}
const ask = (prompt: string) => ({
  prompt,
  filters: defaultFilters,
  events: [],
});

test("professor names match across initials, order, and titles, but not placeholders", () => {
  assert.equal(sameProfessor("JA Smith", "Jane Smith"), true);
  assert.equal(sameProfessor("Smith, Jane", "jane smith"), true);
  assert.equal(sameProfessor("Dr. Jane Smith", "J Smith"), true);
  assert.equal(sameProfessor("Smith", "Jane Smith"), true);
  assert.equal(sameProfessor("Jane Smith", "John Smith"), false);
  assert.equal(sameProfessor("RT Jones", "Jane Smith"), false);
  assert.equal(sameProfessor("Not listed", "Not listed"), false);
  assert.equal(sameProfessor("Staff", "Staff"), false);
  assert.equal(sameProfessor("", "Jane Smith"), false);
});

test("reviews for the section's professor are averaged", () => {
  const summary = summarizeReviews(
    [
      review("CS 3114", "Jane Smith", 4.5, "Easy", 1),
      review("CS 3114", "Jane Smith", 3.6, "Easy", 2),
      review("CS 3114", "Jane Smith", null, "Hard", 3),
      review("CS 3114", "Other Person", 1, "Hard", 4),
      review("CS 9999", "Jane Smith", 1, "Hard", 5),
    ],
    "CS 3114",
    "JA Smith",
  );
  assert.equal(summary?.scope, "professor");
  assert.equal(summary?.count, 3);
  assert.equal(summary?.rating, 4.1);
  assert.equal(summary?.difficulty, "Easy");
  assert.equal(summary?.citations.length, 3);
});

test("another professor's reviews give course difficulty but never a rating", () => {
  const summary = summarizeReviews(
    [review("CS 3214", "Pat Lee", 4.9, "Hard")],
    "CS 3214",
    "Not listed",
  );
  assert.equal(summary?.scope, "course");
  assert.equal(summary?.rating, null);
  assert.equal(summary?.difficulty, "Hard");
  assert.equal(summary?.workload, "Varies by professor");
  assert.equal(summarizeReviews([], "CS 3214", "Pat Lee"), null);
});

test("split or absent difficulty votes do not overstate the evidence", () => {
  const split = summarizeReviews(
    [
      review("CS 3114", "Jane Smith", 4, "Easy", 1),
      review("CS 3114", "Jane Smith", 4, "Hard", 2),
    ],
    "CS 3114",
    "Jane Smith",
  );
  assert.equal(split?.difficulty, "Moderate");
  const none = summarizeReviews(
    [review("CS 3114", "Jane Smith", null, "Unknown")],
    "CS 3114",
    "Jane Smith",
  );
  assert.equal(none?.difficulty, "Unknown");
  assert.equal(none?.rating, null);
});

test("Reddit lean needs two agreeing posts and understands 'not hard'", () => {
  const p = (text: string, i: number) => post("CS 3114", `p${i}`, text);
  assert.equal(redditLean([]), null);
  assert.equal(redditLean([p("CS 3114 was easy", 1)]), null);
  assert.equal(
    redditLean([p("CS 3114 was easy", 1), p("honestly not that hard", 2)]),
    "Easy",
  );
  assert.equal(
    redditLean([p("brutal and time-consuming", 1), p("really tough", 2)]),
    "Hard",
  );
  assert.equal(
    redditLean([p("easy A", 1), p("so difficult", 2)]),
    null,
    "a tie is not a lean",
  );
  assert.equal(
    redditLean([p("who teaches this?", 1), p("when is registration", 2)]),
    null,
  );
});

test("evidence only moves the score when the request asks about it", () => {
  const [course] = structuredClone(timetable);
  const easy = { ...course, difficulty: "Easy", rating: 4.5 };
  const hard = { ...course, difficulty: "Hard", rating: 2 };
  assert.ok(
    evidenceScore(easy, "an easy class") -
      evidenceScore(hard, "an easy class") >=
      4,
  );
  assert.ok(
    evidenceScore(easy, "a well rated professor") >
      evidenceScore(hard, "a well rated professor") + 2,
  );
  assert.ok(
    Math.abs(
      evidenceScore(easy, "CS class") - evidenceScore(hard, "CS class"),
    ) < 1,
    "without an evidence request the rating is only a tie-breaker",
  );
});

test("an initials-only timetable instructor still receives review evidence", async () => {
  const result = await recommend(
    ask("CS classes"),
    deps([review("CS 3114", "Jane Smith", 4.4, "Moderate")], []),
  );
  const course = result.courses.find((c) => c.id === "CS 3114")!;
  assert.equal(course.rating, 4.4);
  assert.equal(course.difficulty, "Moderate");
  assert.ok(course.citations?.some((s) => s.source === "ratemyprofessors"));
  assert.match(course.reason, /rated 4\.4\/5/);
  assert.match(course.reason, /student opinions/);
  assert.ok(course.tags.includes("Student opinions"));
});

test("asking for an easy class ranks by review difficulty, not course number", async () => {
  const reviews = [
    review("CS 3114", "Jane Smith", 3, "Hard"),
    review("CS 3304", "Rob Jones", 4, "Easy"),
  ];
  const plain = await recommend(ask("CS classes"), deps(reviews, []));
  assert.equal(plain.courses[0].id, "CS 3304", "rating breaks the tie");
  const easy = await recommend(ask("an easy CS class"), deps(reviews, []));
  assert.deepEqual(
    easy.courses.map((c) => c.id),
    ["CS 3304", "CS 3214", "CS 3114"],
  );
  assert.ok(!easy.warnings?.some((w) => /not enough matching review/.test(w)));
});

test("Reddit posts supply difficulty when there are no reviews and re-rank the options", async () => {
  const posts = [
    post("CS 3214", "a1", "CS 3214 is brutal, so time-consuming"),
    post("CS 3214", "a2", "CS 3214 was the hardest class I took"),
    post("CS 3304", "b1", "CS 3304 is pretty easy"),
    post("CS 3304", "b2", "CS 3304 was manageable and chill"),
    post("CS 3114", "c1", "CS 3114 easy A"),
  ];
  const result = await recommend(ask("an easy CS class"), deps([], posts));
  assert.deepEqual(
    result.courses.map((c) => [c.id, c.difficulty]),
    [
      ["CS 3304", "Easy"],
      ["CS 3114", "Unknown"],
      ["CS 3214", "Hard"],
    ],
  );
  assert.match(result.courses[0].reason, /r\/VirginiaTech posts/);
  assert.match(result.courses[1].reason, /unverified/);
});

test("review difficulty is not overridden by Reddit", async () => {
  const result = await recommend(
    ask("an easy CS class"),
    deps(
      [review("CS 3114", "Jane Smith", 4, "Hard")],
      [
        post("CS 3114", "d1", "CS 3114 is easy"),
        post("CS 3114", "d2", "CS 3114 so easy"),
      ],
    ),
  );
  const course = result.courses.find((c) => c.id === "CS 3114")!;
  assert.equal(course.difficulty, "Hard");
  assert.match(course.reason, /imported Rate My Professors records/);
});

test("no evidence still warns and never invents a rating or difficulty", async () => {
  const result = await recommend(ask("an easy CS class"), deps([], []));
  assert.ok(result.courses.every((c) => c.rating === null));
  assert.ok(result.courses.every((c) => c.difficulty === "Unknown"));
  assert.ok(result.warnings?.some((w) => /not enough matching review/.test(w)));
});

test("the LLM is given the professor, difficulty source, and workload", async () => {
  let seen: ReturnType<typeof rankingInput> | undefined;
  await recommend(ask("an easy CS class"), {
    ...deps([review("CS 3114", "Jane Smith", 4.4, "Easy")], []),
    rank: async (request, candidates) => {
      seen = rankingInput(request, candidates);
      return [];
    },
  });
  const candidate = seen!.candidates.find((c) => c.courseId === "CS 3114")!;
  assert.equal(candidate.professor, "JA Smith");
  assert.equal(candidate.difficulty, "Easy");
  assert.equal(candidate.difficultySource, "ratemyprofessors");
  assert.equal(candidate.rating, 4.4);
  assert.equal(candidate.workload, "6 hours/week");
});
