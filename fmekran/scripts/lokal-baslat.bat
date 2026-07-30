@echo off
chcp 65001 >nul
title FMEKRAN - Lokal Test Sunucusu
echo ═══════════════════════════════════════════
echo   FMEKRAN SIGNAGE - Lokal Test
echo ═══════════════════════════════════════════
echo.

where php >nul 2>&1
if %errorlevel% neq 0 (
    echo [!] PHP bulunamadi. Kurulum icin:
    echo.
    echo     winget install PHP.PHP.8.3
    echo.
    echo     Kurulumdan sonra bu pencereyi kapatip
    echo     lokal-baslat.bat dosyasina tekrar cift tiklayin.
    echo.
    echo [i] PHP kurmadan denemek isterseniz index.html'e
    echo     cift tiklayabilirsiniz ^(tek cihaz modu^).
    pause
    exit /b 1
)

echo [OK] PHP bulundu.
echo.
echo   Bu bilgisayarda:  http://localhost:8080  (Panel)
echo   Menu Tabelasi:    http://localhost:8080/menu-board.html
echo.
echo   Diger cihazlardan (tablet/telefon) baglanmak icin
echo   asagidaki IPv4 adresini kullanin:
ipconfig | findstr /i "IPv4"
echo.
echo   Ornek: http://192.168.1.34:8080
echo.
echo   Giris: admin / admin123
echo   Durdurmak icin bu pencereyi kapatin veya Ctrl+C
echo ═══════════════════════════════════════════
echo.
start http://localhost:8080  (Panel)
php -d upload_max_filesize=1024M -d post_max_size=1040M -d max_execution_time=600 -d memory_limit=512M -S 0.0.0.0:8080
pause
