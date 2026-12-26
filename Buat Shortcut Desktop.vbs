Option Explicit
Dim fso, shell, appDir, desktopDir, shortcutPath, lnk
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

appDir = fso.GetParentFolderName(WScript.ScriptFullName)
desktopDir = shell.SpecialFolders("Desktop")
shortcutPath = desktopDir & "\Yora Reader.lnk"

Set lnk = shell.CreateShortcut(shortcutPath)
lnk.TargetPath = appDir & "\Yora Reader.vbs"
lnk.WorkingDirectory = appDir
lnk.IconLocation = appDir & "\yora-reader.ico,0"
lnk.Description = "Yora Reader - Pembaca & Pengelola Panel Manga"
lnk.Save

MsgBox "Shortcut 'Yora Reader' dengan ikon resmi sudah dibuat di Desktop!", 64, "Yora Reader"
