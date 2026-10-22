@echo off
rem DENOOR - isletme kurulumu (kafedeki bilgisayara bir kez calistirilir).
rem
rem Sistemi Docker icinde kurar ve baslatir. Bu pencere kapansa da sistem
rem calismaya devam eder; elektrik gidip gelirse kendi kalkar.
rem
rem Gelistirme icin bu degil, baslat.bat kullanilir.
rem
rem NOT: Bu dosya sadece ASCII karakter icermeli. cmd.exe batch dosyasini
rem OEM kod sayfasiyla okur; Turkce harf satirlari bozar.

title DENOOR - kurulum
cd /d "%~dp0"

chcp 65001 >nul 2>nul

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js bulunamadi.
  echo   https://nodejs.org adresinden Node 20 veya ustunu kurun.
  echo.
  pause
  exit /b 1
)

node infra\kur.mjs
set DENOOR_KOD=%ERRORLEVEL%

echo.
pause
exit /b %DENOOR_KOD%
