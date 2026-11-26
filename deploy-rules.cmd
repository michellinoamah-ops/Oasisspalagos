@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist "firebase.json" goto missing
if not exist "firestore.rules" goto missing
where firebase >nul 2>nul
if errorlevel 1 (
  echo Install the Firebase CLI and run firebase login, then try again.
  goto failed
)
echo Publishing firestore.rules to theoasisplacelagos...
call firebase deploy --only firestore:rules --project theoasisplacelagos --config firebase.json
set "deploy_status=%errorlevel%"
popd
pause
exit /b %deploy_status%

:missing
echo Extract the full ZIP before running this file. Keep it beside firebase.json and firestore.rules.
:failed
popd
pause
exit /b 1
