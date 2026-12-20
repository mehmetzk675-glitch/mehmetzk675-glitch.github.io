const words = [
    { answer: "kahve", clue: "Kokusu bile güne güzel bir başlangıç yapan sıcak içecek." },
    { answer: "merak", clue: "Yeni şeyler öğrenmenin ve keşfetmenin ilk adımı." },
    { answer: "kitap", clue: "Sayfalarında bambaşka dünyalar saklayan şey." },
    { answer: "tasarım", clue: "Bir fikri hem kullanışlı hem güzel hale getirme işi." },
    { answer: "algoritma", clue: "Bir problemi çözmek için izlenen adım adım yol." }
];

const roundCount = document.querySelector("#round-count");
const progressTrack = document.querySelector(".progress-track");
const progressFill = document.querySelector("#progress-fill");
const clueText = document.querySelector("#clue-text");
const letterList = document.querySelector("#letter-list");
const answerForm = document.querySelector("#answer-form");
const answerInput = document.querySelector("#answer-input");
const checkButton = document.querySelector("#check-button");
const feedback = document.querySelector("#game-feedback");
const hintButton = document.querySelector("#hint-button");
const gameActions = document.querySelector("#game-actions");
const nextButton = document.querySelector("#next-button");
const gameContent = document.querySelector("#game-content");
const gameResult = document.querySelector("#game-result");
const resultTitle = document.querySelector("#result-title");
const resultCopy = document.querySelector("#result-copy");
const restartButton = document.querySelector("#restart-button");
const scoreValue = document.querySelector("#score-value");

function setupScrollReveal() {
    const revealItems = document.querySelectorAll("[data-reveal]");
    document.documentElement.classList.add("js-reveal");

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                entry.target.classList.toggle("is-visible", entry.isIntersecting);
            });
        }, { threshold: 0.16 });

        revealItems.forEach((item) => observer.observe(item));
        return;
    }

    let updateScheduled = false;
    const updateVisibility = () => {
        revealItems.forEach((item) => {
            const bounds = item.getBoundingClientRect();
            const isVisible = bounds.top < window.innerHeight * 0.88 && bounds.bottom > window.innerHeight * 0.12;
            item.classList.toggle("is-visible", isVisible);
        });
        updateScheduled = false;
    };
    const scheduleUpdate = () => {
        if (updateScheduled) {
            return;
        }

        updateScheduled = true;
        window.requestAnimationFrame(updateVisibility);
    };

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    updateVisibility();
}

let roundIndex = 0;
let score = 0;
let attemptsLeft = 3;
let hintUsed = false;
let roundResolved = false;
let completedRounds = 0;

function normalizeAnswer(value) {
    return value.trim().toLocaleLowerCase("tr-TR").normalize("NFC");
}

function shuffleLetters(word) {
    const letters = Array.from(word);
    let shuffled = letters.slice();

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
    }

    if (shuffled.join("") === word && letters.length > 1) {
        shuffled.push(shuffled.shift());
    }

    return shuffled;
}

function updateProgress() {
    const progress = (completedRounds / words.length) * 100;
    progressFill.style.width = `${progress}%`;
    progressTrack.setAttribute("aria-valuenow", String(completedRounds));
}

function renderRound() {
    const word = words[roundIndex];
    attemptsLeft = 3;
    hintUsed = false;
    roundResolved = false;

    roundCount.innerHTML = `${String(roundIndex + 1).padStart(2, "0")} <span>/ ${String(words.length).padStart(2, "0")}</span>`;
    clueText.textContent = word.clue;
    letterList.replaceChildren();

    shuffleLetters(word.answer).forEach((letter) => {
        const tile = document.createElement("span");
        tile.className = "letter-tile";
        tile.textContent = letter.toLocaleUpperCase("tr-TR");
        tile.setAttribute("aria-hidden", "true");
        letterList.append(tile);
    });

    answerInput.value = "";
    answerInput.disabled = false;
    checkButton.disabled = false;
    hintButton.disabled = false;
    feedback.className = "feedback";
    feedback.innerHTML = "Doğru cevap sana <strong>10 puan</strong> kazandırır.";
    gameActions.hidden = true;
    nextButton.textContent = roundIndex === words.length - 1 ? "Sonucu gör" : "Sonraki kelime";
    updateProgress();
}

function finishRound(message, isCorrect) {
    roundResolved = true;
    completedRounds += 1;
    answerInput.disabled = true;
    checkButton.disabled = true;
    hintButton.disabled = true;
    feedback.textContent = message;
    feedback.className = isCorrect ? "feedback is-correct" : "feedback is-wrong";
    gameActions.hidden = false;
    updateProgress();
}

function showResult() {
    gameContent.hidden = true;
    gameResult.hidden = false;
    resultTitle.textContent = score >= 40 ? "Harika iş!" : score >= 20 ? "Güzel oynadın!" : "İyi denemeydi!";
    resultCopy.textContent = `${words.length} kelimeyi tamamladın ve ${score} puan topladın. Bir kahve molasında yeniden oynamak istersen buradayız.`;
}

answerForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (roundResolved) {
        return;
    }

    const guess = normalizeAnswer(answerInput.value);
    if (!guess) {
        feedback.textContent = "Önce tahminini yaz, sonra kontrol et.";
        feedback.className = "feedback is-wrong";
        answerInput.focus();
        return;
    }

    const currentWord = words[roundIndex].answer;
    if (guess === normalizeAnswer(currentWord)) {
        const pointsEarned = hintUsed ? 8 : 10;
        score += pointsEarned;
        scoreValue.innerHTML = `${String(score).padStart(2, "0")} <small>puan</small>`;
        finishRound(`Doğru bildin! +${pointsEarned} puan, bravo.`, true);
        return;
    }

    attemptsLeft -= 1;
    if (attemptsLeft === 0) {
        finishRound(`Bu kelimenin cevabı “${currentWord}” idi. Hadi sıradakine!`, false);
        return;
    }

    feedback.textContent = `Bu kez olmadı. ${attemptsLeft} tahmin hakkın kaldı.`;
    feedback.className = "feedback is-wrong";
    answerInput.select();
});

hintButton.addEventListener("click", () => {
    if (hintUsed || roundResolved) {
        return;
    }

    hintUsed = true;
    hintButton.disabled = true;
    const firstLetter = Array.from(words[roundIndex].answer)[0].toLocaleUpperCase("tr-TR");
    feedback.textContent = `İpucu: Kelime “${firstLetter}” harfiyle başlıyor. Doğru cevap 8 puan kazandırır.`;
    feedback.className = "feedback";
    answerInput.focus();
});

nextButton.addEventListener("click", () => {
    if (!roundResolved) {
        return;
    }

    roundIndex += 1;
    if (roundIndex === words.length) {
        showResult();
        return;
    }

    renderRound();
});

restartButton.addEventListener("click", () => {
    roundIndex = 0;
    score = 0;
    completedRounds = 0;
    scoreValue.innerHTML = '00 <small>puan</small>';
    gameContent.hidden = false;
    gameResult.hidden = true;
    renderRound();
});

setupScrollReveal();
renderRound();
