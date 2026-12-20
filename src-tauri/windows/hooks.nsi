!macro NSIS_HOOK_POSTINSTALL
  ; Be Windows hente ikonene på nytt, ellers kan snarveier vise den gamle logoen etter en oppdatering.
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0x1000, p 0, p 0)'
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  MessageBox MB_YESNO|MB_ICONQUESTION "Ønsker du også å slette alle lokale data og innstillinger for Atlantasy?" IDNO skip_purge
  RMDir /r "$LOCALAPPDATA\com.atlantasy.desktop"
  RMDir /r "$APPDATA\com.atlantasy.desktop"
  skip_purge:
!macroend
