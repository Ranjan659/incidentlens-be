import { ExceptionFilter, Catch, ArgumentsHost, BadRequestException } from "@nestjs/common";
import {FastifyReply} from 'fastify';
import {ZodError} from 'zod';

@Catch(ZodError)
export class ZodExceptionFilter implements ExceptionFilter{
    catch(exception:ZodError, host: ArgumentsHost){
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<FastifyReply>();

        // Format Zod erros into a clean, readable strucutre
        const formattedErrors = exception.flatten().fieldErrors;

        response.status(400).send({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Validation failed',
            details: formattedErrors,
            timestamp: new Date().toISOString()
        })
    }
}