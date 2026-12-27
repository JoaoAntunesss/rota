Unicode true
!ifndef S
  !define S "/"
!endif
!include FileFunc.nsh
Name "AW Runes"
OutFile "${SAIDA}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\AW Runes"
SetCompressor /SOLID lzma
SetCompressorDictSize 64
!include nsDialogs.nsh
!include LogicLib.nsh
!include WinMessages.nsh
ManifestDPIAware true
Icon "${RAIZ}${S}build${S}icon.ico"
UninstallIcon "${RAIZ}${S}build${S}icon.ico"
ShowInstDetails nevershow
AutoCloseWindow true
; uma só janela, sem barra de título, desenhada à medida: um botão instala e a app abre no fim
Page custom Inicio
Page instfiles "" Progresso
UninstPage uninstConfirm
UninstPage instfiles
LoadLanguageFile "${NSISDIR}${S}Contrib${S}Language files${S}English.nlf"
LoadLanguageFile "${NSISDIR}${S}Contrib${S}Language files${S}Portuguese.nlf"
LoadLanguageFile "${NSISDIR}${S}Contrib${S}Language files${S}PortugueseBR.nlf"
BrandingText " "
Var L ; pt ou en
Var E ; escala: 100, 125, 150 ou 200
Var D
Var W
Var H
Var IMG
Var T1
Var T2
Var T3
!define IMGS "${RAIZ}${S}build${S}inst${S}"
!macro px DEST V
  IntOp ${DEST} ${V} * $E
  IntOp ${DEST} ${DEST} / 100
!macroend
!define px "!insertmacro px"
!macro tira E
  ${If} $E = ${E}
    File "/oname=$PLUGINSDIR\a.bmp" "${IMGS}a_pt_${E}.bmp"
    File "/oname=$PLUGINSDIR\b.bmp" "${IMGS}b_pt_${E}.bmp"
    File "/oname=$PLUGINSDIR\i.bmp" "${IMGS}i_pt_${E}.bmp"
    ${If} $L == "en"
      File "/oname=$PLUGINSDIR\a.bmp" "${IMGS}a_en_${E}.bmp"
      File "/oname=$PLUGINSDIR\b.bmp" "${IMGS}b_en_${E}.bmp"
      File "/oname=$PLUGINSDIR\i.bmp" "${IMGS}i_en_${E}.bmp"
    ${EndIf}
    File "/oname=$PLUGINSDIR\x.bmp" "${IMGS}x_${E}.bmp"
  ${EndIf}
!macroend
Function .onInit
  StrCpy $L "en"
  ${If} $LANGUAGE = 2070
  ${OrIf} $LANGUAGE = 1046
    StrCpy $L "pt"
  ${EndIf}
  IfSilent fim
  System::Call 'user32::GetDC(p 0) p .r0'
  System::Call 'gdi32::GetDeviceCaps(p r0, i 88) i .r1'
  System::Call 'user32::ReleaseDC(p 0, p r0)'
  StrCpy $E 100
  ${If} $1 >= 180
    StrCpy $E 200
  ${ElseIf} $1 >= 138
    StrCpy $E 150
  ${ElseIf} $1 >= 114
    StrCpy $E 125
  ${EndIf}
  InitPluginsDir
  !insertmacro tira 100
  !insertmacro tira 125
  !insertmacro tira 150
  !insertmacro tira 200
  fim:
FunctionEnd
Function janela ; tira a moldura, dá o tamanho e centra
  ${px} $W 640
  ${px} $H 400
  System::Call 'user32::SetWindowLong(p $HWNDPARENT, i -16, i 0x94080000)'
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 33, *i 2, i 4)'
  System::Call 'user32::GetSystemMetrics(i 0) i .r0'
  System::Call 'user32::GetSystemMetrics(i 1) i .r1'
  IntOp $0 $0 - $W
  IntOp $0 $0 / 2
  IntOp $1 $1 - $H
  IntOp $1 $1 / 2
  System::Call 'user32::SetWindowPos(p $HWNDPARENT, p 0, i r0, i r1, i $W, i $H, i 0x24)'
  ; os botões e riscos de origem ficam fora de vista; o Enter continua a servir de Instalar
  !macro fora ID
    GetDlgItem $2 $HWNDPARENT ${ID}
    System::Call 'user32::MoveWindow(p r2, i -900, i -900, i 40, i 20, i 0)'
  !macroend
  !insertmacro fora 1
  !insertmacro fora 2
  !insertmacro fora 3
  !insertmacro fora 1028
  !insertmacro fora 1034
  !insertmacro fora 1035
  !insertmacro fora 1036
  !insertmacro fora 1037
  !insertmacro fora 1038
  !insertmacro fora 1039
  !insertmacro fora 1045
  !insertmacro fora 1256
FunctionEnd
Function Inicio
  Call janela
  nsDialogs::Create 1018
  Pop $D
  System::Call 'user32::MoveWindow(p $D, i 0, i 0, i $W, i $H, i 1)'
  ${px} $T1 596
  ${px} $T2 44
  ${px} $T3 36
  ${NSD_CreateBitmap} $T1 0 $T2 $T3 ""
  Pop $0
  ${NSD_SetImage} $0 "$PLUGINSDIR\x.bmp" $1
  ${NSD_OnClick} $0 Fechar
  ${px} $T1 44
  ${px} $T2 268
  ${px} $T3 176
  ${px} $2 50
  ${NSD_CreateBitmap} $T1 $T2 $T3 $2 ""
  Pop $0
  ${NSD_SetImage} $0 "$PLUGINSDIR\i.bmp" $1
  ${NSD_OnClick} $0 Instalar
  ${NSD_CreateBitmap} 0 0 $W $H ""
  Pop $IMG
  ${NSD_SetImage} $IMG "$PLUGINSDIR\a.bmp" $1
  nsDialogs::Show
FunctionEnd
Function Fechar
  SendMessage $HWNDPARENT ${WM_CLOSE} 0 0
FunctionEnd
Function Instalar
  SendMessage $HWNDPARENT 0x408 1 0
FunctionEnd
Function Progresso
  Call janela
  FindWindow $D "#32770" "" $HWNDPARENT
  System::Call 'user32::MoveWindow(p $D, i 0, i 0, i $W, i $H, i 1)'
  GetDlgItem $0 $D 1006
  ShowWindow $0 0
  GetDlgItem $0 $D 1027
  ShowWindow $0 0
  GetDlgItem $0 $D 1031 ; ícone de origem
  ShowWindow $0 0
  GetDlgItem $0 $D 1016
  ShowWindow $0 0
  GetDlgItem $0 $D 1004
  System::Call 'uxtheme::SetWindowTheme(p r0, w " ", w " ")'
  System::Call 'user32::SetWindowLong(p r0, i -20, i 0)'
  System::Call 'user32::SetWindowLong(p r0, i -16, i 0x50000001)' ; barra contínua
  SendMessage $0 0x409 0 0xFF7D4D ; cor da barra (BGR)
  SendMessage $0 0x2001 0 0x3A2620 ; fundo da barra
  ${px} $T1 44
  ${px} $T2 302
  ${px} $T3 552
  ${px} $1 6
  System::Call 'user32::SetWindowPos(p r0, p 0, i $T1, i $T2, i $T3, i r1, i 0x20)'
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x5400000E, i 0, i 0, i $W, i $H, p $D, p 0, p 0, p 0) p .r3'
  System::Call 'user32::LoadImage(p 0, t "$PLUGINSDIR\b.bmp", i 0, i 0, i 0, i 0x10) p .r4'
  SendMessage $3 0x172 0 $4
  System::Call 'user32::SetWindowPos(p r3, p 1, i 0, i 0, i 0, i 0, i 3)'
FunctionEnd
Function .onInstSuccess
  IfSilent +2
    Exec '"$INSTDIR\AW Runes.exe"'
FunctionEnd
VIProductVersion "${VERSAO}.0"
VIAddVersionKey /LANG=2070 "ProductName" "AW Runes"
VIAddVersionKey /LANG=2070 "CompanyName" "João Antunes"
VIAddVersionKey /LANG=2070 "FileDescription" "Instalar o AW Runes"
VIAddVersionKey /LANG=2070 "FileVersion" "${VERSAO}"
VIAddVersionKey /LANG=2070 "LegalCopyright" "© 2026 João Antunes"
VIAddVersionKey /LANG=1033 "ProductName" "AW Runes"
VIAddVersionKey /LANG=1033 "CompanyName" "João Antunes"
VIAddVersionKey /LANG=1033 "FileDescription" "Instalar o AW Runes"
VIAddVersionKey /LANG=1033 "FileVersion" "${VERSAO}"
VIAddVersionKey /LANG=1033 "LegalCopyright" "© 2026 João Antunes"
VIAddVersionKey /LANG=1046 "ProductName" "AW Runes"
VIAddVersionKey /LANG=1046 "CompanyName" "João Antunes"
VIAddVersionKey /LANG=1046 "FileDescription" "Instalar o AW Runes"
VIAddVersionKey /LANG=1046 "FileVersion" "${VERSAO}"
VIAddVersionKey /LANG=1046 "LegalCopyright" "© 2026 João Antunes"
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\AW Runes"
Section
  IfSilent 0 +2
    Sleep 1500
  nsExec::Exec 'taskkill /F /IM "AW Runes.exe"'
  Pop $0
  Sleep 900
  ; a app chamava-se Rota: tira a antiga. Os dados passam para a nova quando ela abre.
  IfFileExists "$LOCALAPPDATA\Programs\Rota\Rota.exe" 0 semantiga
    nsExec::Exec 'taskkill /F /IM Rota.exe'
    Pop $0
    Sleep 900
    RMDir /r "$LOCALAPPDATA\Programs\Rota"
    Delete "$DESKTOP\Rota.lnk"
    Delete "$SMPROGRAMS\Rota.lnk"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Rota"
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Rota"
  semantiga:
  ; num PC ocupado a app demora a fechar: espera até 30 s que os ficheiros fiquem livres, senão ficavam por substituir
  StrCpy $R1 0
  ${DoWhile} $R1 < 60
    StrCpy $R2 1
    ${If} ${FileExists} "$INSTDIR\AW Runes.exe"
      ClearErrors
      FileOpen $R3 "$INSTDIR\AW Runes.exe" a
      ${If} ${Errors}
        StrCpy $R2 0
      ${Else}
        FileClose $R3
      ${EndIf}
    ${EndIf}
    ${If} $R2 = 1
      ${ExitDo}
    ${EndIf}
    ${If} $R1 = 10
      nsExec::Exec 'taskkill /F /IM "AW Runes.exe"'
      Pop $R3
    ${EndIf}
    Sleep 500
    IntOp $R1 $R1 + 1
  ${Loop}
  ClearErrors
  SetOverwrite try
  SetOutPath "$INSTDIR"
  File /r "${RAIZ}${S}dist${S}win-unpacked${S}*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$DESKTOP\AW Runes.lnk" "$INSTDIR\AW Runes.exe"
  CreateShortcut "$SMPROGRAMS\AW Runes.lnk" "$INSTDIR\AW Runes.exe"
  WriteRegStr HKCU "${UN}" "DisplayName" "AW Runes"
  WriteRegStr HKCU "${UN}" "DisplayVersion" "${VERSAO}"
  WriteRegStr HKCU "${UN}" "Publisher" "João Antunes"
  WriteRegStr HKCU "${UN}" "DisplayIcon" "$INSTDIR\AW Runes.exe"
  WriteRegStr HKCU "${UN}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${UN}" "NoModify" 1
  WriteRegDWORD HKCU "${UN}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKCU "${UN}" "EstimatedSize" "$0"
  ; atualização feita pela própria app: volta a abrir
  ${GetParameters} $1
  ClearErrors
  ${GetOptions} $1 "/ABRIR" $2
  IfErrors +2
    Exec '"$INSTDIR\AW Runes.exe"'
SectionEnd
Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM "AW Runes.exe"'
  Sleep 600
  ; só apaga se for mesmo a pasta do AW Runes
  IfFileExists "$INSTDIR\AW Runes.exe" 0 fim
  RMDir /r "$INSTDIR"
  RMDir /r "$APPDATA\AW Runes"
  RMDir /r "$APPDATA\Rota"
  Delete "$DESKTOP\AW Runes.lnk"
  Delete "$SMPROGRAMS\AW Runes.lnk"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "pt.awdigital.rota"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "AW Runes"
  DeleteRegKey HKCU "${UN}"
  fim:
SectionEnd
