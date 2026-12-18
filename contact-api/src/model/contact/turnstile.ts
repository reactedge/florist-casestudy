import {ContactError} from './types';

export class TurnstileVerifier {
    private static readonly siteverifyUrl = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
    private static readonly siteverifyErrors = new Set([
        'missing-input-secret', 'invalid-input-secret', 'missing-input-response',
        'invalid-input-response', 'bad-request', 'timeout-or-duplicate', 'internal-error',
    ]);
    private static readonly transportErrorCodes = new Set([
        'EAI_AGAIN', 'ENOTFOUND', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT',
        'CERT_HAS_EXPIRED', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'ERR_TLS_CERT_ALTNAME_INVALID',
        'SELF_SIGNED_CERT_IN_CHAIN', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    ]);

    private readonly secret: string;

    constructor(options: {secret?: string}, private readonly request: typeof fetch = fetch) {
        const secret = options.secret?.trim();
        if (!secret) throw new Error('Set CLOUDFLARE_TURNSTILE_SECRET.');
        this.secret = secret;
    }

    async verify(token: string, origin: string): Promise<void> {
        const body = new URLSearchParams({secret: this.secret, response: token});
        const result = await this.requestVerification(body);
        if (!result.success) {
            throw new ContactError(403, 'cloudflare-rejected', 'Cloudflare rejected the submission',
                {errors: result.errors});
        }
        if (result.hostname?.toLowerCase() !== origin) {
            throw new ContactError(403, 'cloudflare-rejected', 'Cloudflare rejected the submission',
                {errors: ['hostname-mismatch']});
        }
    }

    private async requestVerification(body: URLSearchParams) {
        const signal = AbortSignal.timeout(5_000);
        const response = await this.request(TurnstileVerifier.siteverifyUrl, {
            method: 'POST',
            body,
            redirect: 'error',
            signal,
        }).catch((error: unknown) => {
            if (signal.aborted) throw this.siteverifyUnavailable('siteverify-timeout');
            throw this.siteverifyUnavailable('siteverify-transport-error', ...this.knownTransportError(error));
        });

        if (!response.ok) {
            await response.body?.cancel().catch(() => {});
            throw this.siteverifyUnavailable(`siteverify-http-${response.status}`);
        }

        const result = await response.json().catch(() => {
            throw this.siteverifyUnavailable(signal.aborted ? 'siteverify-timeout' : 'siteverify-invalid-response');
        }) as {success?: unknown; hostname?: unknown; 'error-codes'?: unknown} | null;

        const errors = this.knownErrorCodes(result?.['error-codes']);
        if (errors.includes('internal-error')) throw this.siteverifyUnavailable('internal-error');
        if (typeof result?.success !== 'boolean') throw this.siteverifyUnavailable('siteverify-invalid-response');

        return {
            success: result.success,
            hostname: typeof result.hostname === 'string' ? result.hostname : undefined,
            errors,
        };
    }

    private siteverifyUnavailable(...errors: string[]): ContactError {
        return new ContactError(502, 'cloudflare-unreachable', 'Cloudflare verification unavailable', {errors});
    }

    private knownTransportError(error: unknown): string[] {
        const cause = error instanceof Error ? error.cause : undefined;
        if (!(cause instanceof Error) || !('code' in cause)) return [];

        const {code} = cause;
        return typeof code === 'string' && TurnstileVerifier.transportErrorCodes.has(code) ? [code] : [];
    }

    private knownErrorCodes(value: unknown): string[] {
        return Array.isArray(value)
            ? value.filter((code): code is string => typeof code === 'string' && TurnstileVerifier.siteverifyErrors.has(code))
            : [];
    }
}
