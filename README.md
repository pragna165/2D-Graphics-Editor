# 2D Graphics Editor in C

A menu-driven 2D Graphics Editor written in C that uses a 2D character array as a drawing canvas. The canvas is initially filled with `_` (underscore), and graphical objects are drawn using `*` (asterisk).

## Features

- **Dynamic Vector-Raster Render Engine**: Keeps track of individual shapes so they can be modified, deleted, or listed dynamically.
- **Ruler Layout grid**: Interactive grid ruler displaying 0-indexed column numbers (both tens and units digits) and row numbers for precise coordinates entry.
- **Robust Coordinate Input Validation**: Checks bounds and filters invalid user inputs to prevent crashes.
- **Automated Verification Harness**: Compiles an independent test binary `test_editor.exe` to run coordinate and drawing correctness assertions.

### Supported Shapes
1. **Line**: Draws a line between two coordinates $(x1, y1)$ and $(x2, y2)$ using **Bresenham's Line Algorithm**.
2. **Rectangle**: Draws a rectangle outline of arbitrary width and height starting from top-left $(x, y)$.
3. **Circle**: Draws a circle outline around center $(cx, cy)$ with radius $r$ using the **Midpoint Circle Algorithm**.
4. **Triangle**: Draws a triangle connecting three arbitrary vertex coordinates.

---

## File Structure

- [graphics_editor.h](file:///C:/Users/pragna/.gemini/antigravity/scratch/graphics_editor/graphics_editor.h): Struct definitions, canvas configurations, and drawing function prototypes.
- [graphics_editor.c](file:///C:/Users/pragna/.gemini/antigravity/scratch/graphics_editor/graphics_editor.c): Mathematical implementation of Bresenham's line and circle rasterization algorithms.
- [main.c](file:///C:/Users/pragna/.gemini/antigravity/scratch/graphics_editor/main.c): Main loop, terminal-menu logic, user-input validation, and shape array management.
- [test_editor.c](file:///C:/Users/pragna/.gemini/antigravity/scratch/graphics_editor/test_editor.c): Programmatic validation tests for canvas rendering.
- [build.bat](file:///C:/Users/pragna/.gemini/antigravity/scratch/graphics_editor/build.bat): Multi-compiler script that compiles files on Windows using `gcc`, `clang`, or MSVC.

---

## How to Compile and Run

### 1. Automatic Compilation (Recommended)
Open a terminal in the project directory and run the helper batch script:
```cmd
build.bat
```
It will automatically search for **GCC**, **Clang**, or **MSVC (cl)** compilers and compile:
- `graphics_editor.exe`: The primary editor application.
- `test_editor.exe`: Automated test executable.

### 2. Manual Compilation
If compiling manually, run:
```cmd
gcc -Wall -O2 main.c graphics_editor.c -o graphics_editor.exe
gcc -Wall -O2 test_editor.c graphics_editor.c -o test_editor.exe
```

### 3. Run the Applications
To launch the graphics editor:
```cmd
graphics_editor.exe
```
To run the automated test suite:
```cmd
test_editor.exe
```

---
## Technologies Used
- C Programming Language
- HTML
- CSS
- JavaScript
- GCC Compiler
- Windows Batch Script

## Setting up GitHub Repository (Assignment Requirement)

To submit this assignment to Moodle, you must create a GitHub repository. Follow these steps:

1. **Create a new repository on GitHub**:
   - Go to [GitHub New Repository](https://github.com/new).
   - Enter a name (e.g. `2d-graphics-editor-c`), keep it Public/Private as per course guidelines, and click **Create repository** (do NOT initialize with a README, license, or `.gitignore` since they are provided).

2. **Initialize Git locally and push the code**:
   Open a terminal in this project folder (`C:\Users\pragna\.gemini\antigravity\scratch\graphics_editor`) and run:
   ```cmd
   git init
   git add .
   git commit -m "Initial commit: 2D Graphics Editor core implementation"
   git branch -M main
   git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/<YOUR_REPO_NAME>.git
   git push -u origin main
   ```
   *(Replace `<YOUR_GITHUB_USERNAME>` and `<YOUR_REPO_NAME>` with your actual details).*


4. **Daily Pushes**:
   Remember to make changes and push daily:
   ```cmd
   git add .
   git commit -m "Update: description of changes"
   git push
   ```

5. **Submission**:
   Copy the URL of your GitHub repository (e.g. `https://github.com/<YOUR_GITHUB_USERNAME>/<YOUR_REPO_NAME>`) and paste it in the online text submission box on Moodle.
