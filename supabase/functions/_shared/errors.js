// Configuration problems carry messages that are safe to log.
export class ConfigError extends Error {
    constructor(message) {
        super(message)
        this.name = 'ConfigError'
    }
}

// An expected failure that maps to a documented API error code.
export class ApiError extends Error {
    constructor(code, details = {}) {
        super(code)
        this.name = 'ApiError'
        this.code = code
        this.details = details
    }
}

// Log entries never include messages from unexpected errors: they could echo request data.
export const describeError = (error) => ({
    error: error?.name ?? 'Error',
    ...(error?.name === 'ConfigError' && { message: error.message }),
    ...(error?.operation && { operation: error.operation, status: error.status, code: error.code }),
})

export const logToConsole = (entry) => console.error(JSON.stringify(entry))
