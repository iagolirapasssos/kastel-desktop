// electron-builder afterPack: assinatura ad hoc do app do macOS.
// Sem nenhuma assinatura, Macs com Apple Silicon dizem que o app está "danificado".
// Não é um Developer ID: na primeira vez o macOS ainda pede confirmação (clique direito > Abrir).
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { Arch } = require('electron-builder');

exports.default = async function adhocSign(context) {
  if (context.electronPlatformName !== 'darwin') return;
  if (context.arch !== Arch.universal) return; // o universal junta x64 e arm64: assina só o resultado
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
};
