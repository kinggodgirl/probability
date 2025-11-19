'use strict';

// Element Selection
const messageEl = document.querySelector('.message');
const btnNew = document.querySelector('.btn--new');
const btnRoll = document.querySelector('.btn--roll');
const dice1El = document.getElementById('dice--1');
const dice2El = document.getElementById('dice--2');
const rollHistoryListEl = document.getElementById('roll-history-list');

const playerElements = [
    {
        section: document.querySelector('.player--0'),
        scoreEl: document.getElementById('score--0'),
        choicesEl: document.getElementById('choices--0'),
        selectionContainer: document.getElementById('selection-container--0'),
        selectionGrid: document.getElementById('selection-grid--0'),
        countEl: document.getElementById('count--0'),
        btnConfirm: document.getElementById('btn-confirm--0'),
    },
    {
        section: document.querySelector('.player--1'),
        scoreEl: document.getElementById('score--1'),
        choicesEl: document.getElementById('choices--1'),
        selectionContainer: document.getElementById('selection-container--1'),
        selectionGrid: document.getElementById('selection-grid--1'),
        countEl: document.getElementById('count--1'),
        btnConfirm: document.getElementById('btn-confirm--1'),
    }
];

// Game State
let scores, playerChoices, stagedChoices, activePlayer, playing, selectionPhase, rollCount, rollHistory;

const init = () => {
    scores = [0, 0];
    playerChoices = [[], []];
    stagedChoices = [{}, {}]; // {2: 1, 3: 2, ...}
    activePlayer = 0;
    rollCount = 0;
    rollHistory = [];
    playing = false;
    selectionPhase = true;

    messageEl.textContent = '플레이어 1, 숫자 12개를 선택하세요.';
    rollHistoryListEl.textContent = '';

    dice1El.classList.add('hidden');
    dice2El.classList.add('hidden');
    btnRoll.classList.add('hidden');

    playerElements.forEach((player, i) => {
        player.scoreEl.textContent = 0;
        player.section.classList.remove('player--winner');
        generateSelectionGrid(i);
        updateTotalCount(i);
        player.btnConfirm.disabled = true; // Temporarily disabled for debugging
        player.selectionContainer.classList.remove('hidden');
        // Make sure controls are visible on init
        player.selectionContainer.querySelector('.selection-header').classList.remove('hidden');
        player.selectionGrid.querySelectorAll('.bar-chart-controls').forEach(c => c.classList.remove('hidden'));
        player.btnConfirm.classList.remove('hidden');

    });

    playerElements[0].section.classList.add('player--active');
    playerElements[1].section.classList.remove('player--active');
    playerElements[1].selectionContainer.classList.add('hidden');
};

const generateSelectionGrid = (playerIndex) => {
    const grid = playerElements[playerIndex].selectionGrid;
    grid.innerHTML = '';
    stagedChoices[playerIndex] = {};

    for (let i = 2; i <= 12; i++) {
        stagedChoices[playerIndex][i] = 0;
        const item = document.createElement('div');
        item.classList.add('bar-chart-item');
        item.innerHTML = `
            <div class="bar-chart-bar" id="bar-${playerIndex}-${i}"></div>
            <div class="bar-chart-label">${i}</div>
            <div class="bar-chart-controls">
                <button class="btn-adjust" data-player="${playerIndex}" data-number="${i}" data-action="minus">-</button>
                <button class="btn-adjust" data-player="${playerIndex}" data-number="${i}" data-action="plus">+</button>
            </div>
        `;
        grid.appendChild(item);
        updateBarChart(playerIndex, i); // Draw initial empty bar
    }
};

const updateBarChart = (playerIndex, number) => {
    const bar = document.getElementById(`bar-${playerIndex}-${number}`);
    const count = stagedChoices[playerIndex][number];
    bar.innerHTML = '';
    for (let i = 0; i < count; i++) {
        const circle = document.createElement('div');
        circle.classList.add('circle');
        bar.appendChild(circle);
    }
};

const redrawBar = (playerIndex, number) => {
    const bar = document.getElementById(`bar-${playerIndex}-${number}`);
    bar.innerHTML = '';

    const activeChoices = playerChoices[playerIndex].filter(c => c.value === number && c.status === 'active').length;
    const hitChoices = playerChoices[playerIndex].filter(c => c.value === number && c.status === 'hit').length;

    for (let i = 0; i < hitChoices; i++) {
        const circle = document.createElement('div');
        circle.classList.add('circle', 'circle--hit');
        bar.appendChild(circle);
    }
    for (let i = 0; i < activeChoices; i++) {
        const circle = document.createElement('div');
        circle.classList.add('circle');
        bar.appendChild(circle);
    }
};


const updateTotalCount = (playerIndex) => {
    const total = Object.values(stagedChoices[playerIndex]).reduce((sum, count) => sum + count, 0);
    playerElements[playerIndex].countEl.textContent = total;
    const isDisabled = total !== 12;
    playerElements[playerIndex].btnConfirm.disabled = isDisabled;
};

const handleSelectionAdjust = (e) => {
    if (!e.target.classList.contains('btn-adjust')) return;

    const { player, number, action } = e.target.dataset;
    const playerIndex = parseInt(player);

    if (playerIndex !== activePlayer || !selectionPhase) return;

    const total = Object.values(stagedChoices[playerIndex]).reduce((sum, count) => sum + count, 0);

    if (action === 'plus' && total < 12) {
        stagedChoices[playerIndex][number]++;
    } else if (action === 'minus' && stagedChoices[playerIndex][number] > 0) {
        stagedChoices[playerIndex][number]--;
    }

    updateBarChart(playerIndex, number);
    updateTotalCount(playerIndex);
};

const confirmSelection = (playerIndex) => {
    if (!selectionPhase) return;

    // Convert staged choices to objects with status
    const choicesArray = [];
    for (const [number, count] of Object.entries(stagedChoices[playerIndex])) {
        for (let i = 0; i < count; i++) {
            choicesArray.push({ value: parseInt(number), status: 'active' });
        }
    }
    playerChoices[playerIndex] = choicesArray;

    // Hide selection controls, but keep bars visible
    playerElements[playerIndex].selectionContainer.querySelector('.selection-header').classList.add('hidden');
    playerElements[playerIndex].selectionGrid.querySelectorAll('.bar-chart-controls').forEach(c => c.classList.add('hidden'));
    playerElements[playerIndex].btnConfirm.classList.add('hidden');


    if (playerIndex === 0) {
        activePlayer = 1;
        playerElements[0].section.classList.remove('player--active');
        playerElements[1].section.classList.add('player--active');
        playerElements[1].selectionContainer.classList.remove('hidden');
        messageEl.textContent = '플레이어 2, 숫자 12개를 선택하세요.';
    } else {
        selectionPhase = false;
        playing = true;
        btnRoll.classList.remove('hidden');
        messageEl.textContent = '주사위를 굴리세요!';
        // Both players confirmed, hide player 2's active status
        playerElements[1].section.classList.remove('player--active');
    }
};

const rollDice = () => {
    if (!playing) return;

    rollCount++;
    const die1 = Math.trunc(Math.random() * 6) + 1;
    const die2 = Math.trunc(Math.random() * 6) + 1;
    const diceSum = die1 + die2;

    // Update and display roll history
    rollHistory.push(diceSum);
    rollHistoryListEl.textContent = rollHistory.join(', ');

    dice1El.src = `dice-${die1}.png`;
    dice2El.src = `dice-${die2}.png`;
    dice1El.classList.remove('hidden');
    dice2El.classList.remove('hidden');

    messageEl.textContent = `주사위 합: ${diceSum}`;

    // Check for both players
    playerElements.forEach((player, i) => {
        const choiceToHit = playerChoices[i].find(
            choice => choice.value === diceSum && choice.status === 'active'
        );

        if (choiceToHit) {
            choiceToHit.status = 'hit';
            scores[i]++;
            player.scoreEl.textContent = scores[i];
            redrawBar(i, diceSum);
        }
    });

    if (rollCount >= 12) {
        endGame();
    }
};

const endGame = () => {
    playing = false;
    btnRoll.classList.add('hidden');

    let winnerMessage;
    if (scores[0] > scores[1]) {
        winnerMessage = '플레이어 1 승리!';
        playerElements[0].section.classList.add('player--winner');
    } else if (scores[1] > scores[0]) {
        winnerMessage = '플레이어 2 승리!';
        playerElements[1].section.classList.add('player--winner');
    } else {
        winnerMessage = '무승부!';
    }
    messageEl.textContent = `게임 종료! ${winnerMessage} (점수: ${scores[0]} vs ${scores[1]})`;
};

// Event Listeners
btnNew.addEventListener('click', init);
btnRoll.addEventListener('click', rollDice);
playerElements[0].selectionGrid.addEventListener('click', handleSelectionAdjust);
playerElements[1].selectionGrid.addEventListener('click', handleSelectionAdjust);
playerElements[0].btnConfirm.addEventListener('click', () => confirmSelection(0));
playerElements[1].btnConfirm.addEventListener('click', () => confirmSelection(1));

// Initial setup
init();