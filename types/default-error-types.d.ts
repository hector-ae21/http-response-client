/**
 * @description namespace for http errors in the application
 * @namespace HttpErrorConfig
 */
declare namespace HttpErrorConfig {

    /**
     * @type Base
     * @description configuration object.
     * @property {string} name Error name
     * @property {string} msg Error message
     */
    type Base = {
        name: string,
        msg: string,
    };

    /**
     * @type Config
     * @description configuration object that is passed to the HttpError constructor.
     */
    type Default = Base;

    /**
     * @type KnowError
     * @description configuration object for known errors.
     */
    type KnowError = Omit<Default, "name">;
}

export = HttpErrorConfig;