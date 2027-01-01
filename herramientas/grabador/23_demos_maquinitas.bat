@echo off
rem Demos de las maquinitas LCD (Incendio, Paracaidas, Alcantarillas...): el juego jugando solo; cada 7 segundos
rem cambia entre la maquinita clasica y la vista moderna HD.
chcp 65001 >nul
cd /d "%~dp0"
set "G=Game2Video.exe"
if not exist Game2Video.exe set "G=dotnet run -c Release --"
if not exist opciones mkdir opciones
%G% --preguntar opciones\maquinitas.txt web=https://juegosboom.com,idioma=es,formato=ambos,solo=incendio:paracaidas:alcantarillas:pulpo:casco:aceite:invasores:carreras:huevos:malabares:cocinero:tortugas:bandera:topos:fabrica:ladrilloslcd:espada:gorila:corre:tenislcd:boxeolcd:invernadero:monito:domador:marinero:botes,duracion=60,musica,paralelo=2
%G% --opciones opciones\maquinitas.txt
echo.
echo Terminado. Los videos estan en la carpeta de salida (por defecto «videos»).
pause
