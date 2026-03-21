import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { initSocketServer } from "./src/lib/socketServer";

const dev = process.env.NODE_ENV !== "production";

function resolvePort(): number {
    const fromPlatform = parseInt(process.env.PORT || "", 10);
    if (!Number.isNaN(fromPlatform) && fromPlatform > 0) return fromPlatform;

    const rawAuthUrl = process.env.NEXTAUTH_URL;
    if (rawAuthUrl) {
        try {
            const url = new URL(rawAuthUrl);
            const fromAuthUrl = parseInt(url.port || "", 10);
            if (!Number.isNaN(fromAuthUrl) && fromAuthUrl > 0) return fromAuthUrl;
        } catch {
            // Ignore malformed NEXTAUTH_URL and fallback to default port.
        }
    }

    return 3000;
}

const port = resolvePort();
const host = process.env.HOST || "0.0.0.0";

const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
    const httpServer = createServer((req, res) => {
        const parsedUrl = parse(req.url!, true);
        handle(req, res, parsedUrl);
    });

    initSocketServer(httpServer);

    httpServer.listen(port, host, () => {
        console.log(`> Ready on http://${host}:${port}`);
    });
});
