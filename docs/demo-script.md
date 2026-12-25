# AralAlert demo script

The presentation is **10 minutes**. This script talks for about 8 and a half minutes and leaves 1 and
a half for questions. Two students present, so each part has a speaker: **S1** and **S2**. Swap them
if you like, but both of you must speak and both must be able to answer every question.

Say it in your own words. Do not read it out. Time yourselves at least twice.

## Before you walk in

Do this 30 minutes earlier, not in the room.

1. Open <https://aralalert.onrender.com> and wait for it to load. Sign in and check that **Model
   report** says **version 3**. If it does not, run `npm run seed` against the Neon database.
2. Clean the demo data in the Neon SQL editor, so the live import starts from nothing:

   ```sql
   DELETE FROM students WHERE student_no LIKE '2024-9%';
   DELETE FROM sections WHERE code IN ('BSIT-3C', 'BSIT-3D');
   DELETE FROM users WHERE email = 'demo.student@aralalert.test' AND role = 'student';
   ```

3. Put the files from `demo/` on the desktop.
4. Open three windows and arrange them in this order:
   - **Window A:** normal browser, sign-in page (you will sign in as the adviser in front of them).
   - **Window B:** private window, sign-in page, for the admin.
   - **Window C:** a different browser (for example Edge), sign-in page, for the student.
5. Know the admin password. The demo accounts use the demo password.
6. Backup: the app running on your laptop (`npm run dev`, <http://localhost:3000>) with its own
   database, and the pictures in `docs/screenshots/`. If the hosted site is down, the README explains
   how to share the laptop through a Cloudflare tunnel.
7. **5 minutes before your turn:** open the site again (a free server sleeps when nobody uses it),
   sign in as the admin in Window B, and sign in as the adviser on a phone using mobile data. Do not
   do this earlier: an account is signed out after 30 minutes without activity.

## Rehearse these answers first

Both of you should be able to say these without looking. Practice each one out loud until it takes
about 20 seconds.

**How does your algorithm work?**

> It is a Random Forest: 50 decision trees. A decision tree asks yes or no questions about a student,
> like "is the midterm grade 2.5 or better?", until it reaches a risk level. Each tree learns from a
> different random sample of the training records and sees only some of the inputs at each question,
> so the trees differ. All 50 vote, and the level with the most votes wins. The share of votes is the
> percentage on the screen.

If they ask for more:

- **What goes in:** 8 numbers per student, such as attendance, early-term grade, midterm grade and
  quiz average.
- **What comes out:** Excellent, Good, Average or At-Risk.
- **How a tree picks its questions:** it chooses the question that best separates the students into
  their risk levels (this is called Gini impurity).
- **Where it learned:** 1,599 made-up students. It was then tested on 401 it had never seen.
- **Who wrote it:** we wrote the forest ourselves in JavaScript (`src/ml/`). No AI library and no
  online AI.
- **The reasons on the screen** are not from the trees. They compare the student with a typical Good
  student.

**Why did you use Random Forest?**

> Because it scored best when we compared it with a Decision Tree and Logistic Regression on the same
> records: macro F1 0.870, against 0.835 and 0.852. It works well with table data like a class record,
> one tree alone is easy to fool but many trees voting are steadier, it gives a percentage that shows
> when it is unsure, and published studies on student performance also use it.

If they push:

- **"What is 0.870?"** A score from 0 to 1 that treats all four levels equally, so the small At-Risk
  group counts as much as the big ones.
- **"Logistic Regression is almost the same."** Yes, the lead is small. We say so. Our data is made
  up and tidy, which makes a simple method do well. We would compare again on real records.
- **"Did you try a neural network?"** No. We did not build or test one, so we do not claim the forest
  beats it.

**How does your dataset work?**

> It is 2,000 made-up CC 316 students. Our program picks how strong each student is, creates quiz,
> recitation, project and exam scores with some luck, and works out the final grade with a sample
> grading system. The model only sees what an adviser would know before the final exam.

## Timeline

| Time       | Speaker   | Part                                |
| ---------- | --------- | ----------------------------------- |
| 0:00–0:40  | S1        | 1. The concept                      |
| 0:40–1:20  | S2        | 2. Architecture                     |
| 1:20–1:50  | S2        | 3. The data                         |
| 1:50–3:00  | S1        | 4. The algorithm and our basis      |
| 3:00–7:10  | S2 and S1 | 5. Live demo                        |
| 7:10–7:55  | S1        | 6. How good the model is            |
| 7:55–8:30  | S1 and S2 | 7. Challenges and how we fixed them |
| 8:30–10:00 | Both      | 8. Questions                        |

## 1. The concept (S1, 40 seconds)

> "A faculty adviser monitors how students are doing, spots the ones at risk of failing and arranges
> help. The problem is timing: by the time a failing grade is certain, it is too late. AralAlert reads
> the class record every week and estimates, for one subject, **CC 316 Applications Development and
> Emerging Technologies**, how each student is likely to finish. It puts the students who need help
> first and says why. It is not a chatbot and calls no online AI: the model is our own code on our own
> server. It is a prototype trained on made-up students."

## 2. Architecture (S2, 40 seconds)

Draw or show this:

```
Browser (HTML, CSS, JavaScript)
        |
Node.js + Express server ── sign-in, roles, CSRF, input checks
        |            |
        |        Random Forest in src/ml  <── models/model-v3.json
        |
PostgreSQL database (students, records, predictions, follow-ups, audit log)
```

> "A CSV goes in, the server checks every row, the model scores each student, the result is saved, and
> the worklist reads it back. The site runs on Render, and the database is on Neon."

## 3. The data (S2, 30 seconds)

Use the "How does your dataset work?" answer above, then add:

> "The data is made up because real grades are personal information under the Data Privacy Act and we
> have no written permission. So it shows that the system works, not how accurate it is on real
> students."

Details if asked: [dataset.md](dataset.md).

## 4. The algorithm and our basis (S1, 70 seconds)

> "We use a **Random Forest**, written by us. One decision tree is like Twenty Questions. We grow 50
> trees, each from a different sample, and let them vote. We tried 12 settings with 5-fold
> cross-validation, then tested on 401 students the model had never seen. We compared it with a
> Decision Tree and Logistic Regression on the same records, and the forest scored highest."

| Study                     | What they found                                                                        |
| ------------------------- | -------------------------------------------------------------------------------------- |
| Yağcı (2022)              | Random Forest tied for the best accuracy (0.746), ahead of Logistic Regression (0.717) |
| Nugraha et al. (2026)     | Random Forest highest on 649 students; its lead over one tree was not significant      |
| Sombat et al. (2024)      | A Random Forest reached F1 84–88% and was put in a web application                     |
| Santos & Henriques (2023) | Random Forest best for finding at-risk students from course activity data              |
| Wickramasinghe (2025)     | 91% accuracy but only 65% recall: accuracy alone is not enough                         |

> "These studies used other students, so they support our choice of method, not our numbers."

Full list and references: [algorithm-and-research.md](algorithm-and-research.md).

## 5. Live demo (S2 drives, S1 explains, about 4 minutes)

Use section code **BSIT-3D**, program **BSIT**, year **3rd year**.

| #   | Time | Do this                                                                                      | Say this                                                                                        |
| --- | ---- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1   | 10 s | Window A: sign in as adviser.                                                                | "Each role sees only its own pages."                                                            |
| 2   | 25 s | **Import.** Choose `BSIT-3C-week1-one-wrong-row.csv`.                                        | "One mistake in row 7: nothing is saved, and it says which line and column."                    |
| 3   | 20 s | Choose `BSIT-3C-week1.csv` and import.                                                       | "30 students scored by the model on our server."                                                |
| 4   | 15 s | Open the worklist, pick BSIT-3D.                                                             | "At-Risk first. Borderline means the trees were split."                                         |
| 5   | 40 s | Open **Francis Mendoza**.                                                                    | "84% of the trees say At-Risk. The reasons compare him with a typical Good student."            |
| 6   | 25 s | Log a follow-up, **untick** the share box, then log a second one with the box **ticked**.    | "One note is private. The other the student will see."                                          |
| 7   | 35 s | **Import** `BSIT-3C-week2.csv` into BSIT-3D.                                                 | "Next week: same students updated, and we see who improved and who got worse."                  |
| 8   | 35 s | Window B: **Users** → **New user** → Student, `2024-9011`, `demo.student@aralalert.test`.    | "The admin makes the account. The number finds the name. The temporary password is shown once." |
| 9   | 45 s | Window C: sign in as that student, set a password, open **My status** and **Adviser notes**. | "The student sees friendly wording and only the shared note, even though it was written first." |

Only if you are ahead of time: import into **PC 315** and show the subject dropdown, show the phone,
or open **Back-test** with `past-class-backtest.csv`.

## 6. How good the model is (S1, 45 seconds)

Open **Model report** and point, do not read every number.

> "The box at the top says it first: the students are made up, so these scores do not show accuracy on
> real students. On 401 students it had never seen, the model caught 58 of the 66 At-Risk students,
> and its macro F1 is 0.870, above the target of 0.80. Every mistake is only one level away. Grades
> matter most to the model."

### Study this: what is on the Model report

| On the screen                       | What it means                                                                                |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| "2,020 rows, 20 duplicates removed" | The clean set is 2,000: 1,599 to learn from and 401 for the test                             |
| Level bars                          | Every level appears in both parts, in the same proportion                                    |
| 3 algorithms                        | Forest, one tree and Logistic Regression on the same split                                   |
| Accuracy 86.5%                      | 347 of 401 put in the right level                                                            |
| Caught At-Risk students 87.9%       | 58 of the 66. The other 8 were called Average                                                |
| Macro F1 0.870                      | All four levels counted equally                                                              |
| Precision (At-Risk 90.6%)           | When the model says At-Risk, how often it is right                                           |
| Confusion matrix                    | Rows are the truth, columns the model's answer                                               |
| What matters most                   | Early-term grade 0.207 and midterm 0.205: how much the score drops if that input is mixed up |
| 0.833 ± 0.022                       | The cross-validation score used to choose the settings                                       |

## 7. Challenges and how we fixed them (S1 and S2, 35 seconds)

Say two or three of these, in your own words.

| Challenge                                     | What we did                                                                                                                  |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| No permission to use real grades              | Made a data generator for one subject, label every screen **Prototype**, and built a back-test for real records once allowed |
| Teacher: the AI must be specific, not general | Trained on one subject, CC 316, and every page names the subject                                                             |
| A wrong row could save half a class           | Import is all-or-nothing with the line and column of every problem                                                           |
| Students dropped from the list, or moved      | The system asks before removing or moving, and keeps their history                                                           |
| A student number reused for another person    | The import is refused when the name does not match the number                                                                |
| A shared note must not expose private ones    | A tick box on each note, and tests that a private note never reaches the student                                             |

## 8. Questions you will probably get

**Is this just a chatbot or an API call?** No. The forest is our JavaScript in `src/ml`, the trained
trees are in `models/model-v3.json`, and it runs inside our server. Turn off the internet on the
laptop copy and it still scores.

**Why not use a ready-made AI library?** So we can explain every step, and because the requirement was
an AI built into our system.

**Why Random Forest and not a neural network?** It handles small tables well, needs little data, and
we can explain the vote. We did not test a neural network, so we make no claim that we beat one.

**Why macro F1 and not only accuracy?** At-Risk is a small group and the most important one. Accuracy can
look high while missing many of them.

**The other methods are close. Why the forest?** Yes, Logistic Regression is close (0.852 against
0.870). The forest was highest in cross-validation and on the test set. We show all three.

**How accurate is it on your students?** We do not know yet. The data is made up. The back-test page
is how we would measure it.

**Does it work for PC 315 or other subjects?** The page lets you import a class for them and labels
it, but the model was trained only on the CC 316 sample data, so treat those results as even less
certain.

**Is the grading system CTU's?** No, it is a sample we wrote (quizzes 30, recitation 20, projects 10,
term exam 40). It must be checked against the syllabus.

**How do you protect the data?** Passwords are hashed, pages are checked on the server for each role,
every form needs a CSRF token, sign-ins are rate limited, and important actions are in an audit log.

**What if the adviser deletes or uploads the wrong file?** Removals and moves need a confirmation. A
file with any error saves nothing.

**What did each of you do?** Answer honestly from [team-contract.md](team-contract.md) and your own
commits, and say that AI tools helped, as the README does.

## Checklist the night before

- [ ] Both can explain how the forest works, why we chose it and how the data is made.
- [ ] Timed the whole talk under 9 minutes at least once.
- [ ] Ran the demo from start to end on the hosted site, then cleaned it with the SQL above.
- [ ] `npm test`, `npm run lint` and `npm run format:check` pass.
- [ ] Screenshots and this script are saved on the laptop and on a phone.
