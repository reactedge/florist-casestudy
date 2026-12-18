import { ProxyTracerProvider, trace } from '@opentelemetry/api';
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
import express from 'express';
import { once } from 'node:events';
import type { Server } from 'node:http';
import { config } from '../config';
import { initialiseApp } from './initilisers';

export const startServer = async (): Promise<void> => {
    const app = express();
    const port = config.port;

    try {
        initialiseApp(app);
        const server = app.listen(port);
        await once(server, 'listening');
        server.once('close', shutdownTracing);
        registerShutdown(server);
    } catch (error) {
        await shutdownTracing();
        throw error;
    }
};

async function shutdownTracing(): Promise<void> {
    const provider = trace.getTracerProvider();
    const delegate = provider instanceof ProxyTracerProvider ? provider.getDelegate() : provider;
    if (delegate instanceof NodeTracerProvider) {
        await delegate.shutdown().catch(() => undefined);
    }
}

function registerShutdown(server: Server): void {
    const shutdown = () => {
        server.close(error => {
            if (error) process.exitCode = 1;
        });
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
}
