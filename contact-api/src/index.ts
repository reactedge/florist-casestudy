import { startServer } from './lib/server';

startServer().catch(error => {
    process.stderr.write(`Contact API failed to start: ${String(error)}\n`);
    process.exitCode = 1;
});
