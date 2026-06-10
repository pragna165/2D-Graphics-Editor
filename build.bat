@echo off
echo ===================================================
echo             Graphics Editor Build Script
echo ===================================================

:: Check for GCC
where gcc >nul 2>nul
if %ERRORLEVEL% neq 0 goto check_clang
echo [OK] Found GCC. Compiling...
gcc -Wall -O2 main.c graphics_editor.c -o graphics_editor.exe
if %ERRORLEVEL% neq 0 goto build_fail
gcc -Wall -O2 test_editor.c graphics_editor.c -o test_editor.exe
if %ERRORLEVEL% neq 0 goto build_fail
goto build_success

:check_clang
where clang >nul 2>nul
if %ERRORLEVEL% neq 0 goto check_msvc
echo [OK] Found Clang. Compiling...
clang -Wall -O2 main.c graphics_editor.c -o graphics_editor.exe
if %ERRORLEVEL% neq 0 goto build_fail
clang -Wall -O2 test_editor.c graphics_editor.c -o test_editor.exe
if %ERRORLEVEL% neq 0 goto build_fail
goto build_success

:check_msvc
where cl >nul 2>nul
if %ERRORLEVEL% neq 0 goto search_vs
echo [OK] Found MSVC (cl). Compiling...
cl /W4 /O2 main.c graphics_editor.c /Fe:graphics_editor.exe
if %ERRORLEVEL% neq 0 goto build_fail
cl /W4 /O2 test_editor.c graphics_editor.c /Fe:test_editor.exe
if %ERRORLEVEL% neq 0 goto build_fail
goto build_success

:search_vs
echo [INFO] GCC, Clang, or MSVC not in PATH. Searching Visual Studio...
set "VS_PATH="
if exist "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat" (
    set "VS_PATH=C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat"
) else if exist "C:\Program Files (x86)\Microsoft Visual Studio\2019\Community\VC\Auxiliary\Build\vcvars64.bat" (
    set "VS_PATH=C:\Program Files (x86)\Microsoft Visual Studio\2019\Community\VC\Auxiliary\Build\vcvars64.bat"
) else if exist "C:\Program Files\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat" (
    set "VS_PATH=C:\Program Files\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
)

if "%VS_PATH%"=="" goto no_compiler
echo [OK] Found Visual Studio Environment Setup script at:
echo "%VS_PATH%"
call "%VS_PATH%"
cl /W4 /O2 main.c graphics_editor.c /Fe:graphics_editor.exe
if %ERRORLEVEL% neq 0 goto build_fail
cl /W4 /O2 test_editor.c graphics_editor.c /Fe:test_editor.exe
if %ERRORLEVEL% neq 0 goto build_fail
goto build_success

:no_compiler
echo [ERROR] No C compiler (gcc, clang, cl) was found.
echo Please ensure you have a C compiler installed and added to your system PATH:
echo.
echo Option 1: Install MSYS2 (for GCC) from https://www.msys2.org/
echo Option 2: Install Visual Studio with "Desktop development with C++" workload.
echo Option 3: Run this script from the "Developer Command Prompt for VS".
echo.
exit /b 1

:build_fail
echo [ERROR] Compilation failed.
exit /b 1

:build_success
echo ===================================================
echo Build completed successfully!
echo Run "graphics_editor.exe" to start the editor.
echo Run "test_editor.exe" to run automated tests.
echo ===================================================
exit /b 0
