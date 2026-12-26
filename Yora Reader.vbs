Option Explicit
Dim fso, shell, appDir, profileDir, url, chromePaths, p, launched
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
appDir = fso.GetParentFolderName(WScript.ScriptFullName)
profileDir = appDir & "\chrome-profile"
url = "http://localhost:3456"

' Langsung nyalakan node server.js di background (0 CMD, tanpa tunggu timeout HTTP)
shell.CurrentDirectory = appDir
shell.Run "node server.js", 0, False
WScript.Sleep 300

chromePaths = Array( _
  shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\Google\Chrome\Application\chrome.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Google\Chrome\Application\chrome.exe", _
  shell.ExpandEnvironmentStrings("%LocalAppData%") & "\Google\Chrome\Application\chrome.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Microsoft\Edge\Application\msedge.exe", _
  shell.ExpandEnvironmentStrings("%ProgramFiles%") & "\Microsoft\Edge\Application\msedge.exe" _
)

launched = False
For Each p In chromePaths
  If fso.FileExists(p) Then
    shell.Run Chr(34) & p & Chr(34) & " --user-data-dir=" & Chr(34) & profileDir & Chr(34) & " --profile-directory=YoraReader --no-first-run --no-default-browser-check --disable-features=Translate --app=" & Chr(34) & url & Chr(34), 1, False
    launched = True
    Exit For
  End If
Next

If Not launched Then
  shell.Run url, 1, False
End If
