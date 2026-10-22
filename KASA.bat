@echo off
rem DENOOR - kasa ekranini acar.
rem
rem Bu dosya kasa, tablet ve mutfak cihazlarinda calistirilir. Tarayiciyi tam
rem ekran (kiosk) acar; adres cubugu ve sekmeler gorunmez.
rem
rem Ilk acilista sunucunun adresi sorulur, sonra bir daha sorulmaz.
rem Masaustune kisayol yapip personele birakabilirsiniz.
rem
rem NOT: Bu dosya sadece ASCII karakter icermeli. cmd.exe batch dosyasini
rem OEM kod sayfasiyla okur; Turkce harf satirlari bozar.

title DENOOR - kasa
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

node infra\kasa.mjs
if errorlevel 1 (
  echo.
  pause
)

exit /b 0
