import * as dgram from "dgram";
import { handleDnsMessage } from "./handler";
import type { Resolver } from "./types";

const udpSocket: dgram.Socket = dgram.createSocket("udp4");
udpSocket.bind(2053, "127.0.0.1");

console.log("DNS server is running on 127.0.0.1:2053");

const resolver = parseResolverArg();

udpSocket.on("message", async (data: Buffer, remoteAddr: dgram.RemoteInfo) => {
    try {
        console.log(`Received data from ${remoteAddr.address}:${remoteAddr.port}`);
        const response = await handleDnsMessage(data, resolver);
        udpSocket.send(response, remoteAddr.port, remoteAddr.address);
    } catch (e) {
        console.log(`Error sending data: ${e}`);
    }
});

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