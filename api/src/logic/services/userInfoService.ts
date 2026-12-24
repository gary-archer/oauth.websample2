import {ClaimsPrincipal} from '../../middleware/claims/claimsPrincipal.js';

/*
 * Return user info from the business data to the client
 * These values are separate to the core identity data returned from the OAuth user info endpoint
 */
export class UserInfoService {

    private readonly claims: ClaimsPrincipal;

    public constructor(claims: ClaimsPrincipal) {
        this.claims = claims;
    }

    public getUserInfo(): any {

        return {
            title: this.claims.getExtraData().title,
            regions: this.claims.getExtraData().regions,
        };
    }
}
