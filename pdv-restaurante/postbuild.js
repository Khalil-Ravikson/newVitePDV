const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'dist', 'index.html');

fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) {
        return console.error('Erro ao ler o index.html:', err);
    }

    // A mágica acontece aqui: substituímos todos os caminhos absolutos por relativos
    const result = data.replace(/href="\/assets/g, 'href="./assets').replace(/src="\/assets/g, 'src="./assets');

    fs.writeFile(filePath, result, 'utf8', (err) => {
        if (err) return console.error('Erro ao salvar o index.html corrigido:', err);
        console.log('✅ Caminhos do index.html corrigidos com sucesso para o build do Electron!');
    });
});