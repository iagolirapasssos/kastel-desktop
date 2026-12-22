// electron-builder afterPack: assinatura ad hoc do app do macOS.
// With no signature at all, Apple Silicon Macs say the app is "damaged".
// This is not a Developer ID: the first time, macOS still asks for confirmation (right-click > Open).
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { Arch } = require('electron-builder');

exports.default = async function adhocSign(context) {
  if (context.electronPlatformName !== 'darwin') return;
  if (context.arch !== Arch.universal) return; // the universal build merges x64 and arm64: sign only the result
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
};
