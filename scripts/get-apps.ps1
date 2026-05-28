$results = @{}

# Resolve Start Menu shortcuts to exe names
$shell = New-Object -ComObject WScript.Shell -ErrorAction SilentlyContinue
if ($shell) {
    $paths = @(
        "$env:APPDATA\Microsoft\Windows\Start Menu\Programs",
        "$env:ProgramData\Microsoft\Windows\Start Menu\Programs"
    )
    Get-ChildItem -Path $paths -Recurse -Filter "*.lnk" -ErrorAction SilentlyContinue | ForEach-Object {
        try {
            $sc     = $shell.CreateShortcut($_.FullName)
            $target = $sc.TargetPath
            if ($target -match '\.exe$' -and (Test-Path $target -ErrorAction SilentlyContinue)) {
                $proc = [IO.Path]::GetFileNameWithoutExtension($target)
                $name = $_.BaseName
                $key  = $proc.ToLower()
                if (-not $results.ContainsKey($key)) {
                    $results[$key] = [PSCustomObject]@{ name = $name; processName = $proc }
                }
            }
        } catch {}
    }
}

# Supplement with any running app that has a visible window (catches Store apps, etc.)
Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -ne '' } | ForEach-Object {
    $proc = $_.ProcessName
    $key  = $proc.ToLower()
    if (-not $results.ContainsKey($key)) {
        $results[$key] = [PSCustomObject]@{ name = $_.MainWindowTitle; processName = $proc }
    }
}

@($results.Values) | Sort-Object name | ConvertTo-Json -Compress
