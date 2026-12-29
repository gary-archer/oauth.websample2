import type {Application} from 'express';
import type {Configuration} from '../configuration/configuration.js';
import {ApiController} from '../logic/controllers/apiController.js';
import {ApiLogger} from '../middleware/logging/apiLogger.js';

/*
 * Configure HTTP behaviour at application startup
 */
export class HttpServerConfiguration {

    private readonly express: Application;
    private readonly configuration: Configuration;
    private readonly apiLogger: ApiLogger;
    private readonly apiController: ApiController;

    public constructor(expressApp: Application, configuration: Configuration, logger: ApiLogger) {

        this.express = expressApp;
        this.configuration = configuration;
        this.apiLogger = logger;
        this.apiController = new ApiController(this.configuration);
    }

    /*
     * Set up Web API routes and initialize the API
     */
    public async initializeApi(): Promise<void> {

        // Disable API response caching headers
        this.express.set('etag', false);

        // Add cross cutting concerns
        this.express.use('/*_', this.apiLogger.logRequest);
        this.express.use('/*_', this.apiController.authorizationHandler);

        // API routes containing business logic
        this.express.get('/userinfo', this.apiController.getUserInfo);
        this.express.get('/companies', this.apiController.getCompanyList);
        this.express.get('/companies/:id/transactions', this.apiController.getCompanyTransactions);

        // Handle errors after routes are defined
        this.express.use('/*_', this.apiController.onRequestNotFound);
        this.express.use('/*_', this.apiController.onException);
    }

    /*
     * Start serving requests
     */
    public async startListening(): Promise<void> {

        const port = this.configuration.api.port;
        this.express.listen(port, () => {
            console.log(`API is listening on HTTP port ${port}`);
        });
    }
}
