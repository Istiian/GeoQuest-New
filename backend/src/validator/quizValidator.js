import joi from 'joi';


export const submitQuizSchema = joi.object({
    answers: joi.array().items(joi.object({
        questionID: joi.number().required(),
        answer: joi.string().required()
    })).required()
});
