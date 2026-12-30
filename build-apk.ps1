[CmdletBinding()]
param([switch]$SignOnly)

$ErrorActionPreference = 'Stop'
$privateDir = Join-Path $env:USERPROFILE '.android\FlickMate'
$key = Join-Path $privateDir 'flickmate-release.p12'
$pass = Join-Path $privateDir 'flickmate-release.dpapi'
if (!(Test-Path -LiteralPath $key) -or !(Test-Path -LiteralPath $pass)) {
    throw "Missing FlickMate signing files in $privateDir. Use the Windows account that created the key."
}
$sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$tools = Join-Path $sdk 'build-tools\36.0.0'
$signer = Join-Path $tools 'apksigner.bat'
$downloads = (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path
$settings = @{
    ANDROID_HOME = $sdk
    ANDROID_SDK_ROOT = $sdk
    NODE_ENV = 'production'
    EXPO_PUBLIC_API_URL = 'https://flickmate-go.onrender.com'
    EXPO_NO_TELEMETRY = '1'
    CI = '1'
    CMAKE_BUILD_PARALLEL_LEVEL = '2'
}
$previous = @{}
Push-Location -LiteralPath $PSScriptRoot
try {
    foreach ($name in $settings.Keys) {
        $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
        [Environment]::SetEnvironmentVariable($name, $settings[$name], 'Process')
    }
    if (!$SignOnly) {
        $gradle = '.\coverage\gradle-9.4.1\bin\gradle.bat'
        if (!(Test-Path -LiteralPath $gradle)) { $gradle = '.\android\gradlew.bat' }
        $init = Join-Path $PSScriptRoot 'scripts\standalone.gradle'
        $arguments = @('-p','android','-I',$init,':app:assembleRelease',
            '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64',
            '-Pexpo.useLegacyPackaging=true', '-Pandroid.enableBundleCompression=true',
            '-Dorg.gradle.jvmargs=-Xmx3456m -XX:MaxMetaspaceSize=768m',
            '--max-workers=2','--no-parallel','--console=plain')
        & $gradle @arguments
        if ($LASTEXITCODE) {throw "Android build failed ($LASTEXITCODE)"}
    }
    $unsigned = Join-Path $PSScriptRoot 'android\app\build\outputs\apk\release\app-release-unsigned.apk'
    if (!(Test-Path -LiteralPath $unsigned)) {throw 'No unsigned release APK was found.'}
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $null = New-Item -ItemType Directory -Path 'coverage' -Force
    $signed = Join-Path $PSScriptRoot "coverage\FlickMate-$stamp.apk"
    $password = Get-Content -LiteralPath $pass | ConvertTo-SecureString
    try {
        $env:FLICKMATE_KEY_PASSWORD = [System.Net.NetworkCredential]::new('', $password).Password
        & $signer sign --ks $key --ks-key-alias flickmate --ks-pass env:FLICKMATE_KEY_PASSWORD --out $signed $unsigned
        if ($LASTEXITCODE) {throw 'Signing failed.'}
    } finally {
        $env:FLICKMATE_KEY_PASSWORD = $null
    }
    & $signer verify --verbose $signed
    if ($LASTEXITCODE) {throw 'APK signature verification failed.'}
    $target = Join-Path $downloads 'FlickMate.apk'
    if (Test-Path -LiteralPath $target) { $target = Join-Path $downloads "FlickMate-$stamp.apk" }
    [IO.File]::Copy($signed, $target, $false)
    Write-Host "Signed APK saved to $target"
} finally {
    foreach ($name in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process')
    }
    Pop-Location
}
