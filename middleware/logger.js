// Logs incoming HTTP requests and their response details
function logger(req, res, next) {
    const startTime = Date.now();

    // Log request details after the response is completed
    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const timestamp = new Date().toISOString();

        console.log(
            `[${timestamp}] ${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`
        );
    });

    next();
}

module.exports = logger;