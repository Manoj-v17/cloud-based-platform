/**
 * Main Application Logic
 * Quiz Engine, UI Management, and API Integration
 */

// State Management
const state = {
    category: 9,
    questions: [],
    currentIndex: 0,
    score: 0,
    timer: 15,
    timerInterval: null,
    canAnswer: false
};

// UI Elements
const views = {
    home: document.getElementById('home-view'),
    quiz: document.getElementById('quiz-view'),
    result: document.getElementById('result-view'),
    leaderboard: document.getElementById('leaderboard-view')
};

// --- View Navigation ---
function switchView(viewName) {
    Object.values(views).forEach(v => {
        v.classList.remove('active');
        v.style.opacity = '0';
    });
    
    // Cyberpunk Flicker Transition
    setTimeout(() => {
        views[viewName].classList.add('active');
        views[viewName].style.opacity = '1';
    }, 50);
}

// --- Quiz Logic ---
async function startQuiz() {
    state.score = 0;
    state.currentIndex = 0;
    document.getElementById('current-score').innerText = '0';
    
    switchView('quiz');
    
    try {
        const response = await fetch(`https://opentdb.com/api.php?amount=10&category=${state.category}&type=multiple`);
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
            state.questions = data.results;
            showQuestion();
        } else {
            alert("Failed to load questions. Please try another category.");
            switchView('home');
        }
    } catch (error) {
        console.error("Fetch error:", error);
        alert("Check your connection.");
        switchView('home');
    }
}

function showQuestion() {
    clearInterval(state.timerInterval);
    state.canAnswer = true;
    state.timer = 15;
    
    const question = state.questions[state.currentIndex];
    const container = document.getElementById('options-container');
    const questionText = document.getElementById('question-text');
    const timerDisplay = document.getElementById('timer');
    const progress = document.getElementById('progress-bar');

    // Reset UI
    timerDisplay.innerText = state.timer;
    progress.style.width = `${((state.currentIndex + 1) / state.questions.length) * 100}%`;
    questionText.innerHTML = decodeURIComponent(question.question);
    container.innerHTML = '';

    // Prepare options
    const options = [...question.incorrect_answers, question.correct_answer];
    options.sort(() => Math.random() - 0.5); // Shuffle

    options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.innerHTML = decodeURIComponent(opt);
        btn.onclick = () => handleAnswer(opt, btn);
        container.appendChild(btn);
    });

    startTimer();
}

function startTimer() {
    const timerDisplay = document.getElementById('timer');
    state.timerInterval = setInterval(() => {
        state.timer--;
        timerDisplay.innerText = state.timer;
        
        if (state.timer <= 0) {
            clearInterval(state.timerInterval);
            handleAnswer(null); // Time out
        }
    }, 1000);
}

function handleAnswer(selected, element = null) {
    if (!state.canAnswer) return;
    state.canAnswer = false;
    clearInterval(state.timerInterval);

    const correct = state.questions[state.currentIndex].correct_answer;
    const options = document.querySelectorAll('.option-btn');

    options.forEach(btn => {
        if (btn.innerHTML === decodeURIComponent(correct)) {
            btn.classList.add('correct');
        } else if (element && btn === element && selected !== correct) {
            btn.classList.add('wrong');
        }
    });

    if (selected === correct) {
        state.score++;
        document.getElementById('current-score').innerText = state.score;
    }

    setTimeout(() => {
        state.currentIndex++;
        if (state.currentIndex < state.questions.length) {
            showQuestion();
        } else {
            showResults();
        }
    }, 1500);
}

function showResults() {
    switchView('result');
    document.getElementById('final-score').innerText = state.score;
    
    // UI adjustment based on score
    const subtitle = document.getElementById('result-subtitle');
    if (state.score > 7) subtitle.innerText = "Cloud Master! Exceptional performance.";
    else if (state.score > 4) subtitle.innerText = "Great job! You have solid knowledge.";
    else subtitle.innerText = "Keep learning! The cloud is vast.";
}

// --- Leaderboard Logic ---
async function displayLeaderboard() {
    switchView('leaderboard');
    const list = document.getElementById('leaderboard-list');
    list.innerHTML = '<div style="text-align:center; padding: 2rem;">Fetching global data...</div>';

    const scores = await getLeaderboard();
    list.innerHTML = '';

    if (scores.length === 0) {
        list.innerHTML = '<div style="text-align:center; padding: 2rem;">No rankings yet. Be the first!</div>';
        return;
    }

    scores.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'leaderboard-item';
        div.innerHTML = `
            <span>#${index + 1} <strong>${item.name}</strong></span>
            <span style="color: var(--primary); font-weight: 800;">${item.score} pts</span>
        `;
        list.appendChild(div);
    });
}

// --- Event Listeners ---
document.getElementById('start-btn').onclick = startQuiz;

document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.category = btn.dataset.id;
    };
});

document.getElementById('submit-score-btn').onclick = async () => {
    const name = document.getElementById('username-input').value.trim();
    if (!name) {
        alert("Please enter your name.");
        return;
    }

    const btn = document.getElementById('submit-score-btn');
    btn.disabled = true;
    btn.innerText = "Syncing...";

    await saveScore(name, state.score);
    
    btn.innerText = "Synced Successfully!";
    setTimeout(displayLeaderboard, 1000);
};

document.getElementById('show-leaderboard-btn').onclick = displayLeaderboard;
document.getElementById('back-home-btn').onclick = () => switchView('home');
document.getElementById('restart-btn').onclick = () => switchView('home');

// Helper to decode HTML entities from API
function decodeURIComponent(text) {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
}
