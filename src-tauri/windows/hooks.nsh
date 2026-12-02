; NewBoard - hooks del instalador NSIS (variante Rust/Tauri).
; - PREINSTALL: reemplaza limpiamente cualquier instalación previa en la
;   misma carpeta (p. ej. la variante Electron), sin tocarla si la
;   aplicación está en uso.
; - POSTINSTALL: elimina las claves de desinstalación de versiones o
;   variantes anteriores para que solo quede una en "Programas y
;   características".

!macro NSIS_HOOK_PREINSTALL
  Push $0
  Push $1

  ${GetFileName} $INSTDIR $0
  ${If} $0 == "${PRODUCTNAME}"
    ; Solo limpiar si la aplicación no está en uso: si el ejecutable no se
    ; puede borrar, CheckIfAppIsRunning se encargará de avisar y matarla.
    ${If} ${FileExists} "$INSTDIR\${MAINBINARYNAME}.exe"
      ClearErrors
      Delete "$INSTDIR\${MAINBINARYNAME}.exe"
      ${If} ${Errors}
        StrCpy $1 0
      ${Else}
        StrCpy $1 1
      ${EndIf}
    ${Else}
      StrCpy $1 1
    ${EndIf}

    ${If} $1 == 1
      RMDir /r "$INSTDIR"
      CreateDirectory "$INSTDIR"
      SetOutPath $INSTDIR
    ${EndIf}
  ${EndIf}

  Pop $1
  Pop $0
!macroend

!macro NSIS_HOOK_POSTINSTALL
  Push $0
  Push $1
  Push $2

  SetRegView 64
  StrCpy $2 0
  nbTkLm64:
    EnumRegKey $0 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall" $2
    StrCmp $0 "" nbTkLm64End
    ReadRegStr $1 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0" "DisplayName"
    StrCpy $1 $1 8
    StrCmp $1 "NewBoard" 0 nbTkLm64Next
    StrCmp $0 "${PRODUCTNAME}" nbTkLm64Next
    DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0"
    Goto nbTkLm64
  nbTkLm64Next:
    IntOp $2 $2 + 1
    Goto nbTkLm64
  nbTkLm64End:

  StrCpy $2 0
  nbTkCu64:
    EnumRegKey $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall" $2
    StrCmp $0 "" nbTkCu64End
    ReadRegStr $1 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0" "DisplayName"
    StrCpy $1 $1 8
    StrCmp $1 "NewBoard" 0 nbTkCu64Next
    StrCmp $0 "${PRODUCTNAME}" nbTkCu64Next
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0"
    Goto nbTkCu64
  nbTkCu64Next:
    IntOp $2 $2 + 1
    Goto nbTkCu64
  nbTkCu64End:

  SetRegView 32
  StrCpy $2 0
  nbTkLm32:
    EnumRegKey $0 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall" $2
    StrCmp $0 "" nbTkLm32End
    ReadRegStr $1 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0" "DisplayName"
    StrCpy $1 $1 8
    StrCmp $1 "NewBoard" 0 nbTkLm32Next
    StrCmp $0 "${PRODUCTNAME}" nbTkLm32Next
    DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0"
    Goto nbTkLm32
  nbTkLm32Next:
    IntOp $2 $2 + 1
    Goto nbTkLm32
  nbTkLm32End:

  StrCpy $2 0
  nbTkCu32:
    EnumRegKey $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall" $2
    StrCmp $0 "" nbTkCu32End
    ReadRegStr $1 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0" "DisplayName"
    StrCpy $1 $1 8
    StrCmp $1 "NewBoard" 0 nbTkCu32Next
    StrCmp $0 "${PRODUCTNAME}" nbTkCu32Next
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0"
    Goto nbTkCu32
  nbTkCu32Next:
    IntOp $2 $2 + 1
    Goto nbTkCu32
  nbTkCu32End:

  SetRegView 64

  Pop $2
  Pop $1
  Pop $0
!macroend
