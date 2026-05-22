import {JWTStrategy} from 'passport-jwt';
import { ExtractJwt } from 'passport-jwt';
import User from './src/model/User.js';

const opts = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: process.env.ACCESS_TOKEN_SECRET
};

const jwtStrategy = new JWTStrategy(opts, async (payload, done) => {
    try {
        const user = await User.findById(payload.id);
        if (user) {
            return done(null, user);
        }
        return done(null, false);
    } catch (error) {
        return done(error, false);
    }
});

export default jwtStrategy;