param(
  [string]$Message = "Mise a jour du site JPrestige Cannes",
  [string]$Repo = "Abrahamtch/jprestige-cannes",
  [string]$Branch = "main"
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

# Locate authenticated gh CLI (Antigravity plugin launcher or system gh)
$ghCandidates = @(
  "$env:USERPROFILE\.gemini\config\plugins\github\skills\github\scripts\gh.cmd",
  (Get-Command gh -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue)
) | Where-Object { $_ -and (Test-Path $_) }

if ($ghCandidates.Count -eq 0) {
  throw "CLI GitHub (gh) introuvable. Verifiez la connexion GitHub dans Antigravity."
}
$gh = $ghCandidates[0]

function Get-GitBlobSha1([byte[]]$data) {
  $header = [System.Text.Encoding]::ASCII.GetBytes("blob $($data.Length)`0")
  $buf = New-Object byte[] ($header.Length + $data.Length)
  [Array]::Copy($header, 0, $buf, 0, $header.Length)
  [Array]::Copy($data, 0, $buf, $header.Length, $data.Length)
  $sha1 = [System.Security.Cryptography.SHA1]::Create()
  try {
    $hash = $sha1.ComputeHash($buf)
    return ([System.BitConverter]::ToString($hash) -replace '-', '').ToLowerInvariant()
  } finally {
    $sha1.Dispose()
  }
}

Write-Host "Synchronisation vers https://github.com/$Repo ($Branch)..."

# 1. Read current remote HEAD commit & tree
$headSha = (& $gh api "repos/$Repo/git/ref/heads/$Branch" --jq ".object.sha").Trim()
if ($LASTEXITCODE -ne 0 -or -not $headSha) { throw "Impossible de lire la branche $Branch sur $Repo." }

$baseTreeSha = (& $gh api "repos/$Repo/git/commits/$headSha" --jq ".tree.sha").Trim()
$remoteTreeJson = & $gh api "repos/$Repo/git/trees/${baseTreeSha}?recursive=1"
$remoteTree = $remoteTreeJson | ConvertFrom-Json

$remoteBlobs = @{}
foreach ($item in $remoteTree.tree) {
  if ($item.type -eq "blob") {
    $remoteBlobs[$item.path] = $item.sha
  }
}

# 2. Scan local files (excluding .netlify, .git, *.log)
$localFiles = Get-ChildItem -Path $root -Recurse -File | Where-Object {
  $_.FullName -notmatch '\\\.netlify\\' -and
  $_.FullName -notmatch '\\\.git\\' -and
  $_.Extension -ne '.log' -and
  $_.Name -ne 'Thumbs.db' -and
  $_.Name -ne '.DS_Store'
}

$tmpDir = Join-Path $env:TEMP "jprestige-publish"
New-Item -ItemType Directory -Force -Path $tmpDir | Out-Null
$tmpJson = Join-Path $tmpDir "payload.json"

$treeEntries = @()
$uploadedCount = 0
$localPaths = @{}

foreach ($f in $localFiles) {
  $rel = $f.FullName.Substring($root.Length + 1) -replace '\\', '/'
  $localPaths[$rel] = $true
  $raw = [System.IO.File]::ReadAllBytes($f.FullName)
  $localSha = Get-GitBlobSha1 $raw

  if ($remoteBlobs.ContainsKey($rel) -and $remoteBlobs[$rel] -eq $localSha) {
    # Unchanged file: reuse existing remote blob SHA instantaneously!
    $treeEntries += @{
      path = $rel
      mode = "100644"
      type = "blob"
      sha  = $localSha
    }
  } else {
    # New or modified file: upload only this blob
    $b64 = [Convert]::ToBase64String($raw)
    $payload = @{ content = $b64; encoding = "base64" } | ConvertTo-Json -Compress
    [System.IO.File]::WriteAllText($tmpJson, $payload, [System.Text.UTF8Encoding]::new($false))
    $blobSha = (& $gh api -X POST "repos/$Repo/git/blobs" --input $tmpJson --jq ".sha").Trim()
    if ($LASTEXITCODE -ne 0 -or -not $blobSha) { throw "Echec upload blob pour $rel" }
    $treeEntries += @{
      path = $rel
      mode = "100644"
      type = "blob"
      sha  = $blobSha
    }
    $uploadedCount++
    Write-Host "  + Modifie/ajoute : $rel"
  }
}

$deletedCount = 0
foreach ($remotePath in $remoteBlobs.Keys) {
  if (-not $localPaths.ContainsKey($remotePath)) {
    $deletedCount++
    Write-Host "  - Supprime : $remotePath"
  }
}

if ($uploadedCount -eq 0 -and $deletedCount -eq 0) {
  Write-Host "Aucun changement a publier : le depot est deja a jour."
  exit 0
}

# 3. Create new complete tree, commit, and fast-forward main
$treePayload = @{ tree = $treeEntries } | ConvertTo-Json -Depth 5 -Compress
[System.IO.File]::WriteAllText($tmpJson, $treePayload, [System.Text.UTF8Encoding]::new($false))
$newTreeSha = (& $gh api -X POST "repos/$Repo/git/trees" --input $tmpJson --jq ".sha").Trim()
if ($LASTEXITCODE -ne 0) { throw "Echec creation de l'arbre Git." }

$commitPayload = @{
  message = $Message
  tree    = $newTreeSha
  parents = @($headSha)
} | ConvertTo-Json -Compress
[System.IO.File]::WriteAllText($tmpJson, $commitPayload, [System.Text.UTF8Encoding]::new($false))
$newCommitSha = (& $gh api -X POST "repos/$Repo/git/commits" --input $tmpJson --jq ".sha").Trim()
if ($LASTEXITCODE -ne 0) { throw "Echec creation du commit." }

$refPayload = @{ sha = $newCommitSha; force = $false } | ConvertTo-Json -Compress
[System.IO.File]::WriteAllText($tmpJson, $refPayload, [System.Text.UTF8Encoding]::new($false))
& $gh api -X PATCH "repos/$Repo/git/refs/heads/$Branch" --input $tmpJson --jq ".object.sha" | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Echec mise a jour de la branche $Branch." }

Write-Host ""
Write-Host "Publie ! ($uploadedCount ajoute/modifie, $deletedCount supprime)"
Write-Host "Commit : https://github.com/$Repo/commit/$newCommitSha"
Write-Host "Si le depot est relie a Netlify, la mise en ligne demarre automatiquement."
