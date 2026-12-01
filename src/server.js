const app = require('./app');
const { port } = require('./config/env');

app.listen(port, () => {
  console.log(`Aplikasi berjalan di http://localhost:${port}`);
});
