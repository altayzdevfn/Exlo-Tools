@echo off
REM Exlo Tools installer for Windows — double-click to run
echo Installing Exlo Tools...
for %%v in (9 10 11 12 13) do reg add "HKCU\Software\Adobe\CSXS.%%v" /v PlayerDebugMode /t REG_SZ /d 1 /f >nul
set "DEST=%APPDATA%\Adobe\CEP\extensions\ExloTools"
if exist "%DEST%" rmdir /s /q "%DEST%"
mkdir "%DEST%"
for %%d in (CSXS css js jsx assets icons) do xcopy "%~dp0%%d" "%DEST%\%%d\" /e /i /q /y >nul
copy "%~dp0index.html" "%DEST%\" >nul
copy "%~dp0.debug" "%DEST%\" >nul
echo Done! Restart After Effects, then open Window ^> Extensions ^> Exlo Tools.
pause
