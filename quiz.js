/*************************
 * GLOBAL QUIZ STATE
 *************************/
const QuizState = {
  allQuestions: [],
  allCategories: [],
  questions: [],
  currentIndex: 0,
  userAnswers: {}, // { questionId: [1,2] }
  results: {}, // { questionId: true/false }
  quizType: null, // "practice" | "category"
  categoryName: null, // string shown in footer
  quizNumber: null, // which quiz number in the category (1, 2, 3, etc.)
  totalQuizzes: null, // total number of quizzes for the category
};

const QUIZ_IMAGE_CACHE = "code-aeb-quiz-images-v1";
let quizStartInProgress = false;
let imageDownloadInProgress = false;

/*************************
 * UTILS
 *************************/
const shuffle = (array) => array.sort(() => Math.random() - 0.5);

const areAnswersCorrect = (user, correct) => {
  if (!user || user.length === 0) return false;
  const u = [...user].sort((a, b) => a - b);
  const c = [...correct].sort((a, b) => a - b);
  return JSON.stringify(u) === JSON.stringify(c);
};

const loadJSON = async (path) => (await fetch(path)).json();

/*************************
 * AUDIO PLAYBACK
 *************************/
function playQuestionNumber() {
  const questionNumber = QuizState.currentIndex + 1;
  const audioPath = `audios/numbers/q${questionNumber}.wav`;
  
  const audio = new Audio(audioPath);
  audio.play().catch(err => {
    console.error("Failed to play audio:", err);
  });
}

/*************************
 * INITIAL LOAD
 *************************/
async function initApp() {
  QuizState.allQuestions = await loadJSON("questions.json");
  QuizState.allCategories = await loadJSON("categories.json");
}

/*************************
 * QUIZ STARTERS
 *************************/
function resetQuiz() {
  QuizState.currentIndex = 0;
  QuizState.userAnswers = {};
  QuizState.results = {};
}

function startPracticeQuiz() {
  if (quizStartInProgress || imageDownloadInProgress) return;

  QuizState.quizType = "practice";
  QuizState.categoryName = "تلقائي";

  // 🔑 Remove duplicates by question ID
  const uniqueQuestions = Array.from(
    new Map(QuizState.allQuestions.map((q) => [q.id, q])).values()
  );

  // Shuffle and take max 40
  QuizState.questions = shuffle(uniqueQuestions).slice(0, 40);

  resetQuiz();
  goToQuizPage();
}

function startCategoryQuiz(questionsSubset, categoryName, quizNumber = null, totalQuizzes = null) {
  if (quizStartInProgress || imageDownloadInProgress) return;

  QuizState.quizType = "category";
  QuizState.categoryName = categoryName;
  QuizState.questions = questionsSubset;
  QuizState.quizNumber = quizNumber;
  QuizState.totalQuizzes = totalQuizzes;
  resetQuiz();
  goToQuizPage();
}

/*************************
 * ANSWERS
 *************************/
function selectAnswer(answerNumber) {
  const qId = getCurrentQuestion().id;
  QuizState.userAnswers[qId] ||= [];

  const answers = QuizState.userAnswers[qId];

  // Toggle selection
  if (answers.includes(answerNumber)) {
    QuizState.userAnswers[qId] = answers.filter((a) => a !== answerNumber);
  } else if (answers.length < 4) {
    answers.push(answerNumber);
  }

  evaluateCurrentQuestion();
  updateAnswerSlotsUI();
  updateAnswerButtonsUI();
}

function updateAnswerButtonsUI() {
  const qId = getCurrentQuestion().id;
  const answers = QuizState.userAnswers[qId] || [];

  document.querySelectorAll("button[data-answer]").forEach((btn) => {
    const num = Number(btn.dataset.answer);
    btn.classList.toggle("btn-info", answers.includes(num));
    btn.classList.toggle("btn-outline-primary", !answers.includes(num));
  });
}

function clearAnswers() {
  const qId = getCurrentQuestion().id;
  QuizState.userAnswers[qId] = [];
  QuizState.results[qId] = false;
  updateAnswerSlotsUI();
  updateAnswerButtonsUI();
}

/*************************
 * EVALUATION
 *************************/
function evaluateCurrentQuestion() {
  const q = getCurrentQuestion();
  const user = QuizState.userAnswers[q.id] || [];
  QuizState.results[q.id] = areAnswersCorrect(user, q.correctAnswers);
}

/*************************
 * NAVIGATION
 *************************/
function getCurrentQuestion() {
  return QuizState.questions[QuizState.currentIndex];
}

function nextQuestion() {
  evaluateCurrentQuestion();
  if (QuizState.currentIndex < QuizState.questions.length - 1) {
    QuizState.currentIndex++;
    renderQuestion();
    
    // Disable next button for 5 seconds
    const nextBtn = document.getElementById("next-btn");
    nextBtn.disabled = true;
    nextBtn.classList.remove("btn-success");
    nextBtn.classList.add("btn-secondary");
    
    setTimeout(() => {
      nextBtn.disabled = false;
      nextBtn.classList.add("btn-success");
      nextBtn.classList.remove("btn-secondary");
    }, 4000);
  } else {
    endQuiz();
  }
}

function nextQuestionNoTimer() {
  evaluateCurrentQuestion();
  if (QuizState.currentIndex < QuizState.questions.length - 1) {
    QuizState.currentIndex++;
    renderQuestion();
  } else {
    endQuiz();
  }
}

function prevQuestion() {
  if (QuizState.currentIndex > 0) {
    QuizState.currentIndex--;
    renderQuestion();
  }
}

/*************************
 * QUIZ END
 *************************/
function endQuiz() {
  const results = getResultsSummary();
  sessionStorage.setItem("quizResults", JSON.stringify(results));
  sessionStorage.setItem("quizCategory", QuizState.categoryName);
  if (QuizState.quizNumber && QuizState.totalQuizzes) {
    sessionStorage.setItem("quizNumber", QuizState.quizNumber);
    sessionStorage.setItem("totalQuizzes", QuizState.totalQuizzes);
  }
  window.location.href = "results.html";
}

function exitQuiz() {
  const results = getResultsSummary();
  sessionStorage.setItem("quizResults", JSON.stringify(results));
  sessionStorage.setItem("quizCategory", QuizState.categoryName);
  if (QuizState.quizNumber && QuizState.totalQuizzes) {
    sessionStorage.setItem("quizNumber", QuizState.quizNumber);
    sessionStorage.setItem("totalQuizzes", QuizState.totalQuizzes);
  }
  window.location.href = "results.html";
}

/*************************
 * RESULTS DATA
 *************************/
function getResultsSummary() {
  return QuizState.questions.map((q) => ({
    questionId: q.id,
    image: q.image,
    correctAnswers: q.correctAnswers,
    userAnswers: QuizState.userAnswers[q.id] || [],
    isCorrect: QuizState.results[q.id] === true,
  }));
}

/*************************
 * PAGE NAVIGATION
 *************************/
async function goToQuizPage() {
  if (quizStartInProgress || imageDownloadInProgress) return;
  quizStartInProgress = true;

  try {
    await ensureQuizImagesCached(QuizState.questions, "لهذا الاختبار");
  } catch (error) {
    console.error("Failed to download quiz images:", error);
    window.alert("تعذر تنزيل الصور. سيتم بدء الاختبار عبر الإنترنت.");
  }

  sessionStorage.setItem(
    "currentQuiz",
    JSON.stringify({
      questions: QuizState.questions,
      categories: QuizState.allCategories,
      quizType: QuizState.quizType,
      categoryName: QuizState.categoryName,
      quizNumber: QuizState.quizNumber,
      totalQuizzes: QuizState.totalQuizzes,
    })
  );
  window.location.href = "quiz.html";
}

function getQuestionImageUrls(questions) {
  return [...new Set(
    questions.map((question) => new URL(question.image, document.baseURI).href)
  )];
}

async function getMissingQuestionImageUrls(questions) {
  if (!("caches" in window)) {
    throw new Error("Cache Storage is unavailable.");
  }

  const imageUrls = getQuestionImageUrls(questions);
  const cachedImages = await Promise.all(imageUrls.map((url) => caches.match(url)));
  return imageUrls.filter((_, index) => !cachedImages[index]);
}

async function ensureQuizImagesCached(questions, scope, confirmBeforeDownload = true) {
  const missingImages = await getMissingQuestionImageUrls(questions);

  if (missingImages.length === 0) return "cached";
  if (confirmBeforeDownload && !window.confirm(
    `هناك ${missingImages.length} صورة غير محفوظة ${scope}. هل تريد تنزيلها الآن؟ اضغط إلغاء للمتابعة عبر الإنترنت.`
  )) return "declined";

  const cache = await caches.open(QUIZ_IMAGE_CACHE);
  const status = document.createElement("div");
  status.id = "quiz-image-download-status";
  status.dir = "rtl";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.style.cssText =
    "position:fixed;z-index:10000;bottom:1rem;right:1rem;left:1rem;max-width:520px;margin:auto;padding:.75rem 1rem;border:1px solid #444;border-top:3px solid #d12f3c;border-radius:.75rem;background:#191919;color:#fff;text-align:center;box-shadow:0 8px 25px rgba(0,0,0,.25);";
  document.body.appendChild(status);
  status.textContent = `جارٍ تنزيل الصور: 0/${missingImages.length}`;

  try {
    for (let index = 0; index < missingImages.length; index++) {
      const url = missingImages[index];
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Image request failed with status ${response.status}: ${url}`);
      }

      if (!(await caches.match(url))) {
        await cache.put(url, response.clone());
      }
      status.textContent = `جارٍ تنزيل الصور: ${index + 1}/${missingImages.length}`;
    }
  } finally {
    status.remove();
  }

  return "downloaded";
}

async function downloadAllQuestionImages() {
  if (quizStartInProgress || imageDownloadInProgress) return;

  const modalElement = document.getElementById("imageDownloadModal");
  const container = document.getElementById("imageDownloadCategories");
  container.textContent = "جارٍ فحص الصور المحفوظة...";
  const modal = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
  modal.show();

  try {
    await renderImageDownloadCategories();
  } catch (error) {
    console.error("Failed to check cached quiz images:", error);
    container.textContent = "تعذر فحص الصور المحفوظة. تحقق من المتصفح وحاول مرة أخرى.";
  }
}

async function renderImageDownloadCategories() {
  const container = document.getElementById("imageDownloadCategories");
  const categories = await Promise.all(QuizState.allCategories.map(async (category) => {
    const questions = QuizState.allQuestions.filter((question) =>
      question.categories.includes(category.id)
    );
    const missingImages = await getMissingQuestionImageUrls(questions);
    return { category, questions, missingImages };
  }));
  const availableCategories = categories.filter(({ missingImages }) => missingImages.length > 0);

  container.replaceChildren();
  if (availableCategories.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.className = "image-download-empty";
    emptyMessage.textContent = "صور جميع المحاور محفوظة بالفعل.";
    container.appendChild(emptyMessage);
    return;
  }

  availableCategories.forEach(({ category, questions, missingImages }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn image-download-category-btn";
    button.disabled = imageDownloadInProgress;

    const name = document.createElement("span");
    name.textContent = category.name;
    const count = document.createElement("span");
    count.className = "image-download-count";
    count.textContent = `${missingImages.length} صورة غير محفوظة`;
    button.append(name, count);
    button.addEventListener("click", () => downloadCategoryImages(category, questions));
    container.appendChild(button);
  });
}

async function downloadCategoryImages(category, questions) {
  if (quizStartInProgress || imageDownloadInProgress) return;

  imageDownloadInProgress = true;
  const downloadButton = document.getElementById("download-all-images-button");
  if (downloadButton) downloadButton.disabled = true;
  document.querySelectorAll(".practice-btn, .category-btn, .series-btn")
    .forEach((startButton) => { startButton.disabled = true; });
  document.querySelectorAll(".image-download-category-btn")
    .forEach((button) => { button.disabled = true; });

  try {
    await ensureQuizImagesCached(questions, `لمحور ${category.name}`, false);
  } catch (error) {
    console.error(`Failed to download images for category ${category.name}:`, error);
    window.alert("تعذر تنزيل الصور. تحقق من اتصال الإنترنت وحاول مرة أخرى.");
  } finally {
    imageDownloadInProgress = false;
    if (downloadButton) downloadButton.disabled = false;
    document.querySelectorAll(".practice-btn, .category-btn, .series-btn")
      .forEach((startButton) => { startButton.disabled = false; });

    try {
      await renderImageDownloadCategories();
    } catch (error) {
      console.error("Failed to refresh image download categories:", error);
      document.getElementById("imageDownloadCategories").textContent =
        "تعذر تحديث قائمة المحاور. أغلق النافذة وافتحها مجددًا.";
    }
  }
}

function goToResultsPage() {
  window.location.href = "results.html";
}
function exitToIndex() {
  window.location.href = "index.html";
}

/*************************
 * UI HOOKS
 *************************/
function renderQuestion() {
  const q = getCurrentQuestion();
  document.getElementById("question-image").src = q.image;
  document.getElementById("question-number").textContent = `${
    QuizState.currentIndex + 1
  } / ${QuizState.questions.length}`;
  updateAnswerSlotsUI();
  updateAnswerButtonsUI();
  playQuestionNumber();
}

function updateAnswerSlotsUI() {
  const qId = getCurrentQuestion().id;
  const answers = QuizState.userAnswers[qId] || [];
  document.querySelectorAll(".answer-slot").forEach((slot) => {
    const value = Number(slot.dataset.value);
    slot.textContent = answers.includes(value) ? value : "";
    slot.classList.toggle("filled", answers.includes(value));
  });
}
