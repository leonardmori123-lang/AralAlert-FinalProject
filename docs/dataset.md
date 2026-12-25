# How the dataset works

AralAlert's AI learned from **2,000 made-up students**. No real student record was used. This page
says what a record holds, how a made-up student is built, and what such data can and cannot prove.

## 1. The subject

The model is made for one subject: **CC 316 Applications Development and Emerging Technologies**, a
lecture subject.

The made-up class is graded with a **sample grading system** that we wrote. It is **not CTU's
official grading rules**.

| Grading part                        | Weight |
| ----------------------------------- | ------ |
| Quizzes                             | 30%    |
| Graded oral recitation              | 20%    |
| Projects, assignments, final report | 10%    |
| Term examination                    | 40%    |

A final percentage becomes a 1.0 to 5.0 grade (1.0 is best) with the table below. Inside a row the
grade is spread evenly.

| Percentage | Grade      |
| ---------- | ---------- |
| 95–99      | 1.1 to 1.5 |
| 85–93      | 1.6 to 2.0 |
| 75–84      | 2.1 to 2.5 |
| 50–74      | 2.6 to 3.0 |
| 20–49      | 3.1 to 4.0 |
| 0–19       | 4.1 to 5.0 |

A score of 100 is 1.0.

These are our assumptions. The training report prints the same list:

- The grading parts and the table are a sample. They still need checking against the syllabus.
- The table we had skips 94%. We treat 94% as 1.6.
- The mix of final grades (10% Excellent, 35% Good, 40% Average, 15% At-Risk) is our guess, not a
  count from a real class.
- The students and their behavior are invented.

## 2. The eight inputs

These are what an adviser can know **before the final exam**. They are the columns of the CSV file.

| Column             | What it means                                                      | Range    | Where the adviser gets it |
| ------------------ | ------------------------------------------------------------------ | -------- | ------------------------- |
| `attendance_rate`  | Share of classes attended                                          | 0 to 100 | Attendance record         |
| `study_hours_week` | Hours a week spent studying                                        | 0 to 40  | Asked from the student    |
| `prelim_grade`     | Early-term grade: quizzes, recitation and projects before midterms | 1 to 5   | Class record              |
| `midterm_grade`    | Midterm grade. **May be blank** if midterms are not in yet         | 1 to 5   | Class record              |
| `quiz_avg`         | Average quiz score                                                 | 0 to 100 | Class record              |
| `activity_avg`     | Average activity or project score                                  | 0 to 100 | Class record              |
| `prev_gwa`         | General weighted average of the previous semester                  | 1 to 5   | Student record            |
| `participation`    | Class participation rating, a whole number                         | 1 to 10  | The adviser's own rating  |

## 3. The answer the model learns: the risk level

Each record also has the right answer, called the **label**. It is the risk level of the student's
final grade.

| Risk level | Final grade | Meaning                        |
| ---------- | ----------- | ------------------------------ |
| Excellent  | 1.00–1.50   | On track for honors            |
| Good       | 1.75–2.25   | Doing well                     |
| Average    | 2.50–3.00   | Passing, but close to the line |
| At-Risk    | above 3.00  | Needs attention                |

A passing grade between two rows is rounded to the nearest 0.25 first (1.60 counts as 1.50, and 1.63
as 1.75). Any grade above 3.00 is At-Risk.

## 4. How one made-up student is built

The program is `scripts/generate-dataset.js`.

1. **Pick how strong the student is.** First a level is drawn using the assumed mix. Then an overall
   percentage is picked inside that level's range (Excellent 93–99, Good 79–92, Average 50–78,
   At-Risk 25–49). The model never sees this number.
2. **Make the scores.** For each grading part the student gets a score for the first half of the
   term and one for the second half. Each has random luck added. In the second half the student may
   speed up or slow down.
3. **Work out the final grade.** The two halves are averaged, weighted as in section 1, and turned
   into a grade with the table. That grade gives the label.
4. **Make the eight inputs** from the **first half only**, plus attendance, study hours and the
   previous GWA, which follow the student's overall level with random noise. The second half stays
   hidden, the same way a real adviser cannot see the future.
5. **Make it messy, a little.** About 12% of students get a blank midterm grade, and 20 rows are
   copied to act like records typed twice.

Because of the random luck in step 2, a student drawn as one level can end up with another label.

The program uses a **fixed seed** (2026), a starting number for its randomness. Running
`npm run generate-data` again gives exactly the same file.

## 5. The numbers

File: `data/synthetic-cc316-v2.csv`.

| Item                               | Number      |
| ---------------------------------- | ----------- |
| Rows read                          | 2,020       |
| Duplicate rows removed             | 20          |
| Records left                       | 2,000       |
| Used for training (80%)            | 1,599       |
| Set aside for testing (20%)        | 401         |
| Records with a blank midterm grade | 235 (11.8%) |

| Risk level | All records | Share | Training | Test |
| ---------- | ----------- | ----- | -------- | ---- |
| Excellent  | 230         | 11.5% | 184      | 46   |
| Good       | 638         | 31.9% | 510      | 128  |
| Average    | 803         | 40.2% | 642      | 161  |
| At-Risk    | 329         | 16.4% | 263      | 66   |

Averages of some inputs at each level:

| Risk level | Attendance | Early-term grade | Midterm grade | Quiz average |
| ---------- | ---------- | ---------------- | ------------- | ------------ |
| Excellent  | 96.18%     | 1.45             | 1.46          | 94.52        |
| Good       | 91.62%     | 1.95             | 2.02          | 85.27        |
| Average    | 81.20%     | 2.67             | 2.71          | 65.57        |
| At-Risk    | 66.28%     | 3.37             | 3.42          | 38.33        |

Before training, the program also fills a blank value with the middle value (median) of that column,
limits extreme values, and puts all inputs on a comparable scale. It learns these settings from the
training records only and saves them inside the model file, so a new student is treated the same
way.

## 6. Why the data is made up

Real grades are personal information under the **Data Privacy Act of 2012 (Republic Act 10173)**. We
do not have written permission to use real class records, so we made our own.

## 7. What this data can and cannot prove

**It can show** that the whole pipeline works: reading a class record, training a model, testing it
on records it never saw, and explaining a result.

**It cannot show** how accurate AralAlert is on real CTU students.

- All eight inputs come from one hidden level plus random noise, so they **move together**. For
  example, early-term and midterm grades have a correlation of 0.96 (1 would mean they always move in
  step). Real students are messier than this.
- The two grades are built from the same scores that later make the final grade. That is why they are
  the strongest inputs.
- Data this tidy is easy to separate with simple rules. It is a likely reason why the simpler
  Logistic Regression comes close to the Random Forest.

## 8. Next step: real data

1. Get the adviser's written permission, and ask if the school's data privacy officer must approve.
2. Remove names and student numbers. Keep the file in the `private-data/` folder, which Git ignores.
   It never goes to GitHub.
3. Upload the past class, with its final grades, on the **Back-test** page. It compares what the
   model would have said with what really happened, and saves nothing from the file.

## Where these facts come from

| Fact                               | File                                             |
| ---------------------------------- | ------------------------------------------------ |
| Subject, weights, table, grade mix | `src/ml/subject.js`                              |
| Inputs and ranges, risk levels     | `src/ml/config.js`                               |
| How a student is built             | `scripts/generate-dataset.js`                    |
| Counts and averages                | `models/model-v3.json` (`profile` and `dataset`) |
| Cleaning steps                     | `src/ml/preprocessing.js`                        |
| Correlation                        | Worked out from `data/synthetic-cc316-v2.csv`    |
