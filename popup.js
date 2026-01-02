// Popup script for LinkedIn Zip Solver

document.getElementById('readBtn').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.className = 'status info';
  status.textContent = 'Reading puzzle...';
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: readPuzzle
    });
    
    if (result[0].result) {
      const data = result[0].result;
      if (data.success) {
        status.className = 'status success';
        status.textContent = `✓ Found ${data.gridSize}x${data.gridSize} grid with ${data.numberedCells} numbered cells (1-${data.maxNumber})`;
      } else {
        status.className = 'status error';
        status.textContent = data.message || 'Could not read puzzle';
      }
    }
  } catch (error) {
    status.className = 'status error';
    status.textContent = 'Error: Make sure you are on LinkedIn Zip page';
    console.error(error);
  }
});

document.getElementById('solveBtn').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.className = 'status info';
  status.textContent = 'Solving puzzle...';
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    const result = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: solvePuzzle
    });
    
    if (result[0].result) {
      const data = result[0].result;
      if (data.success) {
        status.className = 'status success';
        status.textContent = '✓ Puzzle solved! Check the page.';
      } else {
        status.className = 'status error';
        status.textContent = data.message || 'Could not solve puzzle';
      }
    }
  } catch (error) {
    status.className = 'status error';
    status.textContent = 'Error: ' + error.message;
    console.error(error);
  }
});

// Function to read the puzzle state from LinkedIn
function readPuzzle() {
  try {
    // Find all cells
    let cells = document.querySelectorAll('[data-cell-idx]');
    if (cells.length === 0) {
      cells = document.querySelectorAll('[data-testid^="cell-"]');
    }
    
    if (cells.length === 0) {
      return { success: false, message: 'No puzzle cells found on this page' };
    }
    
    const gridSize = Math.round(Math.sqrt(cells.length));
    
    // Find numbered cells
    let numberedCells = 0;
    let maxNumber = 0;
    
    cells.forEach(cell => {
      const text = cell.textContent.trim();
      const num = parseInt(text);
      if (!isNaN(num) && num > 0) {
        numberedCells++;
        maxNumber = Math.max(maxNumber, num);
      }
    });
    
    return {
      success: true,
      gridSize: gridSize,
      numberedCells: numberedCells,
      maxNumber: maxNumber,
      totalCells: cells.length
    };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

// Function to solve and fill the puzzle
function solvePuzzle() {
  try {
    console.log('=== Zip Solver Starting ===');
    
    // Find all cells
    let cells = document.querySelectorAll('[data-cell-idx]');
    if (cells.length === 0) {
      cells = document.querySelectorAll('[data-testid^="cell-"]');
    }
    
    if (cells.length === 0) {
      return { success: false, message: 'No puzzle cells found' };
    }
    
    const totalCells = cells.length;
    const gridSize = Math.round(Math.sqrt(totalCells));
    console.log(`Grid size: ${gridSize}x${gridSize}, Total cells: ${totalCells}`);
    
    // Build grid data
    const cellMap = new Map(); // "row-col" -> cell element
    const numberPositions = new Map(); // number -> {row, col}
    const barriers = {
      horizontal: new Set(), // "row-col" means barrier between (row,col) and (row+1,col)
      vertical: new Set()    // "row-col" means barrier between (row,col) and (row,col+1)
    };
    
    cells.forEach((cell, index) => {
      // Get cell index
      let cellIndex = index;
      const cellIdx = cell.getAttribute('data-cell-idx');
      if (cellIdx !== null) {
        cellIndex = parseInt(cellIdx);
      } else {
        const testId = cell.getAttribute('data-testid');
        if (testId) {
          const match = testId.match(/cell-(\d+)$/);
          if (match) cellIndex = parseInt(match[1]);
        }
      }
      
      const row = Math.floor(cellIndex / gridSize);
      const col = cellIndex % gridSize;
      cellMap.set(`${row}-${col}`, cell);
      
      // Check for number
      const text = cell.textContent.trim();
      const num = parseInt(text);
      if (!isNaN(num) && num > 0) {
        numberPositions.set(num, { row, col });
        console.log(`Number ${num} at (${row}, ${col})`);
      }
      
      // Check for barriers/walls
      const classList = cell.className || '';
      const hasWallRight = classList.includes('wall-right') || classList.includes('border-right');
      const hasWallBottom = classList.includes('wall-bottom') || classList.includes('border-bottom');
      
      // Also check computed styles or specific barrier elements
      const style = window.getComputedStyle(cell);
      const borderRight = style.borderRightWidth;
      const borderBottom = style.borderBottomWidth;
      
      if (hasWallRight || (borderRight && parseInt(borderRight) > 2)) {
        barriers.vertical.add(`${row}-${col}`);
        console.log(`Vertical barrier after (${row}, ${col})`);
      }
      if (hasWallBottom || (borderBottom && parseInt(borderBottom) > 2)) {
        barriers.horizontal.add(`${row}-${col}`);
        console.log(`Horizontal barrier after (${row}, ${col})`);
      }
    });
    
    // Get ordered checkpoints
    const maxNumber = Math.max(...numberPositions.keys());
    const checkpoints = [];
    for (let i = 1; i <= maxNumber; i++) {
      if (numberPositions.has(i)) {
        checkpoints.push(numberPositions.get(i));
      }
    }
    
    console.log(`Found ${checkpoints.length} checkpoints, max number: ${maxNumber}`);
    console.log('Checkpoints:', checkpoints);
    
    // Check if move is valid (no barrier between cells)
    function canMove(fromRow, fromCol, toRow, toCol) {
      // Check bounds
      if (toRow < 0 || toRow >= gridSize || toCol < 0 || toCol >= gridSize) {
        return false;
      }
      
      // Check for barriers
      if (fromRow === toRow) {
        // Horizontal move
        if (fromCol < toCol) {
          // Moving right
          return !barriers.vertical.has(`${fromRow}-${fromCol}`);
        } else {
          // Moving left
          return !barriers.vertical.has(`${toRow}-${toCol}`);
        }
      } else if (fromCol === toCol) {
        // Vertical move
        if (fromRow < toRow) {
          // Moving down
          return !barriers.horizontal.has(`${fromRow}-${fromCol}`);
        } else {
          // Moving up
          return !barriers.horizontal.has(`${toRow}-${toCol}`);
        }
      }
      
      return false; // Diagonal moves not allowed
    }
    
    // Solve using backtracking
    function solve(path, visited, nextCheckpointIdx) {
      const current = path[path.length - 1];
      const { row, col } = current;
      
      // Check if we've visited all cells
      if (path.length === totalCells) {
        // Make sure we've hit all checkpoints
        return nextCheckpointIdx >= checkpoints.length;
      }
      
      // Check if we need to hit a checkpoint
      if (nextCheckpointIdx < checkpoints.length) {
        const nextCP = checkpoints[nextCheckpointIdx];
        // If current cell is the next checkpoint, advance checkpoint index
        if (row === nextCP.row && col === nextCP.col) {
          nextCheckpointIdx++;
        }
      }
      
      // Try all 4 directions
      const directions = [
        { dr: -1, dc: 0 }, // up
        { dr: 1, dc: 0 },  // down
        { dr: 0, dc: -1 }, // left
        { dr: 0, dc: 1 }   // right
      ];
      
      for (const { dr, dc } of directions) {
        const newRow = row + dr;
        const newCol = col + dc;
        const key = `${newRow}-${newCol}`;
        
        if (!visited.has(key) && canMove(row, col, newRow, newCol)) {
          // Check if this move would skip a checkpoint
          if (nextCheckpointIdx < checkpoints.length) {
            const nextCP = checkpoints[nextCheckpointIdx];
            // If the next cell is not the checkpoint, but we're about to pass it somehow
            // This is handled by the checkpoint check above
          }
          
          visited.add(key);
          path.push({ row: newRow, col: newCol });
          
          if (solve(path, visited, nextCheckpointIdx)) {
            return true;
          }
          
          path.pop();
          visited.delete(key);
        }
      }
      
      return false;
    }
    
    // Start from cell 1
    const start = numberPositions.get(1);
    if (!start) {
      return { success: false, message: 'Could not find starting cell (1)' };
    }
    
    const path = [start];
    const visited = new Set([`${start.row}-${start.col}`]);
    
    console.log('Starting solve from:', start);
    
    if (!solve(path, visited, 1)) { // Start with checkpoint index 1 (looking for checkpoint 2)
      return { success: false, message: 'No solution found' };
    }
    
    console.log('Solution found! Path length:', path.length);
    console.log('Path:', path);
    
    // Helper function to simulate click
    function simulateClick(element) {
      const rect = element.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      ['mousedown', 'mouseup', 'click'].forEach(eventType => {
        const event = new MouseEvent(eventType, {
          bubbles: true,
          cancelable: true,
          view: window,
          clientX: centerX,
          clientY: centerY
        });
        element.dispatchEvent(event);
      });
    }
    
    // Apply solution by clicking cells in order
    let clickIndex = 0;
    
    function clickNextCell() {
      if (clickIndex >= path.length) {
        console.log('All cells clicked!');
        return;
      }
      
      const { row, col } = path[clickIndex];
      const cell = cellMap.get(`${row}-${col}`);
      
      if (cell) {
        console.log(`Clicking cell (${row}, ${col})`);
        simulateClick(cell);
      }
      
      clickIndex++;
      setTimeout(clickNextCell, 100);
    }
    
    clickNextCell();
    
    return { success: true, message: 'Puzzle solved!' };
  } catch (error) {
    console.error('Solver error:', error);
    return { success: false, message: error.message };
  }
}
