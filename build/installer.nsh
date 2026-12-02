; NewBoard - limpieza de instalaciones previas de otras variantes
; (p. ej. la variante Rust/Tauri) para que solo quede una entrada en
; "Programas y características" y no queden archivos huérfanos.
; Se ejecuta al final de la sección de instalación, cuando electron-builder
; ya registró su propia clave y dejó SetRegView 64 activo.

!macro customInstall
  Push $0
  Push $1
  Push $2

  ; Desinstalador sobrante de la variante Tauri (si existía).
  Delete "$INSTDIR\uninstall.exe"

  ; Claves de desinstalación de NewBoard que no son la de esta instalación.
  SetRegView 64
  StrCpy $2 0
  nbEbLm64:
    EnumRegKey $0 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall" $2
    StrCmp $0 "" nbEbLm64End
    ReadRegStr $1 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0" "DisplayName"
    StrCpy $1 $1 8
    StrCmp $1 "NewBoard" 0 nbEbLm64Next
    StrCmp $0 "${UNINSTALL_APP_KEY}" nbEbLm64Next
    DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0"
    Goto nbEbLm64
  nbEbLm64Next:
    IntOp $2 $2 + 1
    Goto nbEbLm64
  nbEbLm64End:

  StrCpy $2 0
  nbEbCu64:
    EnumRegKey $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall" $2
    StrCmp $0 "" nbEbCu64End
    ReadRegStr $1 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0" "DisplayName"
    StrCpy $1 $1 8
    StrCmp $1 "NewBoard" 0 nbEbCu64Next
    StrCmp $0 "${UNINSTALL_APP_KEY}" nbEbCu64Next
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0"
    Goto nbEbCu64
  nbEbCu64Next:
    IntOp $2 $2 + 1
    Goto nbEbCu64
  nbEbCu64End:

  SetRegView 32
  StrCpy $2 0
  nbEbLm32:
    EnumRegKey $0 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall" $2
    StrCmp $0 "" nbEbLm32End
    ReadRegStr $1 HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0" "DisplayName"
    StrCpy $1 $1 8
    StrCmp $1 "NewBoard" 0 nbEbLm32Next
    StrCmp $0 "${UNINSTALL_APP_KEY}" nbEbLm32Next
    DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0"
    Goto nbEbLm32
  nbEbLm32Next:
    IntOp $2 $2 + 1
    Goto nbEbLm32
  nbEbLm32End:

  StrCpy $2 0
  nbEbCu32:
    EnumRegKey $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall" $2
    StrCmp $0 "" nbEbCu32End
    ReadRegStr $1 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0" "DisplayName"
    StrCpy $1 $1 8
    StrCmp $1 "NewBoard" 0 nbEbCu32Next
    StrCmp $0 "${UNINSTALL_APP_KEY}" nbEbCu32Next
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\$0"
    Goto nbEbCu32
  nbEbCu32Next:
    IntOp $2 $2 + 1
    Goto nbEbCu32
  nbEbCu32End:

  SetRegView 64

  Pop $2
  Pop $1
  Pop $0
!macroend
