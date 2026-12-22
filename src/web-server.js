'use strict';

process.env.RIFF_WEB_MODE = '1';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const { startServer } = require('./server/server');
const { getLanAddresses } = require('./server/web-bridge');

(async () => {
  try {
    const activePort = await startServer(PORT, HOST);
    const lanAddrs = getLanAddresses();
    console.log('');
    console.log('===============================================');
    console.log('  Riff Browser Port is running!');
    console.log(`  Local:   http://localhost:${activePort}`);
    for (const item of lanAddrs) {
      console.log(`  Network: http://${item.address}:${activePort} (${item.name})`);
    }
    console.log('===============================================');
    console.log('');
  } catch (err) {
    console.error('Failed to start Riff Web Server:', err);
    process.exit(1);
  }
})();
