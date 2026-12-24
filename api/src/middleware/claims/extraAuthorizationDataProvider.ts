import type {JWTPayload} from 'jose';
import {ClaimsReader} from './claimsReader.js';
import {ExtraAuthorizationData} from './extraAuthorizationData.js';

/*
 * Add extra values that you cannot, or do not want to, manage in the authorization server
 */
export class ExtraAuthorizationDataProvider {

    /*
     * Given a manager ID, look up extra values from the API's secondary user record
     * This is a mock implementation, whereas a real API would use a database
     */
    public async collect(jwtClaims: JWTPayload): Promise<ExtraAuthorizationData> {

        
        const managerId = ClaimsReader.getStringClaim(jwtClaims, 'manager_id');
        if (managerId === '20116') {

            // These claims are used for the guestadmin@example.com user account
            return ExtraAuthorizationData.create('Global Manager', ['Europe', 'USA', 'Asia']);

        } else {

            // These claims are used for the guestuser@example.com user account
            return ExtraAuthorizationData.create('Regional Manager', ['USA']);

        }
    }
}
