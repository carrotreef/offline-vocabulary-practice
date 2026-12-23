param(
  [Parameter(Mandatory=$true)][string]$JdkRoot,
  [Parameter(Mandatory=$true)][string]$BuildToolsRoot,
  [Parameter(Mandatory=$true)][string]$AndroidJar,
  [Parameter(Mandatory=$true)][string]$OutputDirectory
)
$ErrorActionPreference='Stop'
if(Test-Path -LiteralPath $OutputDirectory){throw "Choose a new empty output location; this script does not replace builds."}
$root=Split-Path -Parent $PSScriptRoot
$source=Join-Path $PSScriptRoot 'MainActivity.java'
$manifest=Join-Path $PSScriptRoot 'AndroidManifest.xml'
$javac=Join-Path $JdkRoot 'bin/javac.exe'
$java=Join-Path $JdkRoot 'bin/java.exe'
$jar=Join-Path $JdkRoot 'bin/jar.exe'
$keytool=Join-Path $JdkRoot 'bin/keytool.exe'
$aapt2=Join-Path $BuildToolsRoot 'aapt2.exe'
$zipalign=Join-Path $BuildToolsRoot 'zipalign.exe'
$d8=Join-Path $BuildToolsRoot 'lib/d8.jar'
$signer=Join-Path $BuildToolsRoot 'lib/apksigner.jar'
foreach($f in @($javac,$java,$jar,$keytool,$aapt2,$zipalign,$d8,$signer,$AndroidJar,$source,$manifest)){if(!(Test-Path -LiteralPath $f -PathType Leaf)){throw "Required tool or source missing."}}
function Check { if($LASTEXITCODE -ne 0){throw "Build step failed with exit $LASTEXITCODE"} }
New-Item -ItemType Directory -Path $OutputDirectory | Out-Null
$out=(Resolve-Path -LiteralPath $OutputDirectory).Path
Copy-Item -LiteralPath $AndroidJar -Destination (Join-Path $out 'platform.jar')
$AndroidJar=Join-Path $out 'platform.jar'
foreach($d in @('classes','dex','assets')){New-Item -ItemType Directory -Path (Join-Path $out $d) | Out-Null}
& node (Join-Path $PSScriptRoot 'bundle.cjs') (Join-Path $out 'assets');Check
& $javac -encoding UTF-8 --release 8 -classpath $AndroidJar -d (Join-Path $out 'classes') $source;Check
& $jar cf (Join-Path $out 'classes.jar') -C (Join-Path $out 'classes') .;Check
& $java -cp $d8 com.android.tools.r8.D8 --min-api 26 --lib $AndroidJar --output (Join-Path $out 'dex') (Join-Path $out 'classes.jar');Check
& $aapt2 compile --dir (Join-Path $PSScriptRoot 'res') -o (Join-Path $out 'res.zip');Check
& $aapt2 link -o (Join-Path $out 'unsigned.apk') -I $AndroidJar --manifest $manifest -A (Join-Path $out 'assets') (Join-Path $out 'res.zip');Check
& $jar uf (Join-Path $out 'unsigned.apk') -C (Join-Path $out 'dex') classes.dex;Check
& $zipalign -f 4 (Join-Path $out 'unsigned.apk') (Join-Path $out 'aligned.apk');Check
# New disposable test signing credential; no previous user certificate is read.
$env:PREVIEW_PASS=[guid]::NewGuid().ToString('N')
try {
  $ks=Join-Path $out 'preview-local.p12'
  & $keytool -genkeypair -noprompt -keystore $ks -storetype PKCS12 -storepass:env PREVIEW_PASS -keypass:env PREVIEW_PASS -alias local-preview -keyalg RSA -keysize 3072 -validity 365 -dname 'CN=Offline Vocabulary Preview';Check
  $apk=Join-Path $out 'offline-vocabulary-preview.apk'
  & $java -jar $signer sign --ks $ks --ks-pass env:PREVIEW_PASS --out $apk (Join-Path $out 'aligned.apk');Check
  & $java -jar $signer verify --verbose $apk;Check
  & $zipalign -c 4 $apk;Check
  & $aapt2 dump permissions $apk;Check
  & $aapt2 dump badging $apk;Check
} finally {
  Remove-Item Env:PREVIEW_PASS -ErrorAction SilentlyContinue
}
'APK='+$apk
'APK_SHA256='+(Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash
