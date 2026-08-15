let currentPuzzleIndex = -1;
let puzzleOrder = [];
let question = "";
let answer = "";
let revealedIndices = [];
let points = 100;
let attemptsUsed = 0;
let gameOver = false;
let phase = "reveal";
let sessionScores = [];

const introScreen = document.getElementById("introScreen");
const gameScreen = document.getElementById("gameScreen");
const startButton = document.getElementById("startButton");
const board = document.getElementById("board");
const questionDisplay = document.getElementById("question");
const progressDisplay = document.getElementById("progress");
const scoreDisplay = document.getElementById("score");
const revealButton = document.getElementById("revealButton");
const letterAmountInput = document.getElementById("letterAmount");
const revealCostDisplay = document.getElementById("revealCost");
const revealPanel = document.getElementById("revealPanel");
const answerPanel = document.getElementById("answerPanel");
const answerInput = document.getElementById("answerInput");
const submitButton = document.getElementById("submitButton");
const attemptsDisplay = document.getElementById("attempts");
const messageDisplay = document.getElementById("message");
const skipButton = document.getElementById("skipButton");
const resultCard = document.getElementById("resultCard");
const sessionResultCard = document.getElementById("sessionResultCard");
const resultTitle = document.getElementById("resultTitle");
const resultText = document.getElementById("resultText");
const sessionResultTitle = document.getElementById("sessionResultTitle");
const sessionResultText = document.getElementById("sessionResultText");
const nextButton = document.getElementById("nextButton");
const totalScoreDisplay = document.getElementById("totalScore");
const averageScoreDisplay = document.getElementById("averageScore");
const nextPlayerButton = document.getElementById("nextPlayerButton");

const LETTER_PATTERN = /[A-ZÀ-ÖØ-Ý]/;

function isLetter(character) {
    return LETTER_PATTERN.test(character);
}

function letterCount(text) {
    return [...text].filter(isLetter).length;
}

function normalizeAnswer(text) {
    return text
        .toUpperCase()
        .normalize("NFC")
        .replace(/\s+/g, " ")
        .trim();
}

function shuffle(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function startSession() {
    puzzleOrder = shuffle(puzzles.map((_, index) => index));
    currentPuzzleIndex = -1;
    sessionScores = [];
    updateScore();
}

function showIntro() {
    introScreen.classList.remove("hidden");
    gameScreen.classList.add("hidden");
    resultCard.classList.add("hidden");
}

function beginPlayer() {
    startSession();
    introScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");
    resultCard.classList.add("hidden");
    sessionResultCard.classList.add("hidden");
    loadNextPuzzle();
}

function loadNextPuzzle() {
    currentPuzzleIndex++;

    if (currentPuzzleIndex >= puzzleOrder.length) {
        showEndScreen();
        return;
    }

    const selectedPuzzle = puzzles[puzzleOrder[currentPuzzleIndex]];

    question = selectedPuzzle.question;
    answer = normalizeAnswer(selectedPuzzle.answer);
    revealedIndices = [];
    points = 100;
    attemptsUsed = 0;
    gameOver = false;
    phase = "reveal";

    questionDisplay.textContent = question;
    progressDisplay.textContent = `Frage ${currentPuzzleIndex + 1} von ${puzzles.length}`;
    messageDisplay.textContent = "";
    messageDisplay.className = "message";
    answerInput.value = "";
    answerInput.disabled = false;
    submitButton.disabled = false;
    revealButton.disabled = false;
    letterAmountInput.disabled = false;
    letterAmountInput.value = "0";

    board.classList.remove("won", "lost");
    resultCard.classList.add("hidden");
    sessionResultCard.classList.add("hidden");

    updateScore();
    updateAttempts();
    updateRevealCost();
    updatePhase();
    drawBoard();
}

function drawBoard() {
    board.innerHTML = "";

    const words = answer.split(" ");
    let characterIndex = 0;

    words.forEach((word, wordIndex) => {
        const wordRow = document.createElement("div");
        wordRow.className = "wordRow";

        [...word].forEach((character) => {
            const letterBox = document.createElement("div");
            letterBox.className = "letter";

            if (isLetter(character)) {
                if (revealedIndices.includes(characterIndex)) {
                    letterBox.textContent = character;
                    letterBox.classList.add("revealed");
                    letterBox.setAttribute("aria-label", character);
                } else {
                    letterBox.textContent = "_";
                    letterBox.setAttribute("aria-label", "verdeckter Buchstabe");
                }
                characterIndex++;
            } else {
                letterBox.textContent = character;
                letterBox.classList.add("punctuation");
            }

            wordRow.appendChild(letterBox);
        });

        board.appendChild(wordRow);

        if (wordIndex < words.length - 1) {
            const spacer = document.createElement("div");
            spacer.className = "wordSpacer";
            board.appendChild(spacer);
        }
    });

    updateRevealCost();
}

function updateScore() {
    const average = sessionScores.length
        ? Math.round(sessionScores.reduce((sum, value) => sum + value, 0) / sessionScores.length)
        : 0;
    scoreDisplay.textContent = average;
}

function updateAttempts() {
    const remaining = Math.max(0, 3 - attemptsUsed);
    const suffix = remaining === 1 ? "Versuch" : "Versuche";
    attemptsDisplay.textContent = `Du hast noch ${remaining} ${suffix}.`;
}

function updatePhase() {
    const totalLetters = letterCount(answer);
    const remaining = totalLetters - revealedIndices.length;
    const canReveal = !gameOver && remaining > 1;

    if (phase === "reveal" && !canReveal && !gameOver) {
        phase = "answer";
    }

    revealPanel.classList.toggle("hidden", phase !== "reveal" || !canReveal);
    answerPanel.classList.toggle("hidden", phase !== "answer");

    // Skipping is only possible on a freshly loaded question,
    // before any letters have been revealed.
    const canSkip = !gameOver && phase === "reveal" && revealedIndices.length === 0;
    skipButton.classList.toggle("hidden", !canSkip);

    if (phase === "answer" && !gameOver) {
        answerInput.focus();
    }
}

function updateRevealCost() {
    const totalLetters = letterCount(answer);
    const remaining = totalLetters - revealedIndices.length;
    const rawRequested = parseInt(letterAmountInput.value, 10);
    const requested = Number.isFinite(rawRequested) ? rawRequested : 0;
    const maxRequest = Math.max(0, remaining - 1);

    if (!answer || remaining <= 1) {
        revealCostDisplay.textContent = "Es kann kein weiterer Buchstabe aufgedeckt werden.";
        revealButton.disabled = true;
        letterAmountInput.disabled = true;
        return;
    }

    revealButton.disabled = gameOver;
    letterAmountInput.disabled = gameOver;
    letterAmountInput.max = maxRequest;
    letterAmountInput.min = 0;

    const amount = Math.min(Math.max(0, requested), maxRequest);
    if (requested !== amount) {
        letterAmountInput.value = String(amount);
    }

    const pointsAfterReveal = points - Math.ceil((amount / totalLetters) * 100);
    revealCostDisplay.textContent =
        `Du kannst noch maximal ${maxRequest} Buchstaben aufdecken. ` +
        `Wenn du ${amount} Buchstaben aufdecken lässt, bekommst du ${pointsAfterReveal} Punkte.`;
}

function revealRandomLetters(amount) {
    const hiddenIndices = [];
    let letterIndex = 0;

    for (const character of answer) {
        if (isLetter(character)) {
            if (!revealedIndices.includes(letterIndex)) {
                hiddenIndices.push(letterIndex);
            }
            letterIndex++;
        }
    }

    if (hiddenIndices.length === 0 || amount <= 0) return;

    for (let i = hiddenIndices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [hiddenIndices[i], hiddenIndices[j]] = [hiddenIndices[j], hiddenIndices[i]];
    }

    const selected = hiddenIndices.slice(0, amount);
    const totalLetters = letterCount(answer);
    const cost = Math.ceil((selected.length / totalLetters) * 100);

    points = Math.max(0, points - cost);
    revealedIndices.push(...selected);

    drawBoard();
}

function finishGame(title, text, isSuccess) {
    gameOver = true;
    revealedIndices = Array.from({ length: letterCount(answer) }, (_, index) => index);
    sessionScores.push(isSuccess ? points : 0);

    resultTitle.textContent = title;
    resultText.textContent = text;
    resultCard.classList.remove("hidden");
    nextButton.classList.remove("hidden");

    answerInput.disabled = true;
    submitButton.disabled = true;
    revealButton.disabled = true;
    letterAmountInput.disabled = true;

    messageDisplay.textContent = "";
    messageDisplay.className = "message";

    board.classList.toggle("won", isSuccess);
    board.classList.toggle("lost", !isSuccess);

    drawBoard();
    updateScore();
    updatePhase();

    if (isSuccess) {
        addWinSparkles();
    }
}

function addWinSparkles() {
    document.querySelectorAll(".sparkle").forEach(el => el.remove());

    board.querySelectorAll(".letter.revealed").forEach((letter, index) => {
        if (index % 2 === 0 || index === board.querySelectorAll(".letter.revealed").length - 1) {
            const sparkle = document.createElement("span");
            sparkle.className = "sparkle";
            sparkle.textContent = "✦";
            sparkle.style.setProperty("--delay", `${(index % 7) * 0.08}s`);
            letter.appendChild(sparkle);
        }
    });
}

function showEndScreen() {
    gameScreen.classList.add("hidden");
    resultCard.classList.add("hidden");
    sessionResultCard.classList.remove("hidden");

    const total = sessionScores.reduce((sum, value) => sum + value, 0);
    const average = sessionScores.length
        ? Math.round(total / sessionScores.length)
        : 0;

    sessionResultTitle.textContent = "Session beendet";
    totalScoreDisplay.textContent = total;
    averageScoreDisplay.textContent = average;
    sessionResultText.textContent =
        `Du hast ${sessionScores.length} Frage${sessionScores.length === 1 ? "" : "n"} gewertet.`;
}

function submitAnswer() {
    if (gameOver || !answer || phase !== "answer") return;

    const guess = normalizeAnswer(answerInput.value);

    if (!guess) {
        messageDisplay.textContent = "Bitte gib eine Antwort ein.";
        messageDisplay.className = "message warning";
        answerInput.focus();
        return;
    }

    attemptsUsed++;

    if (guess === answer) {
        finishGame(
            "Richtig!",
            `Du bekommst ${points} Punkte für diese Frage.`,
            true
        );
        return;
    }

    if (attemptsUsed >= 3) {
        points = 0;
        attemptsDisplay.textContent = "";
        finishGame(
            "Leider falsch",
            `Die richtige Antwort lautet: ${answer}`,
            false
        );
        return;
    }

    messageDisplay.textContent = "Nicht ganz. Du kannst es noch einmal versuchen.";
    messageDisplay.className = "message error prominent";
    answerInput.value = "";
    phase = "reveal";
    updateAttempts();
    updateRevealCost();
    updatePhase();
}

revealButton.addEventListener("click", () => {
    if (gameOver || phase !== "reveal") return;

    const totalLetters = letterCount(answer);
    const remaining = totalLetters - revealedIndices.length;
    const requested = parseInt(letterAmountInput.value, 10);

    if (!Number.isFinite(requested) || requested < 0) {
        messageDisplay.textContent = "Wähle 0 oder mehr Buchstaben.";
        messageDisplay.className = "message warning";
        letterAmountInput.value = "0";
        updateRevealCost();
        return;
    }

    if (requested === 0) {
        messageDisplay.textContent = "";
        messageDisplay.className = "message";
        phase = "answer";
        updatePhase();
        return;
    }

    if (remaining <= 1) {
        updateRevealCost();
        return;
    }

    const maxRequest = remaining - 1;
    if (requested > maxRequest) {
        messageDisplay.textContent = `Du kannst höchstens ${maxRequest} Buchstaben aufdecken, damit mindestens einer verdeckt bleibt.`;
        messageDisplay.className = "message warning";
        letterAmountInput.value = String(maxRequest);
        updateRevealCost();
        return;
    }

    revealRandomLetters(requested);
    messageDisplay.textContent = `${requested} Buchstabe${requested === 1 ? "" : "n"} aufgedeckt.`;
    messageDisplay.className = "message";
    phase = "answer";
    updatePhase();
});

submitButton.addEventListener("click", submitAnswer);

answerInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") submitAnswer();
});

letterAmountInput.addEventListener("input", updateRevealCost);

answerInput.addEventListener("input", () => {
    const start = answerInput.selectionStart ?? answerInput.value.length;
    const end = answerInput.selectionEnd ?? start;
    const before = answerInput.value.slice(0, start);
    const selected = answerInput.value.slice(start, end);
    const after = answerInput.value.slice(end);

    const uppercaseBefore = before.toUpperCase();
    const uppercaseSelected = selected.toUpperCase();
    const uppercaseAfter = after.toUpperCase();

    const caretStart = uppercaseBefore.length;
    const caretEnd = caretStart + uppercaseSelected.length;

    answerInput.value = uppercaseBefore + uppercaseSelected + uppercaseAfter;
    answerInput.setSelectionRange(caretStart, caretEnd);
});

nextButton.addEventListener("click", () => {
    loadNextPuzzle();
});

skipButton.addEventListener("click", () => {
    if (gameOver || phase !== "reveal" || revealedIndices.length !== 0) return;
    loadNextPuzzle();
});

startButton.addEventListener("click", beginPlayer);

nextPlayerButton.addEventListener("click", () => {
    sessionScores = [];
    updateScore();
    sessionResultCard.classList.add("hidden");
    showIntro();
});

showIntro();
