# AralAlert user guide

AralAlert helps a college adviser see which students need help this term, while there is still time
to give it. The adviser uploads a CSV of class records, usually once a week. AralAlert rates every
student **Excellent**, **Good**, **Average** or **At-Risk**, names the inputs that set the student
apart and suggests what the adviser can do next.

> **Link to the running system:** <https://aralalert.onrender.com>. It runs on a free server, so the
> first visit can take about a minute to wake up.

**Read this first.** AralAlert is a prototype. Its AI model learned from computer-generated students
of **CC 316 Applications Development and Emerging Technologies**, so a result is not a prediction
about a real student and it is never a grade. All names and records in this guide are made up.

Advisers and admins also see a short **Prototype** line under the top bar as a reminder of this.

How the training data is made is in [dataset.md](dataset.md), and how the algorithm works is in
[algorithm-and-research.md](algorithm-and-research.md).

## Contents

1. [Sign in](#1-sign-in)
2. [Adviser: import a class](#2-adviser-import-a-class)
3. [Adviser: the worklist](#3-adviser-the-worklist)
4. [Adviser: a student and follow-up notes](#4-adviser-a-student-and-follow-up-notes)
5. [Model report and back-test](#5-model-report-and-back-test)
6. [Admin](#6-admin)
7. [Student](#7-student)
8. [On a phone](#8-on-a-phone)
9. [If something goes wrong](#9-if-something-goes-wrong)

## 1. Sign in

Open the link and enter your email and password.

![Sign-in page](screenshots/01-sign-in.png)

These demo accounts use made-up people.

| Email                     | Password                                    | Role    |
| ------------------------- | ------------------------------------------- | ------- |
| `adviser@aralalert.test`  | the demo password                           | Adviser |
| `adviser2@aralalert.test` | the demo password                           | Adviser |
| `student@aralalert.test`  | the demo password                           | Student |
| `admin@aralalert.test`    | the team's admin password (not in the repo) | Admin   |

The demo password is the `DEMO_PASSWORD` value used when the database was seeded. The admin password
is never written in the repository.

A new account gets a temporary password and must choose its own at the first sign-in. After five
wrong tries, wait a minute. You are signed out after 30 minutes without any activity. There is no
"forgot password" email: ask the admin to reset it.

## 2. Adviser: import a class

An adviser only sees their own sections and students.

1. Choose **Import** in the top bar.
2. **Subject**: CC 316 is already selected. You can choose PC 315, PC 316 or PC 318 instead. One
   file holds one class in one subject.
3. **Section code**: type the section, for example `BSIT-3C`. If the section already exists, pick it
   from the list.
4. **Program** and **Year level** are only needed the first time you use a new section code.
5. **Class records (CSV file)**: choose the file.
6. Press **Import and score**.

![The import form, filled in](screenshots/16-import-form.png)

**Download the CSV template** (top right) gives you a file with the right columns and three made-up
example rows (`SAMPLE-0001` to `SAMPLE-0003`). Replace those rows with your class.

| Column                                  | Meaning                                  | Allowed values         |
| --------------------------------------- | ---------------------------------------- | ---------------------- |
| `student_no`, `first_name`, `last_name` | Who the student is (pseudonyms are fine) | text                   |
| `attendance_rate`                       | Share of classes attended                | 0 to 100               |
| `study_hours_week`                      | Self-reported study hours a week         | 0 to 40                |
| `prelim_grade`                          | Early-term grade, 1.00 is best           | 1 to 5                 |
| `midterm_grade`                         | Midterm grade, **may be blank**          | 1 to 5                 |
| `quiz_avg`, `activity_avg`              | Average scores                           | 0 to 100               |
| `prev_gwa`                              | Previous semester GWA                    | 1 to 5                 |
| `participation`                         | Class participation rating               | 1 to 10 (whole number) |

**Early-term grade** is the running grade from quizzes, recitation and projects recorded before the
midterm exam.

If names have letters such as ñ, save the file in Excel as **CSV UTF-8**. A file whose letters
cannot be read is refused.

**If any row is wrong, nothing is saved.** AralAlert lists each problem by line and column, so you
fix the file and upload it again.

![Import with one wrong row: nothing saved, the problem is listed](screenshots/02-import-problem.png)

When the file is clean, every student is scored and you see a count for each level. A student with
no midterm grade yet is still scored, and the page says those results are less certain.

![Import finished: 30 students scored](screenshots/03-import-scored.png)

### Weekly updates

Upload the same section and subject again with the new numbers. Students are matched by
`student_no`: their records are updated, new students are added and each student gets a new result.
Earlier results stay on the student's page.

AralAlert asks before it changes who is in a class:

- **Students missing from the file** are taken off the class list after you confirm. Their records,
  scores, notes and login are not deleted.
- **Students who are in another of your sections** are moved only after you confirm.

![The question asked before students are removed from a class](screenshots/17-import-confirm-removal.png)

Press **Cancel** if the list of numbers looks wrong. Nothing is changed.

A student number that is already saved under a different name is refused, so one mistyped number
cannot mix two students together. Check the number and the spelling in your file.

## 3. Adviser: the worklist

Press **Open the worklist**, or **Dashboard** in the top bar. Students who need help come first:
At-Risk, then Average, Good and Excellent. The counts at the top say how many are at each level.

![Worklist after a second weekly upload](screenshots/12-worklist-week2.png)

- **Subject** and **Section** choose what you see. A subject you have not imported yet says "No
  class record for this subject yet. Import a CSV to start."
- **↑ Improved** and **↓ Worse** appear when the level changed since the previous upload.
- **Borderline** means the two most likely levels are close, so read the result with care.
- **Download CSV** saves the list you are looking at (subject and section) as a spreadsheet.
  **Print** prints it, with the subject, section and date at the top.

![The worklist as it prints](screenshots/21-worklist-print.png)

For PC 315, PC 316 and PC 318, a note says the model was made for CC 316 and was not tested for that
subject.

## 4. Adviser: a student and follow-up notes

Press a student's name. The page shows:

- **Latest result**: the level, and the share of the model's trees that voted for each level.
- **What sets this student apart**: up to three inputs where the student differs most from a typical
  Good student. These are comparisons, not causes. A student who is doing well sees strengths.
- **Suggested actions**: fixed advice matched to the level and those inputs. You decide what to do.
- **This term's records** and **Earlier weeks**.
- **Follow-ups**: your notes about this student.

![A student page with a saved follow-up note](screenshots/05-student.png)

### Writing a note

Type the note, set a status (Open, In progress or Done) and, if you want, a follow-up date. Press
**Save note**. It is saved with your name and the date.

**Student can see this note** is ticked when you start a note. **Untick it before saving if the note
is only for you.** You can change it later on any saved note. If the student has no account yet, the
note waits, and they see it once the admin creates their account.

## 5. Model report and back-test

**Model report** explains how the AI was trained and how well it did: the training data, the test
scores next to a simple baseline, the comparison of three algorithms, the confusion matrix and which
inputs matter most. It also lists what we do **not** claim.

![Model report: the prototype warning and the training data](screenshots/22-model-report-top.png)

![Model report: the scores, the three algorithms and the confusion matrix](screenshots/23-model-report-scores.png)

The [full page](screenshots/06-model-report.png) is also saved as one picture.

**Back-test** (advisers and admins) answers "how would the model have done on a past class?" Upload
a CSV with the eight inputs and each student's `final_grade`, then press **Run the back-test**. Leave
out names and student numbers. The file is not saved.

![Back-test on a made-up past class](screenshots/13-backtest.png)

## 6. Admin

The admin's **Dashboard** shows totals only. No student is named on it.

![Admin dashboard: totals only](screenshots/10-admin-dashboard.png)

- **Needs attention** appears only when there is something to do: no AI model is active, no current
  term is set, sections with no adviser, accounts that still use a temporary password, or student
  accounts that are not linked to a class record.
- **Students on class lists** counts this term's class records by their latest result. A student
  counts once for each subject.
- **Sections** lists each section with its subject, adviser and number of students.
- **Accounts** counts active and inactive accounts for each role.
- **Model in use** gives the version, training date and number of training records, labelled
  **Prototype**.
- **How the prediction works**, at the bottom, gives short answers to "How does the algorithm work?"
  and "Why Random Forest?". Click a question to open it.

**Users** lets you search accounts, create them, edit them, deactivate them, reset a password and
delete them.

![Users page](screenshots/09-admin-users.png)

- **Edit** changes the name, email, role or student number.
- **Deactivate** stops the person from signing in and keeps all the data. **Reactivate** undoes it.
- **Reset password** gives a new temporary password. Copy it then; it is shown once.

### Creating a student account

A student account belongs to one student on a class list, so you only type the student number.

1. Choose **New user**, then **Student** as the role.
2. Type the exact number. You can also paste a line from a worklist, such as `2024-0001 · BSIT-3A`.
3. The student's name and section appear under the box. Check that it is the right student. There is
   no search and no list of names.
4. **Full name** fills in from the class list and cannot be typed.
5. Type the email and choose **Create user**. **Copy the temporary password now; it is shown once.**

![New user: student number, preview and name filled in](screenshots/11-admin-new-student.png)

One login covers all of the student's subjects.

| Message under the box                                                                  | What to do                                                                        |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| No student has that number. Ask the adviser to import the class list first.            | Check the number, or ask the adviser to import the class.                         |
| No student has that number. Type just the number, like 2024-0001.                      | Type only the number, or paste the whole worklist line with the `·`.              |
| 2024-0001 is in BSIT-3A, not BSIT-3B.                                                  | The pasted section does not match. Check you have the right student.              |
| This student is not enrolled in a section this term.                                   | Ask the adviser to import this term's list.                                       |
| This student already has an account (their email). Use Reset password on that account. | One student, one account. Reset the password on the existing account.             |
| This student already has an account (their email). Reactivate it instead.              | Reactivate the existing account.                                                  |
| Too many lookups. Wait a minute, then try again.                                       | An admin can look up 20 numbers a minute, so nobody can step through the numbers. |

In the list, **Not linked** means a student account has no student number yet. Choose **Edit**, type
the number and save.

### Deleting an account

Use **Delete** only when an account should be gone for good. **Deactivate** keeps all the data and
only stops the person from signing in.

- **A student account:** one confirmation. Only the login is deleted. The student stays on the
  adviser's class list.
- **An adviser without class records:** one confirmation.
- **An adviser with class records:** two confirmations. Their class records, the students in them and
  those students' scores and notes are deleted. Such an adviser cannot be changed to another role.
- You cannot delete your own account or the last active admin.

![The second confirmation for an adviser with class records](screenshots/20-admin-delete-adviser.png)

A student whom an earlier import had already taken off a class is not deleted with the adviser.

## 7. Student

**My status** shows where you stand, why the estimate came out that way, what to work on and your
own numbers. It is an estimate from a prototype, not your grade. Talk to your adviser. If you have
records in more than one subject, choose the subject at the top.

![My status](screenshots/14-student-status.png)

**Adviser notes** shows the notes your adviser chose to share, with the subject, date and follow-up
date.

![Adviser notes](screenshots/15-student-notes.png)

You never see other students.

If your adviser's newest list no longer has you, **My status** says that you are not in a class right
now. If that is a mistake, ask your adviser.

![My status for a student who is not in a class](screenshots/18-student-not-in-class.png)

## 8. On a phone

Every page works on a phone. The worklist becomes a list of cards and the student page stacks in one
column.

<p>
  <img src="screenshots/07-worklist-phone.png" alt="Worklist on a phone" width="260">
  <img src="screenshots/08-student-phone.png" alt="Student page on a phone" width="260">
  <img src="screenshots/19-student-status-phone.png" alt="My status on a phone" width="260">
</p>

## 9. If something goes wrong

| What you see                                               | What to do                                                               |
| ---------------------------------------------------------- | ------------------------------------------------------------------------ |
| The page takes a long time to open the first time          | The free server is waking up. Wait about a minute.                       |
| "Too many failed attempts. Wait a minute, then try again." | Wait a minute and sign in again.                                         |
| "The page is out of date. Reload it and try again."        | Reload the page. Make sure the address starts with `https://`.           |
| Signed out suddenly                                        | You were idle for 30 minutes. Sign in again.                             |
| "You are not in a class right now."                        | A student sees this when the newest class list does not have them.       |
| "Some rows have problems. Nothing was saved."              | Fix the lines in the table and upload the file again.                    |
| "Some letters in this file could not be read, such as ñ."  | In Excel, save the file as **CSV UTF-8** and upload it again.            |
| "is already saved under a different name"                  | Check that student's number and the spelling of the name in your file.   |
| "The file has more than 500 student rows."                 | Split the file by section.                                               |
| "Change your class lists?"                                 | Read it. **Continue** only if those students should be removed or moved. |
