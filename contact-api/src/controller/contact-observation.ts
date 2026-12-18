import {SpanKind, SpanStatusCode, trace, type Span} from '@opentelemetry/api';
import type {RequestHandler} from 'express';
import {config} from '../config';
import type {RecordContactEvent} from '../model/contact/types';

export class ContactObservation {
    private failureReason?: string;
    private processing = false;
    private disconnected = false;
    private finished = false;

    constructor(private readonly span: Span) {}

    record: RecordContactEvent = (event, reason, attributes) => {
        if (this.finished) return;
        this.failureReason ??= reason;
        this.span.addEvent(event, reason ? {...attributes, 'contact.error.code': reason} : {...attributes});
    };

    async process(submit: () => Promise<void>): Promise<void> {
        this.processing = true;
        try {
            await submit();
        } finally {
            this.processing = false;
            if (this.disconnected) this.finish();
        }
    }

    disconnect(): void {
        this.disconnected = true;
        if (!this.processing) this.finish();
    }

    finish(status?: number): void {
        if (this.finished) return;

        const succeeded = !this.disconnected && status !== undefined && status >= 200 && status < 300;
        if (status !== undefined) this.span.setAttribute('http.response.status_code', status);
        if (succeeded) {
            this.record('contact.api.succeeded');
        } else {
            const reason = this.disconnected ? 'client-disconnected' : this.failureReason ?? 'internal-error';
            this.record('contact.api.failed', reason);
        }
        this.span.setStatus({code: succeeded ? SpanStatusCode.OK : SpanStatusCode.ERROR});
        this.finished = true;
        this.span.end();
    }
}

export const observeContactRequest: RequestHandler = (req, res, next) => {
    const route = `${req.baseUrl}/send/message`;
    const span = trace.getTracer(config.observability.serviceName).startSpan(`POST ${route}`, {
        kind: SpanKind.SERVER,
        attributes: {'http.request.method': req.method, 'http.route': route},
    });
    const observation = new ContactObservation(span);
    res.locals.contactObservation = observation;
    observation.record('contact.api.received');
    res.once('finish', () => observation.finish(res.statusCode));
    res.once('close', () => {
        if (!res.writableFinished) observation.disconnect();
    });
    next();
};
