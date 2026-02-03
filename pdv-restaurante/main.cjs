const { app, BrowserWindow, net, ipcMain } = require('electron');
const path = require('path');
const { fork } = require('child_process');

// ✅ MODO MAIS MODERNO E SEGURO DE VERIFICAR O AMBIENTE:
// `!app.isPackaged` é a forma nativa do Electron para saber se o app não está empacotado.
// Isso substitui a necessidade do pacote `electron-is-dev`.
const isDev = !app.isPackaged;

let mainWindow;
let serverProcess;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      // Configurações de segurança recomendadas
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  // Listener para forçar o foco na janela (sua lógica original mantida)
  ipcMain.on('app:focus-window', () => {
    if (mainWindow) {
      mainWindow.focus();
    }
  });

  // ===================================================================
  // LÓGICA DE CARREGAMENTO (DEV vs PRODUÇÃO) - CORRIGIDA
  // ===================================================================

  if (isDev) {
    // --- MODO DE DESENVOLVIMENTO ---
    console.log('✅ Ambiente de desenvolvimento. Carregando URL do Vite...');
    // O backend já está rodando via 'concurrently', então apenas carregamos o frontend.
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    // --- MODO DE PRODUÇÃO ---
    console.log('✅ Modo de Produção. Iniciando servidor backend interno...');
    
    // ✅ O SERVIDOR SÓ É INICIADO AQUI, EM PRODUÇÃO, EVITANDO O CONFLITO.
    serverProcess = fork(path.join(__dirname, 'server', 'server.cjs'));
    
    serverProcess.on('error', (err) => {
      console.error('❌ Falha ao iniciar o servidor backend:', err);
    });

    // Usa a sua lógica original para esperar o backend ficar pronto antes de carregar
    const appUrl = 'http://localhost:3001'; // A porta deve ser a do backend
    console.log(`Aguardando backend em ${appUrl}...`);

    const connectToApp = () => {
      const request = net.request(appUrl);
      
      request.on('response', () => {
        if (mainWindow) {
          console.log('Backend pronto. Carregando aplicação...');
          mainWindow.loadURL(appUrl);
        }
      });
      
      request.on('error', (error) => {
        // Tenta novamente após 1 segundo se a conexão for recusada
        console.log('Aguardando backend... Tentando novamente em 1s.');
        if (mainWindow) {
          setTimeout(connectToApp, 1000);
        }
      });
      
      request.end();
    };

    connectToApp();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
    ipcMain.removeAllListeners('app:focus-window');
  });
}

// ===================================================================
// EVENTOS DO CICLO DE VIDA DO APP (LÓGICA ORIGINAL MANTIDA)
// ===================================================================

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('quit', () => {
  // Garante que o processo do servidor seja encerrado quando o app fechar
  if (serverProcess) {
    console.log('Encerrando processo do servidor backend...');
    serverProcess.kill();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});