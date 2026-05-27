Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
}
"@

$last = ""
while ($true) {
    try {
        $hwnd = [Win32]::GetForegroundWindow()
        $procId = 0
        [Win32]::GetWindowThreadProcessId($hwnd, [ref]$procId) | Out-Null
        $proc = Get-Process -Id $procId -ErrorAction SilentlyContinue
        $name = if ($proc) { $proc.ProcessName } else { "" }
        if ($name -and $name -ne $last) {
            Write-Output $name
            [Console]::Out.Flush()
            $last = $name
        }
    } catch {}
    Start-Sleep -Milliseconds 500
}
