# The algorithm and our research basis

This page answers four questions: how we found the algorithm, how it works, why we used it, and what
it is based on. How the training data is made is in [dataset.md](dataset.md).

## 1. How we found it

**The job.** From eight numbers in a class record, say which of four risk levels a student is heading
to, show how sure the system is, and give reasons an adviser can act on. It has to run inside our own
server, with no online AI and no chatbot.

**Reading.** We looked for published studies that predict student performance or find students at
risk. The methods that come up in the ones we used are below.

| Method                                    | Seen in                                | What we did with it                           |
| ----------------------------------------- | -------------------------------------- | --------------------------------------------- |
| Random Forest                             | Yağcı, Nugraha, Sombat, Santos, others | **Built it. It is our model**                 |
| Decision Tree                             | Nugraha, Manggali                      | Built it and compared it                      |
| Logistic Regression                       | Yağcı, Nugraha, Manggali               | Built it as the baseline the forest must beat |
| Neural network                            | Yağcı, Santos (LSTM)                   | Not built, so we make no claim about it       |
| Support Vector Machine, Naive Bayes, k-NN | Yağcı                                  | Not built, so we make no claim about them     |
| Extremely Randomized Trees                | Santos                                 | Not built, so we make no claim about it       |
| Gradient Boosting                         | Manggali                               | Not built, so we make no claim about it       |

We wrote the three methods we compare ourselves, without an AI library.

**Our own test.** We did not just trust the studies. We trained all three on the same records and
tested them on the same 401 records they had never seen (section 3).

## 2. How it works

### One decision tree: a game of Twenty Questions

A decision tree asks yes or no questions about a student until it reaches an answer. Here is a real
one: the first tree in our model, checking a made-up demo student, Francis Mendoza.

| Question the tree asks                  | Francis | Answer      |
| --------------------------------------- | ------- | ----------- |
| Is the early-term grade 2.25 or better? | 4.98    | No          |
| Is the midterm grade 3.05 or better?    | 4.42    | No          |
| Is the early-term grade 2.85 or better? | 4.98    | No          |
| Is the early-term grade 3.05 or better? | 4.98    | No          |
| Is the midterm grade 3.35 or better?    | 4.42    | No          |
| **This tree's answer**                  |         | **At-Risk** |

For grades, "2.25 or better" means 2.25 or a lower number, because 1.0 is the best.

**Where the questions come from.** In training, the tree tries many possible questions and keeps the
one that splits the students into the most one-sided groups. The measure is **Gini impurity**: if you
pick two students from a group at random, how likely are they to have different risk levels? Zero
means everyone in the group has the same level. The tree keeps asking until a group is all one level
or it is 8 questions deep.

### Random Forest: many trees that vote

One tree can be wrong easily. A Random Forest grows many trees that differ from each other.

- Ours has **50 trees**.
- Each tree learns from its own random sample of the training records. Some records are picked twice
  and some are left out.
- At each question a tree may only choose from **4 of the 8 inputs**, picked at random.
- No tree is more than **8 questions** deep.

The third tree in our model looks at Francis differently. It asks about attendance, quiz average,
midterm grade, early-term grade and study hours, and answers **Average**.

### The vote and the percentage

All 50 trees answer, and the level with the most votes wins. For Francis, 42 trees say At-Risk and 8
say Average. The page shows **84% At-Risk and 16% Average**.

A student is marked At-Risk when at least half of the trees say At-Risk. That cut was chosen during
training from several options, because it already caught enough At-Risk students.

The percentage is the **share of trees** that voted for a level. It is not a promise that the student
has an 84% chance of failing.

### What is not the forest

- **Reasons** ("Attendance is 66.6%, worse than the 91.59% of a typical Good student") come from a
  separate step. It compares each input with the average Good student, measures the gap, and gives
  more weight to inputs the model depends on. They are **comparisons, not causes**.
- **Suggested actions** are fixed rules that we wrote. The AI did not learn them.

### How the settings were chosen

We tried 12 combinations of tree count, depth and inputs per question. Each was checked with **5-fold
cross-validation**: the training records are cut into 5 parts, the model learns from 4 and is checked
on the 5th, five times. The winner was 50 trees, depth 8, 4 inputs per question (macro F1 0.833 ±
0.022). The test records were not used to choose anything.

## 3. Why we used it

- It handles percentages, grades and ratings together.
- One tree follows its training data too closely. Many different trees voting give a steadier answer.
- The share of votes shows when the model is unsure.
- It scored highest in our own comparison.

| Algorithm           | Macro F1, cross-validation | Macro F1, test | Accuracy, test | At-Risk recall, test |
| ------------------- | -------------------------- | -------------- | -------------- | -------------------- |
| **Random Forest**   | **0.833**                  | **0.870**      | **86.5%**      | **87.9%**            |
| Decision Tree       | 0.800                      | 0.835          | 84.0%          | 83.3%                |
| Logistic Regression | 0.817                      | 0.852          | 86.0%          | 83.3%                |

- **Accuracy:** the share of students put in the right level.
- **At-Risk recall:** of the students who really were At-Risk, the share the model caught.
- **Macro F1:** one score from 0 to 1. Each level gets its own score, then the four are averaged
  equally, so the small At-Risk group counts as much as the big ones.

**To be honest about it:** the lead over Logistic Regression is small (0.870 against 0.852), and all
of these numbers come from made-up students.

## 4. Our basis

**The method.** Breiman, L. (2001). Random forests. _Machine Learning, 45_, 5–32.
<https://doi.org/10.1023/A:1010933404324>

**Studies on students.**

| Study                       | What they did                                   | What they found                                                                                              |
| --------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Yağcı (2022)                | 1,854 students, final exam grades of one course | Random Forest tied with a neural network for best accuracy (0.746). Logistic Regression: 0.717               |
| Nugraha et al. (2026)       | 649 students (public UCI data), risk of failing | Random Forest 92.6%, Decision Tree 91.7%, Logistic Regression 89.2%. Forest against tree was not significant |
| Sombat et al. (2024)        | 1,336 students in four programs                 | A Random Forest scored F1 of 84% to 88% and was put in a web application                                     |
| Santos and Henriques (2023) | Activity records from a learning system         | Random Forest gave the best at-risk result with all course data (AUC 0.756)                                  |
| Wickramasinghe (2025)       | 621 students in a college statistics course     | A weighted Random Forest: 91% accuracy, but it caught only 65% of at-risk students                           |
| Manggali and Tabrani (2026) | 500 **made-up** records, pass or fail           | Logistic Regression was often ahead of the other methods, including Random Forest                            |

The last row matters: Random Forest does **not** always win, and on tidy made-up data a simple method
can do as well or better. That is why we compare and do not assume.

**Full references**

- Yağcı, M. (2022). Educational data mining: prediction of students' academic performance using
  machine learning algorithms. _Smart Learning Environments, 9_, Article 11.
  <https://doi.org/10.1186/s40561-022-00192-z>
- Nugraha, V. P., Supriadi, F., & Setiadi, D. (2026). Decision Tree-based early warning system for
  academic failure: comparative analysis with Random Forest and Logistic Regression. _JASMINE:
  Journal of Intelligent Systems and Machine Learning, 1_(1), 11–21.
  <https://doi.org/10.25124/jasmine.v1i1.10123>
- Sombat, W., Kaensar, C., Hiranpongsin, S., & Baokham, S. (2024). Student academic success
  prediction system using Random Forest technique. _Journal of Science and Science Education, 7_(2),
  245–259. <https://doi.org/10.14456/jsse.2024.19>
- Santos, R. M., & Henriques, R. (2023). Accurate, timely, and portable: course-agnostic early
  prediction of student performance from LMS logs. _Computers and Education: Artificial
  Intelligence, 5_, Article 100175. <https://doi.org/10.1016/j.caeai.2023.100175>
- Wickramasinghe, I. (2025). Enhancing student success: early prediction of struggles in college
  statistics. _Scatterplot: The MAA Journal of Data Science, 2_(1).
  <https://doi.org/10.1080/29932955.2025.2507457>
- Manggali, P. D., & Tabrani, A. (2026). Comparative evaluation of machine learning classifiers for
  student pass/fail prediction using synthetic academic data. _Edumatic: Jurnal Pendidikan
  Informatika, 10_(3), 818–827. <https://doi.org/10.29408/edumatic.v10i3.37442>

A longer plain-language review is in
[AralAlert_Related_Research_Review_corrected.pdf](AralAlert_Related_Research_Review_corrected.pdf).

**Limits of this research**

- These studies used other students, other inputs and other targets. They support **choosing** the
  method. They say nothing about how accurate AralAlert is.
- Accuracy, F1 and AUC are different measures. Do not compare them with each other.
- Kabumba et al. (2025) appears in the longer review, marked as unconfirmed. We do not use it as
  support.

## 5. Reliability and limits

Results of the Random Forest on the 401 test records:

| Risk level | Precision | Recall | F1    | Records |
| ---------- | --------- | ------ | ----- | ------- |
| Excellent  | 0.827     | 0.935  | 0.878 | 46      |
| Good       | 0.838     | 0.852  | 0.845 | 128     |
| Average    | 0.884     | 0.851  | 0.867 | 161     |
| At-Risk    | 0.906     | 0.879  | 0.892 | 66      |

**Precision:** when the model says a level, how often it is right. **Recall:** of the students really
at that level, how many it found.

**Confusion matrix** (rows are the true level, columns are what the model said):

| True level | Excellent | Good | Average | At-Risk |
| ---------- | --------- | ---- | ------- | ------- |
| Excellent  | 43        | 3    | 0       | 0       |
| Good       | 9         | 109  | 10      | 0       |
| Average    | 0         | 18   | 137     | 6       |
| At-Risk    | 0         | 0    | 8       | 58      |

Every mistake is only one level away. The most serious ones are the 8 At-Risk students called
Average, because they could be missed.

We set two targets before training, macro F1 of at least 0.80 and At-Risk recall of at least 85%, and
the model meets both.

**What we do not claim**

- We do not claim the model is accurate on real students. It learned from made-up ones.
- We do not claim a result is a grade or a certain outcome. It is a signal for an adviser to check in.
- We do not claim the reasons are causes.
- We do not claim it works for any subject other than CC 316.

## Where these facts come from

| Fact                            | File or source                                         |
| ------------------------------- | ------------------------------------------------------ |
| How trees and the vote work     | `src/ml/tree.js`, `src/ml/forest.js`                   |
| Reasons and actions             | `src/ml/explain.js`, `src/services/recommendations.js` |
| Settings, scores and the matrix | `models/model-v3.report.txt`                           |
| Francis Mendoza's example       | `models/model-v3.json` and `demo/BSIT-3C-week1.csv`    |
| Studies                         | The papers listed above                                |
