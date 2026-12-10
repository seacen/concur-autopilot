<#
.SYNOPSIS
  Run one concur.js call in an agent-browser session and print the JSON result.
.EXAMPLE
  .\concur.ps1 'concur.report()'
  .\concur.ps1 -Session concur 'concur.fill({transactionAmount: "41.50"})'
.NOTES
  Works in Windows PowerShell 5.1 and PowerShell 7. The script is sent base64-encoded
  (agent-browser eval -b), so Chinese text survives any console code page.
#>
param(
  [Parameter(Mandatory = $true, Position = 0)][string]$Call,
  [string]$Session = 'concur'
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$lib = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'concur.js'), [Text.Encoding]::UTF8)
$b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($lib + "`n" + $Call))
& agent-browser --session $Session eval -b $b64
