import type {NextFunction, Request, Response} from 'express';
import onHeaders from 'on-headers';
import type {Configuration} from '../../configuration/configuration.js';
import {CompanyRepository} from '../../logic/repositories/companyRepository.js';
import {CompanyService} from '../../logic/services/companyService.js';
import {UserInfoService} from '../../logic/services/userInfoService.js';
import {AuthorizationCache} from '../../middleware/claims/authorizationCache.js';
import {ClaimsPrincipal} from '../../middleware/claims/claimsPrincipal.js';
import {ExtraAuthorizationDataProvider} from '../../middleware/claims/extraAuthorizationDataProvider.js'
import {ClientError} from '../../middleware/errors/clientError.js';
import {ErrorCodes} from '../../middleware/errors/errorCodes.js';
import {ErrorFactory} from '../../middleware/errors/errorFactory.js';
import {ExceptionHandler} from '../../middleware/errors/exceptionHandler.js';
import {AccessTokenValidator} from '../../middleware/oauth/accessTokenValidator.js';
import {OAuthFilter} from '../../middleware/oauth/oauthFilter.js';
import {JwksRetriever} from '../../middleware/oauth/jwksRetriever.js';
import {HttpProxy} from '../../utilities/httpProxy.js';
import {JsonFileReader} from '../../utilities/jsonFileReader.js';
import {ResponseWriter} from '../../utilities/responseWriter.js';

/*
 * A class to route API requests to business logic classes
 */
export class ApiController {

    private readonly configuration: Configuration;
    private readonly jwksRetriever: JwksRetriever;
    private readonly authorizationCache: AuthorizationCache;
    private readonly httpProxy: HttpProxy;

    public constructor(configuration: Configuration) {

        this.configuration = configuration;
        this.httpProxy = new HttpProxy(this.configuration);
        this.jwksRetriever = new JwksRetriever(this.configuration.oauth, this.httpProxy);
        this.authorizationCache = new AuthorizationCache();
        this.setupCallbacks();
    }

    /*
     * The entry point for authorization and claims handling
     */
    public async authorizationHandler(request: Request, response: Response, next: NextFunction): Promise<void> {

        // Wire up authorization related dependencies on every API request
        const accessTokenValidator = new AccessTokenValidator(this.configuration.oauth, this.jwksRetriever);
        const authorizationDataProvider = new ExtraAuthorizationDataProvider();
        const filter = new OAuthFilter(this.authorizationCache, accessTokenValidator, authorizationDataProvider);

        // Call the filter to do the work
        const claims = await filter.authorizeRequestAndGetClaims(request);

        // On success, set claims against the request context and move on to the service logic
        response.locals.claims = claims;
        next();
    }

    /*
     * Return the user info claims from authorization
     */
    public async getUserInfo(request: Request, response: Response): Promise<void> {

        // Create a user service and ask it for the user info
        const claims = this.getClaims(response);
        const service = new UserInfoService(claims);
        ResponseWriter.writeSuccessResponse(response, 200, service.getUserInfo());
    }

    /*
     * Return a list of companies
     */
    public async getCompanyList(request: Request, response: Response): Promise<void> {

        // Create the service instance and its dependencies on every API request
        const claims = this.getClaims(response);
        const reader = new JsonFileReader();
        const repository = new CompanyRepository(reader);
        const service = new CompanyService(repository, claims);

        // Get the data and return it in the response
        const result = await service.getCompanyList();
        ResponseWriter.writeSuccessResponse(response, 200, result);
    }

    /*
     * Return company transactions
     */
    public async getCompanyTransactions(request: Request, response: Response): Promise<void> {

        // Create the service instance and its dependencies on every API request
        const claims = this.getClaims(response);
        const reader = new JsonFileReader();
        const repository = new CompanyRepository(reader);
        const service = new CompanyService(repository, claims);

        // Get the supplied id as a number, and return 400 if invalid input was received
        const id = parseInt(request.params.id as string, 10);
        if (isNaN(id) || id <= 0) {
            throw new ClientError(
                400,
                ErrorCodes.invalidCompanyId,
                'The company id must be a positive numeric integer');
        }

        const result = await service.getCompanyTransactions(id);
        ResponseWriter.writeSuccessResponse(response, 200, result);
    }

    /*
     * Remove the ETag header from API responses
     */
    public onWriteHeaders(
        request: Request,
        response: Response,
        next: NextFunction): void {

        onHeaders(response, () => response.removeHeader('ETag'));
        next();
    }

    /*
     * Handle requests to routes that do not exist, by logging the error and returning a client response
     */
    public onRequestNotFound(
        request: Request,
        response: Response,
        _next: NextFunction): void {

        const clientError = ErrorFactory.fromRequestNotFound();
        ExceptionHandler.handleError(clientError, response);
        ResponseWriter.writeNotFoundErrorResponse(response, clientError);
    }

    /*
     * Handle exceptions thrown by the API, by logging the error and returning a client response
     */
    public onException(
        unhandledException: any,
        request: Request,
        response: Response,
        _next: NextFunction): void {

        const clientError = ExceptionHandler.handleError(unhandledException, response);
        ResponseWriter.writeErrorResponse(response, clientError, this.configuration.oauth.scope);
    }

    /*
     * A helper utility to get typed claims
     */
    private getClaims(response: Response): ClaimsPrincipal {
        return response.locals.claims;
    }

    /*
     * Set up async callbacks
     */
    private setupCallbacks(): void {
        this.authorizationHandler = this.authorizationHandler.bind(this);
        this.onException = this.onException.bind(this);
        this.getUserInfo = this.getUserInfo.bind(this);
        this.getCompanyList = this.getCompanyList.bind(this);
        this.getCompanyTransactions = this.getCompanyTransactions.bind(this);
    }
}
