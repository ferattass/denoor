@echo off
chcp 65001 >nul 2>nul
title DENOOR Kasa

rem ============================================================
rem  DENOOR kasayi tarayicida, YAZDIRMA PENCERESI OLMADAN acar.
rem
rem  Tarayicilar normalde hicbir sitenin sessizce yazdirmasina izin
rem  vermez; "Yazdir" deyince hedef ve kopya soran pencere cikar.
rem  --kiosk-printing bunu kaldirir: cikti dogrudan WINDOWS VARSAYILAN
rem  yazicisina gider. Bu yuzden varsayilan yazici XP-80C olmali.
rem
rem  --app=... adres cubugu ve sekmeleri gizler; personel baska yere
rem  gidemez ama pencere yine kucultulup kapatilabilir.
rem
rem  Ayri bir tarayici profili kullanilir: personelin gunluk gezintisi
rem  kasa penceresini etkilemez, cerezler ve oturum karismaz.
rem ============================================================

set "ADRES=https://denoor.2-29-12-50.sslip.io"
set "PROFIL=%LOCALAPPDATA%\DENOOR-Kasa-Profil"

set "TARAYICI="
if exist "%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe" set "TARAYICI=%ProgramFiles%\BraveSoftware\Brave-Browser\Application\brave.exe"
if not defined TARAYICI if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "TARAYICI=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined TARAYICI if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "TARAYICI=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined TARAYICI if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "TARAYICI=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined TARAYICI if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "TARAYICI=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"

if not defined TARAYICI (
  echo Chromium tabanli bir tarayici bulunamadi.
  echo Brave, Chrome ya da Edge kurulu olmali.
  pause
  exit /b 1
)

start "" "%TARAYICI%" --kiosk-printing --app=%ADRES% --user-data-dir="%PROFIL%"
exit /b 0
