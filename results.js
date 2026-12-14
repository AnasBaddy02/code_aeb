/*************************
 * LOAD RESULTS
 *************************/
const resultsData = JSON.parse(sessionStorage.getItem("quizResults"));

if (!resultsData || !Array.isArray(resultsData)) {
  window.location.href = "index.html";
}

/*************************
 * STATE
 *************************/
let currentResultIndex = 0;

/*************************
 * INIT
 *************************/
document.addEventListener("DOMContentLoaded", () => {
  renderScore();
  renderResultsButtons();
  showResult(currentResultIndex);
  
  // Display category name
  const categoryName = sessionStorage.getItem("quizCategory") || "تلقائي";
  const categoryEl = document.getElementById("category-name");
  if (categoryEl) {
    categoryEl.textContent = categoryName;
  }
  
  // Display quiz number if available
  const quizNumber = sessionStorage.getItem("quizNumber");
  const totalQuizzes = sessionStorage.getItem("totalQuizzes");
  const quizNumberEl = document.getElementById("quiz-number");
  if (quizNumberEl && quizNumber && totalQuizzes && parseInt(totalQuizzes) > 1) {
    quizNumberEl.textContent = `(${quizNumber}/${totalQuizzes})`;
    quizNumberEl.style.display = "inline";
  }

  renderPracticeCategoryStats();
});

/*************************
 * SCORE
 *************************/
function renderScore() {
  const total = resultsData.length;
  const correct = resultsData.filter((r) => r.isCorrect).length;
  const scoreEl = document.getElementById("score-value");
  if (!scoreEl) return;

  const currentQuiz = JSON.parse(sessionStorage.getItem("currentQuiz") || "null");
  const score = `النتيجة: ${correct} / ${total}`;
  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
  const showPercentage = currentQuiz?.quizType === "category" && total < 40;
  scoreEl.textContent = showPercentage ? `${score} (${percentage}%)` : score;
}

function renderPracticeCategoryStats() {
  const currentQuiz = JSON.parse(sessionStorage.getItem("currentQuiz") || "null");
  if (!currentQuiz || currentQuiz.quizType !== "practice" ||
      !Array.isArray(currentQuiz.questions) || !Array.isArray(currentQuiz.categories)) {
    return;
  }

  const correctByQuestionId = new Map(
    resultsData.map((result) => [result.questionId, result.isCorrect])
  );
  const statsByCategoryId = new Map();

  currentQuiz.questions.forEach((question) => {
    (question.categories || []).forEach((categoryId) => {
      const stats = statsByCategoryId.get(categoryId) || { correct: 0, total: 0 };
      stats.total++;
      if (correctByQuestionId.get(question.id) === true) stats.correct++;
      statsByCategoryId.set(categoryId, stats);
    });
  });

  const stats = currentQuiz.categories
    .filter((category) => statsByCategoryId.has(category.id))
    .map((category) => {
      const categoryStats = statsByCategoryId.get(category.id);
      return {
        name: category.name,
        correct: categoryStats.correct,
        total: categoryStats.total,
        percentage: Math.round((categoryStats.correct / categoryStats.total) * 100),
        meetsThreshold: categoryStats.correct / categoryStats.total >= 0.8,
      };
    });

  if (stats.length === 0) return;

  const list = document.getElementById("category-stats-list");
  const button = document.getElementById("category-stats-button");
  const modalElement = document.getElementById("category-stats-modal");
  if (!list || !button || !modalElement) return;

  stats.forEach((category) => {
    const row = document.createElement("li");
    row.className = "list-group-item category-stat-row d-flex justify-content-between align-items-center";

    const name = document.createElement("span");
    name.textContent = category.name;

    const score = document.createElement("span");
    score.className = category.meetsThreshold ? "text-success fw-bold" : "text-danger fw-bold";
    score.textContent = `${category.correct}/${category.total} ${category.percentage}%`;

    row.append(name, score);
    list.appendChild(row);
  });

  button.hidden = false;
  bootstrap.Modal.getOrCreateInstance(modalElement).show();
}

/*************************
 * QUESTION BUTTONS (RIGHT PANEL)
 *************************/
function renderResultsButtons() {
  const container = document.getElementById("results-list");
  if (!container) return;

  container.innerHTML = ""; // clear previous buttons

  resultsData.forEach((r, idx) => {
    // Wrapper div for each question block
    const wrapper = document.createElement("div");
    wrapper.style.display = "flex";
    wrapper.style.flexDirection = "column";
    wrapper.style.alignItems = "center";
    wrapper.style.justifyContent = "center";
    wrapper.style.border = "1px solid #ccc";
    wrapper.style.borderRadius = "6px";
    // wrapper.style.padding = "4px";
    wrapper.style.boxSizing = "border-box";

    // Question number button with background based on correctness
    const numberBtn = document.createElement("button");
    numberBtn.textContent = idx + 1;
    numberBtn.style.width = "40px";
    numberBtn.style.height = "40px";
    numberBtn.style.border = "none";
    numberBtn.style.borderRadius = "4px";
    numberBtn.style.fontSize = "1rem";
    numberBtn.style.cursor = "pointer";
    numberBtn.style.color = "#fff";
    numberBtn.style.backgroundColor = r.isCorrect ? "#2ecc71" : "#e74c3c";

    numberBtn.addEventListener("click", () => {
      currentResultIndex = idx;
      showResult(idx);
      highlightCurrentButton(idx);
    });

    // Correct answers under the number (plain, no background)
    const answersDiv = document.createElement("div");
    answersDiv.style.display = "flex";
    answersDiv.style.gap = "4px";
    answersDiv.style.marginTop = "2px";

    r.correctAnswers.forEach((ans) => {
      const span = document.createElement("span");
      span.textContent = ans;
      span.style.fontSize = "0.9rem";
      span.style.fontWeight = "bold";
      // span.style.color = "#000"; // plain black
      answersDiv.appendChild(span);
    });

    // Combine number + correct answers
    wrapper.appendChild(numberBtn);
    wrapper.appendChild(answersDiv);

    container.appendChild(wrapper);
  });

  highlightCurrentButton(currentResultIndex);
}

/*************************
 * HIGHLIGHT CURRENT BUTTON
 *************************/
function highlightCurrentButton(idx) {
  const allButtons = document.querySelectorAll("#results-list button");
  allButtons.forEach((btn, i) => {
    if (i === idx) {
      btn.style.border = "3px solid #00d4ff";
      btn.style.boxShadow = "0 0 10px #00d4ff";
    } else {
      btn.style.border = "none";
      btn.style.boxShadow = "none";
    }
  });
}

/*************************
 * SHOW IMAGE + ANSWERS
 *************************/
function showResult(idx) {
  const r = resultsData[idx];

  // IMAGE
  const img = document.getElementById("result-image");
  if (img) img.src = r.image;

  // ANSWERS PANEL
  const answersBox = document.getElementById("answers-box");
  if (!answersBox) return;

  answersBox.innerHTML = "";

  const userAnswers = r.userAnswers || [];
  const correctAnswers = r.correctAnswers || [];

  // Create container for selected answers
  const selectedContainer = document.createElement("div");
  selectedContainer.style.display = "flex";
  selectedContainer.style.alignItems = "center";
  selectedContainer.style.gap = "0.5rem";
  selectedContainer.style.flexWrap = "wrap";

  const selectedLabel = document.createElement("span");
  selectedLabel.textContent = "إجابتك:";
  selectedLabel.style.fontWeight = "bold";
  selectedLabel.style.color = "#ffffff";
  selectedLabel.style.fontSize = "0.95rem";
  selectedContainer.appendChild(selectedLabel);

  // Show selected answers (wrong ones crossed)
  userAnswers.forEach((ans) => {
    const span = document.createElement("span");
    span.className = "badge";
    if (!correctAnswers.includes(ans)) {
      // Wrong answer - crossed with red
      span.classList.add("bg-danger");
      span.style.textDecoration = "line-through";
    } else {
      // Correct answer - green
      span.classList.add("bg-success");
    }
    span.style.textWhiteSpace = "nowrap";
    span.textContent = ans;
    selectedContainer.appendChild(span);
  });

  answersBox.appendChild(selectedContainer);

  // Create container for correct answers
  if (correctAnswers.length > 0) {
    const correctContainer = document.createElement("div");
    correctContainer.style.display = "flex";
    correctContainer.style.alignItems = "center";
    correctContainer.style.gap = "0.5rem";
    correctContainer.style.flexWrap = "wrap";

    const correctLabel = document.createElement("span");
    correctLabel.textContent = "الإجابة الصحيحة:";
    correctLabel.style.fontWeight = "bold";
    correctLabel.style.color = "#ffffff";
    correctLabel.style.fontSize = "0.95rem";
    correctContainer.appendChild(correctLabel);

    // Show correct answers in green
    correctAnswers.forEach((ans) => {
      const span = document.createElement("span");
      span.className = "badge bg-success text-white";
      span.style.textWhiteSpace = "nowrap";
      span.textContent = ans;
      correctContainer.appendChild(span);
    });

    answersBox.appendChild(correctContainer);
  }
}

/*************************
 * EXIT BUTTON
 *************************/
function exitResults() {
  sessionStorage.removeItem("quizResults");
  sessionStorage.removeItem("currentQuiz");
  window.location.href = "index.html";
}
