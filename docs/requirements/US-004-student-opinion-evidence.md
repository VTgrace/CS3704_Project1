<!--
Story produced from the team contract enhancement idea: "Improve results to
also use information from reddit and rate my professor for things like
difficulty of a class or professor quality". AI-generated following
docs/templates/user-story.md; reviewed by the team in the pull request.
Grounded in: src/server/recommend.ts, src/server/evidence.ts,
src/server/providers/reviews.ts, src/server/providers/reddit.ts,
src/server/rankingInput.ts.
-->

# User Stories: Hokie Scheduler

## US-004 — Use student opinions for difficulty and professor quality

**Story:** As a student asking Hokie Scheduler for an easy class or a well-rated professor, I want recommendations to reflect Rate My Professors and r/VirginiaTech evidence, so that the ranking and the difficulty shown match what students actually report instead of ignoring it.

**Acceptance Criteria**
1. Given the review import has records for a course's professor under a full name (e.g. "Jane Smith"), when the timetable lists that instructor by initials or in "Last, First" order (e.g. "JA Smith"), then the section shows that professor's rating and difficulty and cites the records.
2. Given several review records match a section's professor, when the course is shown, then the rating is the average of the records and the difficulty is the majority vote, with a tie shown as "Moderate".
3. Given a section's instructor is not listed or has no records, when other professors' records exist for the same course, then the course difficulty is shown from those records and the rating stays empty.
4. Given the review import has no difficulty for a course, when at least two r/VirginiaTech posts about it agree that it is easy or hard and outnumber posts saying the opposite, then that difficulty is shown and attributed to Reddit; a single post or a tie shows no difficulty.
5. Given a course has difficulty from the review import, when Reddit posts disagree, then the review import's difficulty is kept.
6. Given my request asks for an easy class or light workload, when recommendations are ranked, then courses reported easy rank above courses with no evidence, which rank above courses reported hard.
7. Given my request asks about professors or ratings, when recommendations are ranked, then higher-rated professors rank above lower-rated ones.
8. Given my request does not ask about difficulty or professors, when recommendations are ranked, then the rating only breaks ties between otherwise equal matches.
9. Given a recommendation uses student-opinion evidence, when it is shown without the LLM, then its reason states the rating or difficulty, names the source, and says these are student opinions.
10. Given no review or Reddit evidence exists for any option, when I ask for an easy class, then no rating or difficulty is invented and a warning says there is not enough review evidence.

**Priority:** Should-have (MoSCoW)

**Related requirements:** Team contract enhancement idea "Improve results to also use information from reddit and rate my professor". Tests: `src/server/tests/evidence.test.ts`.

**Assumptions / dependencies:**
- Rate My Professors data still comes only from a permitted import or authorized feed (`RMP_IMPORT_FILE` / `RMP_FEED_URL`); this story does not add scraping.
- Reddit still requires approved API credentials and searches at most three courses per request, so Reddit can only label and reorder those top candidates.
- Reddit difficulty is a keyword reading of post text, not sentiment analysis; it is labelled as student opinion.
