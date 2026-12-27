import NodeCache from 'node-cache';
import {ExtraAuthorizationData} from './extraAuthorizationData.js';

/*
 * An in memory cache for extra authorization values, e.g. from secondary user records
 */
export class AuthorizationCache {

    private readonly cache: NodeCache;
    private readonly defaultTimeToLiveSeconds: number;

    /*
     * Create the cache at application startup
     */
    public constructor() {

        // Create the cache and set a default time to live of 15 minutes
        this.defaultTimeToLiveSeconds = 15 * 60;
        this.cache = new NodeCache({
            stdTTL: this.defaultTimeToLiveSeconds,
        });

        // If required add debug output here to verify expiry occurs when expected
        this.cache.on('expired', (key: string, _value: any) => {
            console.log(`Expired entry has been removed from the cache (hash: ${key})`);
        });
    }

    /*
     * Get values from the cache or return null if not found
     */
    public getUserAttributes(accessTokenHash: string): ExtraAuthorizationData | null {

        // Get the token hash and see if it exists in the cache
        const claims = this.cache.get<ExtraAuthorizationData>(accessTokenHash);
        if (!claims) {
            return null;
        }

        // Otherwise return cached claims
        console.debug(`Found existing entry in cache (hash: ${accessTokenHash})`);
        return claims;
    }

    /*
     * Add claims to the cache until the token's time to live
     */
    public setUserAttributes(accessTokenHash: string, claims: ExtraAuthorizationData, expiry: number): void {

        // Use the exp field returned from the token to work out the expiry time
        const epochSeconds = Math.floor((new Date() as any) / 1000);
        let secondsToCache = expiry - epochSeconds;
        if (secondsToCache > 0) {

            // Do not exceed the maximum time we configured
            if (secondsToCache > this.defaultTimeToLiveSeconds) {
                secondsToCache = this.defaultTimeToLiveSeconds;
            }

            // Cache the token until the above time
            console.debug(`Adding entry to cache for ${secondsToCache} seconds (hash: ${accessTokenHash})`);
            this.cache.set(accessTokenHash, claims, secondsToCache);
        }
    }
}
