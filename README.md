# Kastel para computador

App de desktop do [Kastel](https://kastel.web.app/), o estúdio de gravação e transmissão de tela no navegador, para **Windows, macOS e Linux**.

O app abre o Kastel publicado (kastel.web.app) numa janela própria. Login com Google, liberação de acesso, regras e transmissões são os mesmos do site; tudo o que muda no site chega ao app sem precisar baixar de novo.

## Baixar

| Sistema | Arquivo |
|---|---|
| Windows (instalador) | [Kastel-Windows-Setup.exe](https://github.com/iagolirapasssos/kastel-desktop/releases/latest/download/Kastel-Windows-Setup.exe) |
| Windows (sem instalar) | [Kastel-Windows-Portable.exe](https://github.com/iagolirapasssos/kastel-desktop/releases/latest/download/Kastel-Windows-Portable.exe) |
| macOS (Intel e Apple Silicon) | [Kastel-macOS.dmg](https://github.com/iagolirapasssos/kastel-desktop/releases/latest/download/Kastel-macOS.dmg) |
| Linux (qualquer distribuição) | [Kastel-Linux.AppImage](https://github.com/iagolirapasssos/kastel-desktop/releases/latest/download/Kastel-Linux.AppImage) |
| Linux (Ubuntu, Debian, Mint) | [Kastel-Linux.deb](https://github.com/iagolirapasssos/kastel-desktop/releases/latest/download/Kastel-Linux.deb) |

Os links acima sempre apontam para a versão mais nova. Cada versão também traz `SHA256SUMS.txt` para conferir os arquivos.

**Primeira vez:**

- **Windows:** o app não tem certificado de assinatura, então o SmartScreen pode avisar. Clique em "Mais informações" e depois em "Executar assim mesmo".
- **macOS:** o app tem assinatura *ad hoc* (não é um Developer ID da Apple). Abra com clique direito no app > Abrir > Abrir. Para gravar a tela, libere o Kastel em Ajustes do Sistema > Privacidade e Segurança > Gravação de Tela e abra o app de novo.
- **Linux (AppImage):** dê permissão de execução (`chmod +x Kastel-Linux.AppImage`) e abra.

## O que o app faz além do site

- **Seletor de tela e janela** para "Tela, janela ou aba" (no macOS 15 ou mais novo, usa o seletor do próprio sistema). No Windows, a tela inteira pode levar junto o som do computador.
- **Permissões só para o Kastel:** câmera, microfone, captura de tela e tela cheia são liberadas apenas para kastel.web.app. Outros sites abrem no navegador padrão.
- **Login com Google** numa janelinha, como o pop-up do navegador.
- **Teleprompter em outra janela**, para outro monitor.
- **Atalhos:** F5 ou Ctrl+R recarrega, F11 tela cheia, Ctrl + = − 0 zoom, F1 abre o menu do app (Windows e Linux; no Mac fica na barra de menus). O Windows e o Linux não mostram barra de menu porque o Kastel usa Alt+letra (Alt+R grava).
- **Aviso de versão nova** ao abrir (consulta a última Release deste repositório).
- **Sem internet:** mostra uma página com "Tentar de novo".

## Como uma versão nova é publicada

1. Mude a versão: `npm version patch` (ou `minor`, `major`).
2. Faça push na `main`.
3. O workflow **Build desktop apps and release** abre o app de verdade no Linux (testa a ponte com o site, o identificador do navegador, a página de login do Google e o seletor de tela), monta os três sistemas e publica a Release `vX.Y.Z` com a tag. Em todo push o teste roda; a montagem só quando a versão ainda não foi publicada.

Também dá para rodar à mão em Actions > Build desktop apps and release > Run workflow.

## Desenvolvimento

```bash
npm install
npm start          # abre o app
npm run smoke      # teste automático (o mesmo do GitHub Actions)
npm run dist       # gera o instalador do sistema atual em release/
```

Arquivos: `main.cjs` (janela, segurança, permissões, seletor, menu, atualização), `preload.cjs` (avisa o site que está no app), `picker.*` (seletor de tela), `offline.*` (sem internet), `build/icon.png` (ícone).

## Segurança

- A janela do Kastel roda isolada (`sandbox`, `contextIsolation`, sem Node.js na página). O site só recebe `window.kastelDesktop` com a versão do app e o sistema.
- Só kastel.web.app, kastel.firebaseapp.com e as páginas de login do Google abrem dentro do app; o resto vai para o navegador padrão.
- O app se identifica para os sites como Chrome da mesma versão (sem a palavra "Electron"), porque o Google recusa login em navegadores que se anunciam como embutidos.
