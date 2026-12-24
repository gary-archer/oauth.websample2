/*
 * Finer grained authorization values not issued to access tokens
 * Such values are usually best managed in APIs rather than the authorization server
 */
export class ExtraAuthorizationData {

    public title: string;
    public regions: string[];

    public constructor() {
        this.title = '';
        this.regions = [];
    }

    public static create(title: string, regions: string[]): ExtraAuthorizationData {

        const values = new ExtraAuthorizationData();
        values.title = title;
        values.regions = regions;
        return values;
    }
}
