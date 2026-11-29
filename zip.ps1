# Clavimago 拡張機能パッケージ生成スクリプト
# 使い方: pwsh -NoProfile -File zip.ps1 [-OutputPath <ZIPの保存先>]
param([string]$OutputPath = (Join-Path $PSScriptRoot 'clavimago.zip'))

$ErrorActionPreference = 'Stop'

try {
    $scriptDir = [IO.Path]::GetFullPath($PSScriptRoot)
    $zipPath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputPath)
    $manifestPath = Join-Path $scriptDir 'manifest.json'
    $sourceRoots = @((Join-Path $scriptDir 'src'), (Join-Path $scriptDir '_locales'))
    # icons/ は icon.svg があるときだけ追加する（icons/source/ の原画は含めない）。
    $iconsDir = Join-Path $scriptDir 'icons'
    if (Test-Path -LiteralPath (Join-Path $iconsDir 'icon.svg')) {
        Push-Location -LiteralPath $scriptDir
        try {
            bun run deps --silent
            if ($LASTEXITCODE -ne 0) { throw '依存関係のインストールに失敗しました。' }
            bun scripts/generate-icons.js
            if ($LASTEXITCODE -ne 0) { throw 'アイコンの生成に失敗しました。' }
        } finally { Pop-Location }
        $sourceRoots += $iconsDir
    }

    $files = @(Get-Item -LiteralPath $manifestPath -Force)
    foreach ($root in $sourceRoots) {
        foreach ($item in @(Get-ChildItem -LiteralPath $root -Recurse -Force)) {
            if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
                throw "梱包対象に reparse point が含まれています: $($item.FullName)"
            }
            if ($item.PSIsContainer -or $item.Name -like '*.DS_Store' -or $item.Name -like '*.swp' -or
                $item.Name -like '*~' -or $item.Name -like '*.test.js' -or $item.Name -like 'icon.svg') { continue }
            if ($item.FullName.StartsWith((Join-Path $iconsDir 'source') + [IO.Path]::DirectorySeparatorChar)) { continue }
            $files += $item
        }
    }

    $stream = [IO.File]::Open($zipPath, [IO.FileMode]::Create, [IO.FileAccess]::Write, [IO.FileShare]::None)
    try {
        $archive = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create, $true)
        try {
            foreach ($file in $files) {
                $entryName = [IO.Path]::GetRelativePath($scriptDir, $file.FullName).Replace('\', '/')
                [IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                    $archive, $file.FullName, $entryName, [IO.Compression.CompressionLevel]::Optimal) | Out-Null
            }
        } finally { if ($archive) { $archive.Dispose() } }
    } finally { $stream.Dispose() }
    Write-Host "ZIPファイルを作成しました: $zipPath" -ForegroundColor Green
} catch {
    Write-Error $_ -ErrorAction Continue
    exit 1
}
