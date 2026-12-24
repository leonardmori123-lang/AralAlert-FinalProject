# AralAlert demo script

The presentation is 10 to 15 minutes. This script runs about 13 minutes and leaves 2 for questions.
Two students present, so each part has a speaker: **S1** and **S2**. Swap them if you like, but both
of you must speak and both must be able to answer every question.

Say it in your own words. Do not read it out.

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

## Rehearse these two answers first

Both of you should be able to say these without looking. Practice each one out loud until it takes
about 20 seconds.

### "How does your algorithm work?"

> "We use a Random Forest. It is 50 decision trees that vote. Each tree asks yes or no questions
> about a student, like 'is the midterm grade 2.5 or better?', until it reaches a risk level. Each
> tree learns from a different random mix of records and looks at different inputs, so they don't
> all think the same. All 50 trees check the student, and the level with the most votes wins."

Remember: **50 trees, ask questions, all different, vote.**

One rule to add if asked: a student is marked At-Risk when at least half of the trees say At-Risk.

### "Why did you use Random Forest?"

> "Three reasons. First, one tree can easily be wrong, but many trees voting are steadier. Second,
> it handles our mixed inputs, like attendance, quizzes and grades. Third, we tested it against one
> Decision Tree and Logistic Regression, and it scored highest: 0.870, against 0.835 and 0.852. The
> lead is small, and our data is made up, so we don't claim this score for real students."

Remember: **steadier, mixed inputs, tested highest.**

If asked what 0.870 is: it is the **macro F1**, one score from 0 to 1 that counts all four risk
levels equally.

**If your mind goes blank,** start with "It is 50 trees that vote." The rest follows from there.
The admin Dashboard also has a short version at the bottom, under **How the prediction works**.

## Timeline

| Time        | Speaker | Part                               |
| ----------- | ------- | ---------------------------------- |
| 0:00–1:00   | S1      | Concept and motivation             |
| 1:00–2:00   | S2      | Architecture and stack             |
| 2:00–4:00   | S1      | The algorithm                      |
| 4:00–9:30   | S2 + S1 | Live demo (S2 drives, S1 explains) |
| 9:30–11:30  | S1      | Model report, number by number     |
| 11:30–13:00 | S1 + S2 | Challenges and how we solved them  |
| 13:00–15:00 | Both    | Questions                          |

Rehearse with a timer. If you run late, skip steps 8 and 11 of the demo.

## 1. Concept and motivation (S1)

- Advisers often see a problem late. By the time a student fails, there is little time to help.
- AralAlert takes a class record the adviser already keeps and shows **which students need help
  first and what sets them apart**, so the adviser can talk to them early.
- It is built for one subject: **CC 316 Applications Development and Emerging Technologies**.
- It is not a chatbot and it calls no outside AI. The model is our own code, inside our own server.
- It is a **prototype**. It learned from computer-generated students, and it does not give grades.

## 2. Architecture and stack (S2)

Show this:

```
Browser (HTML, CSS, JS)  ──https──►  Express server (Node.js)  ──►  PostgreSQL (Neon)
  adviser, admin and                   routes + validation             users, sections, students,
  student pages                        CSV import ──► Random Forest    records, predictions,
                                       (src/ml, models/model-v3.json)  notes, audit log
```

- **Front end:** plain HTML, CSS and JavaScript. No framework and no build step.
- **Back end:** Node.js and Express. Request bodies are checked with zod, passwords are hashed with
  bcrypt, changes need a CSRF token, and failed sign-ins are rate limited.
- **Database:** PostgreSQL on Neon. We write the SQL ourselves and change tables only through
  numbered migration files.
- **Roles:** admin, adviser, student. The server checks them. An adviser only sees their own
  sections, and a student only sees their own records.
- **Hosting:** Render, deployed from GitHub.
- **Quality:** more than 800 automated tests, lint and formatting checks, run by GitHub Actions on
  every push.

## 3. The algorithm (S1)

### How we found it

- We read published studies about predicting student performance. The same few methods keep coming
  up: Decision Tree, Random Forest and Logistic Regression, among others.
- Then we did not just trust the studies. We wrote all three and tested them on the same records.

### How it works

- **One decision tree** asks yes/no questions about a student, such as "is the midterm grade 2.5 or
  better?" Each answer leads to the next question, and the end of the path is a risk level. In
  training, the tree picks the question that best separates the levels (lowest **Gini impurity**).
- **A Random Forest** is many trees. Ours has **50**. Each tree learns from its own random sample of
  the training records (some repeat, some are left out), and at each question it may only look at a
  random **4 of the 8** inputs. So the trees are different from each other.
- **They vote.** The level with the most votes wins. A student is marked At-Risk when at least half
  of the trees vote At-Risk. The share of votes shows how sure the model is.
- **Reasons** are separate from the trees. We compare each input with a typical Good student and
  show the biggest gaps, giving more weight to the inputs the model uses most. They are
  comparisons, not causes.
- **Suggested actions** are rules we wrote. The AI did not learn them.

### Why we used it

- It handles percentages, grades and ratings together.
- One tree follows its training data too closely. Many trees voting give a steadier answer.
- On our test records it scored highest of the three: macro F1 **0.870**, against 0.852 for Logistic
  Regression and 0.835 for one Decision Tree. The lead over Logistic Regression is small.

### Our basis

Read these papers before the day. Say only what is written here.

| Study                       | What they found                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| Yağcı (2022)                | 1,854 students. Random Forest tied for best accuracy (0.746). Logistic Regression had 0.717.      |
| Nugraha et al. (2026)       | 649 students. Random Forest 92.6%, Decision Tree 91.7% (not a significant gap), Logistic 89.2%.   |
| Sombat et al. (2024)        | 1,336 students. A Random Forest scored F1 between 84% and 88%, inside a web application.          |
| Santos and Henriques (2023) | Random Forest gave the best at-risk result using all course data (AUC 0.756).                     |
| Wickramasinghe (2025)       | 621 students. A weighted Random Forest: 91% accuracy, but it caught only 65% of at-risk students. |

These studies used other students and other inputs. They support **choosing** the method. They do
not tell anyone how accurate AralAlert is.

## 4. Live demo (S2 drives, S1 explains)

1. **Sign in** (Window A) as `adviser@aralalert.test`. Point at the subject line and the
   "Prototype" line under the top bar. (20 s)
2. **Import with a mistake.** Import, subject CC 316, section `BSIT-3D`, program `BSIT`, 3rd year,
   file `BSIT-3C-week1-one-wrong-row.csv`. The page says nothing was saved and shows **line 7,
   attendance_rate, must be from 0 to 100**. Say: one bad row never half-saves a class. (40 s)
3. **Import the clean file**, `BSIT-3C-week1.csv`. 30 students: **6 At-Risk, 8 Average, 11 Good, 5
   Excellent**, and 2 have no midterm yet. (30 s)
4. **Open the worklist** and choose section BSIT-3D. Students who need help are first. (20 s)
5. **Open the first student, Francis Mendoza.** 84% of the trees voted At-Risk. Show the three
   reasons (early-term grade 4.98, midterm 4.42, attendance 66.6%) and the suggested actions. Say
   again: comparisons, not causes. (60 s)
6. **Write a note:** "Met after class. We agreed on a weekly check-in every Friday." Set a date.
   Show that **Student can see this note** is ticked. Save. Say: Francis has no account yet. (30 s)
7. **Next week.** Import `BSIT-3C-week2.csv` into BSIT-3D: 0 added, 30 updated. On the worklist there
   are now **7 At-Risk**. Three At-Risk students show **Improved**, and four others became At-Risk
   (**Worse**). Open an improved student and show **Earlier weeks**. (50 s)
8. **Another subject.** Change **Subject** to PC 315. It says there is no class record yet. Say: an
   adviser can keep other subjects, but the model was made for CC 316 and the page says so. Change
   it back. (20 s)
9. **Admin** (Window B). The Dashboard shows totals only. Then Users, **New user**, role Student,
   student number `2024-9011`. Francis Mendoza appears by itself. Type the email
   `demo.student@aralalert.test`, create the account and **press Copy password**. (50 s)
10. **Student** (Window C). Sign in with that email and pasted password. To choose a new password,
    paste the temporary one as the current password, then type a new one twice. Show
    **My status** ("Needs attention", not a failing label), then **Adviser notes**. The note from
    step 6 is there, although it was written before the account existed. (60 s)
11. **Phone.** Show the worklist as cards. (15 s)

**If something fails:** do not debug in front of the room. Say "let me show the same step on the
laptop", switch to the backup, or show the matching screenshot.

## 5. Model report, number by number (S1)

Open **Model report** and go from the top.

**The warning box.** 2,000 computer-generated records, so the scores show how well the model learned
those records, not how well it predicts real students.

**Subject.** A sample grading system: quizzes 30%, oral recitation 20%, projects 10%, term exam 40%.
The mix of grades (10% Excellent, 35% Good, 40% Average, 15% At-Risk) is our assumption.

**Training data.** We made 2,020 rows and removed 20 duplicates, leaving 2,000. **1,599** were used
for training and **401** were set aside for testing. The model never saw the 401 while learning.

**Dataset profile.**

| Number                     | Meaning                                                       |
| -------------------------- | ------------------------------------------------------------- |
| Excellent 11.5% (230)      | How many of the 2,000 records are at each level.              |
| Good 31.9% (638)           | "                                                             |
| Average 40.2% (803)        | "                                                             |
| At-Risk 16.4% (329)        | At-Risk is a small group, so we watch its recall separately.  |
| Blank midterms 11.8% (235) | Records without a midterm grade. We fill in the middle value. |
| Duplicates 1.0% (20)       | Repeated rows, removed before training.                       |

**Input averages by risk level.** The average of each input inside each level. For example,
attendance is 96.18% for Excellent and 66.28% for At-Risk. This describes the made-up data.

**Test results** (on the 401 records):

| Number                       | Meaning                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------- |
| Macro F1 **0.870**           | One score from 0 to 1. F1 is worked out for each level, then averaged equally. Target 0.80. |
| At-Risk recall **87.9%**     | 58 of the 66 At-Risk records were caught. Target 85%.                                       |
| Accuracy **86.5%**           | 347 of 401 were put in the right level.                                                     |
| Baseline 0.852, 83.3%, 86.0% | The same three scores for Logistic Regression.                                              |

**✓ marks.** The page works the scores out again from the confusion matrix and checks that they
match.

**Algorithm comparison.** **CV** means cross-validation: the training part is cut into 5 pieces, the
model learns from 4 and is checked on the 5th, five times. Random Forest 0.833, Decision Tree 0.800,
Logistic Regression 0.817. On the test set: 0.870, 0.835, 0.852.

**Results by risk level.** **Precision:** when the model says a level, how often it is right.
**Recall:** of those really in that level, how many it found. **F1** balances the two.

| Level     | Precision | Recall | F1    | Records |
| --------- | --------- | ------ | ----- | ------- |
| Excellent | 0.827     | 0.935  | 0.878 | 46      |
| Good      | 0.838     | 0.852  | 0.845 | 128     |
| Average   | 0.884     | 0.851  | 0.867 | 161     |
| At-Risk   | 0.906     | 0.879  | 0.892 | 66      |

**Confusion matrix.** Each row is the true level, each column is what the model said. The diagonal
(43, 109, 137, 58) is correct. Every mistake is only one level away. The most serious ones are the
**8** At-Risk students it called Average.

**Most important inputs.** We shuffle one input so it becomes useless and see how far macro F1
drops. Early-term grade 0.207 and midterm grade 0.205 matter most. Then quiz 0.042, attendance
0.033, activity 0.025, previous GWA 0.022, participation 0.016, study hours 0.009. The two grades are
strong partly because of how we built the data: they are close to the final grade.

**What we do not claim.** Read these three lines aloud. They are short.

## 6. Challenges and how we solved them (S1 and S2)

| Challenge                                          | What we did                                                                                                 |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| No real student data                               | Made 2,000 records with a fixed seed, labelled the model a prototype and built a back-test for past classes |
| Not overselling the AI                             | Show two simpler models next to the forest and never claim accuracy on real students                        |
| The teacher asked for a system that is not general | Built it around one subject, CC 316, and warn on any other subject                                          |
| A note for a student who has no account yet        | The note is saved on the class record; the account finds it by student number                               |
| A mistyped student number could mix two students   | The import refuses a number already saved under a different name                                            |
| Students without a midterm grade                   | Still scored, with "results are less certain"                                                               |
| Messy CSV files from advisers                      | All-or-nothing import that lists every problem by line and column                                           |
| A free database that sleeps                        | Sessions live in PostgreSQL, and expired ones are cleaned at sign-in, not by a timer                        |
| Secrets committed by mistake                       | Rotated them at once, kept `.env` out of Git, and keep placeholders in `.env.example`                       |
| A page that scrolled sideways on small phones      | Fixed the layout and checked the pages at phone width                                                       |

## 7. Questions you should expect

**How does your algorithm work? Why Random Forest and not something else?**
See [Rehearse these two answers first](#rehearse-these-two-answers-first).

**How accurate is it?**
On our computer-generated test set, macro F1 is 0.870 and it catches 87.9% of At-Risk records. That
does not prove accuracy on real students.

**Did you tune it on the test set?**
No. The forest settings and the At-Risk threshold were chosen by cross-validation on the training
part only.

**Why is the data computer-generated?**
Real grades need written permission from an adviser and the school. If we get it, anonymized records
stay in the ignored `private-data/` folder, never in GitHub.

**How could you check it on real students?**
The Back-test page: upload a past class with the final grades, without names. It compares what the
model would have said with what happened, and saves nothing.

**The model was made for CC 316. Why can I choose other subjects?**
So the adviser can keep those records in one place. The same model scores them and the page warns
that it was not tested for them. To support a subject properly we would need its grading system and
data, then train and test a model for it.

**Can a student see everything the adviser writes?**
Only the notes with **Student can see this note** ticked. A student never sees other students or the
vote shares.

**Can an admin browse student names?**
No. The dashboard has totals only. To make a student account the admin types one exact student
number and sees that one student's name and section. There is no search or list, and lookups are
limited to 20 a minute.

**Can two advisers see each other's students?**
No. Every adviser query is limited to that adviser's sections, and tests check it.

**Is it a chatbot or does it call an AI API?**
No to both. The model is our own code and runs inside the server.

**Where does the data go?**
Browser, our server, our PostgreSQL database. Student records are not sent to any AI company.

**How would you retrain it?**
Put labelled records in a CSV, run `npm run train`, review the report, commit the new model file and
run `npm run seed`.

**What is deployed where?**
Code on GitHub, server on Render, database on Neon.

**What would you do next?**
Test on real, permitted records, then train and test a model for each subject.

**Did you use AI tools to build it?**
Yes. We used an AI coding assistant to help write and review code and documentation, as the README
says. We ran and tested everything ourselves, and the model itself is our own code.

## Checklist for the last 5 minutes

- [ ] Laptop and phone charged, phone on mobile data
- [ ] The site is awake and the three windows are ready
- [ ] Demo data cleaned (step 2 above)
- [ ] Both of you can say the two numbers: **0.870** macro F1 and **87.9%** At-Risk recall
- [ ] After your grades are released: deactivate the demo accounts under Admin > Users (not before,
      so the instructor can still try the system)
