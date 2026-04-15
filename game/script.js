const boardElement = document.getElementById("board");
const turnText = document.getElementById("turnText");
const messageText = document.getElementById("messageText");
const scoreText = document.getElementById("scoreText");
const restartButton = document.getElementById("restartButton");

const BOARD_SIZE = 8;
const POWER_TILES = new Set(["2,3", "3,2", "4,5", "5,4"]);

let board = [];
let currentPlayer = "red";
let selectedPiece = null;
let validMoves = [];
let winner = null;
let bonusMoveActive = false;

function createInitialBoard() {
  const newBoard = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));

  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if ((row + col) % 2 === 1) {
        newBoard[row][col] = { color: "blue", king: false };
      }
    }
  }

  for (let row = 5; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if ((row + col) % 2 === 1) {
        newBoard[row][col] = { color: "red", king: false };
      }
    }
  }

  return newBoard;
}

function resetGame() {
  board = createInitialBoard();
  currentPlayer = "red";
  selectedPiece = null;
  validMoves = [];
  winner = null;
  bonusMoveActive = false;
  render();
  setMessage("Select a red piece to begin.");
}

function isInsideBoard(row, col) {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

function isPowerTile(row, col) {
  return POWER_TILES.has(`${row},${col}`);
}

function getDirections(piece) {
  if (piece.king) {
    return [[1, -1], [1, 1], [-1, -1], [-1, 1]];
  }

  return piece.color === "red"
    ? [[-1, -1], [-1, 1]]
    : [[1, -1], [1, 1]];
}

function getAllCapturePieces(player) {
  const capturePieces = [];

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const piece = board[row][col];
      if (piece && piece.color === player) {
        const moves = getValidMoves(row, col, true);
        if (moves.some((move) => move.capture)) {
          capturePieces.push({ row, col });
        }
      }
    }
  }

  return capturePieces;
}

function getValidMoves(row, col, captureOnly = false) {
  const piece = board[row][col];
  if (!piece) return [];

  const moves = [];
  const directions = getDirections(piece);

  directions.forEach(([dRow, dCol]) => {
    const nextRow = row + dRow;
    const nextCol = col + dCol;

    if (isInsideBoard(nextRow, nextCol) && !board[nextRow][nextCol] && !captureOnly) {
      moves.push({ row: nextRow, col: nextCol, capture: null });
    }

    const jumpRow = row + dRow * 2;
    const jumpCol = col + dCol * 2;

    if (!isInsideBoard(jumpRow, jumpCol)) return;

    const middlePiece = board[nextRow]?.[nextCol];
    const landingSpot = board[jumpRow][jumpCol];

    if (middlePiece && middlePiece.color !== piece.color && !landingSpot) {
      moves.push({
        row: jumpRow,
        col: jumpCol,
        capture: { row: nextRow, col: nextCol },
      });
    }
  });

  return moves;
}

function getPlayerPieces(player) {
  const pieces = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const piece = board[row][col];
      if (piece && piece.color === player) {
        pieces.push({ row, col, piece });
      }
    }
  }
  return pieces;
}

function hasAnyMove(player) {
  const capturePieces = getAllCapturePieces(player);
  if (capturePieces.length > 0) return true;

  return getPlayerPieces(player).some(({ row, col }) => getValidMoves(row, col).length > 0);
}

function setMessage(text) {
  messageText.textContent = text;
}

function crownIfNeeded(row, col) {
  const piece = board[row][col];
  if (!piece || piece.king) return false;

  if ((piece.color === "red" && row === 0) || (piece.color === "blue" && row === BOARD_SIZE - 1)) {
    piece.king = true;
    return true;
  }

  return false;
}

function selectPiece(row, col) {
  if (winner) return;

  const piece = board[row][col];
  if (!piece || piece.color !== currentPlayer) return;

  if (bonusMoveActive) {
    if (!selectedPiece || selectedPiece.row !== row || selectedPiece.col !== col) {
      setMessage("Use the same piece for the bonus move.");
      return;
    }

    const moves = getValidMoves(row, col, false);
    if (moves.length === 0) {
      endTurn();
      return;
    }

    validMoves = moves;
    setMessage("Take your bonus move with the same piece.");
    render();
    return;
  }

  const forcedCapturePieces = getAllCapturePieces(currentPlayer);
  const mustCapture = forcedCapturePieces.length > 0;

  if (mustCapture && !forcedCapturePieces.some((p) => p.row === row && p.col === col)) {
    setMessage("A capture is available. You must use a jumping move.");
    return;
  }

  const moves = getValidMoves(row, col, mustCapture);
  if (moves.length === 0) {
    setMessage("That piece has no legal moves.");
    return;
  }

  selectedPiece = { row, col };
  validMoves = moves;
  setMessage(mustCapture ? "Choose a highlighted jump." : "Choose a highlighted square.");
  render();
}

function endTurn() {
  selectedPiece = null;
  validMoves = [];
  bonusMoveActive = false;
  currentPlayer = currentPlayer === "red" ? "blue" : "red";

  const opponentPieces = getPlayerPieces(currentPlayer);
  if (opponentPieces.length === 0 || !hasAnyMove(currentPlayer)) {
    winner = currentPlayer === "red" ? "Blue" : "Red";
    setMessage(`${winner} wins the game.`);
  } else {
    setMessage(`It is now ${currentPlayer === "red" ? "Red" : "Blue"}'s turn.`);
  }

  render();
}

function moveSelectedPiece(targetRow, targetCol) {
  if (!selectedPiece || winner) return;

  const move = validMoves.find((option) => option.row === targetRow && option.col === targetCol);
  if (!move) return;

  const movingPiece = board[selectedPiece.row][selectedPiece.col];
  board[targetRow][targetCol] = movingPiece;
  board[selectedPiece.row][selectedPiece.col] = null;

  const crowned = crownIfNeeded(targetRow, targetCol);

  if (move.capture) {
    board[move.capture.row][move.capture.col] = null;
    const chainMoves = getValidMoves(targetRow, targetCol, true);

    if (chainMoves.length > 0) {
      selectedPiece = { row: targetRow, col: targetCol };
      validMoves = chainMoves;
      bonusMoveActive = false;
      setMessage(crowned
        ? "King created. Continue jumping if possible."
        : "Nice jump. Continue jumping with the same piece.");
      render();
      return;
    }

    if (crowned) {
      setMessage(`${currentPlayer === "red" ? "Red" : "Blue"} made a king.`);
    }

    endTurn();
    return;
  }

  if (isPowerTile(targetRow, targetCol)) {
    const bonusMoves = getValidMoves(targetRow, targetCol, false);
    if (bonusMoves.length > 0) {
      selectedPiece = { row: targetRow, col: targetCol };
      validMoves = bonusMoves;
      bonusMoveActive = true;
      setMessage("Bonus move earned. Move the same piece again.");
      render();
      return;
    }
  }

  if (crowned) {
    setMessage(`${currentPlayer === "red" ? "Red" : "Blue"} made a king.`);
  }

  endTurn();
}

function getPieceCounts() {
  let red = 0;
  let blue = 0;

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const piece = board[row][col];
      if (piece?.color === "red") red += 1;
      if (piece?.color === "blue") blue += 1;
    }
  }

  return { red, blue };
}

function render() {
  boardElement.innerHTML = "";

  const counts = getPieceCounts();
  turnText.textContent = `Turn: ${winner ? `${winner} won` : currentPlayer === "red" ? "Red" : "Blue"}`;
  scoreText.textContent = `Red: ${counts.red} pieces | Blue: ${counts.blue} pieces`;

  const forcedCapturePieces = winner || bonusMoveActive ? [] : getAllCapturePieces(currentPlayer);

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      const square = document.createElement("button");
      square.className = `square ${(row + col) % 2 === 0 ? "light" : "dark"}`;
      if (isPowerTile(row, col)) {
        square.classList.add("power");
      }
      square.type = "button";
      square.setAttribute("aria-label", `Square ${row + 1}-${col + 1}`);

      const isValid = validMoves.some((move) => move.row === row && move.col === col);
      const isSelectable = forcedCapturePieces.some((p) => p.row === row && p.col === col);

      if (isValid) {
        square.classList.add("valid");
        const marker = document.createElement("div");
        marker.className = "move-marker";
        square.appendChild(marker);
      }

      if (isSelectable) {
        square.classList.add("selectable");
      }

      square.addEventListener("click", () => {
        if (isValid) {
          moveSelectedPiece(row, col);
          return;
        }

        if (board[row][col]?.color === currentPlayer) {
          selectPiece(row, col);
        }
      });

      const piece = board[row][col];
      if (piece) {
        const pieceElement = document.createElement("div");
        pieceElement.className = `piece ${piece.color} ${piece.king ? "king" : ""}`;

        if (selectedPiece && selectedPiece.row === row && selectedPiece.col === col) {
          pieceElement.classList.add("selected");
        }

        pieceElement.addEventListener("click", (event) => {
          event.stopPropagation();
          if (piece.color === currentPlayer) {
            selectPiece(row, col);
          }
        });

        square.appendChild(pieceElement);
      }

      boardElement.appendChild(square);
    }
  }
}

restartButton.addEventListener("click", resetGame);
resetGame();
