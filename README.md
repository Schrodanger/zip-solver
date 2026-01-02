# Zip Puzzle Solver - Browser Extension

A Chrome/Edge extension that automatically solves LinkedIn's Zip puzzle game.

## 🎮 Game Rules

The Zip puzzle follows these rules:
1. **Connect the dots in order** - Start from 1, go to 2, then 3, etc.
2. **Fill every cell** - Your path must visit every cell exactly once
3. **No crossing barriers** - Some cells have walls you cannot cross
4. **Only horizontal/vertical moves** - No diagonal movement allowed

## 🚀 Installation

### Chrome/Edge (Developer Mode)
1. Download or clone this repository
2. Open Chrome/Edge and go to `chrome://extensions/` or `edge://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the `zip-solver` folder
6. The extension icon should appear in your toolbar

## 📖 How to Use

### Method 1: Popup Button
1. Navigate to the LinkedIn Zip puzzle
2. Click the extension icon in your toolbar
3. Click "📖 Read Puzzle" to verify the puzzle is detected
4. Click "🔗 Solve & Fill" to automatically solve the puzzle

### Method 2: Floating Button
1. Navigate to the LinkedIn Zip puzzle
2. A floating "🔗 Solve Zip" button will appear in the bottom-right corner
3. Click the button to solve the puzzle

## 🧩 Algorithm

The solver uses a **backtracking algorithm** to find a Hamiltonian path:

1. **Parse the grid** - Find all numbered cells and barriers
2. **Start from cell 1** - Begin the path at the starting point
3. **Explore all directions** - Try up, down, left, right moves
4. **Check constraints**:
   - Don't revisit cells
   - Don't cross barriers
   - Visit numbered checkpoints in order
5. **Backtrack if stuck** - Undo moves and try alternative paths
6. **Success when** - All cells visited and all checkpoints hit in order

## 🔧 Technical Details

- **Manifest Version**: 3
- **Permissions**: activeTab, scripting
- **Content Scripts**: Automatically injected on all pages
- **Framework**: Vanilla JavaScript

## 📁 Files

```
zip-solver/
├── manifest.json      # Extension configuration
├── popup.html         # Popup UI
├── popup.js           # Popup logic
├── content.js         # Main solver (injected into pages)
├── content.css        # Floating button styles
├── icon16.png         # Small icon
├── icon48.png         # Medium icon
├── icon128.png        # Large icon
└── README.md          # This file
```

## 🤝 Contributing

Feel free to submit issues and pull requests!

## 📜 License

MIT License - Feel free to use and modify!
