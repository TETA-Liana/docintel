const app = require('./app');
const env = require('./config/env');

app.listen(env.port, () => {
  console.log(`DocIntel API listening on port ${env.port} [${env.nodeEnv}]`);
});
