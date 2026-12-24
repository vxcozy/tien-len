import { config } from './config.js';
import { createGameServer } from './game-server.js';

const { server, close } = createGameServer();
server.listen(config.PORT, () => {
  const address = server.address();
  console.log(`Tien Len server running on port ${typeof address === 'object' && address ? address.port : config.PORT}`);
  console.log(`CORS origin: ${config.CORS_ORIGIN}`);
  console.log(`Environment: ${config.NODE_ENV}`);
});

// Graceful shutdown
function shutdown() {
  console.log('Shutting down...');
  close();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
