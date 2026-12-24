import {createHash} from 'crypto';
import type {Request} from 'express';
import {AuthorizationCache} from '../claims/authorizationCache.js';
import {ClaimsPrincipal} from '../claims/claimsPrincipal.js';
import {ExtraAuthorizationDataProvider} from '../claims/extraAuthorizationDataProvider.js';
import {ClientError} from '../errors/clientError.js';
import {AccessTokenValidator} from './accessTokenValidator.js';

/*
 * The entry point for the processing to validate tokens and look up claims
 * Our approach provides extensible claims to our API and enables good performance
 */
export class OAuthFilter {

    private readonly cache: AuthorizationCache;
    private readonly accessTokenValidator: AccessTokenValidator;
    private readonly authorizationDataProvider: ExtraAuthorizationDataProvider;

    public constructor(
        cache: AuthorizationCache,
        accessTokenValidator: AccessTokenValidator,
        authorizationDataProvider: ExtraAuthorizationDataProvider) {

        this.cache = cache;
        this.accessTokenValidator = accessTokenValidator;
        this.authorizationDataProvider = authorizationDataProvider;
    }

    /*
     * Authorize a request and set up the claims principal, including domain specific claims
     */
    public async authorizeRequestAndGetClaims(request: Request): Promise<ClaimsPrincipal> {

        // First read the access token
        const accessToken = this.readAccessToken(request);
        if (!accessToken) {
            throw ClientError.create401('No access token was supplied in the bearer header');
        }

        // On every API request we validate the JWT, in a zero trust manner
        const tokenClaims = await this.accessTokenValidator.execute(accessToken);

        // Look up cached authorization values
        const accessTokenHash = createHash('sha256').update(accessToken).digest('hex');
        let authorizationData = this.cache.getExtraUserClaims(accessTokenHash);
        if (authorizationData) {
            return new ClaimsPrincipal(tokenClaims, authorizationData);
        }

        // On the first request with a particular access token, look up extra authorization values
        authorizationData = await this.authorizationDataProvider.collect(tokenClaims);
        this.cache.setExtraUserClaims(accessTokenHash, authorizationData, tokenClaims.exp || 0);

        // Return a useful claims principal for the API's authorization logic
        return new ClaimsPrincipal(tokenClaims, authorizationData);
    }

    /*
     * Try to read the token from the authorization header
     */
    private readAccessToken(request: Request): string | null {

        const authorizationHeader = request.header('authorization');
        if (authorizationHeader) {
            const parts = authorizationHeader.split(' ');
            if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
                return parts[1];
            }
        }

        return null;
    }
}
