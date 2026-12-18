import express, {type RequestHandler} from 'express';
import type {ContactObservation} from '../controller/contact-observation';

export const requireJson: RequestHandler = (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.is('application/json') === false) {
        const observation = res.locals.contactObservation as ContactObservation;
        observation.record('contact.validation.failed', 'unsupported-media-type');
        res.status(415).json({error: 'Expected application/json'});
        return;
    }
    next();
};

export const parseJson = express.json({limit: '32kb', inflate: false});
