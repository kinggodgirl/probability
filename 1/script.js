document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const simulationTypeSelect = document.getElementById('simulationType');
    const trialsInput = document.getElementById('trialsInput');
    const runBtn = document.getElementById('runBtn');
    const runOnceBtn = document.getElementById('runOnceBtn');
    const resetBtn = document.getElementById('resetBtn');
    const totalTrialsSpan = document.getElementById('totalTrials');
    const resultsTableContainer = document.getElementById('resultsTableContainer');
    const chartCanvas = document.getElementById('probabilityChart');
    const animationContainer = document.getElementById('animation-container');
    const itemsWrapper = document.getElementById('items-wrapper');

    // State
    let state = {
        simulationType: 'coin',
        totalTrials: 0,
        outcomes: {},
        chart: null,
    };

    const MAX_ANIMATED_ITEMS = 30;

    const SIMULATION_CONFIG = {
        coin: { name: '동전 던지기', outcomes: ['앞면', '뒷면'] },
        dice: { name: '주사위 굴리기', outcomes: ['1', '2', '3', '4', '5', '6'] },
    };

    // --- Event Listeners ---
    simulationTypeSelect.addEventListener('change', (e) => {
        state.simulationType = e.target.value;
        resetSimulation();
    });

    trialsInput.addEventListener('input', () => {
        renderItems();
    });

    runBtn.addEventListener('click', () => {
        const trials = parseInt(trialsInput.value, 10);
        if (trials > 0) runSimulation(trials);
    });

    runOnceBtn.addEventListener('click', () => runSimulation(1));
    resetBtn.addEventListener('click', () => resetSimulation());

    // --- Core Functions ---
    function initialize() {
        resetSimulation();
    }

    function resetSimulation() {
        const config = SIMULATION_CONFIG[state.simulationType];
        state.totalTrials = 0;
        state.outcomes = {};
        config.outcomes.forEach(outcome => { state.outcomes[outcome] = 0; });
        renderItems();
        updateUI();
    }

    function renderItems() {
        itemsWrapper.innerHTML = '';
        const currentTrials = parseInt(trialsInput.value, 10);

        if (currentTrials <= 0 || currentTrials > MAX_ANIMATED_ITEMS) {
            animationContainer.style.display = 'none';
            return;
        }
        
        animationContainer.style.display = 'flex';

        for (let i = 0; i < currentTrials; i++) {
            if (state.simulationType === 'coin') {
                const coinDiv = document.createElement('div');
                coinDiv.classList.add('coin');
                coinDiv.innerHTML = '<div class="front">앞</div><div class="back">뒤</div>';
                itemsWrapper.appendChild(coinDiv);
            } else if (state.simulationType === 'dice') {
                const diceDiv = document.createElement('div');
                diceDiv.classList.add('dice');
                diceDiv.innerHTML = [1, 2, 3, 4, 5, 6]
                    .map(n => `<div class="face face-${n}">${n}</div>`)
                    .join('');
                itemsWrapper.appendChild(diceDiv);
            }
        }
    }

    function runSimulation(trials) {
        const config = SIMULATION_CONFIG[state.simulationType];
        const individualResults = [];
        
        // 1. Perform simulation and store individual results
        state.totalTrials += trials;
        for (let i = 0; i < trials; i++) {
            const outcomeIndex = Math.floor(Math.random() * config.outcomes.length);
            const result = config.outcomes[outcomeIndex];
            individualResults.push(result);
            state.outcomes[result]++;
        }

        // 2. Animate if within limits
        const items = itemsWrapper.children;
        const canAnimate = trials > 0 && trials <= MAX_ANIMATED_ITEMS;
        
        if (canAnimate) {
            const isCoin = state.simulationType === 'coin';
            
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                const result = individualResults[i];

                // Reset previous animation classes
                item.className = isCoin ? 'coin' : 'dice';
                void item.offsetWidth; // Force reflow

                // Add result-specific animation class
                if (isCoin) {
                    const animClass = result === '앞면' ? 'spin-to-heads' : 'spin-to-tails';
                    item.classList.add(animClass);
                } else { // Dice
                    const animClass = `roll-to-face-${result}`;
                    item.classList.add(animClass);
                }
            }
        }

        // 3. Update UI after animation
        const animationDuration = canAnimate ? 1500 : 0;
        setTimeout(() => {
            updateUI();
        }, animationDuration);
    }

    // --- UI Update Functions ---
    function updateUI() {
        totalTrialsSpan.textContent = state.totalTrials.toLocaleString();
        renderTable();
        renderOrUpdateChart();
    }

    function renderTable() {
        const config = SIMULATION_CONFIG[state.simulationType];
        const { outcomes, totalTrials } = state;
        let tableHtml = `
            <table class="table table-hover">
                <thead class="table-light">
                    <tr><th>결과</th><th>횟수</th><th>통계적 확률</th></tr>
                </thead>
                <tbody>`;
        config.outcomes.forEach(outcome => {
            const count = outcomes[outcome];
            const statisticalProb = totalTrials > 0 ? (count / totalTrials) : 0;
            tableHtml += `
                <tr>
                    <td class="fw-bold">${outcome}</td>
                    <td>${count.toLocaleString()}</td>
                    <td>${(statisticalProb * 100).toFixed(2)}%</td>
                </tr>`;
        });
        tableHtml += `</tbody></table>`;
        resultsTableContainer.innerHTML = tableHtml;
    }

    function renderOrUpdateChart() {
        const config = SIMULATION_CONFIG[state.simulationType];
        const labels = config.outcomes;
        const statisticalData = labels.map(outcome => 
            state.totalTrials > 0 ? (state.outcomes[outcome] / state.totalTrials) : 0
        );

        if (state.chart) {
            state.chart.data.labels = labels;
            state.chart.data.datasets[0].data = statisticalData;
            state.chart.update();
        } else {
            const ctx = chartCanvas.getContext('2d');
            state.chart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: '통계적 확률',
                        data: statisticalData,
                        backgroundColor: 'rgba(54, 162, 235, 0.6)',
                        borderColor: 'rgba(54, 162, 235, 1)',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: { y: { beginAtZero: true, ticks: { callback: (v) => v.toLocaleString(undefined, {style: 'percent'}) } } },
                    plugins: {
                        legend: { display: false },
                        tooltip: { callbacks: { label: (c) => `통계적 확률: ${(c.parsed.y * 100).toFixed(2)}%` } }
                    }
                }
            });
        }
    }

    // --- Initial Load ---
    initialize();
});
