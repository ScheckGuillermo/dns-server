import type { Resolver } from "./types";

export function parseResolverArg(): Resolver {
    const addressIndex = process.argv.indexOf("--resolver");
    if (addressIndex === -1 || addressIndex === process.argv.length - 1) {
        throw new Error("Missing --resolver argument");
    }

    const address = process.argv[addressIndex + 1];
    const [host, port] = address.split(":");
    const portNumber = Number(port);
    if (isNaN(portNumber)) {
        throw new Error("Invalid port number");
    }

    return { host, port: portNumber };
}
