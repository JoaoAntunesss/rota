Unicode true
!ifndef S
  !define S "/"
!endif
!include MUI2.nsh
!include FileFunc.nsh
Name "Rota"
OutFile "${SAIDA}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Rota"
SetCompressor /SOLID lzma
SetCompressorDictSize 64
!define MUI_ICON "${RAIZ}${S}build${S}icon.ico"
!define MUI_UNICON "${RAIZ}${S}build${S}icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Rota.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir a Rota"
!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Portuguese"
VIProductVersion "${VERSAO}.0"
VIAddVersionKey /LANG=2070 "ProductName" "Rota"
VIAddVersionKey /LANG=2070 "CompanyName" "AW"
VIAddVersionKey /LANG=2070 "FileDescription" "Instalar a Rota"
VIAddVersionKey /LANG=2070 "FileVersion" "${VERSAO}"
VIAddVersionKey /LANG=2070 "LegalCopyright" "AW"
!define UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\Rota"
Section
  IfSilent 0 +2
    Sleep 1500
  nsExec::Exec 'taskkill /F /IM Rota.exe'
  Pop $0
  Sleep 900
  SetOverwrite try
  SetOutPath "$INSTDIR"
  File /r "${RAIZ}${S}dist${S}win-unpacked${S}*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortcut "$DESKTOP\Rota.lnk" "$INSTDIR\Rota.exe"
  CreateShortcut "$SMPROGRAMS\Rota.lnk" "$INSTDIR\Rota.exe"
  WriteRegStr HKCU "${UN}" "DisplayName" "Rota"
  WriteRegStr HKCU "${UN}" "DisplayVersion" "${VERSAO}"
  WriteRegStr HKCU "${UN}" "Publisher" "AW"
  WriteRegStr HKCU "${UN}" "DisplayIcon" "$INSTDIR\Rota.exe"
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
    Exec '"$INSTDIR\Rota.exe"'
SectionEnd
Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM Rota.exe'
  Sleep 600
  ; só apaga se for mesmo a pasta da Rota
  IfFileExists "$INSTDIR\Rota.exe" 0 fim
  RMDir /r "$INSTDIR"
  RMDir /r "$APPDATA\Rota"
  Delete "$DESKTOP\Rota.lnk"
  Delete "$SMPROGRAMS\Rota.lnk"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "pt.awdigital.rota"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Rota"
  DeleteRegKey HKCU "${UN}"
  fim:
SectionEnd
