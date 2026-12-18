import type {ErrorRequestHandler} from 'express';
import {ContactError} from './model/contact/types';
import type {ContactObservation} from './controller/contact-observation';

const requestErrors: Readonly<Record<number, {message: string; code: string} | undefined>> = {
    400: {message: 'Invalid payload', code: 'invalid-payload'},
    413: {message: 'Payload too large', code: 'payload-too-large'},
    415: {message: 'Unsupported request encoding', code: 'unsupported-encoding'},
};

export const handleRequestError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
    if (res.headersSent) return next(error);

    if (error instanceof ContactError) {
        res.status(error.status).json({error: error.message, reason: error.code, errors: error.details?.errors});
        return;
    }

    const status = requestErrorStatus(error);
    const requestError = requestErrors[status];
    if (requestError) {
        const observation = res.locals.contactObservation as ContactObservation;
        observation.record('contact.validation.failed', requestError.code);
    }
    res.status(status).json({error: requestError?.message ?? 'Unable to process request'});
};

function requestErrorStatus(error: unknown): number {
    if (typeof error !== 'object' || error === null || !('status' in error)) return 500;
    const {status} = error;
    return typeof status === 'number' && requestErrors[status] ? status : 500;
}
