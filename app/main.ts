import * as dgram from "dgram";
import { handleDnsMessage } from "./handler";
import { parseResolverArg } from "./config";

const resolver = parseResolverArg();

const udpSocket: dgram.Socket = dgram.createSocket("udp4");
udpSocket.bind(2053, "127.0.0.1");

console.log("DNS server is running on 127.0.0.1:2053");

udpSocket.on("message", async (data: Buffer, remoteAddr: dgram.RemoteInfo) => {
    try {
        console.log(`Received data from ${remoteAddr.address}:${remoteAddr.port}`);
        const response = await handleDnsMessage(data, resolver);
        udpSocket.send(response, remoteAddr.port, remoteAddr.address);
    } catch (e) {
        console.log(`Error sending data: ${e}`);
    }
});
