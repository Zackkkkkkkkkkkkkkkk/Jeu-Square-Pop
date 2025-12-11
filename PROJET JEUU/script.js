const GRID_SIZE = 8;
const PIECE_SHAPES = [
    [[1]], // 1x1
    [[1, 1]], // 1x2
    [[1], [1]], // 2x1
    [[1, 1], [1, 1]], // 2x2
    [[1, 1, 1]], // 1x3
    [[1], [1], [1]], // 3x1
    [[1, 1, 1], [1, 1, 1], [1, 1, 1]], // 3x3
    [[1, 1, 1, 1]], // 1x4
    [[1], [1], [1], [1]], // 4x1
    [[1, 0], [1, 1]], // L
    [[0, 1], [1, 1]], // L inversé
    [[1, 1, 0], [0, 1, 1]], // Z
    [[0, 1, 1], [1, 1, 0]], // S
    [[1, 1, 1], [1, 0, 0]], // L long
    [[1, 1, 1], [0, 0, 1]], // L inversé long
];

let grid = Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(0));
let currentPieces = [];
let score = 0;
let bestScore = parseInt(localStorage.getItem('blockBlastBest')) || 0;
let draggedPiece = null;
let draggedPieceIndex = -1;

function init() {
    createGrid();
    generatePieces();
    updateScore();
    document.getElementById('best').textContent = bestScore;
}

function createGrid() {
    const gridEl = document.getElementById('grid');
    gridEl.innerHTML = '';
    for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.index = i;
        gridEl.appendChild(cell);
    }
}

function renderGrid() {
    const cells = document.querySelectorAll('.cell');
    cells.forEach((cell, i) => {
        const row = Math.floor(i / GRID_SIZE);
        const col = i % GRID_SIZE;
        cell.className = 'cell';
        if (grid[row][col]) {
            cell.classList.add('filled');
        }
    });
}

function generatePieces() {
    currentPieces = [];
    for (let i = 0; i < 3; i++) {
        const shape = PIECE_SHAPES[Math.floor(Math.random() * PIECE_SHAPES.length)];
        currentPieces.push(shape);
    }
    renderPieces();
}

function renderPieces() {
    const container = document.getElementById('pieces');
    container.innerHTML = '';
    
    currentPieces.forEach((shape, index) => {
        if (!shape) return;
        
        const wrapper = document.createElement('div');
        wrapper.className = 'piece-wrapper';
        wrapper.draggable = true;
        wrapper.dataset.index = index;

        const piece = document.createElement('div');
        piece.className = 'piece';
        piece.style.gridTemplateColumns = `repeat(${shape[0].length}, 30px)`;
        
        shape.forEach(row => {
            row.forEach(cell => {
                const cellEl = document.createElement('div');
                cellEl.className = 'piece-cell';
                if (cell) cellEl.classList.add('active');
                piece.appendChild(cellEl);
            });
        });

        wrapper.appendChild(piece);
        container.appendChild(wrapper);

        wrapper.addEventListener('dragstart', handleDragStart);
        wrapper.addEventListener('dragend', handleDragEnd);
    });

    checkGameOver();
}

function handleDragStart(e) {
    draggedPieceIndex = parseInt(e.target.closest('.piece-wrapper').dataset.index);
    draggedPiece = currentPieces[draggedPieceIndex];
    e.target.closest('.piece-wrapper').classList.add('dragging');
    
    const gridEl = document.getElementById('grid');
    gridEl.addEventListener('dragover', handleDragOver);
    gridEl.addEventListener('drop', handleDrop);
}

function handleDragEnd(e) {
    e.target.closest('.piece-wrapper').classList.remove('dragging');
    clearHighlights();
    
    const gridEl = document.getElementById('grid');
    gridEl.removeEventListener('dragover', handleDragOver);
    gridEl.removeEventListener('drop', handleDrop);
}

function handleDragOver(e) {
    e.preventDefault();
    const cell = e.target.closest('.cell');
    if (!cell) return;

    clearHighlights();
    
    const index = parseInt(cell.dataset.index);
    const row = Math.floor(index / GRID_SIZE);
    const col = index % GRID_SIZE;

    highlightPlacement(row, col, draggedPiece);
}

function handleDrop(e) {
    e.preventDefault();
    const cell = e.target.closest('.cell');
    if (!cell) return;

    const index = parseInt(cell.dataset.index);
    const row = Math.floor(index / GRID_SIZE);
    const col = index % GRID_SIZE;

    if (canPlacePiece(row, col, draggedPiece)) {
        placePiece(row, col, draggedPiece);
        currentPieces[draggedPieceIndex] = null;
        
        setTimeout(() => {
            clearLines();
            renderGrid();
            
            if (currentPieces.every(p => !p)) {
                generatePieces();
            } else {
                renderPieces();
            }
        }, 100);
    }
}

function highlightPlacement(row, col, piece) {
    const valid = canPlacePiece(row, col, piece);
    
    for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece[r].length; c++) {
            if (piece[r][c]) {
                const targetRow = row + r;
                const targetCol = col + c;
                if (targetRow >= 0 && targetRow < GRID_SIZE && targetCol >= 0 && targetCol < GRID_SIZE) {
                    const cellIndex = targetRow * GRID_SIZE + targetCol;
                    const cell = document.querySelector(`[data-index="${cellIndex}"]`);
                    if (cell) {
                        cell.classList.add(valid ? 'valid' : 'invalid');
                    }
                }
            }
        }
    }
}

function clearHighlights() {
    document.querySelectorAll('.cell').forEach(cell => {
        cell.classList.remove('valid', 'invalid', 'highlight');
    });
}

function canPlacePiece(row, col, piece) {
    for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece[r].length; c++) {
            if (piece[r][c]) {
                const targetRow = row + r;
                const targetCol = col + c;
                if (targetRow >= GRID_SIZE || targetCol >= GRID_SIZE || 
                    targetRow < 0 || targetCol < 0 || 
                    grid[targetRow][targetCol]) {
                    return false;
                }
            }
        }
    }
    return true;
}

function placePiece(row, col, piece) {
    let blocksPlaced = 0;
    for (let r = 0; r < piece.length; r++) {
        for (let c = 0; c < piece[r].length; c++) {
            if (piece[r][c]) {
                grid[row + r][col + c] = 1;
                blocksPlaced++;
            }
        }
    }
    score += blocksPlaced;
    updateScore();
    renderGrid();
}

function clearLines() {
    const rowsToClear = [];
    const colsToClear = [];

    for (let r = 0; r < GRID_SIZE; r++) {
        if (grid[r].every(cell => cell === 1)) {
            rowsToClear.push(r);
        }
    }

    for (let c = 0; c < GRID_SIZE; c++) {
        if (grid.every(row => row[c] === 1)) {
            colsToClear.push(c);
        }
    }

    if (rowsToClear.length === 0 && colsToClear.length === 0) return;

    const cellsToClear = new Set();
    rowsToClear.forEach(r => {
        for (let c = 0; c < GRID_SIZE; c++) {
            cellsToClear.add(r * GRID_SIZE + c);
        }
    });
    colsToClear.forEach(c => {
        for (let r = 0; r < GRID_SIZE; r++) {
            cellsToClear.add(r * GRID_SIZE + c);
        }
    });

    cellsToClear.forEach(index => {
        const cell = document.querySelector(`[data-index="${index}"]`);
        if (cell) cell.classList.add('removing');
    });

    setTimeout(() => {
        rowsToClear.forEach(r => {
            grid[r].fill(0);
        });
        colsToClear.forEach(c => {
            for (let r = 0; r < GRID_SIZE; r++) {
                grid[r][c] = 0;
            }
        });

        const bonus = cellsToClear.size * 10;
        score += bonus;
        updateScore();
        renderGrid();
    }, 300);
}

function updateScore() {
    document.getElementById('score').textContent = score;
    if (score > bestScore) {
        bestScore = score;
        document.getElementById('best').textContent = bestScore;
        localStorage.setItem('blockBlastBest', bestScore);
    }
}

function checkGameOver() {
    const hasValidMove = currentPieces.some(piece => {
        if (!piece) return false;
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                if (canPlacePiece(r, c, piece)) {
                    return true;
                }
            }
        }
        return false;
    });

    if (!hasValidMove && currentPieces.some(p => p)) {
        setTimeout(() => {
            document.getElementById('finalScore').textContent = score;
            document.getElementById('gameOver').classList.add('show');
        }, 500);
    } else {
        const wrappers = document.querySelectorAll('.piece-wrapper');
        wrappers.forEach((wrapper, index) => {
            const piece = currentPieces[index];
            if (piece) {
                let hasValidPosition = false;
                for (let r = 0; r < GRID_SIZE && !hasValidPosition; r++) {
                    for (let c = 0; c < GRID_SIZE && !hasValidPosition; c++) {
                        if (canPlacePiece(r, c, piece)) {
                            hasValidPosition = true;
                        }
                    }
                }
                if (!hasValidPosition) {
                    wrapper.classList.add('disabled');
                    wrapper.draggable = false;
                }
            }
        });
    }
}

function resetGame() {
    grid = Array(GRID_SIZE).fill().map(() => Array(GRID_SIZE).fill(0));
    score = 0;
    document.getElementById('gameOver').classList.remove('show');
    init();
}

init();