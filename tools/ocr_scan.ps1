param(
    [Parameter(Mandatory=$true)]
    [string]$ImagePath
)

try {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
    
    function Await-WinRtTask($task, $targetType) {
        $method = $asTaskGeneric.MakeGenericMethod($targetType)
        $netTask = $method.Invoke($null, @($task))
        $netTask.Wait(-1) | Out-Null
        return $netTask.Result
    }

    [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime] | Out-Null
    [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime] | Out-Null
    [Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType = WindowsRuntime] | Out-Null

    $fileTask = [Windows.Storage.StorageFile]::GetFileFromPathAsync((Resolve-Path $ImagePath).Path)
    $file = Await-WinRtTask $fileTask ([Windows.Storage.StorageFile])

    $streamTask = $file.OpenAsync([Windows.Storage.FileAccessMode]::Read)
    $stream = Await-WinRtTask $streamTask ([Windows.Storage.Streams.IRandomAccessStream])

    $decoderTask = [Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)
    $decoder = Await-WinRtTask $decoderTask ([Windows.Graphics.Imaging.BitmapDecoder])

    $bitmapTask = $decoder.GetSoftwareBitmapAsync()
    $bitmap = Await-WinRtTask $bitmapTask ([Windows.Graphics.Imaging.SoftwareBitmap])

    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
    if (-not $engine) {
        $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new("ko-KR"))
    }
    if (-not $engine) {
        Write-Error "No suitable OCR engine found."
        exit 1
    }

    $ocrTask = $engine.RecognizeAsync($bitmap)
    $ocrResult = Await-WinRtTask $ocrTask ([Windows.Media.Ocr.OcrResult])

    $words = @()
    foreach ($line in $ocrResult.Lines) {
        foreach ($w in $line.Words) {
            $words += [PSCustomObject]@{
                y = [int]$w.BoundingRect.Y
                x = [int]$w.BoundingRect.X
                w = [int]$w.BoundingRect.Width
                h = [int]$w.BoundingRect.Height
                text = $w.Text
            }
        }
    }

    $words = $words | Sort-Object y, x

    $groupedLines = @()
    $currentLine = @()
    $currentY = $null

    foreach ($w in $words) {
        if ($null -eq $currentY) {
            $currentY = $w.y
            $currentLine = @($w)
        } elseif ([Math]::Abs($w.y - $currentY) -le [Math]::Max(25, [int]($w.h * 0.75))) {
            $currentLine += $w
            $sum = 0
            foreach ($it in $currentLine) { $sum += $it.y }
            $currentY = $sum / $currentLine.Count
        } else {
            $sorted = $currentLine | Sort-Object x
            $texts = @()
            foreach ($s in $sorted) { $texts += $s.text }
            $groupedLines += ($texts -join ' ')
            $currentLine = @($w)
            $currentY = $w.y
        }
    }

    if ($currentLine.Count -gt 0) {
        $sorted = $currentLine | Sort-Object x
        $texts = @()
        foreach ($s in $sorted) { $texts += $s.text }
        $groupedLines += ($texts -join ' ')
    }

    foreach ($l in $groupedLines) {
        $trimmed = $l.Trim()
        if ($trimmed) {
            Write-Output $trimmed
        }
    }
} catch {
    Write-Error $_.Exception.Message
    exit 2
}
