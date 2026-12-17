<#
.SYNOPSIS
  Run one concur.js call in an agent-browser session and print the JSON result.
.EXAMPLE
  .\concur.ps1 'concur.report()'
  .\concur.ps1 -CallFile "$env:TEMP\concur-call.js" -Session concur
.NOTES
  Works in Windows PowerShell 5.1 and PowerShell 7.
  concur.js itself is loaded by the session's --init-script (see
  references/browser-tools.md), so only the call travels on the command line.
  The call is sent base64-encoded (eval -b): Windows PowerShell 5.1 drops the
  double quotes inside arguments it passes to other programs, and Chinese text
  then survives any console code page.
  Put a call holding quotes or Chinese text in a UTF-8 file (-CallFile): written
  inline, PowerShell treats curly quotes as its own string delimiters.
#>
param(
  [Parameter(Position = 0)][string]$Call,
  [string]$CallFile,
  [string]$Session = 'concur'
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
if ($CallFile) { $Call = [IO.File]::ReadAllText($CallFile, [Text.Encoding]::UTF8) }
if (-not $Call) { throw 'Give the call as an argument or with -CallFile.' }
$guard = "if (typeof concur === 'undefined') throw new Error('concur.js is not loaded: reopen the session with --init-script');`n"
$b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($guard + $Call))
& agent-browser --session $Session eval -b $b64
