@echo off
rem DENOOR - sistemi baslatir.
rem
rem Bu pencere acik kaldigi surece veritabani, sunucu ve arayuz calisir.
rem Pencere kapatilinca (ya da Ctrl+C) hepsi birlikte durur.
rem Isin ayrintisi infra\baslat.mjs icinde.
rem
rem NOT: Bu dosya sadece ASCII karakter icermeli. cmd.exe batch dosyasini
rem OEM kod sayfasiyla okur; Turkce harf ya da uzun tire satirlari bozar.

title DENOOR
cd /d "%~dp0"

rem Node ve vite ciktisi UTF-8; konsolu da UTF-8'e alalim.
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

node infra\baslat.mjs
set DENOOR_KOD=%ERRORLEVEL%

if not "%DENOOR_KOD%"=="0" (
  echo.
  echo   Sistem hata ile kapandi. Yukaridaki mesaja bakin.
  echo.
  pause
)

exit /b %DENOOR_KOD%
