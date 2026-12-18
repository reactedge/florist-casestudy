import express, {type Application, type Request, type Response} from 'express';
import {config} from '../config';
import {corsOptions} from '../lib/cors-setup';

export function setupStatusRoutes(app: Application): void {
    const router = express.Router();
    const path = '/status';
    router.use(path, corsOptions('GET,HEAD,OPTIONS'));
    router.get(path, status);
    app.use(config.route.servicePrefix, router);
}

function status(_req: Request, res: Response): void {
    res.set('Cache-Control', 'no-store').json({status: 'ok'});
}
