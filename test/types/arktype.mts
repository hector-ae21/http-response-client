import { type } from "arktype";
import { validate } from "http-response-client/validation";

export async function output(input: unknown): Promise<number> {
    const user = await validate(type({ age: "number" }), input);
    // @ts-expect-error the output has no such member
    user.name;
    return user.age;
}
