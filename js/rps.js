/**
 * Rock Paper Scissors
 * First-to-five match with animated countdown, persistent score, and keyboard support
 */

class RockPaperScissors {
    //==========================================================================
    // CONSTANTS & CONFIG
    //==========================================================================
    static CONFIG = {
        WIN_TARGET: 5,
        STORAGE_KEY: 'rpsMatch',
        COUNTDOWN_INTERVAL: 400,
        COUNTDOWN_STEPS: ['Rock', 'Paper', 'Scissors']
    };

    static CHOICES = ['rock', 'paper', 'scissors'];

    static BEATS = {
        rock: 'scissors',
        paper: 'rock',
        scissors: 'paper'
    };

    static ICONS = {
        rock: 'fa-hand-back-fist',
        paper: 'fa-hand',
        scissors: 'fa-hand-scissors'
    };

    static LABELS = {
        rock: 'Rock',
        paper: 'Paper',
        scissors: 'Scissors'
    };

    static KEY_MAP = {
        r: 'rock',
        p: 'paper',
        s: 'scissors',
        '1': 'rock',
        '2': 'paper',
        '3': 'scissors'
    };

    //==========================================================================
    // CONSTRUCTOR
    //==========================================================================
    constructor() {
        this.score = { player: 0, computer: 0, draws: 0 };
        this.isPlaying = false;
        this.isMatchOver = false;
        this.countdownTimer = null;
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        this.initElements();
        const restored = this.loadScore();
        this.bindEvents();
        this.renderScore();

        if (restored) {
            this.setStatus('Match in progress', 'neutral');
        }
    }

    //==========================================================================
    // INITIALIZATION
    //==========================================================================
    initElements() {
        this.arena = document.getElementById('arena');
        this.statusText = document.getElementById('statusText');
        this.liveResult = document.getElementById('liveResult');
        this.playerChoiceIcon = document.getElementById('playerChoiceIcon');
        this.computerChoiceIcon = document.getElementById('computerChoiceIcon');
        this.playerScore = document.getElementById('playerScore');
        this.computerScore = document.getElementById('computerScore');
        this.drawScore = document.getElementById('drawScore');
        this.playerPips = document.getElementById('playerPips');
        this.computerPips = document.getElementById('computerPips');
        this.resetBtn = document.getElementById('resetMatch');
        this.choiceGrid = document.querySelector('.choice-grid');
        this.choiceButtons = Array.from(document.querySelectorAll('.choice-btn'));
    }

    bindEvents() {
        if (!this.choiceGrid) {
            console.error('Rock Paper Scissors: choice container (.choice-grid) not found');
            return;
        }

        this.choiceGrid.addEventListener('click', (e) => {
            const btn = e.target.closest('.choice-btn');
            if (!btn) return;
            this.playRound(btn.dataset.choice);
        });

        this.resetBtn.addEventListener('click', () => this.resetMatch());

        document.addEventListener('keydown', (e) => this.handleKeyboard(e));
    }

    //==========================================================================
    // ROUND FLOW
    //==========================================================================
    async playRound(choice) {
        if (this.isPlaying || this.isMatchOver) return;
        if (!RockPaperScissors.CHOICES.includes(choice)) return;

        this.isPlaying = true;
        this.setChoicesDisabled(true);
        this.resetBtn.disabled = true;
        this.markSelected(choice);
        this.setSlot('player', choice);
        this.setSlot('computer', null, false);

        try {
            await this.runCountdown();

            const computerChoice = this.getComputerChoice();
            this.setSlot('computer', computerChoice);
            this.applyOutcome(this.getOutcome(choice, computerChoice), choice, computerChoice);
        } finally {
            this.isPlaying = false;
            if (!this.isMatchOver) {
                this.setChoicesDisabled(false);
                this.resetBtn.disabled = false;
            }
        }
    }

    runCountdown() {
        if (this.reducedMotion) return Promise.resolve();

        const steps = RockPaperScissors.CONFIG.COUNTDOWN_STEPS;
        const interval = RockPaperScissors.CONFIG.COUNTDOWN_INTERVAL;

        return new Promise((resolve) => {
            let step = 0;

            const tick = () => {
                if (step >= steps.length) {
                    clearInterval(this.countdownTimer);
                    this.countdownTimer = null;
                    resolve();
                    return;
                }

                this.setStatus(`${steps[step]}…`, 'neutral');
                void this.statusText.offsetWidth;
                this.statusText.classList.add('countdown');

                this.setSlot('computer', this.getComputerChoice(), false, 'icon-neutral');
                step++;
            };

            tick();
            this.countdownTimer = setInterval(tick, interval);
        });
    }

    getComputerChoice() {
        const choices = RockPaperScissors.CHOICES;
        return choices[Math.floor(Math.random() * choices.length)];
    }

    getOutcome(playerChoice, computerChoice) {
        if (playerChoice === computerChoice) return 'draw';
        return RockPaperScissors.BEATS[playerChoice] === computerChoice ? 'win' : 'lose';
    }

    applyOutcome(outcome, playerChoice, computerChoice) {
        if (outcome === 'draw') {
            this.score.draws++;
        } else if (outcome === 'win') {
            this.score.player++;
        } else {
            this.score.computer++;
        }

        this.saveScore();
        this.renderScore();
        this.renderRoundResult(outcome, playerChoice, computerChoice);

        const target = RockPaperScissors.CONFIG.WIN_TARGET;
        if (this.score.player >= target || this.score.computer >= target) {
            this.endMatch();
        }
    }

    renderRoundResult(outcome, playerChoice, computerChoice) {
        const messages = {
            win: 'You win this round!',
            lose: 'Computer wins this round',
            draw: "It's a draw"
        };
        const spoken = {
            win: 'You win this round.',
            lose: 'Computer wins this round.',
            draw: 'Draw.'
        };
        const labels = RockPaperScissors.LABELS;

        this.setStatus(messages[outcome], outcome);

        if (outcome === 'lose') {
            this.arena.classList.remove('shake');
            void this.arena.offsetWidth;
            this.arena.classList.add('shake');
        }

        this.announce(
            `${labels[playerChoice]} versus ${labels[computerChoice]}. ` +
            `${spoken[outcome]} Score: you ${this.score.player}, computer ${this.score.computer}.`
        );
    }

    endMatch() {
        this.isMatchOver = true;
        const playerWon = this.score.player >= RockPaperScissors.CONFIG.WIN_TARGET;

        this.setStatus(playerWon ? 'You win the match!' : 'Computer wins the match', playerWon ? 'win' : 'lose');
        this.setChoicesDisabled(true);

        this.resetBtn.textContent = 'Play again';
        this.resetBtn.classList.add('primary');
        this.resetBtn.disabled = false;
        this.resetBtn.focus();

        this.announce(playerWon ? 'You win the match!' : 'Computer wins the match.');
    }

    resetMatch() {
        if (this.isPlaying) return;

        clearInterval(this.countdownTimer);
        this.countdownTimer = null;

        this.score = { player: 0, computer: 0, draws: 0 };
        this.isMatchOver = false;
        this.saveScore();
        this.renderScore();

        this.markSelected(null);
        this.setSlot('player', null, false);
        this.setSlot('computer', null, false);
        this.setStatus('Make your move', 'neutral');
        this.setChoicesDisabled(false);

        this.resetBtn.textContent = 'Reset match';
        this.resetBtn.classList.remove('primary');
        this.resetBtn.disabled = false;

        this.announce('New match. Make your move.');
    }

    //==========================================================================
    // DISPLAY
    //==========================================================================
    setStatus(message, tone) {
        this.statusText.textContent = message;
        this.statusText.className = `status-line ${tone === 'neutral' ? 'status-neutral' : `result-${tone}`}`;
    }

    setSlot(side, choice, animate = true, tone = null) {
        const icon = side === 'player' ? this.playerChoiceIcon : this.computerChoiceIcon;
        const color = tone || (side === 'player' ? 'icon-player' : 'icon-computer');

        icon.className = choice
            ? `fas ${RockPaperScissors.ICONS[choice]} ${color}`
            : 'fas fa-question icon-neutral';

        if (animate) {
            icon.classList.remove('pop');
            void icon.offsetWidth;
            icon.classList.add('pop');
        }
    }

    markSelected(choice) {
        this.choiceButtons.forEach((btn) => {
            btn.classList.toggle('selected', btn.dataset.choice === choice);
        });
    }

    setChoicesDisabled(disabled) {
        this.choiceButtons.forEach((btn) => {
            btn.disabled = disabled;
        });
    }

    renderScore() {
        this.playerScore.textContent = this.score.player;
        this.computerScore.textContent = this.score.computer;
        this.drawScore.textContent = this.score.draws;

        this.renderPips(this.playerPips, this.score.player, 'player');
        this.renderPips(this.computerPips, this.score.computer, 'computer');
    }

    renderPips(container, filled, tone) {
        const target = RockPaperScissors.CONFIG.WIN_TARGET;
        container.innerHTML = Array.from({ length: target }, (_, index) =>
            `<span class="pip ${tone}${index < filled ? ' filled' : ''}"></span>`
        ).join('');
    }

    announce(message) {
        if (this.liveResult) {
            this.liveResult.textContent = message;
        }
    }

    //==========================================================================
    // LOCAL STORAGE
    //==========================================================================
    saveScore() {
        try {
            localStorage.setItem(RockPaperScissors.CONFIG.STORAGE_KEY, JSON.stringify(this.score));
        } catch (e) {
            console.error('Failed to save score:', e);
        }
    }

    loadScore() {
        try {
            const saved = localStorage.getItem(RockPaperScissors.CONFIG.STORAGE_KEY);
            if (!saved) return false;

            const parsed = JSON.parse(saved);
            const player = Number(parsed?.player);
            const computer = Number(parsed?.computer);
            const draws = Number(parsed?.draws);

            if (![player, computer, draws].every((n) => Number.isInteger(n) && n >= 0)) {
                return false;
            }

            const target = RockPaperScissors.CONFIG.WIN_TARGET;
            if (player >= target || computer >= target) {
                return false;
            }

            this.score = { player, computer, draws };
            return player > 0 || computer > 0 || draws > 0;
        } catch (e) {
            console.error('Failed to load score:', e);
            return false;
        }
    }

    //==========================================================================
    // KEYBOARD
    //==========================================================================
    handleKeyboard(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        const choice = RockPaperScissors.KEY_MAP[e.key.toLowerCase()];
        if (choice) {
            e.preventDefault();
            this.playRound(choice);
            return;
        }

        if (e.key === 'Escape') {
            e.preventDefault();
            this.resetMatch();
        } else if (e.key === 'Enter' && this.isMatchOver && e.target !== this.resetBtn) {
            e.preventDefault();
            this.resetMatch();
        }
    }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    window.rpsGame = new RockPaperScissors();
});
