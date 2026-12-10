import rateLimit from "express-rate-limit";

const rateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    keyGenerator: (req) => {
        return req.user.userId;
    },
    handler: (req, res, next, options) => {
        res.status(429).json({
            message: "Too many requests, please try again later.",
        });
    },
}); 
export default rateLimiter;