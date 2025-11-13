// Game configuration
const GRID_SIZE = 100;
const INITIAL_CELL_SIZE = 30;
let cellSize = INITIAL_CELL_SIZE;
let zoom = 1;

// Game state
let board = [];
let currentPlayer = 1;
let scores = { player1: 0, player2: 0 };
let lines = [];

// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Initialize game
function initGame() {
    board = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(''));
    currentPlayer = 1;
    scores = { player1: 0, player2: 0 };
    lines = [];
    updateScores();
    updateActivePlayer();
    resizeCanvas();
    drawBoard();
}

// Resize canvas based on grid size and cell size
function resizeCanvas() {
    const size = GRID_SIZE * cellSize;
    canvas.width = size;
    canvas.height = size;
}

// Draw the game board
function drawBoard() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw grid
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;

    for (let i = 0; i <= GRID_SIZE; i++) {
        // Vertical lines
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, GRID_SIZE * cellSize);
        ctx.stroke();

        // Horizontal lines
        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(GRID_SIZE * cellSize, i * cellSize);
        ctx.stroke();
    }

    // Draw letters
    ctx.font = `bold ${cellSize * 0.6}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            if (board[row][col]) {
                ctx.fillStyle = '#333';
                ctx.fillText(
                    board[row][col],
                    col * cellSize + cellSize / 2,
                    row * cellSize + cellSize / 2
                );
            }
        }
    }

    // Draw SOS lines
    ctx.lineWidth = 3;
    lines.forEach(line => {
        ctx.strokeStyle = line.player === 1 ? '#4CAF50' : '#2196F3';
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.moveTo(
            line.start.col * cellSize + cellSize / 2,
            line.start.row * cellSize + cellSize / 2
        );
        ctx.lineTo(
            line.end.col * cellSize + cellSize / 2,
            line.end.row * cellSize + cellSize / 2
        );
        ctx.stroke();
        ctx.globalAlpha = 1;
    });
}

// Handle canvas click
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const col = Math.floor(x / cellSize);
    const row = Math.floor(y / cellSize);

    if (row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE) {
        if (board[row][col] === '') {
            const selectedLetter = document.querySelector('input[name="letter"]:checked').value;
            board[row][col] = selectedLetter;

            const sosFormed = checkForSOS(row, col);

            if (sosFormed > 0) {
                scores['player' + currentPlayer] += sosFormed;
                updateScores();
            } else {
                // Switch player only if no SOS was formed
                currentPlayer = currentPlayer === 1 ? 2 : 1;
                updateActivePlayer();
            }

            drawBoard();
            checkGameOver();
        }
    }
});

// Check for SOS pattern in all directions
function checkForSOS(row, col) {
    const directions = [
        { dr: 0, dc: 1 },   // Horizontal
        { dr: 1, dc: 0 },   // Vertical
        { dr: 1, dc: 1 },   // Diagonal \
        { dr: 1, dc: -1 }   // Diagonal /
    ];

    let sosCount = 0;
    const letter = board[row][col];

    directions.forEach(dir => {
        // Check if this cell is the middle 'O' of SOS
        if (letter === 'O') {
            const r1 = row - dir.dr;
            const c1 = col - dir.dc;
            const r2 = row + dir.dr;
            const c2 = col + dir.dc;

            if (isValidCell(r1, c1) && isValidCell(r2, c2)) {
                if (board[r1][c1] === 'S' && board[r2][c2] === 'S') {
                    if (!lineExists(r1, c1, r2, c2)) {
                        lines.push({
                            start: { row: r1, col: c1 },
                            end: { row: r2, col: c2 },
                            player: currentPlayer
                        });
                        sosCount++;
                    }
                }
            }
        }

        // Check if this cell is the start 'S' of SOS
        if (letter === 'S') {
            const r1 = row + dir.dr;
            const c1 = col + dir.dc;
            const r2 = row + 2 * dir.dr;
            const c2 = col + 2 * dir.dc;

            if (isValidCell(r1, c1) && isValidCell(r2, c2)) {
                if (board[r1][c1] === 'O' && board[r2][c2] === 'S') {
                    if (!lineExists(row, col, r2, c2)) {
                        lines.push({
                            start: { row: row, col: col },
                            end: { row: r2, col: c2 },
                            player: currentPlayer
                        });
                        sosCount++;
                    }
                }
            }
        }

        // Check if this cell is the end 'S' of SOS
        if (letter === 'S') {
            const r1 = row - dir.dr;
            const c1 = col - dir.dc;
            const r2 = row - 2 * dir.dr;
            const c2 = col - 2 * dir.dc;

            if (isValidCell(r1, c1) && isValidCell(r2, c2)) {
                if (board[r1][c1] === 'O' && board[r2][c2] === 'S') {
                    if (!lineExists(r2, c2, row, col)) {
                        lines.push({
                            start: { row: r2, col: c2 },
                            end: { row: row, col: col },
                            player: currentPlayer
                        });
                        sosCount++;
                    }
                }
            }
        }
    });

    return sosCount;
}

// Check if cell is valid
function isValidCell(row, col) {
    return row >= 0 && row < GRID_SIZE && col >= 0 && col < GRID_SIZE;
}

// Check if line already exists
function lineExists(r1, c1, r2, c2) {
    return lines.some(line =>
        (line.start.row === r1 && line.start.col === c1 &&
         line.end.row === r2 && line.end.col === c2) ||
        (line.start.row === r2 && line.start.col === c2 &&
         line.end.row === r1 && line.end.col === c1)
    );
}

// Update scores display
function updateScores() {
    document.getElementById('score1').textContent = scores.player1;
    document.getElementById('score2').textContent = scores.player2;
}

// Update active player display
function updateActivePlayer() {
    document.querySelector('.player1').classList.toggle('active', currentPlayer === 1);
    document.querySelector('.player2').classList.toggle('active', currentPlayer === 2);
}

// Check if game is over
function checkGameOver() {
    let isFull = true;
    for (let row = 0; row < GRID_SIZE; row++) {
        for (let col = 0; col < GRID_SIZE; col++) {
            if (board[row][col] === '') {
                isFull = false;
                break;
            }
        }
        if (!isFull) break;
    }

    if (isFull) {
        setTimeout(() => {
            let winner;
            if (scores.player1 > scores.player2) {
                winner = 'Player 1 Wins!';
            } else if (scores.player2 > scores.player1) {
                winner = 'Player 2 Wins!';
            } else {
                winner = "It's a Tie!";
            }
            alert(`Game Over!\n${winner}\nPlayer 1: ${scores.player1}\nPlayer 2: ${scores.player2}`);
        }, 100);
    }
}

// Zoom controls
document.getElementById('zoomIn').addEventListener('click', () => {
    zoom = Math.min(zoom * 1.2, 5);
    cellSize = INITIAL_CELL_SIZE * zoom;
    resizeCanvas();
    drawBoard();
});

document.getElementById('zoomOut').addEventListener('click', () => {
    zoom = Math.max(zoom / 1.2, 0.3);
    cellSize = INITIAL_CELL_SIZE * zoom;
    resizeCanvas();
    drawBoard();
});

document.getElementById('resetZoom').addEventListener('click', () => {
    zoom = 1;
    cellSize = INITIAL_CELL_SIZE;
    resizeCanvas();
    drawBoard();
});

// Reset button
document.getElementById('resetBtn').addEventListener('click', () => {
    if (confirm('Are you sure you want to reset the game?')) {
        initGame();
    }
});

// Initialize game on load
initGame();
