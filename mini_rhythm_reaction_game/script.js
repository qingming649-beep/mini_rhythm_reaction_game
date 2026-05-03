class RhythmGame {
    constructor() {
        this.gameState = 'idle';
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.perfects = 0;
        this.goods = 0;
        this.misses = 0;
        this.totalRounds = 30;
        this.currentRound = 0;
        this.currentTarget = null;
        this.targetTimeout = null;
        this.spawnInterval = null;
        this.targetSpawnTime = null;
        this.currentDifficulty = 'normal';
        this.debugMode = false;
        this.debugModeRounds = 5;

        this.difficultySettings = {
            easy: {
                targetLifetime: 3000,
                targetSpawnInterval: 3500,
                targetSize: 100,
                perfectWindow: 0.4,
                goodWindow: 0.7
            },
            normal: {
                targetLifetime: 2000,
                targetSpawnInterval: 2500,
                targetSize: 80,
                perfectWindow: 0.3,
                goodWindow: 0.6
            },
            hard: {
                targetLifetime: 1500,
                targetSpawnInterval: 2000,
                targetSize: 60,
                perfectWindow: 0.2,
                goodWindow: 0.5
            }
        };

        this.judgmentScores = {
            perfect: 100,
            good: 50,
            miss: 0
        };

        this.initElements();
        this.initEventListeners();
    }

    initElements() {
        this.gameArea = document.getElementById('gameArea');
        this.gameMessage = document.getElementById('gameMessage');
        this.scoreElement = document.getElementById('score');
        this.comboElement = document.getElementById('combo');
        this.perfectsElement = document.getElementById('perfects');
        this.goodsElement = document.getElementById('goods');
        this.missesElement = document.getElementById('misses');
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.restartBtn = document.getElementById('restartBtn');
        this.resultScreen = document.getElementById('resultScreen');
        this.finalScoreElement = document.getElementById('finalScore');
        this.maxComboElement = document.getElementById('maxCombo');
        this.finalPerfectsElement = document.getElementById('finalPerfects');
        this.finalGoodsElement = document.getElementById('finalGoods');
        this.finalMissesElement = document.getElementById('finalMisses');
        this.accuracyElement = document.getElementById('accuracy');
        this.totalRoundsElement = document.getElementById('totalRounds');
        this.playAgainBtn = document.getElementById('playAgainBtn');
        this.difficultySelector = document.getElementById('difficultySelector');
        this.difficultyBtns = document.querySelectorAll('.difficulty-btn');
    }

    initEventListeners() {
        this.startBtn.addEventListener('click', () => this.startGame());
        this.pauseBtn.addEventListener('click', () => this.togglePause());
        this.restartBtn.addEventListener('click', () => this.restartGame());
        this.playAgainBtn.addEventListener('click', () => this.restartGame());
        this.gameArea.addEventListener('click', (e) => this.handleAreaClick(e));

        this.difficultyBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (this.gameState === 'idle') {
                    this.setDifficulty(btn.dataset.difficulty);
                }
            });
        });

        document.addEventListener('keydown', (e) => this.handleKeyPress(e));

        console.log('节奏反应游戏已加载 - 按 Ctrl+Shift+D 切换快速测试模式（5个目标）');
    }

    setDifficulty(difficulty) {
        this.currentDifficulty = difficulty;
        this.difficultyBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.difficulty === difficulty);
        });
    }

    getCurrentSettings() {
        return this.difficultySettings[this.currentDifficulty];
    }

    startGame() {
        if (this.gameState === 'playing') return;

        if (this.gameState === 'idle') {
            this.resetGame();
        }

        this.gameState = 'playing';
        this.updateButtons();
        this.updateDifficultyButtons(true);
        this.hideMessage();
        this.startTargetSpawning();
    }

    resetGame() {
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.perfects = 0;
        this.goods = 0;
        this.misses = 0;
        this.currentRound = 0;
        this.currentTarget = null;
        this.targetSpawnTime = null;

        this.updateStats();
        this.clearTargets();
        this.hideResultScreen();
    }

    startTargetSpawning() {
        this.spawnTarget();
        const settings = this.getCurrentSettings();
        this.spawnInterval = setInterval(() => {
            if (this.gameState === 'playing') {
                this.spawnTarget();
            }
        }, settings.targetSpawnInterval);
    }

    spawnTarget() {
        if (this.currentRound >= this.totalRounds) {
            this.endGame();
            return;
        }

        this.clearTargets();
        this.currentRound++;

        const settings = this.getCurrentSettings();
        const areaRect = this.gameArea.getBoundingClientRect();
        const targetSize = settings.targetSize;
        const padding = 20;

        const maxX = areaRect.width - targetSize - padding;
        const maxY = areaRect.height - targetSize - padding;

        const x = Math.random() * maxX + padding;
        const y = Math.random() * maxY + padding;

        const target = document.createElement('div');
        target.className = 'target';
        target.style.width = `${targetSize}px`;
        target.style.height = `${targetSize}px`;
        target.style.left = `${x}px`;
        target.style.top = `${y}px`;
        target.dataset.targetId = Date.now();

        const progressContainer = document.createElement('div');
        progressContainer.className = 'target-progress';
        const progressBar = document.createElement('div');
        progressBar.className = 'target-progress-bar';
        progressBar.style.animationDuration = `${settings.targetLifetime}ms`;
        progressContainer.appendChild(progressBar);
        target.appendChild(progressContainer);

        this.gameArea.appendChild(target);
        this.currentTarget = target;
        this.targetSpawnTime = Date.now();

        this.targetTimeout = setTimeout(() => {
            this.handleMiss(target);
        }, settings.targetLifetime);
    }

    handleTargetClick(target) {
        if (this.gameState !== 'playing') return;
        if (target !== this.currentTarget) return;

        clearTimeout(this.targetTimeout);
        this.judgeHit(target);
    }

    judgeHit(target) {
        const settings = this.getCurrentSettings();
        const elapsedTime = Date.now() - this.targetSpawnTime;
        const lifetime = settings.targetLifetime;
        const elapsedRatio = elapsedTime / lifetime;

        let judgment;
        if (elapsedRatio <= settings.perfectWindow) {
            judgment = 'perfect';
        } else if (elapsedRatio <= settings.goodWindow) {
            judgment = 'good';
        } else {
            judgment = 'miss';
        }

        this.applyJudgment(judgment, target);
    }

    applyJudgment(judgment, target) {
        if (judgment === 'perfect') {
            this.perfects++;
            this.combo++;
            const baseScore = this.judgmentScores.perfect;
            const comboBonus = Math.floor(this.combo * 15);
            const totalScore = baseScore + comboBonus;
            this.score += totalScore;

            this.showJudgmentEffect('perfect', totalScore);
            target.classList.add('perfect-hit');
        } else if (judgment === 'good') {
            this.goods++;
            this.combo++;
            const baseScore = this.judgmentScores.good;
            const comboBonus = Math.floor(this.combo * 10);
            const totalScore = baseScore + comboBonus;
            this.score += totalScore;

            this.showJudgmentEffect('good', totalScore);
            target.classList.add('good-hit');
        } else {
            this.misses++;
            this.combo = 0;
            this.showJudgmentEffect('miss', 0);
            target.classList.add('miss-hit');
        }

        if (this.combo > this.maxCombo) {
            this.maxCombo = this.combo;
        }

        setTimeout(() => {
            if (target.parentNode) {
                target.parentNode.removeChild(target);
            }
            this.currentTarget = null;
        }, 400);

        this.updateStats();
    }

    handleMiss(target) {
        this.applyJudgment('miss', target);
    }

    showJudgmentEffect(judgment, score) {
        const judgmentText = document.createElement('div');
        judgmentText.className = `judgment-text ${judgment}`;

        let text = '';
        if (judgment === 'perfect') {
            text = 'Perfect!';
        } else if (judgment === 'good') {
            text = 'Good!';
        } else {
            text = 'Miss';
        }

        if (this.combo > 1 && judgment !== 'miss') {
            text += ` ${this.combo}连击!`;
        }

        if (score > 0) {
            text += ` +${score}`;
        }

        judgmentText.textContent = text;
        this.gameArea.appendChild(judgmentText);

        setTimeout(() => {
            if (judgmentText.parentNode) {
                judgmentText.parentNode.removeChild(judgmentText);
            }
        }, 1000);
    }

    handleAreaClick(e) {
        const target = e.target.closest('.target');
        if (target) {
            this.handleTargetClick(target);
        }
    }

    handleKeyPress(e) {
        if (e.code === 'Space') {
            e.preventDefault();
            if (this.currentTarget && this.gameState === 'playing') {
                this.handleTargetClick(this.currentTarget);
            } else if (this.gameState === 'idle') {
                this.startGame();
            } else if (this.gameState === 'paused') {
                this.togglePause();
            }
        }

        if (e.code === 'Escape') {
            if (this.gameState === 'playing' || this.gameState === 'paused') {
                this.togglePause();
            }
        }

        if (e.ctrlKey && e.shiftKey && e.code === 'KeyD') {
            e.preventDefault();
            this.toggleDebugMode();
        }
    }

    toggleDebugMode() {
        if (this.gameState !== 'idle') {
            console.log('只能在游戏空闲时切换快速测试模式');
            return;
        }

        this.debugMode = !this.debugMode;
        if (this.debugMode) {
            this.totalRounds = this.debugModeRounds;
            console.log(`快速测试模式已启用 - 只运行 ${this.debugModeRounds} 个目标`);
            alert(`快速测试模式已启用\n\n游戏将只运行 ${this.debugModeRounds} 个目标，方便测试结算数据。\n\n再次按 Ctrl+Shift+D 可关闭。`);
        } else {
            this.totalRounds = 30;
            console.log('快速测试模式已关闭 - 恢复默认30个目标');
            alert('快速测试模式已关闭\n\n恢复默认30个目标。');
        }
    }

    togglePause() {
        if (this.gameState === 'playing') {
            this.gameState = 'paused';
            this.showMessage('游戏暂停 - 按空格键或点击继续');
            clearTimeout(this.targetTimeout);
            clearInterval(this.spawnInterval);
        } else if (this.gameState === 'paused') {
            this.gameState = 'playing';
            this.hideMessage();

            if (this.currentTarget && this.currentTarget.parentNode) {
                const target = this.currentTarget;
                const settings = this.getCurrentSettings();
                const elapsedTime = Date.now() - this.targetSpawnTime;
                const remainingTime = Math.max(0, settings.targetLifetime - elapsedTime);
                
                this.targetTimeout = setTimeout(() => {
                    if (target.parentNode) {
                        this.handleMiss(target);
                    }
                }, remainingTime);

                this.spawnInterval = setInterval(() => {
                    if (this.gameState === 'playing') {
                        this.spawnTarget();
                    }
                }, settings.targetSpawnInterval);
            } else {
                this.startTargetSpawning();
            }
        }

        this.updateButtons();
    }

    restartGame() {
        this.endGame(false);
        this.resetGame();
        this.updateDifficultyButtons(false);
        this.startGame();
    }

    endGame(showResult = true) {
        this.gameState = 'idle';
        clearTimeout(this.targetTimeout);
        clearInterval(this.spawnInterval);
        this.clearTargets();

        this.updateButtons();
        this.updateDifficultyButtons(false);

        if (showResult) {
            this.showResultScreen();
        }
    }

    clearTargets() {
        const targets = this.gameArea.querySelectorAll('.target');
        targets.forEach(target => {
            if (target.parentNode) {
                target.parentNode.removeChild(target);
            }
        });
        this.currentTarget = null;
    }

    updateStats() {
        this.scoreElement.textContent = this.score;
        this.comboElement.textContent = this.combo;
        this.perfectsElement.textContent = this.perfects;
        this.goodsElement.textContent = this.goods;
        this.missesElement.textContent = this.misses;
    }

    updateButtons() {
        this.startBtn.disabled = this.gameState === 'playing';
        this.pauseBtn.disabled = this.gameState === 'idle';
        this.pauseBtn.textContent = this.gameState === 'paused' ? '继续' : '暂停';
    }

    updateDifficultyButtons(disabled) {
        this.difficultyBtns.forEach(btn => {
            btn.style.opacity = disabled ? '0.5' : '1';
            btn.style.cursor = disabled ? 'not-allowed' : 'pointer';
        });
    }

    showMessage(text) {
        this.gameMessage.innerHTML = `<p>${text}</p>`;
        this.gameMessage.style.display = 'block';
    }

    hideMessage() {
        this.gameMessage.style.display = 'none';
    }

    showResultScreen() {
        const totalAttempts = this.perfects + this.goods + this.misses;
        const totalHits = this.perfects + this.goods;
        const accuracy = totalAttempts > 0 ? Math.round((totalHits / totalAttempts) * 100) : 0;

        console.log('=== 结算数据校验 ===');
        console.log(`总回合数: ${this.currentRound}`);
        console.log(`Perfect: ${this.perfects}`);
        console.log(`Good: ${this.goods}`);
        console.log(`Miss: ${this.misses}`);
        console.log(`判定总和: ${totalAttempts}`);
        console.log(`命中率计算: ${totalHits}/${totalAttempts} = ${accuracy}%`);

        if (totalAttempts !== this.currentRound) {
            console.warn(`⚠️ 数据不一致！判定总和(${totalAttempts}) ≠ 总回合数(${this.currentRound})`);
        } else {
            console.log('✅ 数据校验通过：判定总和 = 总回合数');
        }

        if (this.perfects + this.goods + this.misses === this.currentRound) {
            console.log('✅ 命中率计算正确');
        }

        this.finalScoreElement.textContent = this.score;
        this.maxComboElement.textContent = this.maxCombo;
        this.finalPerfectsElement.textContent = this.perfects;
        this.finalGoodsElement.textContent = this.goods;
        this.finalMissesElement.textContent = this.misses;
        this.accuracyElement.textContent = `${accuracy}%`;
        this.totalRoundsElement.textContent = this.currentRound;

        this.resultScreen.classList.add('show');
    }

    hideResultScreen() {
        this.resultScreen.classList.remove('show');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new RhythmGame();
});
