// Content script for Zip Solver (LinkedIn Zip puzzle)

(function() {
  'use strict';
  
  // Add a floating solve button on Zip puzzle pages
  function addFloatingButton() {
    const hasZip = document.querySelector('[data-cell-idx]') ||
                   document.querySelector('[data-testid^="cell-"]') ||
                   document.body.innerText.toLowerCase().includes('zip');
    
    if (!hasZip) return;
    if (document.getElementById('zip-solver-btn')) return;
    
    const btn = document.createElement('button');
    btn.id = 'zip-solver-btn';
    btn.innerHTML = '🔗 Solve Zip';
    btn.onclick = window.solveZipPuzzle;
    document.body.appendChild(btn);
  }
  
  // ===== MAIN SOLVE FUNCTION =====
  window.solveZipPuzzle = function() {
    console.log('=== Zip Solver Starting ===');
    
    // Find all cells
    let cells = document.querySelectorAll('[data-cell-idx]');
    if (cells.length === 0) {
      cells = document.querySelectorAll('[data-testid^="cell-"]');
    }
    
    if (cells.length === 0) {
      alert('Zip Solver: No puzzle cells found on this page.');
      return;
    }
    
    const totalCells = cells.length;
    const gridSize = Math.round(Math.sqrt(totalCells));
    console.log(`Grid size: ${gridSize}x${gridSize}, Total cells: ${totalCells}`);
    
    // Build grid data
    const cellMap = new Map();
    const numberPositions = new Map();
    const positionNumbers = new Map();
    
    // Store barrier info - barriers block movement BETWEEN cells
    const blockedMoves = new Set();
    
    cells.forEach((cell, index) => {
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
      
      // Check for number in this cell
      const text = cell.textContent.trim();
      const num = parseInt(text);
      if (!isNaN(num) && num > 0) {
        numberPositions.set(num, { row, col });
        positionNumbers.set(`${row}-${col}`, num);
        console.log(`Number ${num} at (${row}, ${col})`);
      }
      
      // Debug: log classes for barrier detection
      const classList = cell.className || '';
      const style = cell.getAttribute('style') || '';
      
      // Also examine computed styles
      const computedStyle = window.getComputedStyle(cell);
      const borderRight = computedStyle.borderRightWidth;
      const borderBottom = computedStyle.borderBottomWidth;
      const borderLeft = computedStyle.borderLeftWidth;
      const borderTop = computedStyle.borderTopWidth;
      
      // Log first few cells for debugging
      if (index < 3) {
        console.log(`Cell ${cellIndex} at (${row},${col}):`, {
          classList,
          borderRight,
          borderBottom,
          borderLeft, 
          borderTop
        });
      }
      
      // Check for barriers via computed border styles (thick borders = walls)
      const thickBorder = 3; // Threshold for barrier detection
      
      if (parseFloat(borderRight) > thickBorder && col < gridSize - 1) {
        blockedMoves.add(`${row}-${col}-${row}-${col+1}`);
        blockedMoves.add(`${row}-${col+1}-${row}-${col}`);
        console.log(`Barrier (border): between (${row},${col}) and (${row},${col+1})`);
      }
      if (parseFloat(borderBottom) > thickBorder && row < gridSize - 1) {
        blockedMoves.add(`${row}-${col}-${row+1}-${col}`);
        blockedMoves.add(`${row+1}-${col}-${row}-${col}`);
        console.log(`Barrier (border): between (${row},${col}) and (${row+1},${col})`);
      }
      if (parseFloat(borderLeft) > thickBorder && col > 0) {
        blockedMoves.add(`${row}-${col}-${row}-${col-1}`);
        blockedMoves.add(`${row}-${col-1}-${row}-${col}`);
        console.log(`Barrier (border): between (${row},${col}) and (${row},${col-1})`);
      }
      if (parseFloat(borderTop) > thickBorder && row > 0) {
        blockedMoves.add(`${row}-${col}-${row-1}-${col}`);
        blockedMoves.add(`${row-1}-${col}-${row}-${col}`);
        console.log(`Barrier (border): between (${row},${col}) and (${row-1},${col})`);
      }
      
      // Also check class-based barrier patterns
      if (/wall[-_]?right|right[-_]?wall/i.test(classList) && col < gridSize - 1) {
        blockedMoves.add(`${row}-${col}-${row}-${col+1}`);
        blockedMoves.add(`${row}-${col+1}-${row}-${col}`);
      }
      if (/wall[-_]?bottom|bottom[-_]?wall/i.test(classList) && row < gridSize - 1) {
        blockedMoves.add(`${row}-${col}-${row+1}-${col}`);
        blockedMoves.add(`${row+1}-${col}-${row}-${col}`);
      }
      if (/wall[-_]?left|left[-_]?wall/i.test(classList) && col > 0) {
        blockedMoves.add(`${row}-${col}-${row}-${col-1}`);
        blockedMoves.add(`${row}-${col-1}-${row}-${col}`);
      }
      if (/wall[-_]?top|top[-_]?wall/i.test(classList) && row > 0) {
        blockedMoves.add(`${row}-${col}-${row-1}-${col}`);
        blockedMoves.add(`${row-1}-${col}-${row}-${col}`);
      }
    });
    
    console.log(`Total blocked moves detected: ${blockedMoves.size}`);
    
    // Get ordered checkpoints
    const maxNumber = Math.max(...numberPositions.keys());
    const checkpoints = [];
    for (let i = 1; i <= maxNumber; i++) {
      if (numberPositions.has(i)) {
        checkpoints.push({ ...numberPositions.get(i), num: i });
      }
    }
    
    console.log(`Found ${checkpoints.length} checkpoints, max number: ${maxNumber}`);
    
    // Check if move is valid
    function canMove(fromRow, fromCol, toRow, toCol) {
      if (toRow < 0 || toRow >= gridSize || toCol < 0 || toCol >= gridSize) {
        return false;
      }
      
      const moveKey = `${fromRow}-${fromCol}-${toRow}-${toCol}`;
      if (blockedMoves.has(moveKey)) {
        return false;
      }
      
      return true;
    }
    
    // Solve using backtracking with checkpoint ordering
    function solve(path, visited, nextCheckpointIdx) {
      const current = path[path.length - 1];
      const { row, col } = current;
      
      // FIRST: Check if current cell is the next checkpoint and update index
      let currentCheckpointIdx = nextCheckpointIdx;
      if (currentCheckpointIdx < checkpoints.length) {
        const nextCP = checkpoints[currentCheckpointIdx];
        if (row === nextCP.row && col === nextCP.col) {
          currentCheckpointIdx++;
        }
      }
      
      // THEN: Check terminal condition with UPDATED index
      if (path.length === totalCells) {
        const success = currentCheckpointIdx >= checkpoints.length;
        if (success) console.log('Found complete path!');
        return success;
      }
      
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
        
        if (visited.has(key)) continue;
        if (!canMove(row, col, newRow, newCol)) continue;
        
        // Check checkpoint ordering - if target is a numbered cell, it must be the next checkpoint
        const cellNumber = positionNumbers.get(key);
        if (cellNumber !== undefined) {
          const expectedNext = currentCheckpointIdx < checkpoints.length ? 
                               checkpoints[currentCheckpointIdx].num : null;
          
          if (cellNumber !== expectedNext) {
            continue; // Can't visit this checkpoint out of order
          }
        }
        
        visited.add(key);
        path.push({ row: newRow, col: newCol });
        
        if (solve(path, visited, currentCheckpointIdx)) {
          return true;
        }
        
        path.pop();
        visited.delete(key);
      }
      
      return false;
    }
    
    // Start from cell 1
    const start = numberPositions.get(1);
    if (!start) {
      alert('Zip Solver: Could not find starting cell (1).');
      return;
    }
    
    console.log('Starting solve from:', start);
    
    const path = [{ row: start.row, col: start.col }];
    const visited = new Set([`${start.row}-${start.col}`]);
    
    // First try with detected barriers
    let solved = solve(path, visited, 1);
    
    // If no solution with barriers, try without (barriers might not be detected correctly)
    if (!solved && blockedMoves.size > 0) {
      console.log('No solution with barriers, trying without...');
      blockedMoves.clear();
      path.length = 0;
      path.push({ row: start.row, col: start.col });
      visited.clear();
      visited.add(`${start.row}-${start.col}`);
      solved = solve(path, visited, 1);
    }
    
    if (!solved) {
      alert('Zip Solver: Could not find a valid solution. Try solving manually.');
      return;
    }
    
    console.log('Solution found! Path length:', path.length);
    console.log('Path:', path.map(p => `(${p.row},${p.col})`).join(' -> '));
    
    // Apply solution by clicking each cell
    applyPathWithClicks(path, cellMap);
  };
  
  // Apply path by clicking each cell individually
  function applyPathWithClicks(path, cellMap) {
    if (path.length === 0) return;
    
    let cellIndex = 0;
    
    function clickNextCell() {
      if (cellIndex >= path.length) {
        console.log('All cells clicked! Done.');
        return;
      }
      
      const { row, col } = path[cellIndex];
      const cell = cellMap.get(`${row}-${col}`);
      
      if (cell) {
        const rect = cell.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        // Fire all mouse/pointer events for maximum compatibility
        const events = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'];
        
        events.forEach(eventType => {
          const isPointer = eventType.startsWith('pointer');
          const EventClass = isPointer ? PointerEvent : MouseEvent;
          
          const event = new EventClass(eventType, {
            bubbles: true,
            cancelable: true,
            view: window,
            clientX: centerX,
            clientY: centerY,
            pointerId: isPointer ? 1 : undefined,
            pointerType: isPointer ? 'mouse' : undefined,
            isPrimary: isPointer ? true : undefined,
            button: 0,
            buttons: eventType.includes('down') ? 1 : 0
          });
          cell.dispatchEvent(event);
        });
        
        console.log(`Clicked cell (${row}, ${col}) - step ${cellIndex + 1}/${path.length}`);
      } else {
        console.error(`Cell not found at (${row}, ${col})`);
      }
      
      cellIndex++;
      setTimeout(clickNextCell, 80);
    }
    
    clickNextCell();
  }
  
  // Initialize
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addFloatingButton);
  } else {
    addFloatingButton();
  }
  
  let checkCount = 0;
  const checkInterval = setInterval(() => {
    addFloatingButton();
    checkCount++;
    if (checkCount > 20) clearInterval(checkInterval);
  }, 1000);
  
  let lastUrl = location.href;
  new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      checkCount = 0;
      setTimeout(addFloatingButton, 500);
    }
  }).observe(document, { subtree: true, childList: true });
  
})();
