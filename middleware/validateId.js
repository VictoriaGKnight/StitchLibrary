// Validate resource IDs provided in route parameters
function validateId(req, res, next, value, name) {
    const id = Number(value);

    if (!/^[1-9]\d*$/.test(value) ||
        !Number.isSafeInteger(id) ||
        id > 2147483647) {
        return res.status(400).json({
            error: `${name} must be a positive integer.`
        });
    }

    next();
}

module.exports = { validateId };