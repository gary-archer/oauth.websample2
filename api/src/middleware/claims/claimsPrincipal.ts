import type {JWTPayload} from 'jose';
import {ExtraAuthorizationData} from './extraAuthorizationData.js';

/*
 * Contains JWT claims from the access token and extra values from a secondary user record
 * Provides a convenient object to inject into business logic, to make all user attributes available
 */
export class ClaimsPrincipal {

    private jwt: JWTPayload;
    private extraData: ExtraAuthorizationData;

    public constructor(jwtClaims: JWTPayload, extraClaims: ExtraAuthorizationData) {
        this.jwt = jwtClaims;
        this.extraData = extraClaims;
    }

    public getJwt(): JWTPayload {
        return this.jwt;
    }

    public getExtraData(): ExtraAuthorizationData {
        return this.extraData;
    }
}
