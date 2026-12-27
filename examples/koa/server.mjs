import Koa from "koa";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/koa";

const app = new Koa();

app.use(errorHandler());
app.use(notFoundHandler());

app.use((context, next) => {
    const user = /^\/users\/([^/]+)$/.exec(context.path);
    if (!user) return next();
    throw new NotFound(`User ${user[1]} does not exist`, { code: "USER_NOT_FOUND" });
});

const server = app.listen(Number(process.env.PORT ?? 3000), () => {
    console.log(`http://localhost:${server.address().port}`);
});
