# Related research and case-study comparison

**Scope:** Peer-reviewed journal articles published from 2022–2026. The table summarizes studies relevant to AralAlert's Random Forest academic-risk prediction. Accuracy is reported only when the paper gives it; F1 and AUC are not accuracy and are kept separate.

## Comparative table

| Citation | What they predicted | Data size | Algorithms compared | Reported accuracy | Why Random Forest did well | Limits |
|---|---|---:|---|---|---|---|
| Wickramasinghe, I. (2025). [Enhancing Student Success: Early Prediction of Struggles in College Statistics](https://doi.org/10.1080/29932955.2025.2507457). *The MAA Journal of Data Science, 2*(1). | Whether a college statistics student would be at risk of failing, using mid-semester assignments, exams, and attendance. | 621 students. | Seven bagging-based models, including Decision Tree-base bagging, Logistic Regression-base bagging, Random Forest variants, and weight-corrected Random Forest. | 91% test accuracy; 65% recall, 80% precision, and 0.93 AUC for the selected weight-corrected RF. | Class-weight correction addressed the pass/fail imbalance. It achieved the highest test recall, which mattered because the study aimed to avoid missing students who were at risk. | One instructor and one course at one university; students who missed the final exam were excluded. Recall of 65% still means some at-risk students were missed. |
| Sombat, W., Kaensar, C., Hiranpongsin, S., & Boakam, S. (2024). [Student Academic Success Prediction System Using Random Forest Technique](https://doi.org/10.14456/jsse.2024.19). *Journal of Science & Science Education, 7*(2), 245–259. | Student academic outcomes across Data Science, ICT, Chemistry, and Biology programs. | 1,336 students (2017–2021 records). | Random Forest; no competing algorithms are reported in the study summary. | Accuracy not stated in the abstract. F1-measures: 88.02%, 86.18%, 84.04%, and 85.18% across the four programs. | The authors used an ensemble of decision trees; combining tree votes can provide more stable predictions than relying on one tree. The paper does not isolate which design choice caused the scores. | Data came from four programs at one Thai university and included prior school/university achievement. It is not a direct test of AralAlert's Filipino four-level risk labels. |
| Yağcı, M. (2022). [Educational data mining: prediction of students' academic performance using machine learning algorithms](https://doi.org/10.1186/s40561-022-00192-z). *Smart Learning Environments, 9*, Article 11. | Final-exam grade/class for undergraduate Turkish Language-I students, using midterm grades and academic-unit information. | 1,854 students. | Random Forest, nearest-neighbour methods, SVM, Logistic Regression, and Naive Bayes. | 70–75% classification accuracy range reported for the proposed comparisons; the abstract does not identify a single RF accuracy. | RF was one of the evaluated classifiers, but the abstract does not establish that it was the best. Do not attribute the whole accuracy range to RF. | One course at one Turkish university in one semester; only midterm, faculty, and department information were used. |
| Santos, R. M., & Henriques, R. (2023). [Accurate, timely, and portable: Course-agnostic early prediction of student performance from LMS logs](https://doi.org/10.1016/j.caeai.2023.100175). *Computers and Education: Artificial Intelligence, 5*, Article 100175. | At-risk and high-performing students from Learning Management System activity, at different points in a course. | One year of LMS logs from an information-management school; a second institution's dataset included 29,602 students across 5,112 courses for a portability check. | Traditional ML classifiers, including Random Forest and other tree-based models, plus LSTM. | For at-risk students, RF reached 81.7% accuracy and 0.756 AUC using all course data; at 25% course completion, RF AUC was 0.713. | RF was among the strongest static classifiers for at-risk prediction, extracting useful patterns from aggregated LMS activity. | LMS clicks are not the same as grades or attendance; early-stage recall was low in the reported non-oversampled results. The authors caution that institutional and post-COVID generalizability needs further testing. |
| Kabumba, R. K., et al. (2025). [Predictive Modeling of Academic Success Using Machine Learning: A Comparative Analysis with SMOTE-Based Class Balancing](https://doi.org/10.1016/j.procs.2025.10.202). *Procedia Computer Science, 272*, 242–250. | Higher-education status: Graduate, Dropout, or Enrolled. | Real-world imbalanced dataset; exact row count is not stated in the accessible abstract. | KNN, Decision Tree, Logistic Regression, SVM, Random Forest, and Artificial Neural Network. | Random Forest achieved 84.19% accuracy after SMOTE balancing and majority voting. | RF achieved the highest reported accuracy in the balanced comparison. The authors discuss ensemble learning and class balancing as useful for this task; the result does not prove RF will lead on other datasets. | Three academic-status categories differ from AralAlert's performance-risk levels. SMOTE changes class representation, so evaluation should be interpreted in the context of that balancing procedure. |
| Nugraha, V. P., Supriadi, F., & Setiadi, D. (2026). [Decision Tree-Based Early Warning System for Academic Failure: Comparative Analysis with Random Forest and Logistic Regression](https://doi.org/10.25124/jasmine.v1i1.10123). *JASMINE: Journal of Intelligent Systems and Machine Learning, 1*(1), 11–21. | Academic failure risk, comparing interpretable Decision Tree rules with other classifiers. | 649 student observations. | Decision Tree, Random Forest, and Logistic Regression; nested 10-fold cross-validation. | Mean accuracy: RF 92.60%, Decision Tree 91.69%, Logistic Regression 89.22%. | RF had the highest raw mean accuracy and strong out-of-fold performance. However, its difference from Decision Tree was not statistically significant (paired t-test p = 0.10495). | The dataset is modest in size. Decision Tree was selected for interpretability; RF's higher raw accuracy was not a statistically significant improvement over it. |

## Short, human-readable study summaries

### 1. Wickramasinghe (2025) — early warning during the semester

This study asks a practical question: can an instructor spot students who may fail before the course ends? It used 621 students from a college statistics course and looked at assignment work, exam grades, and attendance collected during the semester. The weight-corrected Random Forest reached 91% accuracy and 65% recall for at-risk students. The important point is that the researchers prioritized catching struggling students, not accuracy alone. The model still missed some at-risk students, and the data came from one instructor and one course.

**Connection to AralAlert:** This is the closest match to the early-warning goal and to AralAlert's use of attendance and assessment results.

### 2. Sombat et al. (2024) — Random Forest in a working education web app

The researchers used records from 1,336 students across four programs at Ubon Ratchathani University. They built a Random Forest model and put it into a prototype web application using Django and PostgreSQL. The paper reports program-level F1 scores between 84.04% and 88.02%. It is a useful example of turning an academic prediction model into a tool that educators can use, rather than leaving it as a standalone experiment. The study does not compare RF against other algorithms, and its data and program context are different from AralAlert.

**Connection to AralAlert:** It supports the combination of a student-performance model, a database, and a web-based reporting system.

### 3. Yağcı (2022) — predicting final grades from midterm information

This study used records from 1,854 undergraduates taking Turkish Language-I at one university. It tested several machine-learning methods, including Random Forest and Logistic Regression, to predict final-exam performance using midterm grades, faculty, and department. The reported classification accuracy range was 70–75%. It shows that information available before the final exam can help estimate later performance. The abstract does not show that Random Forest was the best model, so it should be cited as evidence for early academic prediction and algorithm comparison—not as proof that RF always wins.

**Connection to AralAlert:** It supports using prelim/midterm results as early indicators, while reminding the team to compare models on its own data.

### 4. Santos and Henriques (2023) — early prediction from LMS activity

This research looked at whether student activity inside a Learning Management System can reveal who may struggle. The researchers tested predictions at several points during a course and found that useful early prediction was possible by around 25% course completion. For at-risk students, Random Forest reached 0.713 AUC at that early point and 0.756 AUC using all course data. The study is useful because it treats timing as part of the problem: a prediction is more actionable when it arrives early enough to help. However, LMS clicks are not the same as grades, and early recall was limited.

**Connection to AralAlert:** It supports the early-warning concept, but LMS engagement should be treated as a possible future input—not as evidence for the accuracy of AralAlert's current features.

### 5. Kabumba et al. (2025) — class imbalance and multiple academic outcomes

This study compared six machine-learning algorithms to classify students as graduates, dropouts, or still enrolled. Because the real-world dataset had imbalanced classes, the researchers used SMOTE to balance the training data. Random Forest achieved 84.19% accuracy in the balanced comparison. The useful lesson is that a model can appear strong on overall accuracy while still needing careful evaluation across less common classes. The paper's target categories are student status outcomes, not AralAlert's four academic-risk categories, and the accessible abstract does not state the dataset's exact row count.

**Connection to AralAlert:** It gives the team a reason to inspect class balance and report per-class precision, recall, and F1—not just accuracy.

### 6. Nugraha et al. (2026) — comparing RF, Decision Tree, and Logistic Regression

This study is especially relevant to AralAlert's model comparison. Using 649 student observations, the researchers compared Random Forest, Decision Tree, and Logistic Regression with nested 10-fold cross-validation. Random Forest had the highest mean accuracy at 92.60%, followed closely by Decision Tree at 91.69%. But the difference between those two was not statistically significant. The authors chose Decision Tree because its rules are easier to explain. This is a good reminder that a slightly higher score does not automatically make a model the best choice for an education system.

**Connection to AralAlert:** It directly supports comparing the three algorithms and considering explainability alongside predictive performance.

## What these studies mean for AralAlert

- **Do not claim Random Forest is always best.** Some studies show it leading; others do not establish it as the winner, or find that a simpler Decision Tree is statistically comparable.
- **Evaluate the students who need help.** At-Risk recall and false negatives matter because a missed student may not receive timely support.
- **Keep metrics distinct.** Accuracy, macro F1, class recall, and AUC measure different things. Never place an F1 or AUC value in the accuracy column.
- **Treat the model report honestly.** AralAlert v1 was trained on synthetic data. These external studies support the research rationale and design choices; they do not validate AralAlert on real Filipino college students.
- **Validate with authorized real data before making effectiveness claims.** The studies use different institutions, courses, features, and target labels, so their scores should not be compared as if they came from one shared test set.

## References and source links

1. Wickramasinghe (2025): https://doi.org/10.1080/29932955.2025.2507457
2. Sombat et al. (2024): https://doi.org/10.14456/jsse.2024.19
3. Yağcı (2022): https://doi.org/10.1186/s40561-022-00192-z
4. Santos & Henriques (2023): https://doi.org/10.1016/j.caeai.2023.100175
5. Kabumba et al. (2025): https://doi.org/10.1016/j.procs.2025.10.202
6. Nugraha et al. (2026): https://doi.org/10.25124/jasmine.v1i1.10123
