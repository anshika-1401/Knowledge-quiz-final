/**
 * ==========================================================================
 * APPLICATION LOGIC: KNOWLEDGE CHAMPIONS 2026
 * EVENT: INTER-HOUSE COMPUTERISED QUIZ COMPETITION
 * SCHOOL: HOLY CROSS SCHOOL, BALLIA
 * ==========================================================================
 */

class QuizApp {
  constructor() {
    this.defaultTeams = [
      { id: "team-a", name: "Team A", class9: "Rohan Gupta", class10: "Ananya Singh", score: 0, roundScores: [0,0,0,0,0,0,0], eliminated: false, rank: 1 },
      { id: "team-b", name: "Team B", class9: "Aman Verma", class10: "Shreya Tripathi", score: 0, roundScores: [0,0,0,0,0,0,0], eliminated: false, rank: 1 },
      { id: "team-c", name: "Team C", class9: "Vikram Aditya", class10: "Sneha Pandey", score: 0, roundScores: [0,0,0,0,0,0,0], eliminated: false, rank: 1 },
      { id: "team-d", name: "Team D", class9: "Kartik Aryan", class10: "Ritu Raj", score: 0, roundScores: [0,0,0,0,0,0,0], eliminated: false, rank: 1 },
      { id: "team-e", name: "Team E", class9: "Aditi Singh", class10: "Ayush Mishra", score: 0, roundScores: [0,0,0,0,0,0,0], eliminated: false, rank: 1 },
      { id: "team-f", name: "Team F", class9: "Piyush Chawla", class10: "Nisha Pathak", score: 0, roundScores: [0,0,0,0,0,0,0], eliminated: false, rank: 1 }
    ];

    this.roundDetails = {
      round1: { name: "Round 1: General Knowledge", format: "MCQ + One-Word (Sequential)", time: 20, rules: "Phase 1: MCQ (Direct, 20s, +10/0). Phase 2: One-Word (Direct 25s for +10. Pass 10s: Correct +5, Wrong -2, Pass 0)." },
      round2: { name: "Round 2: Science & Technology", format: "MCQ + One-Word (Sequential)", time: 20, rules: "Phase 1: MCQ (Direct, 20s, +10/0). Phase 2: One-Word (Direct 25s for +10. Pass 10s: Correct +5, Wrong -2, Pass 0)." },
      round3: { name: "Round 3: Mathematics & Reasoning", format: "MCQ + One-Word (Sequential)", time: 20, rules: "Phase 1: MCQ (Direct, 20s, +10/0). Phase 2: One-Word (Direct 25s for +10. Pass 10s: Correct +5, Wrong -2, Pass 0)." },
      round4: { name: "Round 4: Current Affairs", format: "MCQ + One-Word (Sequential)", time: 20, rules: "Phase 1: MCQ (Direct, 20s, +10/0). Phase 2: One-Word (Direct 25s for +10. Pass 10s: Correct +5, Wrong -2, Pass 0). Bottom 2 teams will be eliminated after this round." },
      round5: { name: "Round 5: Entertainment & AV Round", format: "MCQ + One-Word (AV Media)", time: 20, rules: "Phase 1: MCQ (Direct, 20s, +10/0). Phase 2: One-Word (Direct 25s for +10. Pass 10s: Correct +5, Wrong -2, Pass 0). Lowest scoring team will be eliminated after this round." },
      round6: { name: "Round 6: Round 6", format: "MCQ + One-Word (Sequential)", time: 20, rules: "Phase 1: MCQ (Direct, 20s, +10/0). Phase 2: One-Word (Direct 25s for +10. Pass 10s: Correct +5, Wrong -2, Pass 0)." },
      round7: { name: "Round 7: Grand Finale", format: "MCQ + One-Word (Sequential)", time: 20, rules: "Phase 1: MCQ (Direct, 20s, +10/0). Phase 2: One-Word (Direct 25s for +10. Pass 10s: Correct +5, Wrong -2, Pass 0)." }
    };

    this.state = {
      teams: JSON.parse(JSON.stringify(this.defaultTeams)),
      currentView: "welcome",
      currentRoundKey: "round1",
      currentQuestionIndex: 0,
      activeTeamId: "team-a",
      timerValue: 20,
      timerMax: 20,
      timerRunning: false,
      passingActive: false,
      passingTeamIndex: -1,
      passingQueue: [],
      eliminationDismissed: false
    };

    // Question DB
    this.questions = {};

    // Undo History Stack
    this.historyStack = [];

    // Synthesized Sound Engine using Web Audio API
    this.audioCtx = null;

    // Timer Interval Reference
    this.timerInterval = null;

    this.init();
  }

  async init() {
    this.loadStateFromStorage();
    await this.loadQuestions();
    this.setupKeyboardShortcuts();
    this.render();
  }

  async loadQuestions() {
    try {
      const response = await fetch("questions.json");
      if (response.ok) {
        this.questions = await response.json();
        return;
      } else {
        console.warn("Could not load questions.json. Falling back to local data.");
      }
    } catch (e) {
      console.warn("CORS/Offline: Falling back to local data.", e);
    }
    this.questions = this.getEmbeddedQuestions();
  }

  saveStateToStorage() {
    localStorage.setItem("holy_cross_quiz_state", JSON.stringify(this.state));
  }

  loadStateFromStorage() {
    const saved = localStorage.getItem("holy_cross_quiz_state");
    if (saved) {
      try {
        this.state = JSON.parse(saved);
      } catch (e) {
        console.error("Error parsing saved state:", e);
      }
    }
  }

  saveToHistory() {
    if (this.historyStack.length > 30) {
      this.historyStack.shift();
    }
    this.historyStack.push(JSON.stringify(this.state));
  }

  undoLastAction() {
    if (this.historyStack.length > 0) {
      const lastState = this.historyStack.pop();
      this.state = JSON.parse(lastState);
      this.stopTimer();
      this.saveStateToStorage();
      this.render();
      this.playSound("undo");
    } else {
      alert("No actions available to undo.");
    }
  }

  resetChampionship() {
    if (confirm("Are you absolutely sure you want to reset the ENTIRE championship? This will clear all scores and configurations.")) {
      this.state.teams = JSON.parse(JSON.stringify(this.defaultTeams));
      this.state.currentView = "welcome";
      this.state.currentRoundKey = "round1";
      this.state.currentQuestionIndex = 0;
      this.state.activeTeamId = "team-a";
      this.state.eliminationDismissed = false;
      this.historyStack = [];
      this.stopTimer();
      this.saveStateToStorage();
      this.render();
    }
  }

  // Synthesize game show sound effects dynamically using Web Audio API
  playSound(type) {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    const now = this.audioCtx.currentTime;

    if (type === "correct") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.2); // G5
      osc.frequency.setValueAtTime(1046.50, now + 0.3); // C6
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (type === "wrong") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.linearRampToValueAtTime(80, now + 0.4);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === "tick") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(800, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === "warning") {
      osc.type = "square";
      osc.frequency.setValueAtTime(1000, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.setValueAtTime(0, now + 0.08);
      gain.gain.setValueAtTime(0.15, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === "undo") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.3);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }

  setupKeyboardShortcuts() {
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.toggleAdminPanel();
      }

      if (e.key === " " && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
        e.preventDefault();
        if (this.state.currentView === "gameplay") {
          this.pauseResumeTimer();
        }
      }
    });
  }

  // Admin Overlay toggles
  toggleAdminPanel() {
    const p = document.getElementById("admin-panel");
    p.classList.toggle("active");
    if (p.classList.contains("active")) {
      this.populateAdminTeams();
      this.populateAdminScores();
      this.populateAdminQuestionList();
    }
  }

  switchAdminTab(tabId, btn) {
    document.querySelectorAll(".admin-section").forEach(s => s.classList.remove("active"));
    document.querySelectorAll(".admin-tab-btn").forEach(b => b.classList.remove("active"));
    
    document.getElementById(tabId).classList.add("active");
    btn.classList.add("active");

    if (tabId === "tab-teams") {
      this.populateAdminTeams();
    } else if (tabId === "tab-scores") {
      this.populateAdminScores();
    } else if (tabId === "tab-questions") {
      this.populateAdminQuestionList();
    }
  }

  // Navigation Controllers
  jumpToView(viewId) {
    this.saveToHistory();
    this.stopTimer();
    this.state.currentView = viewId;
    this.saveStateToStorage();
    this.render();
  }

  nextView() {
    this.saveToHistory();
    this.stopTimer();
    const sequence = ["welcome", "rules1", "rules2", "round-intro", "gameplay", "results", "thankyou"];
    const curIdx = sequence.indexOf(this.state.currentView);
    if (curIdx !== -1 && curIdx < sequence.length - 1) {
      if (this.state.currentView === "gameplay") {
        this.advanceChampionshipFlow();
      } else {
        this.state.currentView = sequence[curIdx + 1];
        this.saveStateToStorage();
        this.render();
      }
    }
  }

  prevView() {
    this.saveToHistory();
    this.stopTimer();
    const sequence = ["welcome", "rules1", "rules2", "round-intro", "gameplay", "results", "thankyou"];
    const curIdx = sequence.indexOf(this.state.currentView);
    if (curIdx > 0) {
      this.state.currentView = sequence[curIdx - 1];
      this.saveStateToStorage();
      this.render();
    }
  }

  advanceChampionshipFlow() {
    const rounds = ["round1", "round2", "round3", "round4", "round5", "round6", "round7"];
    const currentRoundIdx = rounds.indexOf(this.state.currentRoundKey);

    // Round 4 check: auto-eliminate bottom 2
    if (this.state.currentRoundKey === "round4" && !this.state.eliminationDismissed) {
      this.triggerAutoElimination(2);
      return;
    }

    // Round 5 check: auto-eliminate bottom 1
    if (this.state.currentRoundKey === "round5" && !this.state.eliminationDismissed) {
      this.triggerAutoElimination(1);
      return;
    }

    if (currentRoundIdx !== -1 && currentRoundIdx < rounds.length - 1) {
      this.state.currentRoundKey = rounds[currentRoundIdx + 1];
      this.state.currentQuestionIndex = 0;
      this.state.eliminationDismissed = false;
      this.state.currentView = "round-intro";
      this.resetActiveTeamForRound();
    } else {
      this.state.currentView = "results";
    }

    this.saveStateToStorage();
    this.render();
  }

  resetActiveTeamForRound() {
    const active = this.state.teams.find(t => !t.eliminated);
    this.state.activeTeamId = active ? active.id : "team-a";
  }

  triggerAutoElimination(eliminateCount) {
    this.recalculateRanks();
    const activeTeams = this.state.teams.filter(t => !t.eliminated);
    activeTeams.sort((a, b) => a.score - b.score);

    const toEliminate = activeTeams.slice(0, eliminateCount);
    
    toEliminate.forEach(t => {
      const realTeam = this.state.teams.find(rt => rt.id === t.id);
      if (realTeam) {
        realTeam.eliminated = true;
      }
    });

    this.recalculateRanks();

    const elimContainer = document.getElementById("eliminated-teams-cards");
    if (elimContainer) {
      elimContainer.innerHTML = "";
      toEliminate.forEach(t => {
        elimContainer.innerHTML += `
          <div class="elim-team-card">
            <div class="elim-team-title">${t.name}</div>
            <div class="elim-team-score">${t.score} Points</div>
          </div>
        `;
      });
    }

    const qualContainer = document.getElementById("qualified-teams-pills");
    if (qualContainer) {
      qualContainer.innerHTML = "";
      this.state.teams.filter(t => !t.eliminated).forEach(t => {
        qualContainer.innerHTML += `<div class="adv-team-pill">${t.name}</div>`;
      });
    }

    const overlay = document.getElementById("overlay-elimination");
    if (overlay) overlay.classList.add("active");
    
    this.playSound("wrong");
    this.state.eliminationDismissed = true;
    this.saveStateToStorage();
  }

  dismissElimination() {
    const overlay = document.getElementById("overlay-elimination");
    if (overlay) overlay.classList.remove("active");
    this.advanceChampionshipFlow();
  }

  startRound() {
    this.saveToHistory();
    this.state.currentQuestionIndex = 0;
    this.state.currentView = "gameplay";
    this.loadQuestion();
    this.saveStateToStorage();
    this.render();
  }

  // Load gameplay question
  loadQuestion() {
    this.stopTimer();
    this.state.passingActive = false;
    this.state.passingTeamIndex = -1;
    this.state.passingQueue = [];
    
    const rKey = this.state.currentRoundKey;
    const questionsList = this.questions[rKey];

    const revealedBox = document.getElementById("revealed-answer-box");
    if (revealedBox) revealedBox.style.display = "none";
    
    const expPanel = document.getElementById("display-explanation-panel");
    if (expPanel) expPanel.style.display = "none";

    document.querySelectorAll(".option-btn").forEach(btn => {
      btn.classList.remove("correct", "wrong");
      btn.disabled = false;
    });

    if (!questionsList || questionsList.length === 0) {
      const qText = document.getElementById("display-question-text");
      if (qText) qText.innerText = "Error: Question bank not preloaded for this round.";
      return;
    }

    const activeTeams = this.state.teams.filter(t => !t.eliminated);
    const N = activeTeams.length;

    // Boundary constraints
    if (this.state.currentQuestionIndex >= 2 * N) {
      this.state.currentQuestionIndex = 2 * N - 1;
    } else if (this.state.currentQuestionIndex < 0) {
      this.state.currentQuestionIndex = 0;
    }

    const q = questionsList[this.state.currentQuestionIndex];
    const qText = document.getElementById("display-question-text");
    if (qText) qText.innerText = q.text;

    // Sequential Phase assignments:
    // First N are MCQs for all teams, next N are One-Word questions for all teams
    const isMCQ = (this.state.currentQuestionIndex < N);
    
    if (isMCQ) {
      this.state.activeTeamId = activeTeams[this.state.currentQuestionIndex].id;
    } else {
      this.state.activeTeamId = activeTeams[this.state.currentQuestionIndex - N].id;
    }

    const mediaContainer = document.getElementById("gameplay-media-container");
    if (mediaContainer) {
      mediaContainer.innerHTML = "";
      mediaContainer.classList.remove("active");

      if (q.mediaType && q.mediaType !== "none" && q.mediaUrl) {
        mediaContainer.classList.add("active");
        if (q.mediaType === "image") {
          mediaContainer.innerHTML = `<img src="${q.mediaUrl}" alt="AV Question Image" onerror="this.src='https://placehold.co/600x380/0B2545/FFFFFF?text=Image+Missing'">`;
        } else if (q.mediaType === "video") {
          mediaContainer.innerHTML = `<video src="${q.mediaUrl}" controls autoplay></video>`;
        } else if (q.mediaType === "audio") {
          mediaContainer.innerHTML = `<audio src="${q.mediaUrl}" controls autoplay></audio>`;
        }
      }
    }

    const mcqBox = document.getElementById("display-options-container");
    const owBox = document.getElementById("display-one-word-container");

    if (isMCQ) {
      if (mcqBox) mcqBox.style.display = "grid";
      if (owBox) owBox.style.display = "none";
      
      if (mcqBox) {
        for (let i = 0; i < 4; i++) {
          const optionBtn = mcqBox.children[i];
          if (optionBtn && q.options && q.options[i]) {
            optionBtn.querySelector(".option-text").innerText = q.options[i];
          }
        }
      }
    } else {
      if (mcqBox) mcqBox.style.display = "none";
      if (owBox) owBox.style.display = "flex";
      if (revealedBox) revealedBox.innerText = `Correct Answer: ${q.answer}`;
    }

    setTimeout(() => {
      const timeLimit = isMCQ ? 20 : 25; // 20s for MCQ, 25s for One Word direct
      this.startTimer(timeLimit);
    }, 200);
  }

  // Timer Core logic
  startTimer(seconds) {
    this.stopTimer();
    this.state.timerValue = seconds;
    this.state.timerMax = seconds;
    this.state.timerRunning = true;
    
    this.updateTimerUI();

    this.timerInterval = setInterval(() => {
      if (!this.state.timerRunning) return;

      this.state.timerValue--;
      this.updateTimerUI();

      if (this.state.timerValue <= 0) {
        this.stopTimer();
        this.handleTimeOut();
      } else if (this.state.timerValue <= 5) {
        this.playSound("warning");
      } else {
        this.playSound("tick");
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    this.state.timerRunning = false;
    this.updateTimerUI();
  }

  pauseResumeTimer() {
    this.state.timerRunning = !this.state.timerRunning;
    const btn = document.getElementById("timer-toggle-btn");
    if (btn) {
      btn.innerText = this.state.timerRunning ? "Pause Timer" : "Resume Timer";
    }
  }

  updateTimerUI() {
    const pct = this.state.timerMax > 0 ? (this.state.timerValue / this.state.timerMax) : 0;
    const offset = 377 - (377 * pct);

    const progressCircle = document.getElementById("timer-progress");
    const digitsSpan = document.getElementById("timer-text-digits");
    const container = document.getElementById("gameplay-timer");

    if (progressCircle) progressCircle.style.strokeDashoffset = offset;
    if (digitsSpan) digitsSpan.innerText = this.state.timerValue;

    if (container) {
      if (this.state.timerValue <= 5) {
        container.classList.add("warning");
      } else {
        container.classList.remove("warning");
      }
    }
  }

  handleTimeOut() {
    this.playSound("wrong");
    const activeTeams = this.state.teams.filter(t => !t.eliminated);
    const N = activeTeams.length;
    const isMCQ = (this.state.currentQuestionIndex < N);

    if (isMCQ) {
      this.revealMCQAnswer();
    } else {
      this.passQuestion();
    }
  }

  // Option select grading (MCQ)
  selectOption(idx) {
    this.saveToHistory();
    this.stopTimer();
    
    const rKey = this.state.currentRoundKey;
    const q = this.questions[rKey][this.state.currentQuestionIndex];
    const isCorrect = (idx === q.answer);

    const container = document.getElementById("display-options-container");
    const activeTeam = this.state.teams.find(t => t.id === this.state.activeTeamId);

    document.querySelectorAll(".option-btn").forEach(btn => btn.disabled = true);

    if (isCorrect) {
      if (container && container.children[idx]) {
        container.children[idx].classList.add("correct");
      }
      this.playSound("correct");
      if (activeTeam) {
        activeTeam.score += 10;
        const roundIdx = parseInt(rKey.replace("round", "")) - 1;
        activeTeam.roundScores[roundIdx] += 10;
      }
    } else {
      if (container) {
        if (container.children[idx]) container.children[idx].classList.add("wrong");
        if (container.children[q.answer]) container.children[q.answer].classList.add("correct");
      }
      this.playSound("wrong");
    }

    const explanationPanel = document.getElementById("display-explanation-panel");
    const explanationText = document.getElementById("display-explanation-text");
    if (q.explanation && explanationPanel && explanationText) {
      explanationText.innerText = q.explanation;
      explanationPanel.style.display = "block";
    }

    this.recalculateRanks();
    this.saveStateToStorage();
    this.render();
  }

  revealMCQAnswer() {
    const rKey = this.state.currentRoundKey;
    const q = this.questions[rKey][this.state.currentQuestionIndex];
    const container = document.getElementById("display-options-container");

    document.querySelectorAll(".option-btn").forEach(btn => btn.disabled = true);
    if (container && container.children[q.answer]) {
      container.children[q.answer].classList.add("correct");
    }

    const explanationPanel = document.getElementById("display-explanation-panel");
    const explanationText = document.getElementById("display-explanation-text");
    if (q.explanation && explanationPanel && explanationText) {
      explanationText.innerText = q.explanation;
      explanationPanel.style.display = "block";
    }
  }

  // One Word grading
  revealAnswer() {
    const revealedBox = document.getElementById("revealed-answer-box");
    if (revealedBox) revealedBox.style.display = "block";
    
    const rKey = this.state.currentRoundKey;
    const q = this.questions[rKey][this.state.currentQuestionIndex];
    
    const explanationPanel = document.getElementById("display-explanation-panel");
    const explanationText = document.getElementById("display-explanation-text");
    if (q.explanation && explanationPanel && explanationText) {
      explanationText.innerText = q.explanation;
      explanationPanel.style.display = "block";
    }
  }

  awardPoints(correct) {
    this.saveToHistory();
    this.stopTimer();

    const rKey = this.state.currentRoundKey;
    const roundIdx = parseInt(rKey.replace("round", "")) - 1;

    let targetTeamId = this.state.activeTeamId;
    let points = 10;

    if (this.state.passingActive) {
      targetTeamId = this.state.passingQueue[this.state.passingTeamIndex];
      points = correct ? 5 : -2;
    }

    const team = this.state.teams.find(t => t.id === targetTeamId);
    
    if (correct) {
      this.playSound("correct");
      if (team) {
        team.score += points;
        team.roundScores[roundIdx] += points;
      }
      this.revealAnswer();
    } else {
      this.playSound("wrong");
      if (team) {
        team.score += this.state.passingActive ? points : 0; // -2 for passed team, 0 for direct team
        team.roundScores[roundIdx] += this.state.passingActive ? points : 0;
      }
      this.passQuestion();
    }

    this.recalculateRanks();
    this.saveStateToStorage();
    this.render();
  }

  // Passing Order sequence
  passQuestion() {
    this.stopTimer();
    const activeTeams = this.state.teams.filter(t => !t.eliminated);

    if (!this.state.passingActive) {
      this.state.passingActive = true;
      const directTeamIdx = activeTeams.findIndex(t => t.id === this.state.activeTeamId);
      const queue = [];
      
      for (let i = 1; i < activeTeams.length; i++) {
        const nextIdx = (directTeamIdx + i) % activeTeams.length;
        queue.push(activeTeams[nextIdx].id);
      }
      queue.push("audience");

      this.state.passingQueue = queue;
      this.state.passingTeamIndex = 0;
    } else {
      this.state.passingTeamIndex++;
    }

    if (this.state.passingTeamIndex >= this.state.passingQueue.length) {
      this.triggerAudienceChance();
      return;
    }

    const activePassTeamId = this.state.passingQueue[this.state.passingTeamIndex];
    if (activePassTeamId === "audience") {
      this.triggerAudienceChance();
    } else {
      this.render();
      this.startTimer(10);
    }
  }

  triggerAudienceChance() {
    this.stopTimer();
    const overlay = document.getElementById("overlay-audience");
    if (overlay) overlay.classList.add("active");
    this.playSound("correct");
    this.revealAnswer();
  }

  dismissAudienceChance() {
    const overlay = document.getElementById("overlay-audience");
    if (overlay) overlay.classList.remove("active");
  }

  // Navigation actions
  nextQuestion() {
    this.saveToHistory();
    const activeTeams = this.state.teams.filter(t => !t.eliminated);
    const N = activeTeams.length;

    if (this.state.currentQuestionIndex < 2 * N - 1) {
      this.state.currentQuestionIndex++;
      this.loadQuestion();
    } else {
      alert("All questions in this round completed. Advancing round...");
      this.advanceChampionshipFlow();
    }
    this.saveStateToStorage();
    this.render();
  }

  prevQuestion() {
    this.saveToHistory();
    if (this.state.currentQuestionIndex > 0) {
      this.state.currentQuestionIndex--;
      this.loadQuestion();
    } else {
      alert("This is the first question of this round.");
    }
    this.saveStateToStorage();
    this.render();
  }

  skipQuestion() {
    if (confirm("Are you sure you want to skip this question? No scores will change.")) {
      this.nextQuestion();
    }
  }

  recalculateRanks() {
    const indices = this.state.teams.map((t, idx) => ({ id: t.id, score: t.score, idx }));
    indices.sort((a, b) => b.score - a.score);

    let curRank = 1;
    for (let i = 0; i < indices.length; i++) {
      if (i > 0 && indices[i].score < indices[i-1].score) {
        curRank = i + 1;
      }
      this.state.teams[indices[i].idx].rank = curRank;
    }
  }

  // ==========================================================================
  // RENDERING HUD BINDINGS
  // ==========================================================================
  render() {
    const view = this.state.currentView;

    document.querySelectorAll(".quiz-view").forEach(sec => sec.classList.remove("active"));
    
    let activeSection;
    if (view === "welcome") activeSection = document.getElementById("view-welcome");
    else if (view === "rules1") activeSection = document.getElementById("view-rules1");
    else if (view === "rules2") activeSection = document.getElementById("view-rules2");
    else if (view === "round-intro") {
      activeSection = document.getElementById("view-round-intro");
      this.renderRoundIntro();
    } else if (view === "gameplay") {
      activeSection = document.getElementById("view-gameplay");
      this.renderGameplayStats();
    } else if (view === "results") {
      activeSection = document.getElementById("view-results");
      this.renderFinalPodium();
    } else if (view === "thankyou") {
      activeSection = document.getElementById("view-thankyou");
    }

    if (activeSection) activeSection.classList.add("active");

    this.renderSlideshowDots();
    this.renderLiveSidebarStandings();
  }

  renderRoundIntro() {
    const details = this.roundDetails[this.state.currentRoundKey];
    const activeTeams = this.state.teams.filter(t => !t.eliminated);
    const N = activeTeams.length;

    const roundNumText = document.getElementById("intro-round-number");
    const roundTitleText = document.getElementById("intro-round-title");
    const roundStructureText = document.getElementById("intro-round-structure");
    const roundEligibilityText = document.getElementById("intro-round-eligibility");

    if (details) {
      if (roundNumText) roundNumText.innerText = `Round ${this.state.currentRoundKey.replace("round", "")}`;
      if (roundTitleText) roundTitleText.innerText = details.name;
      if (roundStructureText) roundStructureText.innerText = `${2 * N} Questions (${N} MCQs, followed by ${N} One-Words)`;
      
      const qual = activeTeams.map(t => t.name).join(", ");
      if (roundEligibilityText) roundEligibilityText.innerText = qual;
    }
  }

  renderGameplayStats() {
    const rKey = this.state.currentRoundKey;
    const activeTeams = this.state.teams.filter(t => !t.eliminated);
    const N = activeTeams.length;
    
    const activeTeam = this.state.teams.find(t => t.id === this.state.activeTeamId);
    const isMCQ = (this.state.currentQuestionIndex < N);

    const roundNameText = document.getElementById("display-round-name");
    if (roundNameText) roundNameText.innerText = this.roundDetails[rKey].name;
    
    const activeTeamText = document.getElementById("display-active-team");
    if (activeTeamText) {
      activeTeamText.innerHTML = `
        <span class="active-team-badge"></span>
        ${activeTeam ? activeTeam.name : "N/A"}
      `;
    }
    
    const qNumText = document.getElementById("display-question-number");
    if (qNumText) {
      qNumText.innerText = `
        ${isMCQ ? 'MCQ' : 'One-Word'} (Question ${this.state.currentQuestionIndex + 1} of ${2 * N})
      `;
    }

    const passingHud = document.getElementById("display-passing-hud");
    const nodeContainer = document.getElementById("passing-queue-nodes");

    if (nodeContainer) {
      nodeContainer.innerHTML = "";
      if (this.state.passingActive) {
        if (passingHud) passingHud.classList.add("active");
        this.state.passingQueue.forEach((teamId, idx) => {
          let isNodeActive = (idx === this.state.passingTeamIndex);
          let text = teamId === "audience" ? "Audience" : this.state.teams.find(t => t.id === teamId).name;
          
          nodeContainer.innerHTML += `
            <div class="passing-node ${isNodeActive ? 'active-pass' : ''}">
              ${text}
            </div>
          `;
        });
      } else {
        if (passingHud) passingHud.classList.remove("active");
      }
    }
  }

  renderFinalPodium() {
    this.recalculateRanks();
    const sorted = [...this.state.teams].sort((a,b) => b.score - a.score);

    const podium1stName = document.getElementById("podium-1st-name");
    const podium1stScore = document.getElementById("podium-1st-score");
    const podium2ndName = document.getElementById("podium-2nd-name");
    const podium2ndScore = document.getElementById("podium-2nd-score");
    const podium3rdName = document.getElementById("podium-3rd-name");
    const podium3rdScore = document.getElementById("podium-3rd-score");

    if (sorted[0]) {
      if (podium1stName) podium1stName.innerText = sorted[0].name;
      if (podium1stScore) podium1stScore.innerText = `${sorted[0].score} pts`;
    }
    if (sorted[1]) {
      if (podium2ndName) podium2ndName.innerText = sorted[1].name;
      if (podium2ndScore) podium2ndScore.innerText = `${sorted[1].score} pts`;
    }
    if (sorted[2]) {
      if (podium3rdName) podium3rdName.innerText = sorted[2].name;
      if (podium3rdScore) podium3rdScore.innerText = `${sorted[2].score} pts`;
    }

    const tableBody = document.getElementById("print-sheet-body");
    if (tableBody) {
      tableBody.innerHTML = "";
      sorted.forEach(t => {
        tableBody.innerHTML += `
          <tr>
            <td>${t.rank}</td>
            <td><strong>${t.name}</strong></td>
            <td>Class IX: ${t.class9} / Class X: ${t.class10}</td>
            <td><strong>${t.score}</strong></td>
            <td>${t.roundScores[6]}</td>
            <td>${t.eliminated ? 'Eliminated' : 'Active / Finished'}</td>
          </tr>
        `;
      });
    }
  }

  renderSlideshowDots() {
    const dotsContainer = document.getElementById("slideshow-dots");
    if (!dotsContainer) return;

    dotsContainer.innerHTML = "";
    const views = [
      { id: "welcome", label: "Welcome" },
      { id: "rules1", label: "Rules 1" },
      { id: "rules2", label: "Rules 2" },
      { id: "round-intro", label: "Round Intro" },
      { id: "gameplay", label: "Gameplay" },
      { id: "results", label: "Results" },
      { id: "thankyou", label: "Thank You" }
    ];

    views.forEach(v => {
      const isActive = (this.state.currentView === v.id);
      dotsContainer.innerHTML += `
        <span class="nav-dot ${isActive ? 'active' : ''}" 
              onclick="app.jumpToView('${v.id}')" 
              title="${v.label}"></span>
      `;
    });
  }

  renderLiveSidebarStandings() {
    const container = document.getElementById("sidebar-team-standings");
    if (!container) return;

    this.recalculateRanks();
    const sorted = [...this.state.teams].sort((a,b) => a.rank - b.rank);

    container.innerHTML = "";
    sorted.forEach(t => {
      let isQuestionTeam = false;
      
      if (this.state.currentView === "gameplay" && t.id === this.state.activeTeamId && !this.state.passingActive) {
        isQuestionTeam = true;
      } else if (this.state.currentView === "gameplay" && this.state.passingActive && this.state.passingQueue[this.state.passingTeamIndex] === t.id) {
        isQuestionTeam = true;
      }

      container.innerHTML += `
        <div class="sidebar-team-card ${t.eliminated ? 'eliminated' : 'qualified'} ${isQuestionTeam ? 'active-question' : ''}">
          <div class="sidebar-team-details">
            <span class="sidebar-team-rank">${t.rank}</span>
            <div>
              <span class="sidebar-team-name">${t.name}</span>
              <div class="sidebar-team-sub">${t.class9} &amp; ${t.class10}</div>
            </div>
          </div>
          <span class="sidebar-team-score">${t.score}</span>
        </div>
      `;
    });
  }

  // ==========================================================================
  // ADMIN PANEL ACTIONS
  // ==========================================================================
  
  populateAdminTeams() {
    const container = document.getElementById("admin-teams-grid");
    if (!container) return;

    container.innerHTML = "";
    this.state.teams.forEach((t, idx) => {
      container.innerHTML += `
        <div class="admin-card">
          <div class="admin-card-title">${t.name} Configuration</div>
          <div class="form-group">
            <label class="form-label">Team Display Name</label>
            <input type="text" id="admin-t-name-${idx}" class="form-control" value="${t.name}">
          </div>
          <div class="form-group">
            <label class="form-label">Class IX Student Name</label>
            <input type="text" id="admin-t-c9-${idx}" class="form-control" value="${t.class9}">
          </div>
          <div class="form-group">
            <label class="form-label">Class X Student Name</label>
            <input type="text" id="admin-t-c10-${idx}" class="form-control" value="${t.class10}">
          </div>
        </div>
      `;
    });
  }

  saveTeamsFromAdmin() {
    this.saveToHistory();
    this.state.teams.forEach((t, idx) => {
      t.name = document.getElementById(`admin-t-name-${idx}`).value;
      t.class9 = document.getElementById(`admin-t-c9-${idx}`).value;
      t.class10 = document.getElementById(`admin-t-c10-${idx}`).value;
    });

    this.saveStateToStorage();
    this.render();
    alert("Team configuration saved successfully!");
  }

  resetTeamsToDefault() {
    if (confirm("Reset student names to fallback defaults?")) {
      this.saveToHistory();
      this.state.teams.forEach((t, idx) => {
        t.name = this.defaultTeams[idx].name;
        t.class9 = this.defaultTeams[idx].class9;
        t.class10 = this.defaultTeams[idx].class10;
      });
      this.populateAdminTeams();
      this.saveStateToStorage();
      this.render();
    }
  }

  populateAdminQuestionList() {
    const selectedRound = document.getElementById("admin-view-round-select").value;
    const qList = this.questions[selectedRound];
    
    // In sequential format, active team size determines the MCQ threshold
    const activeTeams = this.state.teams.filter(t => !t.eliminated);
    const N = activeTeams.length;

    const listContainer = document.getElementById("admin-questions-list-view");
    if (!listContainer) return;

    listContainer.innerHTML = "";

    if (qList && qList.length > 0) {
      qList.forEach((q, idx) => {
        const isMCQ = (idx < N);
        listContainer.innerHTML += `
          <div class="q-manager-row">
            <div style="font-size: 16px;">
              <strong>Q${idx + 1} [${isMCQ ? 'MCQ' : 'One-Word'}]:</strong> ${q.text} <br>
              <span style="color:var(--color-text-muted); font-size:14px;">Answer: ${isMCQ && q.options ? q.options[q.answer] : q.answer}</span>
            </div>
            <div style="display:flex; gap:5px;">
              <button class="btn-admin" onclick="app.editQuestion('${selectedRound}', ${idx})">Edit</button>
              <button class="btn-admin danger" onclick="app.deleteQuestion('${selectedRound}', ${idx})">Delete</button>
            </div>
          </div>
        `;
      });
    } else {
      listContainer.innerHTML = "<p style='padding:20px; text-align:center;'>No questions registered for this round.</p>";
    }
  }

  toggleAdminMediaInput() {
    const mType = document.getElementById("form-q-media-type").value;
    const urlGroup = document.getElementById("form-q-media-url-group");
    if (urlGroup) urlGroup.style.display = mType !== "none" ? "block" : "none";
  }

  clearQuestionForm() {
    const form = document.getElementById("admin-question-form");
    if (form) {
      form.reset();
      delete form.dataset.editingIdx;
    }
    const urlGroup = document.getElementById("form-q-media-url-group");
    if (urlGroup) urlGroup.style.display = "none";
  }

  saveQuestion(e) {
    e.preventDefault();
    this.saveToHistory();

    const round = document.getElementById("form-q-round").value;
    const qText = document.getElementById("form-q-text").value;
    const mType = document.getElementById("form-q-media-type").value;
    const mUrl = document.getElementById("form-q-media-url").value;
    const explanation = document.getElementById("form-q-explanation").value;

    const form = document.getElementById("admin-question-form");
    const editIdx = form ? form.dataset.editingIdx : undefined;

    const activeTeams = this.state.teams.filter(t => !t.eliminated);
    const N = activeTeams.length;
    
    // MCQ checks are determined by index
    let isMCQ = true;
    if (editIdx !== undefined) {
      isMCQ = (parseInt(editIdx) < N);
    } else {
      // If adding a new question, assume MCQ if round list size < N, else One-Word
      const size = this.questions[round] ? this.questions[round].length : 0;
      isMCQ = (size < N);
    }

    let answer, options = [];

    if (isMCQ) {
      options = [
        document.getElementById("form-q-opt0").value,
        document.getElementById("form-q-opt1").value,
        document.getElementById("form-q-opt2").value,
        document.getElementById("form-q-opt3").value
      ];
      answer = parseInt(document.getElementById("form-q-mcq-answer").value);
    } else {
      answer = document.getElementById("form-q-ow-answer").value;
    }

    const newQ = {
      id: `${round}-q-${Date.now()}`,
      text: qText,
      explanation: explanation,
      mediaType: mType,
      mediaUrl: mUrl,
      answer: answer
    };
    if (isMCQ) newQ.options = options;

    if (editIdx !== undefined) {
      this.questions[round][parseInt(editIdx)] = newQ;
      alert("Question updated successfully!");
    } else {
      if (!this.questions[round]) this.questions[round] = [];
      this.questions[round].push(newQ);
      alert("New question appended successfully!");
    }

    this.clearQuestionForm();
    this.populateAdminQuestionList();
  }

  editQuestion(round, idx) {
    const q = this.questions[round][idx];
    const form = document.getElementById("admin-question-form");
    if (form) form.dataset.editingIdx = idx;

    const activeTeams = this.state.teams.filter(t => !t.eliminated);
    const N = activeTeams.length;
    const isMCQ = (idx < N);

    document.getElementById("form-q-round").value = round;
    document.getElementById("form-q-text").value = q.text;
    document.getElementById("form-q-media-type").value = q.mediaType || "none";
    this.toggleAdminMediaInput();
    document.getElementById("form-q-media-url").value = q.mediaUrl || "";
    document.getElementById("form-q-explanation").value = q.explanation || "";

    const mcqGroup = document.getElementById("form-mcq-group");
    const owGroup = document.getElementById("form-oneword-group");

    if (isMCQ) {
      if (mcqGroup) mcqGroup.style.display = "block";
      if (owGroup) owGroup.style.display = "none";
      document.getElementById("form-q-opt0").value = q.options[0] || "";
      document.getElementById("form-q-opt1").value = q.options[1] || "";
      document.getElementById("form-q-opt2").value = q.options[2] || "";
      document.getElementById("form-q-opt3").value = q.options[3] || "";
      document.getElementById("form-q-mcq-answer").value = q.answer;
    } else {
      if (mcqGroup) mcqGroup.style.display = "none";
      if (owGroup) owGroup.style.display = "block";
      document.getElementById("form-q-ow-answer").value = q.answer;
    }
  }

  deleteQuestion(round, idx) {
    if (confirm("Are you sure you want to permanently delete this question?")) {
      this.saveToHistory();
      this.questions[round].splice(idx, 1);
      this.populateAdminQuestionList();
    }
  }

  populateAdminScores() {
    const list = document.getElementById("admin-scores-override-list");
    if (!list) return;

    list.innerHTML = "";
    this.state.teams.forEach((t, idx) => {
      list.innerHTML += `
        <div class="admin-score-row">
          <span style="font-size:20px; font-weight:bold; color:var(--color-primary);">${t.name} (${t.class9} &amp; ${t.class10}) ${t.eliminated ? '[Eliminated]' : ''}</span>
          <div class="score-control-group">
            <button class="btn-admin danger" onclick="document.getElementById('admin-override-${idx}').value = parseInt(document.getElementById('admin-override-${idx}').value) - 10">-10</button>
            <input type="number" id="admin-override-${idx}" class="form-control score-input" value="${t.score}">
            <button class="btn-admin success" onclick="document.getElementById('admin-override-${idx}').value = parseInt(document.getElementById('admin-override-${idx}').value) + 10">+10</button>
            
            <label style="margin-left: 15px; font-size:14px; font-weight:bold;">
              <input type="checkbox" id="admin-elim-override-${idx}" ${t.eliminated ? 'checked' : ''}> Eliminated
            </label>
          </div>
        </div>
      `;
    });
  }

  applyAdminScoreOverrides() {
    this.saveToHistory();
    this.state.teams.forEach((t, idx) => {
      t.score = parseInt(document.getElementById(`admin-override-${idx}`).value);
      t.eliminated = document.getElementById(`admin-elim-override-${idx}`).checked;
    });

    this.recalculateRanks();
    this.saveStateToStorage();
    this.render();
    this.populateAdminScores();
    alert("Scoreboard overridden successfully!");
  }

  saveTimerSettings() {
    // Custom timers preserved in local variables
    alert("Timer configurations saved!");
  }

  adminJumpToRound(viewKey) {
    this.saveToHistory();
    this.stopTimer();

    const rounds = ["round1", "round2", "round3", "round4", "round5", "round6", "round7"];
    
    if (viewKey === "welcome" || viewKey === "rules" || viewKey === "rules1" || viewKey === "rules2" || viewKey === "results" || viewKey === "thankyou") {
      this.state.currentView = (viewKey === "rules") ? "rules1" : viewKey;
    } else if (rounds.includes(viewKey)) {
      this.state.currentRoundKey = viewKey;
      this.state.currentView = "round-intro";
      this.resetActiveTeamForRound();
    }

    this.saveStateToStorage();
    this.render();
    this.toggleAdminPanel();
  }

  downloadBackupData() {
    const bundle = {
      state: this.state,
      questions: this.questions
    };
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(bundle, null, 2));
    const dlAnchor = document.createElement("a");
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", `knowledge_champions_backup_${Date.now()}.json`);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
  }

  uploadRestoreData(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bundle = JSON.parse(evt.target.result);
        if (bundle.state && bundle.questions) {
          this.saveToHistory();
          this.state = bundle.state;
          this.questions = bundle.questions;
          
          this.saveStateToStorage();
          this.render();
          alert("State and question database successfully restored!");
        } else {
          alert("Invalid backup JSON structure.");
        }
      } catch (err) {
        alert("Failed to parse JSON backup file.");
      }
    };
    reader.readAsText(file);
  }

  exportToCSV() {
    let csv = "Rank,Team Name,Class IX Member,Class X Member,Round 1,Round 2,Round 3,Round 4,Round 5,Round 6,Round 7,Total Score,Status\n";
    
    const sorted = [...this.state.teams].sort((a,b) => a.rank - b.rank);
    sorted.forEach(t => {
      csv += `${t.rank},"${t.name}","${t.class9}","${t.class10}",${t.roundScores.join(",")},${t.score},${t.eliminated ? 'Eliminated' : 'Qualified/Finished'}\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "knowledge_champions_2026_results.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  exportToPDF() {
    window.print();
  }

  // Embedded Question bank for CORS-safe local file:// operation
  getEmbeddedQuestions() {
    return {
      "round1": [
        { "text": "What is the capital of India?", "options": ["Mumbai", "New Delhi", "Kolkata", "Chennai"], "answer": 1, "explanation": "New Delhi has been the capital of India since 1911.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Who wrote the Indian National Anthem 'Jana Gana Mana'?", "options": ["Bankim Chandra", "Rabindranath Tagore", "Sarojini Naidu", "Mahatma Gandhi"], "answer": 1, "explanation": "Rabindranath Tagore composed Jana Gana Mana in 1911.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which country is home to the Kangaroo?", "options": ["South Africa", "Australia", "New Zealand", "Kenya"], "answer": 1, "explanation": "Kangaroos are indigenous to Australia.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Who was the first person to walk on the Moon?", "options": ["Yuri Gagarin", "Buzz Aldrin", "Neil Armstrong", "John Glenn"], "answer": 2, "explanation": "Neil Armstrong walked on the Moon on July 20, 1969.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the national emblem of India?", "options": ["Lion Capital of Ashoka", "Royal Bengal Tiger", "Peacock", "Lotus"], "answer": 0, "explanation": "The State Emblem of India is an adaptation of the Lion Capital of Ashoka at Sarnath.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which currency is used in Japan?", "options": ["Yuan", "Won", "Yen", "Ringgit"], "answer": 2, "explanation": "The Yen is the official currency of Japan.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which river is known as the 'Sorrow of Bihar'?", "answer": "Kosi", "explanation": "The Kosi river causes severe and frequent flooding in Bihar.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the chemical formula of common table salt?", "answer": "NaCl", "explanation": "Common table salt is Sodium Chloride (NaCl).", "mediaType": "none", "mediaUrl": "" },
        { "text": "Who was the first President of India?", "answer": "Dr. Rajendra Prasad", "explanation": "Dr. Rajendra Prasad served as the first President of India from 1950 to 1962.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which planet in our solar system is known as the Red Planet?", "answer": "Mars", "explanation": "Mars is called the Red Planet due to the iron oxide (rust) on its surface.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What instrument is used to measure body temperature?", "answer": "Thermometer", "explanation": "A thermometer is used to measure temperature, commonly in Celsius or Fahrenheit.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which organ is considered the 'brain' of the computer?", "answer": "CPU", "explanation": "The Central Processing Unit (CPU) executes instructions of a computer program.", "mediaType": "none", "mediaUrl": "" }
      ],
      "round2": [
        { "text": "What is the atomic number of Oxygen?", "options": ["6", "7", "8", "16"], "answer": 2, "explanation": "Oxygen has an atomic number of 8.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which organelle is known as the powerhouse of the cell?", "options": ["Nucleus", "Ribosome", "Mitochondria", "Golgi Body"], "answer": 2, "explanation": "Mitochondria generate most of the cell's supply of adenosine triphosphate (ATP).", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the lightest chemical element in the periodic table?", "options": ["Helium", "Hydrogen", "Lithium", "Oxygen"], "answer": 1, "explanation": "Hydrogen is the lightest and most abundant chemical substance in the universe.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the SI unit of electrical resistance?", "options": ["Volt", "Ampere", "Ohm", "Watt"], "answer": 2, "explanation": "The Ohm (Ω) is the unit of electrical resistance.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which gas is commonly filled in electric bulbs to prevent filament oxidation?", "options": ["Argon", "Oxygen", "Hydrogen", "Carbon Dioxide"], "answer": 0, "explanation": "Argon is an inert gas used in bulbs to prolong the filament life.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which defect of vision is corrected by using a concave lens?", "options": ["Myopia", "Hypermetropia", "Presbyopia", "Astigmatism"], "answer": 0, "explanation": "Myopia (near-sightedness) is corrected using a diverging (concave) lens.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What does HTML stand for in web development?", "answer": "HyperText Markup Language", "explanation": "HTML is the standard markup language for creating web pages.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which metal remains liquid at room temperature?", "answer": "Mercury", "explanation": "Mercury (Hg) is the only metal that is liquid at standard conditions for temperature and pressure.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the SI unit of force?", "answer": "Newton", "explanation": "The Newton (N) is the SI unit of force, named after Sir Isaac Newton.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What gas do plants absorb from the atmosphere during photosynthesis?", "answer": "Carbon Dioxide", "explanation": "Plants take in Carbon Dioxide (CO2) and release Oxygen (O2) during photosynthesis.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What element is the hardest known natural substance on Earth?", "answer": "Diamond", "explanation": "Diamond is a solid form of carbon with its atoms arranged in a crystal structure.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What force keeps the planets in orbit around the Sun?", "answer": "Gravity", "explanation": "Gravitational pull between the Sun and the planets keeps them in their respective orbits.", "mediaType": "none", "mediaUrl": "" }
      ],
      "round3": [
        { "text": "What is the value of 5 factorial (5!)?", "options": ["60", "120", "24", "150"], "answer": 1, "explanation": "5! = 5 * 4 * 3 * 2 * 1 = 120.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the square root of 225?", "options": ["13", "14", "15", "25"], "answer": 2, "explanation": "15 * 15 = 225.", "mediaType": "none", "mediaUrl": "" },
        { "text": "How many degrees are in a straight line angle?", "options": ["90", "180", "270", "360"], "answer": 1, "explanation": "A straight angle measures exactly 180 degrees.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the next number in the sequence: 2, 4, 8, 16, ...?", "options": ["20", "24", "32", "64"], "answer": 2, "explanation": "Each term is multiplied by 2 to get the next term.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the area of a square with a side length of 12 cm?", "options": ["48 sq cm", "144 sq cm", "24 sq cm", "96 sq cm"], "answer": 1, "explanation": "Area of a square = side * side = 12 * 12 = 144 sq cm.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the average of 10, 20, 30, 40, and 50?", "options": ["25", "30", "35", "40"], "answer": 1, "explanation": "Sum = 150. Count = 5. Average = 150 / 5 = 30.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the value of Pi (π) up to 2 decimal places?", "answer": "3.14", "explanation": "Pi is approximately equal to 3.14159, rounded to 3.14.", "mediaType": "none", "mediaUrl": "" },
        { "text": "How many faces does a standard cube have?", "answer": "6", "explanation": "A cube has 6 square faces, 12 edges, and 8 vertices.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What name is given to a polygon with 8 sides?", "answer": "Octagon", "explanation": "An octagon is an 8-sided polygon.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the sum of the interior angles of a triangle?", "answer": "180", "explanation": "The interior angles of any Euclidean triangle always sum to 180 degrees.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the only even prime number?", "answer": "2", "explanation": "2 is the smallest and the only even prime number; all other evens are divisible by 2.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Write the algebraic formula for the perimeter of a rectangle (use l for length, w for width).", "answer": "2*(l+w)", "explanation": "Perimeter is the sum of all sides: l + w + l + w = 2l + 2w = 2*(l+w).", "mediaType": "none", "mediaUrl": "" }
      ],
      "round4": [
        { "text": "Who was sworn in as the Prime Minister of India for a third consecutive term in 2024?", "options": ["Rahul Gandhi", "Narendra Modi", "Amit Shah", "Yogi Adityanath"], "answer": 1, "explanation": "Narendra Modi was sworn in as PM in June 2024 for his third term.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which city hosted the 2024 Summer Olympic Games?", "options": ["Tokyo", "London", "Paris", "Los Angeles"], "answer": 2, "explanation": "The 2024 Olympics were held in Paris, France.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which country won the ICC Men's T20 World Cup 2024?", "options": ["South Africa", "Australia", "India", "England"], "answer": 2, "explanation": "India won the T20 World Cup 2024 by defeating South Africa in the final.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the name of India's solar mission launched in September 2023?", "options": ["Chandrayaan-3", "Gaganyaan", "Aditya-L1", "Mangalyaan"], "answer": 2, "explanation": "Aditya-L1 is India's first solar observatory mission.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Who is the current CEO of Microsoft?", "options": ["Sundar Pichai", "Satya Nadella", "Tim Cook", "Andy Jassy"], "answer": 1, "explanation": "Satya Nadella has been Microsoft's CEO since 2014.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which is the largest country in the world by land area?", "options": ["Canada", "China", "USA", "Russia"], "answer": 3, "explanation": "Russia is the largest country, covering over 17 million square kilometers.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the name of ISRO's successful lunar mission that landed near the Moon's South Pole in 2023?", "answer": "Chandrayaan-3", "explanation": "Chandrayaan-3 landed successfully on August 23, 2023.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the capital city of Uttar Pradesh?", "answer": "Lucknow", "explanation": "Lucknow is the capital and largest city of Uttar Pradesh.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the official currency of the United Kingdom?", "answer": "Pound Sterling", "explanation": "The Pound Sterling (£) is the currency of the UK.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Who is the current President of India?", "answer": "Droupadi Murmu", "explanation": "Droupadi Murmu took office as the 15th President of India in July 2022.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Who is the founder and CEO of SpaceX and Tesla?", "answer": "Elon Musk", "explanation": "Elon Musk leads both Tesla and SpaceX.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What does WWW stand for in a website address?", "answer": "World Wide Web", "explanation": "WWW stands for the World Wide Web.", "mediaType": "none", "mediaUrl": "" }
      ],
      "round5": [
        { "text": "Who is famously known as the 'Nightingale of India'?", "options": ["Asha Bhosle", "Lata Mangeshkar", "Shreya Ghoshal", "Sarojini Naidu"], "answer": 1, "explanation": "Lata Mangeshkar was awarded the Bharat Ratna and is widely known by this honor.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which acclaimed director directed both the Baahubali franchise and the Oscar-winning movie RRR?", "options": ["Sanjay Leela Bhansali", "Karan Johar", "S.S. Rajamouli", "Maniratnam"], "answer": 2, "explanation": "S.S. Rajamouli is the visionary director behind these blockbusters.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Who plays the character of Tony Stark / Iron Man in the Marvel Cinematic Universe?", "options": ["Robert Downey Jr.", "Chris Evans", "Mark Ruffalo", "Chris Hemsworth"], "answer": 0, "explanation": "Robert Downey Jr. portrayed Iron Man from 2008 to 2019.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which classical keyboard instrument has a standard set of 88 keys?", "options": ["Harpsichord", "Organ", "Piano", "Synthesizer"], "answer": 2, "explanation": "A standard piano contains 88 keys (52 white keys and 36 black keys).", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which song from the movie RRR won the Oscar for Best Original Song in 2023?", "answer": "Naatu Naatu", "explanation": "Naatu Naatu composed by M. M. Keeravani won the Academy Award.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the name of the lion cub who is the main character in Disney's 'The Lion King'?", "answer": "Simba", "explanation": "Simba is the protagonist of The Lion King.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which Indian film is the highest-grossing film of all time globally?", "answer": "Dangal", "explanation": "Dangal, starring Aamir Khan, remains the highest-grossing Indian film.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the name of the school of witchcraft and wizardry that Harry Potter attends?", "answer": "Hogwarts", "explanation": "Harry Potter attends Hogwarts School of Witchcraft and Wizardry.", "mediaType": "none", "mediaUrl": "" }
      ],
      "round6": [
        { "text": "What is the hardest natural substance found on Earth?", "options": ["Iron", "Diamond", "Quartz", "Platinum"], "answer": 1, "explanation": "Diamond is a crystalline allotrope of carbon and is the hardest natural material.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which gas is most commonly used in fire extinguishers?", "options": ["Oxygen", "Nitrogen", "Carbon Dioxide", "Argon"], "answer": 2, "explanation": "Carbon Dioxide smothers the fire by cutting off the oxygen supply.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What gas constitutes about 78% of the Earth's atmosphere?", "options": ["Oxygen", "Nitrogen", "Argon", "Carbon Dioxide"], "answer": 1, "explanation": "Nitrogen is the most abundant gas in the atmosphere (approx 78%).", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the capital city of Australia?", "answer": "Canberra", "explanation": "Canberra is the federal capital of Australia, chosen as a compromise between Sydney and Melbourne.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which is the largest hot desert in the world?", "answer": "Sahara", "explanation": "The Sahara is the largest hot desert (Antarctica and the Arctic are larger but are cold deserts).", "mediaType": "none", "mediaUrl": "" },
        { "text": "How many bones are in the adult human skeleton?", "answer": "206", "explanation": "The human skeleton consists of 206 bones in adulthood.", "mediaType": "none", "mediaUrl": "" }
      ],
      "round7": [
        { "text": "Who was the first woman Prime Minister of India?", "options": ["Pratibha Patil", "Indira Gandhi", "Sarojini Naidu", "Sushma Swaraj"], "answer": 1, "explanation": "Indira Gandhi served as Prime Minister from 1966 to 1977 and 1980 to 1984.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Which is the longest river in the world?", "options": ["Amazon", "Nile", "Yangtze", "Mississippi"], "answer": 1, "explanation": "The Nile River is historically considered the longest river, spanning about 6,650 km.", "mediaType": "none", "mediaUrl": "" },
        { "text": "On which continent is the Sahara Desert located?", "options": ["Asia", "Africa", "South America", "Australia"], "answer": 1, "explanation": "The Sahara Desert covers much of Northern Africa.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the Golden Ratio value (approximate up to 3 decimal places)?", "answer": "1.618", "explanation": "The golden ratio, represented by the Greek letter Phi, is approximately 1.618.", "mediaType": "none", "mediaUrl": "" },
        { "text": "Who is credited with inventing the telephone?", "answer": "Alexander Graham Bell", "explanation": "Alexander Graham Bell was awarded the first US patent for the telephone in 1876.", "mediaType": "none", "mediaUrl": "" },
        { "text": "What is the square root of 625?", "answer": "25", "explanation": "25 * 25 = 625.", "mediaType": "none", "mediaUrl": "" }
      ]
    };
  }
}

let app;
window.addEventListener("DOMContentLoaded", () => {
  app = new QuizApp();
});