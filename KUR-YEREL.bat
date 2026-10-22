@echo off
rem DENOOR - Docker OLMADAN kurulum.
rem
rem Normal bir Windows bilgisayara kurar: PostgreSQL dogrudan kurulur,
rem sunucu Node ile calisir. Docker Desktop gerekmez.
rem
rem YONETICI OLARAK CALISTIRIN (sag tik > Yonetici olarak calistir).
rem PostgreSQL kurulumu ve otomatik baslatma icin gerekir.
rem
rem NOT: Bu dosya sadece ASCII karakter icermeli.

title DENOOR - kurulum
cd /d "%~dp0"

chcp 65001 >nul 2>nul

net session >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Bu dosyayi YONETICI olarak calistirin.
  echo   Sag tik ^> "Yonetici olarak calistir"
  echo.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js bulunamadi.
  echo   https://nodejs.org adresinden Node 20 veya ustunu kurun,
  echo   sonra bu dosyayi tekrar calistirin.
  echo.
  pause
  exit /b 1
)

node infra\kur-yerel.mjs
set DENOOR_KOD=%ERRORLEVEL%

echo.
pause
exit /b %DENOOR_KOD%
