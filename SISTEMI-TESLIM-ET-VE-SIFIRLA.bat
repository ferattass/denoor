@echo off
cd /d "%~dp0"
chcp 65001 >nul 2>nul
title DENOOR SİFIRDAN TESLİM - VERİTABANI SIFIRLAMA

echo =======================================================
echo  DENOOR SISTEMI UZAK SUNUCUYA (2.29.12.50) YUKLENIYOR
echo  VE BUTUN VERITABANI SIFIRLANIYOR...
echo =======================================================
echo.

echo 1. API (Arka Plan) derleniyor...
call npm run build -w apps/api

echo 2. API sunucuya aktariliyor...
tar -czf api.tar.gz -C apps/api/dist .
scp api.tar.gz root@2.29.12.50:/root/denoor/
del api.tar.gz

echo 3. POS (Arayuz) derleniyor...
call npm run build -w apps/pos

echo 4. POS sunucuya aktariliyor...
tar -czf pos.tar.gz -C apps/pos/dist .
scp pos.tar.gz root@2.29.12.50:/root/denoor/
del pos.tar.gz

echo.
echo =======================================================
echo 5. SUNUCUDAKI VERILER SILINIYOR VE SISTEM YENILENIYOR
echo (Bu islem sunucu baglantisi gerektirir, sifre sorabilir)
echo =======================================================
ssh root@2.29.12.50 "docker cp /root/denoor/api.tar.gz denoor-api:/tmp/ && docker cp /root/denoor/pos.tar.gz denoor-api:/tmp/ && docker exec denoor-api sh -c 'cd /app/apps/api/dist && tar -xzf /tmp/api.tar.gz && rm /tmp/api.tar.gz && npx prisma db push --force-reset && npx prisma db seed && cd /app/apps/pos/dist && rm -rf * && tar -xzf /tmp/pos.tar.gz && rm /tmp/pos.tar.gz' && docker restart denoor-api"

echo.
echo =======================================================
echo   SISTEM SIFIRLANDI VE TESLIME HAZIR!
echo   Sisteme 2.29.12.50:5180 adresinden girebilirsiniz.
echo =======================================================
pause
